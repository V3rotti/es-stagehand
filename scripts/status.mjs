import { setting } from "./constants.mjs";
import { actorOf, characterSelector, getView, isPartyActor, writeRules } from "./stage.mjs";

/** These hide every other look. */
const STRONG = [
  ["dead", "grayscale(1) brightness(0.45)"],
  ["petrified", "grayscale(1) contrast(1.2)"],
  ["unconscious", "grayscale(0.8) brightness(0.6)"]
];

/** The first two that apply are combined, so that a character never turns into a mess of colors. */
const LIGHT = [
  ["burning", "sepia(0.4) saturate(1.9) hue-rotate(-15deg)"],
  ["poisoned", "sepia(0.25) saturate(1.2) hue-rotate(35deg)"],
  ["contaminated", "drop-shadow(0 0 10px #a35cff) saturate(1.15)"],
  ["charmed", "sepia(0.3) saturate(1.5) hue-rotate(280deg)"],
  ["frightened", "saturate(0.4) brightness(1.1)"],
  ["blinded", "brightness(0.55)"],
  ["paralyzed", "saturate(0.6) brightness(0.8)"],
  ["stunned", "saturate(0.6) brightness(0.8)"],
  ["restrained", "saturate(0.6) brightness(0.8)"],
  ["bloodied", "sepia(0.35) saturate(1.7) hue-rotate(-30deg)"]
];

export function initStatus() {
  const refresh = foundry.utils.debounce(refreshStatus, 100);
  const hooks = ["updateActor", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"];
  for ( const hook of hooks ) Hooks.on(hook, refresh);
}

export function refreshStatus() {
  const view = getView();
  if ( view ) applyStatus(view);
}

/** Give characters a light filter that shows the condition of their linked actor. */
export function applyStatus(view) {
  const mode = setting("statusLooks");
  const rules = [];
  if ( mode !== "off" ) {
    for ( const { dataset: { id } } of view.querySelectorAll(".es-pv-character[data-id]") ) {
      const actor = actorOf(id);
      if ( !actor || ((mode === "party") && !isPartyActor(actor)) ) continue;
      const filter = lookFor(readStatuses(actor));
      // The sprite and the frame have filters of their own, so this goes on the elements beside them.
      if ( filter ) rules.push(`${characterSelector(id)} :is(.es-pv-hero-visual, .es-pv-portrait > :is(img, video)) { filter: ${filter}; }`);
    }
  }
  writeRules("status", rules);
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

export function lookFor(statuses) {
  const strong = STRONG.find(([status]) => statuses.has(status));
  const filters = strong
    ? [strong[1]]
    : LIGHT.filter(([status]) => statuses.has(status)).slice(0, 2).map(([, filter]) => filter);
  if ( statuses.has("invisible") ) filters.push("opacity(0.4)");
  return filters.join(" ");
}
