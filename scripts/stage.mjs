import { ID, PLAYER_VIEW, exalted } from "./constants.mjs";

const sheets = new Map();

export const getView = () => document.querySelector(PLAYER_VIEW);

/**
 * The saved scene on stage. The Directing Desk shows temporary copies, whose ids change every time. The
 * API translates them for a live scene. For a preview, the desk knows which scene is selected.
 */
export function currentSceneId(view = getView()) {
  const stage = view?.querySelector(".es-player-view");
  if ( !stage ) return null;
  if ( stage.classList.contains("es-player-view--preview") ) {
    const key = "exalted-scenes.directingDeskState";
    const desk = game.settings.settings.has(key) ? game.settings.get("exalted-scenes", "directingDeskState") : null;
    return desk?.draft?.selection?.sceneId ?? stage.dataset.sceneId ?? null;
  }
  return exalted()?.broadcast?.getActiveSceneId() ?? stage.dataset.sceneId ?? null;
}

export function characterSelector(id) {
  return `${PLAYER_VIEW} .es-pv-character[data-id="${CSS.escape(id)}"]`;
}

/** The Foundry actor linked to a character on stage. */
export function actorOf(characterId) {
  const { actorId } = exalted()?.characters.get(characterId) ?? {};
  return actorId ? game.actors.get(actorId) ?? null : null;
}

export const isPartyActor = actor => actor?.type === "character" && actor.hasPlayerOwner;

/**
 * Write rules for the characters on stage to a stylesheet of their own. Exalted Scenes replaces the
 * class and style attributes of its elements when it redraws, but it leaves these alone.
 */
export function writeRules(name, rules) {
  let sheet = sheets.get(name);
  if ( !sheet?.isConnected ) {
    sheet = document.createElement("style");
    sheet.id = `${ID}-${name}`;
    document.head.append(sheet);
    sheets.set(name, sheet);
  }
  const text = rules.join("\n");
  if ( sheet.textContent !== text ) sheet.textContent = text;
}

/**
 * The rectangle the scene picture covers, relative to the stage. A picture is cropped differently on
 * every screen, so points on it are stored relative to the picture.
 */
export function pictureBox(stage) {
  const { width, height } = stage.getBoundingClientRect();
  const media = stage.querySelector(".es-pv-bg-media");
  const naturalWidth = media?.naturalWidth || media?.videoWidth;
  const naturalHeight = media?.naturalHeight || media?.videoHeight;
  const fit = media ? getComputedStyle(media).objectFit : "fill";
  if ( !naturalWidth || !naturalHeight || !["cover", "contain"].includes(fit) ) return { left: 0, top: 0, width, height };
  const choose = fit === "cover" ? Math.max : Math.min;
  const scale = choose(width / naturalWidth, height / naturalHeight);
  const box = { width: naturalWidth * scale, height: naturalHeight * scale };
  return { ...box, left: (width - box.width) / 2, top: (height - box.height) / 2 };
}

/**
 * Follow the pointer from a pointerdown until it is released. Small movements still count as a click.
 * @param {PointerEvent} event                       The pointerdown event.
 * @param {(event: PointerEvent) => void} onMove     Runs for each movement of a drag.
 * @param {(event: PointerEvent|null) => void} onEnd Runs once after a drag, with null when it was cancelled.
 */
export function trackDrag(event, onMove, onEnd) {
  const { pointerId, clientX, clientY } = event;
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };
  let dragging = false;
  window.addEventListener("pointermove", ev => {
    if ( ev.pointerId !== pointerId ) return;
    if ( !dragging && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < 5 ) return;
    dragging = true;
    onMove(ev);
  }, options);
  const end = ev => {
    if ( ev.pointerId !== pointerId ) return;
    controller.abort();
    if ( !dragging ) return;
    onEnd(ev.type === "pointerup" ? ev : null);
    // The click that ends a drag must not trigger anything.
    const swallow = click => {
      click.preventDefault();
      click.stopPropagation();
    };
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
  };
  window.addEventListener("pointerup", end, options);
  window.addEventListener("pointercancel", end, options);
  // The browser would otherwise start dragging a selected picture and cancel the pointer.
  window.addEventListener("dragstart", ev => ev.preventDefault(), options);
}
