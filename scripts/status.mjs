import { setting } from "./constants.mjs";
import { actorOf, characterSelector, getView, isPartyActor, writeRules } from "./stage.mjs";

/**
 * The conditions that are shown, the most important first, with their animated symbol from JB2A. The
 * others, and all of them without JB2A, use the icon of the condition in Foundry.
 */
const SYMBOLS = new Map(Object.entries({
  dead: "jb2a.icon.skull.dark_red",
  unconscious: null,
  petrified: null,
  burning: "jb2a.flames.orange.03",
  frozen: "jb2a.icon.snowflake.blue",
  poisoned: "jb2a.icon.poison.dark_green",
  stunned: "jb2a.icon.stun.dark_teal",
  paralyzed: null,
  frightened: "jb2a.icon.fear.dark_orange",
  charmed: "jb2a.icon.heart.pink",
  madness: "jb2a.icon.horror.purple",
  cursed: "jb2a.icon.skull.purple",
  blinded: null,
  silenced: "jb2a.icon.mute.blue",
  deafened: null,
  restrained: null,
  grappled: null,
  incapacitated: null,
  sleeping: null,
  prone: null,
  diseased: null,
  exhaustion: null,
  bleeding: "jb2a.icon.drop.red",
  bloodied: "jb2a.icon.drop.red",
  contaminated: "jb2a.icon.poison.purple"
}));
const MAX_SYMBOLS = 3;

/** Only the looks that everybody reads the same way. */
const LOOKS = [
  ["dead", "grayscale(1) brightness(0.45)"],
  ["petrified", "grayscale(1) contrast(1.2)"],
  ["unconscious", "grayscale(0.8) brightness(0.6)"],
  ["invisible", "opacity(0.4)"]
];

export function initStatus() {
  const refresh = foundry.utils.debounce(refreshStatus, 100);
  const hooks = ["updateActor", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"];
  for ( const hook of hooks ) Hooks.on(hook, refresh);
  Hooks.on("sequencerReady", refresh);
}

export function refreshStatus() {
  const view = getView();
  if ( view ) applyStatus(view);
}

/** Show the conditions of the linked actors as symbols above the characters. */
export function applyStatus(view) {
  const mode = setting("statusLooks");
  const rules = [];
  for ( const element of view.querySelectorAll(".es-pv-character[data-id]") ) {
    const { id } = element.dataset;
    const actor = mode === "off" ? null : actorOf(id);
    const isShown = actor && ((mode === "all") || isPartyActor(actor));
    const statuses = isShown ? readStatuses(actor) : new Set();
    drawSymbols(element, symbolsFor(statuses));
    const look = LOOKS.find(([status]) => statuses.has(status))?.[1];
    // The sprite and the frame have filters of their own, so this goes on the elements beside them.
    if ( look ) rules.push(`${characterSelector(id)} :is(.es-pv-hero-visual, .es-pv-portrait > :is(img, video)) { filter: ${look}; }`);
  }
  writeRules("status", rules);
}

/** @returns {string[]} The files to show, each only once. */
function symbolsFor(statuses) {
  const files = [...SYMBOLS].filter(([status]) => statuses.has(status)).map(([status, path]) => symbolFile(status, path));
  return [...new Set(files.filter(Boolean))].slice(0, MAX_SYMBOLS);
}

function symbolFile(status, path) {
  const database = globalThis.Sequencer?.Database;
  if ( path && database?.entryExists(path) ) return database.getAllFileEntries(path)[0];
  return CONFIG.statusEffects.find(({ id }) => id === status)?.img;
}

function drawSymbols(element, files) {
  const existing = element.querySelector(":scope > .esh-status");
  const key = files.join("|");
  if ( (existing?.dataset.files ?? "") === key ) return;
  existing?.remove();
  if ( !files.length ) return;
  const row = document.createElement("div");
  row.className = "esh-status";
  row.dataset.files = key;
  for ( const file of files ) {
    const isVideo = foundry.helpers.media.VideoHelper.hasVideoExtension(file);
    const symbol = document.createElement(isVideo ? "video" : "img");
    if ( isVideo ) Object.assign(symbol, { autoplay: true, loop: true, muted: true, playsInline: true });
    symbol.src = file;
    row.append(symbol);
  }
  element.append(row);
}

function readStatuses(actor) {
  const statuses = new Set(actor.statuses);
  const hp = actor.system?.attributes?.hp;
  if ( hp?.max > 0 ) {
    if ( hp.value <= 0 ) statuses.add("unconscious");
    else if ( hp.value <= hp.max / 2 ) statuses.add("bloodied");
  }
  // Drakkenheim contamination is an ordinary effect or item and not a Foundry status.
  const effects = actor.appliedEffects ?? [];
  if ( effects.some(({ name }) => /contaminat/i.test(name ?? "")) ) statuses.add("contaminated");
  return statuses;
}
