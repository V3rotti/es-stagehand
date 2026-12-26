import { ID, exalted, readLinks, saveLinks, setting, t } from "./constants.mjs";
import { currentSceneId } from "./stage.mjs";

const { DialogV2 } = foundry.applications.api;
const CARD_SECONDS = 25;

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
  const battle = document.createElement("select");
  battle.name = "battle";
  const maps = game.scenes.contents.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  for ( const { id, name } of [{ id: "", name: t("Links.BattleNone") }, ...maps] ) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = name;
    option.toggleAttribute("selected", id === (links.battle ?? ""));
    battle.append(option);
  }
  const text = document.createElement("textarea");
  text.name = "text";
  text.rows = 4;
  text.placeholder = t("Links.TextPlaceholder");
  text.textContent = links.text ?? "";

  const content = document.createElement("div");
  for ( const [key, field] of [["Battle", battle], ["Text", text]] ) {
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
        const { battle, text } = button.form.elements;
        return { battle: battle.value, text: text.value.trim() };
      }
    }
  });
  if ( result?.battle !== undefined ) await saveLinks(sceneId, result);
}
