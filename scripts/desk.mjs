import { ID, setting, t } from "./constants.mjs";

const DEFAULTS = { characters: 320, controls: 300 };
const LIMITS = { characters: 150, controls: 240, library: 320 };
const KEY_STEP = 16;

const observers = new WeakMap();

/** Make the columns of the Directing Desk resizable, and keep them so when the desk redraws itself. */
export function attachDesk(root) {
  ensure(root);
  if ( observers.has(root) ) return;
  const observer = new MutationObserver(() => ensure(root));
  observer.observe(root, { childList: true, subtree: true });
  observers.set(root, observer);
}

function ensure(root) {
  const workspace = root.querySelector(".ec-workspace");
  if ( !workspace || workspace.querySelector(":scope > .esh-divider") ) return;
  workspace.classList.add("esh-resizable");
  applyWidths(workspace, readWidths());
  workspace.append(createDivider(workspace, "characters"), createDivider(workspace, "controls"));
}

function readWidths() {
  return { ...DEFAULTS, ...setting("deskLayout") };
}

function applyWidths(workspace, { characters, controls }) {
  workspace.style.setProperty("--esh-characters", `${characters}px`);
  workspace.style.setProperty("--esh-controls", `${controls}px`);
}

/**
 * Keep every column usable: the moved column gives way before the scene library gets too small.
 * @param {object} widths     The wanted widths.
 * @param {string} column     The column being resized.
 * @param {number} available  The width of the whole workspace.
 */
export function clampWidths(widths, column, available) {
  const other = column === "characters" ? "controls" : "characters";
  const max = Math.max(LIMITS[column], available - LIMITS.library - widths[other]);
  return { ...widths, [column]: Math.round(Math.min(max, Math.max(LIMITS[column], widths[column]))) };
}

function createDivider(workspace, column) {
  const divider = workspace.ownerDocument.createElement("div");
  divider.className = `esh-divider esh-divider--${column}`;
  divider.tabIndex = 0;
  divider.setAttribute("role", "separator");
  divider.setAttribute("aria-orientation", "vertical");
  divider.setAttribute("aria-label", t("Desk.Divider"));
  divider.dataset.tooltip = t("Desk.Divider");

  const resize = (start, delta) => {
    const widths = clampWidths({ ...start, [column]: start[column] + delta }, column, workspace.clientWidth);
    applyWidths(workspace, widths);
    return widths;
  };
  const save = widths => game.settings.set(ID, "deskLayout", widths);

  divider.addEventListener("pointerdown", event => {
    if ( event.button !== 0 ) return;
    event.preventDefault();
    event.stopPropagation();
    // The desk can be shown zoomed, so pointer distances are converted to layout pixels.
    const zoom = (workspace.getBoundingClientRect().width / workspace.offsetWidth) || 1;
    const start = readWidths();
    const from = event.clientX;
    let widths = start;
    divider.setPointerCapture(event.pointerId);
    divider.classList.add("esh-divider--active");
    const move = ev => widths = resize(start, (from - ev.clientX) / zoom);
    const end = () => {
      divider.removeEventListener("pointermove", move);
      divider.removeEventListener("lostpointercapture", end);
      divider.classList.remove("esh-divider--active");
      if ( widths !== start ) save(widths);
    };
    divider.addEventListener("pointermove", move);
    divider.addEventListener("lostpointercapture", end);
  });

  divider.addEventListener("keydown", event => {
    const direction = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if ( !direction ) return;
    event.preventDefault();
    event.stopPropagation();
    save(resize(readWidths(), direction * KEY_STEP));
  });

  divider.addEventListener("dblclick", () => {
    const widths = { ...readWidths(), [column]: DEFAULTS[column] };
    applyWidths(workspace, widths);
    save(widths);
  });
  return divider;
}
