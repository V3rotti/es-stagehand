import { ID, exalted, setting, t } from "./constants.mjs";
import { currentSceneId, getView } from "./stage.mjs";

const { DialogV2 } = foundry.applications.api;
const CARD_SECONDS = 25;

/** What the GM linked to a scene: { night: "" | "tint" | sceneId, battle: foundrySceneId, text }. */
export const readLinks = sceneId => setting("sceneLinks")[sceneId] ?? {};

function saveLinks(sceneId, data) {
  return game.settings.set(ID, "sceneLinks", {
    ...setting("sceneLinks"),
    [sceneId]: { ...readLinks(sceneId), ...data }
  });
}

/* ---------------------------------------- */
/*  Day and night                           */
/* ---------------------------------------- */

/** Show the night picture over the day picture, so that the cast and its placement stay as they are. */
export function applyNight(view) {
  const background = view.querySelector(".es-pv-background");
  if ( !background ) return;
  const { night } = setting("night") ? readLinks(currentSceneId(view)) : {};
  const scene = night && night !== "tint" ? exalted()?.scenes.get(night) : null;
  view.classList.toggle("esh-night-tint", night === "tint");

  const existing = background.querySelector(":scope > .esh-night");
  if ( !scene?.background ) return existing?.remove();
  if ( existing?.dataset.src === scene.background ) return;
  existing?.remove();
  const isVideo = scene.bgType === "video";
  const media = document.createElement(isVideo ? "video" : "img");
  media.className = "esh-night";
  media.dataset.src = scene.background;
  const day = background.querySelector(".es-pv-bg-media");
  if ( day ) media.style.objectFit = getComputedStyle(day).objectFit;
  if ( isVideo ) Object.assign(media, { autoplay: true, loop: true, muted: true });
  media.src = scene.background;
  background.append(media);
}

export async function toggleNight() {
  const sceneId = currentSceneId();
  const night = !setting("night");
  if ( night && sceneId && !readLinks(sceneId).night ) await saveLinks(sceneId, { night: "tint" });
  await game.settings.set(ID, "night", night);

  // With the Syrinscape Controller fork, a night picture brings its own linked mood.
  const linked = readLinks(sceneId).night;
  const scene = linked && linked !== "tint" ? exalted()?.scenes.get(night ? linked : sceneId) : null;
  const moodLinks = "syrinscape-control.exaltedSceneMoods";
  const link = scene && game.settings.settings.has(moodLinks)
    ? game.settings.get("syrinscape-control", "exaltedSceneMoods")[scene.id]
    : null;
  if ( link?.moods?.length ) {
    await globalThis.syrinscapeControl?.scenes?.playLinkedMoods?.(link.moods, { stopOthers: link.stopOthers ?? true });
  }
}

export function refreshNight() {
  const view = getView();
  if ( view ) applyNight(view);
}

/* ---------------------------------------- */
/*  To battle                               */
/* ---------------------------------------- */

/**
 * The scene stays live underneath and is only covered, so that it returns exactly as it was, with the
 * cast that the Directing Desk put together.
 */
export function applyBattle() {
  document.body.classList.toggle("esh-battle", Boolean(setting("battle").active));
}

export function onBattleChange(battle) {
  applyBattle();
  if ( battle.active && battle.text ) showCard(battle);
  else document.getElementById("esh-battle-card")?.remove();
}

export async function startBattle() {
  const sceneId = currentSceneId();
  const { battle, text } = readLinks(sceneId);
  const scene = game.scenes.get(battle);
  if ( !scene ) return openLinksDialog();
  const title = scene.navName || scene.name;
  const returnTo = game.scenes.active?.id ?? null;
  await scene.activate();
  await game.settings.set(ID, "battle", { active: true, sceneId, returnTo, title, text: text ?? "" });
  if ( text ) {
    const content = document.createElement("p");
    content.textContent = text;
    await ChatMessage.create({ content: content.outerHTML, speaker: { alias: title } });
  }
}

export async function endBattle({ restore = true } = {}) {
  const { active, returnTo } = setting("battle");
  if ( !active ) return;
  if ( restore ) await game.scenes.get(returnTo)?.activate();
  await game.settings.set(ID, "battle", {});
}

export function initBattle() {
  applyBattle();
  const { hooks } = exalted() ?? {};
  // Showing another scene or ending the broadcast also ends the battle view.
  Hooks.on(hooks?.SCENE_BROADCAST ?? "exalted-scenes.sceneBroadcast", () => {
    if ( !game.user.isActiveGM || !setting("battle").active ) return;
    const live = exalted()?.broadcast.getActiveSceneId();
    if ( live && live !== setting("battle").sceneId ) endBattle({ restore: false });
  });
  Hooks.on(hooks?.BROADCAST_STOP ?? "exalted-scenes.broadcastStop", () => {
    if ( game.user.isActiveGM ) endBattle({ restore: false });
  });
}

function showCard({ title, text }) {
  document.getElementById("esh-battle-card")?.remove();
  const card = document.createElement("div");
  card.id = "esh-battle-card";
  const heading = document.createElement("h2");
  heading.textContent = title;
  const body = document.createElement("p");
  body.textContent = text;
  card.append(heading, body);
  card.addEventListener("click", () => card.remove());
  document.body.append(card);
  setTimeout(() => card.remove(), CARD_SECONDS * 1000);
}

/* ---------------------------------------- */
/*  Linking                                 */
/* ---------------------------------------- */

export async function openLinksDialog() {
  const sceneId = currentSceneId();
  if ( !sceneId ) return;
  const links = readLinks(sceneId);
  const byName = (a, b) => a.name.localeCompare(b.name, game.i18n.lang);

  const select = (name, value, options) => {
    const node = document.createElement("select");
    node.name = name;
    for ( const [id, label] of options ) {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = label;
      option.toggleAttribute("selected", id === (value ?? ""));
      node.append(option);
    }
    return node;
  };
  // Pictures with "night" in the name are what the GM is most likely looking for.
  const others = (exalted()?.scenes.getAll() ?? []).filter(({ id }) => id !== sceneId).sort(byName);
  const isNight = ({ name }) => /night/i.test(name);
  const night = select("night", links.night, [
    ["", t("Links.NightNone")],
    ["tint", t("Links.NightTint")],
    ...[...others.filter(isNight), ...others.filter(scene => !isNight(scene))].map(({ id, name }) => [id, name])
  ]);
  const battle = select("battle", links.battle, [
    ["", t("Links.BattleNone")],
    ...game.scenes.contents.sort(byName).map(({ id, name }) => [id, name])
  ]);
  const text = document.createElement("textarea");
  text.name = "text";
  text.rows = 4;
  text.placeholder = t("Links.TextPlaceholder");
  text.textContent = links.text ?? "";

  const content = document.createElement("div");
  for ( const [key, field] of [["Night", night], ["Battle", battle], ["Text", text]] ) {
    const label = document.createElement("label");
    label.className = "esh-field";
    label.append(t(`Links.${key}`), field);
    content.append(label);
  }
  const result = await DialogV2.prompt({
    window: { title: t("Links.Title", { name: exalted()?.scenes.get(sceneId)?.name ?? "" }), icon: "fa-solid fa-link" },
    position: { width: 460 },
    content: content.innerHTML,
    rejectClose: false,
    ok: {
      label: t("Save"),
      callback: (event, button) => {
        const { night, battle, text } = button.form.elements;
        return { night: night.value, battle: battle.value, text: text.value.trim() };
      }
    }
  });
  if ( result?.night !== undefined ) await saveLinks(sceneId, result);
}
