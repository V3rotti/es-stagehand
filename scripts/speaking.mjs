import { ID, PLAYER_VIEW, exalted, setting, t } from "./constants.mjs";
import { actorOf, isPartyActor } from "./stage.mjs";

const SOCKET = `module.${ID}`;
const MESSAGE_SOURCE = "es-stagehand-discord";
/** Keep the highlight through the short gaps between words. */
const HOLD_MS = 400;
/**
 * Without news the highlight is cleared. The extension reports every 5 seconds, but Chrome slows a
 * tab in the background down to once a minute.
 */
const STALE_MS = 75_000;

/** Discord users seen in the voice channel: id => name. Only filled for the GM. */
const seen = new Map();
const releases = new Map();
let speaking = new Set();
let staleTimer = null;

export function initSpeaking() {
  game.socket.on(SOCKET, data => {
    if ( data?.type === "speaking" && Array.isArray(data.characters) ) show(data.characters);
  });
  if ( game.user.isGM ) window.addEventListener("message", onExtensionMessage);
}

function onExtensionMessage(event) {
  if ( event.source !== window || event.origin !== window.location.origin ) return;
  if ( event.data?.source !== MESSAGE_SOURCE || !Array.isArray(event.data.users) ) return;
  receiveVoice(event.data.users);
}

/** Handle one report of everybody in the voice channel: [{ id, name, speaking }]. */
export function receiveVoice(users) {
  clearTimeout(staleTimer);
  staleTimer = setTimeout(() => receiveVoice([]), STALE_MS);

  const speakers = setting("speakers");
  const talking = new Set();
  for ( const user of users ) {
    const id = String(user.id);
    seen.set(id, String(user.name ?? id));
    if ( user.speaking && speakers[id] ) talking.add(speakers[id]);
  }

  for ( const id of talking ) {
    clearTimeout(releases.get(id));
    releases.delete(id);
  }
  for ( const id of speaking ) {
    if ( talking.has(id) || releases.has(id) ) continue;
    releases.set(id, setTimeout(() => {
      releases.delete(id);
      publish([...speaking].filter(other => other !== id));
    }, HOLD_MS));
  }
  if ( [...talking].some(id => !speaking.has(id)) ) publish([...new Set([...speaking, ...talking])]);
}

function publish(characters) {
  game.socket.emit(SOCKET, { type: "speaking", characters });
  show(characters);
}

function show(characters) {
  speaking = new Set(characters);
  refreshSpeaking();
}

export function refreshSpeaking() {
  const view = document.querySelector(PLAYER_VIEW);
  if ( view ) applySpeaking(view);
}

export function applySpeaking(view) {
  for ( const element of view.querySelectorAll(".es-pv-character[data-id]") ) {
    const active = speaking.has(element.dataset.id);
    element.classList.toggle("esh-speaking", active);
    if ( active ) element.style.setProperty("--esh-speaking-color", playerColor(element.dataset.id));
    else element.style.removeProperty("--esh-speaking-color");
    swapPose(element, active);
  }
}

/** The color of the Foundry user who plays the character, or the color from the settings. */
function playerColor(characterId) {
  const actor = actorOf(characterId);
  // The assigned character counts first: a player can also own companions and other people's sheets.
  const player = actor && (game.users.find(user => !user.isGM && user.character?.id === actor.id)
    ?? game.users.find(user => !user.isGM && actor.testUserPermission(user, "OWNER")));
  return String(player?.color ?? setting("speakingColor"));
}

/** Show the speaking artwork on this client only, so that talking never writes to the world. */
function swapPose(element, active) {
  const image = element.querySelector("img.es-pv-hero-sprite, .es-pv-portrait img");
  if ( !image ) return;
  if ( image.dataset.eshRestingSrc ) {
    const swapped = image.src === image.dataset.eshSpeakingSrc;
    if ( active && swapped ) return;
    if ( swapped ) image.src = image.dataset.eshRestingSrc;
    delete image.dataset.eshRestingSrc;
    delete image.dataset.eshSpeakingSrc;
  }
  if ( !active ) return;

  const character = exalted()?.characters.get(element.dataset.id);
  const hero = image.classList.contains("es-pv-hero-sprite");
  const poses = readPoses(hero ? character?.heroStates : character?.states);
  const target = findSpeakingPose(poses, setting("speakingPose"));
  if ( !target ) return;

  // A chosen emotion comes back as soon as the character stops talking.
  image.dataset.eshRestingSrc = image.src;
  image.src = target.src;
  image.dataset.eshSpeakingSrc = image.src;
}

function readPoses(states) {
  return Object.entries(states ?? {}).flatMap(([key, value]) => {
    // Emotions are stored as plain paths, hero poses as objects with an image and a label.
    const path = typeof value === "string" ? value : value?.img;
    return path ? [{ key, label: value.label ?? key, src: new URL(path, document.baseURI).href }] : [];
  });
}

/** Match the label as well as pose ids with a group in front, such as "base-speaking". */
export function findSpeakingPose(poses, wanted) {
  const slug = text => text.trim().toLowerCase().replace(/\s+/g, "-");
  const name = slug(wanted ?? "");
  if ( !name ) return null;
  return poses.find(({ key, label }) => {
    const id = slug(key);
    return slug(label) === name || id === name || id.endsWith(`-${name}`);
  }) ?? null;
}

/** Links Discord users to Exalted Scenes characters. */
export class SpeakerConfig extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "es-stagehand-speakers",
    tag: "form",
    classes: ["standard-form"],
    window: { title: "ES-STAGEHAND.Speakers.Title", icon: "fa-brands fa-discord", contentClasses: ["standard-form"] },
    position: { width: 560 },
    form: { handler: SpeakerConfig.#save, closeOnSubmit: true }
  };

  async _renderHTML() {
    const speakers = setting("speakers");
    const users = new Map([...Object.keys(speakers).map(id => [id, seen.get(id) ?? id]), ...seen]);
    const characters = (exalted()?.characters.getAll() ?? [])
      .map(({ id, name }) => ({ id, name, isPlayed: isPartyActor(actorOf(id)) }))
      .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));

    const content = document.createElement("div");
    content.className = "esh-speakers";
    const intro = document.createElement("p");
    intro.className = "hint";
    intro.textContent = t(seen.size ? "Speakers.Connected" : "Speakers.Waiting");
    content.append(intro);
    for ( const [id, name] of users ) content.append(this.#row(characters, id, speakers[id], name));
    content.append(this.#row(characters));

    const footer = document.createElement("footer");
    footer.className = "form-footer";
    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = t("Speakers.Save");
    footer.append(save);
    content.append(footer);
    return content;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  #row(characters, id = "", characterId = "", name = "") {
    const row = document.createElement("div");
    row.className = "form-group esh-speaker";
    const label = document.createElement("label");
    label.textContent = name || t("Speakers.Add");
    const fields = document.createElement("div");
    fields.className = "form-fields";
    const user = document.createElement("input");
    user.type = "text";
    user.name = "user";
    user.value = id;
    user.placeholder = t("Speakers.UserId");
    const select = document.createElement("select");
    select.name = "character";
    select.append(new Option(t("Speakers.None"), ""));
    // A link to another character from an earlier version stays listed, so that saving does not drop it.
    for ( const character of characters.filter(c => c.isPlayed || c.id === characterId) ) {
      select.append(new Option(character.name, character.id, false, character.id === characterId));
    }
    fields.append(user, select);
    row.append(label, fields);
    return row;
  }

  static async #save() {
    const speakers = {};
    for ( const row of this.element.querySelectorAll(".esh-speaker") ) {
      const user = row.querySelector("[name=user]").value.trim();
      const character = row.querySelector("[name=character]").value;
      if ( user && character ) speakers[user] = character;
    }
    await game.settings.set(ID, "speakers", speakers);
  }
}
