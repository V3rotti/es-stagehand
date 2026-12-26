import { exalted, readLinks, saveLinks, t } from "./constants.mjs";
import { currentSceneId, getView } from "./stage.mjs";

/** The alternate picture of a scene. In v1.2 this was a night view, stored as the id of another scene or "tint". */
export function alternatePicture(sceneId) {
  const { alternate, night } = readLinks(sceneId);
  if ( alternate !== undefined ) return alternate;
  return exalted()?.scenes.get(night)?.background ?? "";
}

export const isAlternateShown = sceneId => Boolean(readLinks(sceneId).showAlternate);

const isVideo = path => foundry.helpers.media.VideoHelper.hasVideoExtension(path);

/** Show the alternate picture over the usual one, so that the cast and its placement stay as they are. */
export function applyAlternate(view) {
  const background = view.querySelector(".es-pv-background");
  if ( !background ) return;
  const sceneId = currentSceneId(view);
  const picture = isAlternateShown(sceneId) ? alternatePicture(sceneId) : "";
  const existing = background.querySelector(":scope > .esh-alternate");
  if ( existing?.dataset.src === picture ) return;
  existing?.remove();
  if ( !picture ) return;
  const media = createMedia(picture);
  media.className = "esh-alternate";
  media.dataset.src = picture;
  const usual = background.querySelector(".es-pv-bg-media");
  if ( usual ) media.style.objectFit = getComputedStyle(usual).objectFit;
  background.append(media);
}

export function refreshAlternate() {
  const view = getView();
  if ( view ) applyAlternate(view);
}

export function toggleAlternate() {
  const sceneId = currentSceneId();
  if ( sceneId ) saveLinks(sceneId, { showAlternate: !isAlternateShown(sceneId) });
}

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

export function initAlternate() {
  if ( !game.user.isGM ) return;
  Hooks.on("renderApplicationV2", addPictureField);
}

/** Add the alternate picture below the background picture. It is saved together with the scene. */
function addPictureField(app) {
  const background = app.element?.querySelector(".es-scene-editor__panel--scene [name=background]");
  const section = background?.closest(".es-scene-editor__section");
  if ( !section || section.querySelector(".esh-alternate-field") ) return;
  const { sceneId } = app;

  const field = document.createElement("div");
  field.className = "es-scene-editor__field esh-alternate-field";
  const label = document.createElement("label");
  label.className = "es-scene-editor__label";
  label.innerHTML = '<i class="fa-solid fa-images" inert></i>';
  label.append(" ", t("Alternate.Picture"));
  field.append(label);
  section.append(field);
  const hint = document.createElement("span");
  hint.className = "es-scene-editor__hint";
  hint.textContent = t(sceneId ? "Alternate.Hint" : "Alternate.SaveFirst");
  if ( !sceneId ) return field.append(hint);

  const row = document.createElement("div");
  row.className = "esh-alternate-row";
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = t("Alternate.None");
  input.value = drafts.get(app) ?? alternatePicture(sceneId);
  const preview = document.createElement("div");
  preview.className = "esh-alternate-preview";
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
    createButton("fa-folder-open", "Alternate.Browse", () => new foundry.applications.apps.FilePicker.implementation({
      type: "imagevideo",
      current: input.value || background.value,
      callback: choose
    }).render({ force: true })),
    createButton("fa-xmark", "Alternate.Clear", () => choose(""))
  );
  field.append(row, preview, hint);
  show();

  if ( app.element.dataset.eshAlternate ) return;
  app.element.dataset.eshAlternate = "true";
  app.element.addEventListener("click", event => {
    if ( !event.target.closest("[data-action=save], [data-action=preview]") || !drafts.has(app) ) return;
    saveLinks(app.sceneId, { alternate: drafts.get(app) });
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
