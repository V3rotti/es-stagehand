import { ID, PLAYER_VIEW, setting, t } from "./constants.mjs";
import { sidebarEdge } from "./sidebar.mjs";
import { characterSelector, currentSceneId, getView, trackDrag, writeRules } from "./stage.mjs";

const PORTRAITS = ".es-pv-character[data-id]:not(.es-pv-character--hero)";
const SCALE = { min: 0.5, max: 6, step: 1.15, wheel: 1.06 };
const SAVE_DELAY = 300;

/**
 * The placements of every scene: { [sceneId]: { [characterId]: { x, y, scale, hidden } } }.
 * x and y are the center of the portrait in percent of the stage.
 */
let placements = {};
let saveTimer = null;

export function initPortraits() {
  loadPlacements();
  window.addEventListener("resize", refreshPortraits);
}

/** Take over the stored placements, unless this client still has changes to save. */
export function loadPlacements() {
  if ( saveTimer ) return;
  placements = foundry.utils.deepClone(setting("portraits"));
  refreshPortraits();
}

export function refreshPortraits() {
  const view = getView();
  if ( view ) decoratePortraits(view);
}

export function decoratePortraits(view) {
  const elements = [...view.querySelectorAll(PORTRAITS)];
  if ( game.user.isGM ) elements.forEach(addTools);
  writeStyles(view, elements);
}

/** In free composition Exalted Scenes moves and scales the portraits itself. */
const isFreeform = element => element.closest(".es-pv-cast")?.dataset.preset === "freeform";

function change(view, characterId, data) {
  const sceneId = currentSceneId(view);
  if ( !sceneId ) return;
  const scene = placements[sceneId] ??= {};
  const next = { ...scene[characterId], ...data };
  for ( const [key, value] of Object.entries(next) ) if ( value === undefined || value === false ) delete next[key];
  if ( Object.keys(next).length ) scene[characterId] = next;
  else delete scene[characterId];
  refreshPortraits();

  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    await game.settings.set(ID, "portraits", placements);
  }, SAVE_DELAY);
}

function writeStyles(view, elements) {
  // A covered stage has no size to measure, so the portraits keep their places until it is back.
  if ( !view.getBoundingClientRect().width ) return;
  const scene = placements[currentSceneId(view)] ?? {};
  const rules = [];
  const placed = [];
  for ( const element of elements ) {
    const placement = scene[element.dataset.id];
    const selector = `${characterSelector(element.dataset.id)}:not(.es-pv-character--hero)`;
    const hidden = Boolean(placement?.hidden);
    element.querySelector(".esh-portrait-visibility i")?.setAttribute("class", `fas ${hidden ? "fa-eye-slash" : "fa-eye"}`);
    if ( hidden ) rules.push(game.user.isGM
      ? `${selector} > :is(.es-pv-portrait, .es-pv-name) { opacity: 0.4; }`
      : `${selector} { display: none !important; }`);
    if ( !placement || isFreeform(element) ) continue;
    if ( placement.scale ) rules.push(`${selector} { --esh-portrait-scale: ${placement.scale}; }`);
    if ( Number.isFinite(placement.x) ) {
      rules.push(`${selector} { position: absolute; translate: -50% -50%; z-index: 28; }`);
      placed.push({ element, selector, placement });
    }
  }
  writeRules("portraits", rules);

  // Taking a portrait out of the row can move the cast, so its position is measured after that.
  const stage = view.getBoundingClientRect();
  const edge = sidebarEdge();
  for ( const { element, selector, placement } of placed ) {
    const cast = element.closest(".es-pv-cast").getBoundingClientRect();
    const half = element.getBoundingClientRect().width / 2;
    const center = Math.max(half, Math.min(stage.left + (stage.width * placement.x / 100), edge - half));
    const left = center - cast.left;
    const top = stage.top + (stage.height * placement.y / 100) - cast.top;
    rules.push(`${selector} { left: ${left.toFixed(1)}px; top: ${top.toFixed(1)}px; }`);
  }
  if ( placed.length ) writeRules("portraits", rules);
}

function addTools(element) {
  if ( element.querySelector(":scope > .esh-portrait-tools") ) return;
  const view = element.closest(PLAYER_VIEW);
  const id = element.dataset.id;
  const placement = () => placements[currentSceneId(view)]?.[id] ?? {};
  const resize = factor => resizePortrait(view, id, factor);

  const tools = document.createElement("div");
  tools.className = "esh-portrait-tools";
  const button = (name, icon, action) => {
    const node = document.createElement("button");
    node.type = "button";
    node.className = `es-hero-control esh-portrait-${name}`;
    node.dataset.tooltip = t(`Portrait.${name}`);
    node.setAttribute("aria-label", t(`Portrait.${name}`));
    node.innerHTML = `<i class="fas ${icon}" inert></i>`;
    node.addEventListener("click", action);
    return node;
  };
  const visibility = button("visibility", "fa-eye", () => change(view, id, { hidden: !placement().hidden }));
  if ( isFreeform(element) ) tools.append(visibility);
  else tools.append(
    button("smaller", "fa-minus", () => resize(1 / SCALE.step)),
    button("larger", "fa-plus", () => resize(SCALE.step)),
    button("reset", "fa-undo", () => change(view, id, { x: undefined, y: undefined, scale: undefined })),
    visibility
  );
  // A click on the character itself opens its emotions.
  for ( const type of ["pointerdown", "mousedown", "click"] ) tools.addEventListener(type, ev => ev.stopPropagation());
  element.append(tools);

  if ( element.dataset.eshDraggable ) return;
  element.dataset.eshDraggable = "true";
  element.addEventListener("pointerdown", event => startDrag(event, view, element));
  element.addEventListener("wheel", event => {
    if ( isFreeform(element) || !event.deltaY ) return;
    event.preventDefault();
    event.stopPropagation();
    resizePortrait(view, id, event.deltaY < 0 ? SCALE.wheel : 1 / SCALE.wheel);
  }, { passive: false });
}

function resizePortrait(view, id, factor) {
  const current = placements[currentSceneId(view)]?.[id]?.scale ?? setting("portraitSize");
  const scale = Math.min(SCALE.max, Math.max(SCALE.min, current * factor));
  change(view, id, { scale: Math.round(scale * 100) / 100 });
}

function startDrag(event, view, element) {
  if ( event.button !== 0 || event.target.closest("button") || isFreeform(element) ) return;
  const box = element.getBoundingClientRect();
  const center = { x: box.left + (box.width / 2), y: box.top + (box.height / 2) };
  const percent = (value, size) => Math.round(Math.min(98, Math.max(2, value / size * 100)) * 100) / 100;
  trackDrag(event, ev => {
    document.body.classList.add("esh-dragging-portrait");
    const stage = view.getBoundingClientRect();
    change(view, element.dataset.id, {
      x: percent(center.x + ev.clientX - event.clientX - stage.left, stage.width),
      y: percent(center.y + ev.clientY - event.clientY - stage.top, stage.height)
    });
  }, () => document.body.classList.remove("esh-dragging-portrait"));
}
