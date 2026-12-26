import { ID, exalted, readLinks, saveLinks, setting, t } from "./constants.mjs";
import { currentSceneId, getView } from "./stage.mjs";

/** The night picture of a scene. Up to v1.2 the GM linked another scene or only darkened the picture. */
export function nightPicture(sceneId) {
  const { night } = readLinks(sceneId);
  if ( !night || (night === "tint") ) return "";
  return exalted()?.scenes.get(night)?.background ?? night;
}

const isVideo = path => foundry.helpers.media.VideoHelper.hasVideoExtension(path);

/** Show the night picture over the day picture, so that the cast and its placement stay as they are. */
export function applyNight(view) {
  const background = view.querySelector(".es-pv-background");
  if ( !background ) return;
  const picture = setting("night") ? nightPicture(currentSceneId(view)) : "";
  const existing = background.querySelector(":scope > .esh-night");
  if ( existing?.dataset.src === picture ) return;
  existing?.remove();
  if ( !picture ) return;
  const media = createMedia(picture);
  media.className = "esh-night";
  media.dataset.src = picture;
  const day = background.querySelector(".es-pv-bg-media");
  if ( day ) media.style.objectFit = getComputedStyle(day).objectFit;
  background.append(media);
}

export function refreshNight() {
  const view = getView();
  if ( view ) applyNight(view);
}

export const toggleNight = () => game.settings.set(ID, "night", !setting("night"));

function createMedia(path) {
  const media = document.createElement(isVideo(path) ? "video" : "img");
  if ( isVideo(path) ) Object.assign(media, { autoplay: true, loop: true, muted: true });
  media.src = path;
  return media;
}

/* ---------------------------------------- */
/*  Scene editor of Exalted Scenes          */
/* ---------------------------------------- */

/** Pictures that were chosen in an open editor and not saved yet. */
const drafts = new WeakMap();

export function initNight() {
  if ( !game.user.isGM ) return;
  Hooks.on("renderApplicationV2", addNightField);
}

/** Add the night picture below the background picture. It is saved together with the scene. */
function addNightField(app) {
  const background = app.element?.querySelector(".es-scene-editor__panel--scene [name=background]");
  const section = background?.closest(".es-scene-editor__section");
  if ( !section || section.querySelector(".esh-night-field") ) return;
  const { sceneId } = app;

  const field = document.createElement("div");
  field.className = "es-scene-editor__field esh-night-field";
  const label = document.createElement("label");
  label.className = "es-scene-editor__label";
  label.innerHTML = '<i class="fa-solid fa-moon" inert></i>';
  label.append(" ", t("Night.Picture"));
  field.append(label);
  section.append(field);
  const hint = document.createElement("span");
  hint.className = "es-scene-editor__hint";
  hint.textContent = t(sceneId ? "Night.Hint" : "Night.SaveFirst");
  if ( !sceneId ) return field.append(hint);

  const row = document.createElement("div");
  row.className = "esh-night-row";
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = t("Night.None");
  input.value = drafts.get(app) ?? nightPicture(sceneId);
  const preview = document.createElement("div");
  preview.className = "esh-night-preview";
  const show = () => preview.replaceChildren(...(input.value ? [createMedia(input.value)] : []));
  const choose = path => {
    input.value = path;
    drafts.set(app, path.trim());
    show();
  };
  // Exalted Scenes reads its own fields from these events.
  for ( const type of ["input", "change"] ) input.addEventListener(type, event => event.stopPropagation());
  input.addEventListener("change", () => choose(input.value));
  row.append(
    input,
    createButton("fa-folder-open", "Night.Browse", () => new foundry.applications.apps.FilePicker.implementation({
      type: "imagevideo",
      current: input.value || background.value,
      callback: choose
    }).render({ force: true })),
    createButton("fa-xmark", "Night.Clear", () => choose(""))
  );
  field.append(row, preview, hint);
  show();

  if ( app.element.dataset.eshNight ) return;
  app.element.dataset.eshNight = "true";
  app.element.addEventListener("click", event => {
    if ( !event.target.closest("[data-action=save], [data-action=preview]") || !drafts.has(app) ) return;
    saveLinks(app.sceneId, { night: drafts.get(app) });
    drafts.delete(app);
  }, { capture: true });
}

function createButton(icon, tooltip, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.tooltip = t(tooltip);
  button.setAttribute("aria-label", t(tooltip));
  button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
  button.addEventListener("click", action);
  return button;
}
