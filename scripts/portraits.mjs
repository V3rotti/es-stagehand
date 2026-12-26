import { ID, PLAYER_VIEW, exalted, setting, t } from "./constants.mjs";

const PORTRAITS = ".es-pv-character[data-id]:not(.es-pv-character--hero)";
const DRAG_THRESHOLD = 5;
const SCALE = { min: 0.5, max: 6, step: 1.15 };
const SAVE_DELAY = 300;

/**
 * The placements of every scene: { [sceneId]: { [characterId]: { x, y, scale, hidden } } }.
 * x and y are the center of the portrait in percent of the stage.
 */
let placements = {};
let saveTimer = null;
let styles = null;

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
  const view = document.querySelector(PLAYER_VIEW);
  if ( view ) decoratePortraits(view);
}

export function decoratePortraits(view) {
  const elements = [...view.querySelectorAll(PORTRAITS)];
  if ( game.user.isGM ) elements.forEach(addTools);
  writeStyles(view, elements);
}

/** In free composition Exalted Scenes moves and scales the portraits itself. */
const isFreeform = element => element.closest(".es-pv-cast")?.dataset.preset === "freeform";

/**
 * The saved scene on stage. The Directing Desk shows temporary copies, whose ids change every time. The
 * API translates them for a live scene. For a preview, the desk knows which scene is selected.
 */
function currentSceneId(view) {
  const stage = view.querySelector(".es-player-view") ?? view;
  if ( stage.classList.contains("es-player-view--preview") ) {
    const key = "exalted-scenes.directingDeskState";
    const desk = game.settings.settings.has(key) ? game.settings.get("exalted-scenes", "directingDeskState") : null;
    return desk?.draft?.selection?.sceneId ?? stage.dataset.sceneId ?? "none";
  }
  return exalted()?.broadcast?.getActiveSceneId() ?? stage.dataset.sceneId ?? "none";
}

function change(view, characterId, data) {
  const scene = placements[currentSceneId(view)] ??= {};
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

/**
 * The placements are written to a stylesheet and not to the elements, because Exalted Scenes replaces
 * their style attribute when it redraws.
 */
function writeStyles(view, elements) {
  if ( !styles?.isConnected ) {
    styles = document.createElement("style");
    styles.id = `${ID}-portraits`;
    document.head.append(styles);
  }
  const scene = placements[currentSceneId(view)] ?? {};
  const rules = [];
  const placed = [];
  for ( const element of elements ) {
    const placement = scene[element.dataset.id];
    const selector = `${PLAYER_VIEW} .es-pv-character[data-id="${CSS.escape(element.dataset.id)}"]:not(.es-pv-character--hero)`;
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
  update(rules);

  // Taking a portrait out of the row can move the cast, so its position is measured after that.
  const stage = view.getBoundingClientRect();
  for ( const { element, selector, placement } of placed ) {
    const cast = element.closest(".es-pv-cast").getBoundingClientRect();
    const left = stage.left + (stage.width * placement.x / 100) - cast.left;
    const top = stage.top + (stage.height * placement.y / 100) - cast.top;
    rules.push(`${selector} { left: ${left.toFixed(1)}px; top: ${top.toFixed(1)}px; }`);
  }
  if ( placed.length ) update(rules);
}

function update(rules) {
  const text = rules.join("\n");
  if ( styles.textContent !== text ) styles.textContent = text;
}

function addTools(element) {
  if ( element.querySelector(":scope > .esh-portrait-tools") ) return;
  const view = element.closest(PLAYER_VIEW);
  const id = element.dataset.id;
  const placement = () => placements[currentSceneId(view)]?.[id] ?? {};
  const resize = factor => {
    const scale = (placement().scale ?? setting("portraitSize")) * factor;
    change(view, id, { scale: Math.round(Math.min(SCALE.max, Math.max(SCALE.min, scale)) * 100) / 100 });
  };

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
  element.addEventListener("dragstart", event => event.preventDefault());
  element.addEventListener("pointerdown", event => startDrag(event, view, element));
}

function startDrag(event, view, element) {
  if ( event.button !== 0 || event.target.closest("button") || isFreeform(element) ) return;
  const { clientX, clientY, pointerId } = event;
  const box = element.getBoundingClientRect();
  const center = { x: box.left + (box.width / 2), y: box.top + (box.height / 2) };
  let dragging = false;

  const move = ev => {
    if ( ev.pointerId !== pointerId ) return;
    const dx = ev.clientX - clientX;
    const dy = ev.clientY - clientY;
    if ( !dragging ) {
      if ( Math.hypot(dx, dy) < DRAG_THRESHOLD ) return;
      dragging = true;
      document.body.classList.add("esh-dragging-portrait");
    }
    const stage = view.getBoundingClientRect();
    const percent = (value, size) => Math.round(Math.min(98, Math.max(2, value / size * 100)) * 100) / 100;
    change(view, element.dataset.id, {
      x: percent(center.x + dx - stage.left, stage.width),
      y: percent(center.y + dy - stage.top, stage.height)
    });
  };
  const end = ev => {
    if ( ev.pointerId !== pointerId ) return;
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", end, true);
    window.removeEventListener("pointercancel", end, true);
    if ( !dragging ) return;
    document.body.classList.remove("esh-dragging-portrait");
    // The click that ends a drag must not open the emotions.
    const swallow = click => {
      click.preventDefault();
      click.stopPropagation();
    };
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
  };
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", end, true);
  window.addEventListener("pointercancel", end, true);
}
