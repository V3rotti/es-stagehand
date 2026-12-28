import { ID, exalted, setting, t } from "./constants.mjs";
import { closeGaps } from "./party.mjs";
import { actorOf, getView, isPartyActor } from "./stage.mjs";

/** The usual distance between two half-body sprites when there is nothing to measure, in percent. */
const USUAL_GAP = 10;
const EDGE = { min: 6, max: 94 };

/**
 * The scene that is live right now. The Directing Desk plays a temporary copy, and only changes to that
 * copy reach the players. A preview can't be changed.
 */
function liveScene() {
  const stage = getView()?.querySelector(".es-player-view:not(.es-player-view--preview)");
  return stage ? exalted()?.scenes?.get(stage.dataset.sceneId) ?? null : null;
}

const readParty = () => (exalted()?.characters.getAll() ?? []).map(({ id }) => id).filter(id => isPartyActor(actorOf(id)));

/** The characters that are here tonight and not in the live scene yet. */
export function missingParty(scene = liveScene()) {
  if ( !scene ) return [];
  const present = new Set([...(scene.cast ?? []).map(({ id }) => id), ...setting("absent")]);
  return readParty().filter(id => !present.has(id));
}

/** Add everybody who is here tonight to the live scene. */
export async function addParty() {
  const scene = liveScene();
  const missing = missingParty(scene);
  if ( !missing.length ) return;
  const { scenes } = exalted();
  try {
    // The places come first, so that nobody shows up at full size for a moment.
    const places = placeNewcomers(scene, missing, readParty(), scenes.getAll());
    if ( Object.keys(places).length ) {
      const { layoutSettings } = scene;
      await scenes.update(scene.id, {
        layoutSettings: { ...layoutSettings, positions: { ...layoutSettings.positions, ...places } }
      });
    }
    const result = await scenes.addCastMembers(scene.id, missing);
    if ( result?.success === false ) throw new Error(result.error);
  } catch ( err ) {
    console.error(`${ID} | Could not add the characters to the scene`, err);
    ui.notifications.error(t("Cast.Failed"));
  }
}

/**
 * Find a place and size for new half-body sprites. Without one, Exalted Scenes shows them much larger
 * than sprites that the GM has scaled down. The characters already in the scene stay where they are.
 * @param {object} scene         The live scene.
 * @param {string[]} newcomers   The characters to add.
 * @param {string[]} party       All player characters.
 * @param {object[]} scenes      All saved scenes, to look up where the characters usually stand.
 * @returns {Record<string, object>} The new positions. Exalted Scenes places the characters left out.
 */
export function placeNewcomers(scene, newcomers, party, scenes) {
  const isNew = new Set(newcomers);
  const isParty = new Set(party);
  const positions = readPositions(scene, scene, isParty);
  const others = (scene.cast ?? []).map(({ id }) => id).filter(id => isParty.has(id) && !isNew.has(id));
  const standing = others.filter(id => positions[id]).map(id => positions[id]);
  if ( others.length && !standing.length ) return {};

  // The scene that knows the most of the new characters, and the latest one among equals.
  const count = known => newcomers.filter(id => known[id]).length;
  const usual = [scene, ...scenes.toSorted((a, b) => (b.lastUsed ?? 0) - (a.lastUsed ?? 0))]
    .map(other => readPositions(other, scene, isParty))
    .reduce((best, known) => count(known) > count(best) ? known : best, {});

  const places = {};
  if ( !others.length ) {
    const lineup = Object.entries(usual).map(([id, { x }]) => ({ id, x }));
    if ( !lineup.some(({ id }) => isNew.has(id)) ) return {};
    const shifts = closeGaps(lineup, new Set(lineup.map(({ id }) => id).filter(id => !isNew.has(id))));
    for ( const [id, shift] of Object.entries(shifts) ) {
      places[id] = { ...usual[id], x: round(usual[id].x + shift) };
      standing.push(places[id]);
    }
  }
  for ( const id of newcomers ) {
    if ( places[id] ) continue;
    const x = findSpot(standing.map(position => position.x), usual[id]?.x);
    const neighbor = standing.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
    places[id] = { ...neighbor, x, flipped: usual[id]?.flipped ?? false };
    standing.push(places[id]);
  }
  return places;
}

/** The party's positions in a scene, as far as they mean the same in the target scene. */
function readPositions(scene, target, isParty) {
  const { preset, positions } = scene.layoutSettings ?? {};
  const wanted = target.layoutSettings?.preset;
  if ( preset !== wanted ) return {};
  // A scene can still hold positions from a time when it used the free composition.
  return Object.fromEntries(Object.entries(positions ?? {}).filter(([id, position]) => isParty.has(id)
    && Number.isFinite(position?.x) && ((wanted === "freeform") || (position.layoutMode === "hero-half"))));
}

/** The usual spot if it is free, else beside the others, else the middle of the widest gap. */
function findSpot(xs, usual) {
  const sorted = xs.toSorted((a, b) => a - b);
  const [first, last] = [sorted[0], sorted.at(-1)];
  const gap = sorted.length > 1 ? Math.max(4, (last - first) / (sorted.length - 1)) : USUAL_GAP;
  const isFree = x => (x >= EDGE.min) && (x <= EDGE.max) && xs.every(other => Math.abs(other - x) >= gap * 0.6);
  const spot = [usual, last + gap, first - gap].find(x => Number.isFinite(x) && isFree(x));
  if ( spot !== undefined ) return round(spot);
  const edges = [EDGE.min, ...sorted, EDGE.max];
  const widest = edges.slice(1).map((x, i) => [x - edges[i], (x + edges[i]) / 2]).sort((a, b) => b[0] - a[0])[0];
  return round(widest[1]);
}

const round = value => Math.round(value * 100) / 100;
