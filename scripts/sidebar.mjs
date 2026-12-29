import { PLAYER_VIEW, setting } from "./constants.mjs";
import { characterSelector, getView, writeRules } from "./stage.mjs";

/** How close characters may be pushed together, as a part of their width. */
const MIN_GAP = 0.6;
/** Only sprites, and everything in the free composition, are placed by --char-x. */
const PLACED = [
  ".es-pv-character--hero[data-id]",
  ".es-pv-cast[data-preset=freeform] .es-pv-character[data-id]"
].join(", ");

/** How far each character is moved to the left on this screen right now, in pixels. */
let pushes = new Map();

export function initSidebar(refresh) {
  const sidebar = document.getElementById("sidebar");
  if ( sidebar ) new ResizeObserver(refresh).observe(sidebar);
  window.addEventListener("resize", refresh);
  window.addEventListener("pointerdown", alignPointer, { capture: true });
}

/** Where the sidebar starts, in pixels from the left of the window. This differs on every screen. */
export function sidebarEdge() {
  if ( !setting("avoidSidebar") ) return Infinity;
  const box = document.getElementById("sidebar")?.getBoundingClientRect();
  return box?.width && (box.left > window.innerWidth / 2) ? box.left : Infinity;
}

/**
 * Keep the characters out from under the sidebar. This only changes what this screen shows: the scene keeps
 * their places, and they return there when the sidebar closes.
 */
export function applySidebar(view = getView()) {
  const cast = view?.querySelector(".es-pv-cast");
  const stage = cast?.getBoundingClientRect();
  // A covered stage has no size to measure.
  if ( !stage?.width ) return;
  const characters = [];
  for ( const element of cast.querySelectorAll(PLACED) ) {
    const x = parseFloat(element.style.getPropertyValue("--char-x"));
    const width = readWidth(element);
    if ( !Number.isFinite(x) || !width ) continue;
    // The place is calculated, because Exalted Scenes animates the way there.
    const shift = parseFloat(getComputedStyle(element).getPropertyValue("--esh-shift")) || 0;
    characters.push({ id: element.dataset.id, x: (stage.width * x / 100) + (window.innerWidth * shift / 100), width });
  }
  pushes = pushAside(characters, sidebarEdge() - stage.left);
  writeRules("sidebar", [...pushes].map(([id, push]) => `${characterSelector(id)} { --esh-push: ${push}px; ${TRANSLATE} }`));
}

/** Moves a character by both the gaps of absent characters and the sidebar. */
export const TRANSLATE = "translate: calc(var(--esh-shift, 0px) + var(--esh-push, 0px)) 0;";

function readWidth(element) {
  if ( setting("fitSprites") || !element.matches(".es-pv-character--hero") ) return element.offsetWidth;
  // Without fitted boxes only the picture has the size that is visible.
  return element.querySelector(".es-pv-hero-sprite")?.getBoundingClientRect().width || element.offsetWidth;
}

/**
 * @param {{id: string, x: number, width: number}[]} characters  Their centers and widths.
 * @param {number} edge                                          Where the free space ends.
 * @returns {Map<string, number>} The movement of each character that has to make room.
 */
export function pushAside(characters, edge) {
  const moved = new Map();
  let right = null;
  for ( const character of characters.toSorted((a, b) => b.x - a.x) ) {
    const { id, x, width } = character;
    let target = Math.min(x, edge - (width / 2));
    if ( right ) {
      const gap = Math.min(right.x - x, (right.width + width) / 2 * MIN_GAP);
      target = Math.min(target, right.target - gap);
    }
    // Rather overlap than leave the screen on the other side.
    target = Math.max(target, Math.min(x, width / 2));
    if ( target < x ) moved.set(id, Math.round(target - x));
    right = { x, width, target };
  }
  return moved;
}

/**
 * Exalted Scenes drags a character from its saved place, which is still under the sidebar. Starting the
 * drag that much further right makes the character follow the pointer at once.
 */
function alignPointer(event) {
  const character = event.target.closest?.(`${PLAYER_VIEW} .es-pv-character[data-id]`);
  const push = pushes.get(character?.dataset.id);
  if ( !push || event.target.closest("button") ) return;
  for ( const key of ["clientX", "pageX", "screenX", "x"] ) {
    Object.defineProperty(event, key, { value: event[key] - push });
  }
}
