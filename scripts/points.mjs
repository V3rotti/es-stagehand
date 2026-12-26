import { ID, setting, t } from "./constants.mjs";
import { currentSceneId, getView, pictureBox, trackDrag } from "./stage.mjs";

const { DialogV2 } = foundry.applications.api;

/** While this is on, the GM sees every point, moves them, and adds one with a click on the picture. */
let editing = false;

export const isEditing = () => editing;

export function setEditing(value) {
  editing = value;
  refreshPoints();
  Hooks.callAll(`${ID}.refreshPanel`);
}

export function refreshPoints() {
  const view = getView();
  if ( view ) decoratePoints(view);
}

export const readPoints = sceneId => setting("points")[sceneId] ?? [];

function savePoints(sceneId, points) {
  return game.settings.set(ID, "points", { ...setting("points"), [sceneId]: points });
}

export function changePoint(sceneId, id, data) {
  return savePoints(sceneId, readPoints(sceneId).map(point => point.id === id ? { ...point, ...data } : point));
}

/**
 * Draw the points of interest. Everybody sees the revealed ones, and the secret ones only show while the
 * GM edits them. The list in the sidebar has them all.
 * Points are saved as { id, label, x, y, revealed }, with x and y in percent of the scene picture.
 */
export function decoratePoints(view) {
  const stage = view.querySelector(".es-player-view");
  if ( !stage ) return;
  const sceneId = currentSceneId(view);
  const points = readPoints(sceneId).filter(point => editing || point.revealed);
  let layer = stage.querySelector(":scope > .esh-points");
  if ( !points.length && !editing ) return layer?.remove();
  if ( !layer ) {
    layer = document.createElement("div");
    layer.className = "esh-points";
    layer.addEventListener("click", event => placePoint(event, stage));
    for ( const type of ["pointerdown", "mousedown"] ) layer.addEventListener(type, ev => ev.stopPropagation());
    stage.append(layer);
  }
  layer.classList.toggle("esh-points--editing", editing);

  const state = JSON.stringify([sceneId, editing, points]);
  if ( layer.dataset.state !== state ) {
    layer.dataset.state = state;
    layer.replaceChildren(...points.map(point => createMarker(stage, sceneId, point)));
  }
  positionMarkers(stage, layer, points);
}

function positionMarkers(stage, layer, points) {
  const box = pictureBox(stage);
  for ( const [i, marker] of [...layer.children].entries() ) {
    marker.style.left = `${box.left + (box.width * points[i].x / 100)}px`;
    marker.style.top = `${box.top + (box.height * points[i].y / 100)}px`;
  }
  // The size of the picture is only known once it has loaded.
  const media = stage.querySelector("img.es-pv-bg-media");
  if ( media && !media.complete ) media.addEventListener("load", refreshPoints, { once: true });
}

function toPicture(stage, clientX, clientY) {
  const rect = stage.getBoundingClientRect();
  const box = pictureBox(stage);
  const percent = value => Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
  return {
    x: percent((clientX - rect.left - box.left) / box.width * 100),
    y: percent((clientY - rect.top - box.top) / box.height * 100)
  };
}

function createMarker(stage, sceneId, point) {
  const marker = document.createElement(editing ? "button" : "div");
  marker.className = "esh-point";
  marker.classList.toggle("esh-point--secret", !point.revealed);
  const label = document.createElement("span");
  label.className = "esh-point-label";
  label.textContent = point.label;
  marker.append(label);
  if ( !editing ) return marker;

  marker.type = "button";
  marker.dataset.tooltip = t(point.revealed ? "Points.Conceal" : "Points.Reveal");
  marker.addEventListener("pointerdown", event => {
    if ( event.button !== 0 ) return;
    trackDrag(event, ev => {
      const rect = stage.getBoundingClientRect();
      marker.style.left = `${ev.clientX - rect.left}px`;
      marker.style.top = `${ev.clientY - rect.top}px`;
    }, ev => {
      if ( ev ) changePoint(sceneId, point.id, toPicture(stage, ev.clientX, ev.clientY));
      else refreshPoints();
    });
  });
  marker.addEventListener("click", event => {
    event.stopPropagation();
    changePoint(sceneId, point.id, { revealed: !point.revealed });
  });
  marker.addEventListener("contextmenu", event => {
    event.preventDefault();
    event.stopPropagation();
    editPoint(sceneId, point);
  });
  return marker;
}

async function placePoint(event, stage) {
  if ( !editing ) return;
  event.stopPropagation();
  const sceneId = currentSceneId();
  const position = toPicture(stage, event.clientX, event.clientY);
  const result = await askLabel("");
  if ( !result?.label ) return;
  const point = { id: foundry.utils.randomID(), label: result.label, ...position, revealed: false };
  await savePoints(sceneId, [...readPoints(sceneId), point]);
}

export async function editPoint(sceneId, point) {
  const result = await askLabel(point.label, true);
  if ( result?.remove ) await savePoints(sceneId, readPoints(sceneId).filter(({ id }) => id !== point.id));
  else if ( result?.label ) await changePoint(sceneId, point.id, { label: result.label });
}

function askLabel(label, removable = false) {
  const input = document.createElement("input");
  input.type = "text";
  input.name = "label";
  input.setAttribute("value", label);
  input.placeholder = t("Points.Placeholder");
  input.autofocus = true;
  const buttons = [{
    action: "save",
    label: t("Save"),
    default: true,
    callback: (event, button) => ({ label: button.form.elements.label.value.trim() })
  }];
  if ( removable ) buttons.push({ action: "remove", label: t("Points.Remove"), callback: () => ({ remove: true }) });
  return DialogV2.wait({
    window: { title: t("Points.Title"), icon: "fa-solid fa-location-dot" },
    content: input.outerHTML,
    buttons,
    rejectClose: false
  });
}
