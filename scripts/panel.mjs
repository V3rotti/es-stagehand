import { ID, exalted, readLinks, setting, t } from "./constants.mjs";
import { openAtmosphere } from "./atmosphere.mjs";
import { endBattle, openLinksDialog, startBattle } from "./battle.mjs";
import { alternatePicture, isAlternateShown, toggleAlternate } from "./alternate.mjs";
import { addParty, missingParty } from "./cast.mjs";
import { openPartyDialog } from "./party.mjs";
import { changePoint, editPoint, isEditing, readPoints, setEditing } from "./points.mjs";
import { currentSceneId } from "./stage.mjs";

/** The id of the sidebar tab of Exalted Scenes, which is not part of its documented API. */
const TAB_ID = "exalted-scenes-sidebar-panel";

/** The open copies of the tab: the one in the sidebar and possibly a popped out one. */
const tabs = new Map();

/** Whether the scene list of the tab shows the prepared scenes instead of the folders. */
let showPrepared = false;

export function initPanel() {
  if ( !game.user.isGM ) return;
  Hooks.on("renderApplicationV2", attachPanel);
  Hooks.on(`${ID}.refreshPanel`, refreshPanel);
  Hooks.on("updateSetting", ({ key }) => key === "exalted-scenes.scenes" && refreshPanel());
  const apps = new Set([...foundry.applications.instances.values(), ...Object.values(ui)]);
  for ( const app of apps ) attachPanel(app);
  if ( !tabs.size ) console.warn(`${ID} | The Exalted Scenes sidebar tab is not there yet. Its tools appear once it opens.`);
}

function attachPanel(app) {
  if ( app?.id !== TAB_ID || !app.element ) return;
  if ( !tabs.has(app.element) ) {
    // Exalted Scenes can replace the content of its tab without a new render.
    const observer = new MutationObserver(refreshPanel);
    observer.observe(app.element, { childList: true, subtree: true });
    tabs.set(app.element, observer);
    app.element.addEventListener("input", refreshPanel);
    // Choosing a folder, or the root, leads back to the folders.
    app.element.addEventListener("click", event => {
      if ( !showPrepared || !event.target.closest("[data-action=navigate-scene-folder]") ) return;
      showPrepared = false;
      refreshPanel();
    }, true);
  }
  refreshPanel();
}

/** Draw the GM's tools at the end of the Exalted Scenes sidebar tab. */
export function refreshPanel() {
  for ( const [element, observer] of tabs ) {
    if ( !element.isConnected ) {
      observer.disconnect();
      tabs.delete(element);
      continue;
    }
    drawPrepared(element);
    let panel = element.querySelector(":scope > .esh-panel");
    if ( !panel ) {
      panel = element.ownerDocument.createElement("section");
      panel.className = "esh-panel";
      element.append(panel);
    }
    const state = readState();
    const key = JSON.stringify(state);
    if ( panel.dataset.state === key ) continue;
    panel.dataset.state = key;
    panel.replaceChildren(...draw(state));
  }
}

function readState() {
  const sceneId = currentSceneId();
  return {
    sceneId,
    name: sceneId ? exalted()?.scenes?.get(sceneId)?.name ?? "" : "",
    absent: setting("absent").length,
    missing: missingParty().length,
    hasAlternate: Boolean(alternatePicture(sceneId)),
    showAlternate: isAlternateShown(sceneId),
    inBattle: Boolean(setting("battle").active),
    hasBattle: Boolean(readLinks(sceneId).battle),
    editing: isEditing(),
    points: sceneId ? readPoints(sceneId) : []
  };
}

function draw({ sceneId, name, absent, missing, hasAlternate, showAlternate, inBattle, hasBattle, editing, points }) {
  const title = document.createElement("h3");
  title.textContent = t("Panel.Title");
  const party = createButton("Party", "fa-users", openPartyDialog, {
    label: absent ? t("Panel.PartyAbsent", { count: absent }) : t("Panel.Party"),
    active: absent > 0
  });
  if ( inBattle ) return [title, createButton("Back", "fa-reply", () => endBattle(), { active: true }), party];
  if ( !sceneId ) return [title, party, createHint("Panel.NoScene")];

  const scene = document.createElement("h4");
  scene.textContent = name || t("Panel.Scene");
  const tools = document.createElement("div");
  tools.className = "esh-panel-row";
  tools.append(
    createButton("Atmosphere", "fa-cloud-bolt", openAtmosphere),
    ...(hasAlternate ? [createButton("Alternate", "fa-images", toggleAlternate, { active: showAlternate })] : []),
    createButton("Battle", "fa-swords", startBattle, { active: hasBattle }),
    createButton("Links", "fa-gear", openLinksDialog)
  );
  const add = missing ? [createButton("AddParty", "fa-user-plus", addParty, { label: t("Panel.AddParty", { count: missing }) })] : [];
  const edit = createButton("Points", "fa-location-dot", () => setEditing(!isEditing()), {
    label: t(editing ? "Panel.PointsDone" : "Panel.Points"),
    active: editing
  });
  const list = document.createElement("ul");
  list.className = "esh-panel-points";
  list.append(...points.map(point => createPoint(sceneId, point)));
  return [title, party, ...add, scene, tools, edit, ...(editing ? [createHint("Panel.PointsHint")] : []), list];
}

function createButton(tool, icon, action, { label = t(`Panel.${tool}`), active = false } = {}) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.tool = tool;
  button.classList.toggle("active", active);
  button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
  button.append(" ", label);
  button.addEventListener("click", action);
  return button;
}

function createHint(key) {
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = t(key);
  return hint;
}

function createPoint(sceneId, point) {
  const row = document.createElement("li");
  row.classList.toggle("esh-revealed", point.revealed);
  const label = document.createElement("span");
  label.textContent = point.label;
  row.append(
    label,
    createIcon("reveal", point.revealed ? "fa-eye" : "fa-eye-slash", point.revealed ? "Points.Conceal" : "Points.Reveal",
      () => changePoint(sceneId, point.id, { revealed: !point.revealed })),
    createIcon("edit", "fa-pen", "Points.Edit", () => editPoint(sceneId, point))
  );
  return row;
}

function createIcon(name, icon, tooltip, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `esh-point-${name}`;
  button.dataset.tooltip = t(tooltip);
  button.setAttribute("aria-label", t(tooltip));
  button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
  button.addEventListener("click", action);
  return button;
}

/**
 * Add a "Prepared" button beside the folders of the scene list, which shows the scenes that are prepared in
 * the Directing Desk. Exalted Scenes redraws the list often, so this runs after each change of the tab.
 */
function drawPrepared(element) {
  const search = element.querySelector("input[data-search=scene]");
  const section = search?.closest("section");
  const nav = section?.querySelector(".es-gm-live-dock__folder-nav");
  if ( !nav ) return;
  const prepared = (exalted()?.scenes?.getAll() ?? []).filter(scene => scene.preparation);

  let toggle = nav.querySelector(".esh-prepared-toggle");
  if ( !toggle ) {
    toggle = element.ownerDocument.createElement("button");
    toggle.type = "button";
    toggle.className = "es-gm-live-dock__folder-crumb esh-prepared-toggle";
    toggle.addEventListener("click", () => {
      showPrepared = !showPrepared;
      refreshPanel();
    });
    nav.append(toggle);
  }
  const label = `${t("Prepared.Title")} (${prepared.length})`;
  if ( toggle.dataset.label !== label ) {
    toggle.dataset.label = label;
    toggle.innerHTML = '<i class="fa-solid fa-bookmark" inert></i>';
    toggle.append(" ", label);
  }
  toggle.classList.toggle("active", showPrepared);
  toggle.setAttribute("aria-pressed", String(showPrepared));
  section.classList.toggle("esh-show-prepared", showPrepared);

  let list = section.querySelector(":scope > .esh-prepared");
  if ( !showPrepared ) return list?.remove();
  if ( !list ) {
    list = element.ownerDocument.createElement("div");
    list.className = "es-gm-live-dock__scene-list esh-prepared";
    section.append(list);
  }
  const scenes = findPrepared(prepared, search.value);
  const key = JSON.stringify(scenes);
  if ( list.dataset.state === key ) return;
  list.dataset.state = key;
  list.replaceChildren(...(scenes.length ? scenes.map(createScene) : [createHint("Prepared.None")]));
}

/** The prepared scenes that match the search by name, tag or folder, sorted by name. */
function findPrepared(scenes, query) {
  const key = "exalted-scenes.folders";
  const stored = game.settings.settings.has(key) ? game.settings.get("exalted-scenes", "folders") : [];
  const folders = new Map(Object.values(stored ?? {}).map(folder => [folder.id, folder]));
  const path = id => {
    const names = [];
    for ( let folder = folders.get(id); folder && names.length < 10; folder = folders.get(folder.parent) ) {
      names.unshift(folder.name);
    }
    return names.join(" / ");
  };
  const wanted = query.trim().toLowerCase();
  return scenes
    .map(({ id, name, background, bgType, folder, tags, cast }) => ({
      id, name, background, video: bgType === "video", folder: path(folder), tags: tags ?? [], cast: cast?.length ?? 0
    }))
    .filter(({ name, folder, tags }) => [name, folder, ...tags].some(text => text.toLowerCase().includes(wanted)))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * A scene that looks like those of Exalted Scenes. Its buttons carry the actions of Exalted Scenes, so
 * previewing and playing work exactly like there.
 */
function createScene({ id, name, background, video, folder, cast }) {
  const element = (tag, className, ...children) => {
    const node = document.createElement(tag);
    node.className = className;
    node.append(...children);
    return node;
  };
  const media = document.createElement(video ? "video" : "img");
  media.src = background;
  if ( video ) Object.assign(media, { muted: true, preload: "metadata" });
  else Object.assign(media, { alt: "", loading: "lazy" });

  const action = (actionName, icon, tooltip, extra = "") => {
    const button = element("button", `es-gm-live-dock__mini-btn ${extra}`);
    button.type = "button";
    button.dataset.action = actionName;
    button.dataset.sceneId = id;
    button.dataset.tooltip = t(tooltip);
    button.setAttribute("aria-label", t(tooltip));
    button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
    return button;
  };

  const meta = [folder, t("Prepared.Cast", { count: cast })].filter(Boolean).map(text => element("span", "", text));
  return element("article", "es-gm-live-dock__scene",
    element("div", "es-gm-live-dock__scene-main",
      element("div", "es-gm-live-dock__scene-thumb", media),
      element("div", "es-gm-live-dock__scene-info",
        element("div", "es-gm-live-dock__scene-name", element("span", "", name)),
        element("div", "es-gm-live-dock__scene-meta", ...meta)),
      element("div", "es-gm-live-dock__scene-actions",
        action("preview-scene", "fa-eye", "Prepared.Preview"),
        action("broadcast-scene", "fa-tower-broadcast", "Prepared.Play", "es-gm-live-dock__mini-btn--primary"))));
}
