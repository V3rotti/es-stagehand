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

export function initPanel() {
  if ( !game.user.isGM ) return;
  Hooks.on("renderApplicationV2", attachPanel);
  Hooks.on(`${ID}.refreshPanel`, refreshPanel);
  const apps = new Set([...foundry.applications.instances.values(), ...Object.values(ui)]);
  for ( const app of apps ) attachPanel(app);
  if ( !tabs.size ) console.warn(`${ID} | The Exalted Scenes sidebar tab is not there yet. Its tools appear once it opens.`);
}

function attachPanel(app) {
  if ( app?.id !== TAB_ID || !app.element ) return;
  if ( !tabs.has(app.element) ) {
    // Exalted Scenes can replace the content of its tab without a new render.
    const observer = new MutationObserver(refreshPanel);
    observer.observe(app.element, { childList: true });
    tabs.set(app.element, observer);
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
