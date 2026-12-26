import { ID, setting, t } from "./constants.mjs";
import { endBattle, openLinksDialog, readLinks, startBattle, toggleNight } from "./links.mjs";
import { openPartyDialog } from "./party.mjs";
import { isPlacing, setPlacing } from "./points.mjs";
import { currentSceneId, getView, trackDrag } from "./stage.mjs";

export function initBar() {
  if ( game.user.isGM ) Hooks.on(`${ID}.refreshBar`, refreshBar);
}

/** The GM's buttons for the scene on stage. During a battle only the way back is left. */
export function refreshBar() {
  if ( !game.user?.isGM ) return;
  const onStage = Boolean(getView()?.querySelector(".es-player-view"));
  const inBattle = Boolean(setting("battle").active);
  let bar = document.getElementById("esh-bar");
  if ( !onStage && !inBattle ) return bar?.remove();

  const buttons = inBattle ? [["Back", "fa-reply", () => endBattle()]] : [
    ["Party", "fa-users", openPartyDialog, setting("absent").length > 0],
    ["Points", "fa-location-dot", () => { setPlacing(!isPlacing()); refreshBar(); }, isPlacing()],
    ["Night", "fa-moon", toggleNight, setting("night")],
    ["Battle", "fa-swords", startBattle, Boolean(readLinks(currentSceneId()).battle)],
    ["Links", "fa-link", openLinksDialog]
  ];
  const state = JSON.stringify(buttons.map(([key, , , active]) => [key, Boolean(active)]));
  if ( bar?.dataset.state === state ) return;
  if ( !bar ) {
    bar = createBar();
    document.body.append(bar);
  }
  bar.dataset.state = state;
  bar.replaceChildren(...buttons.map(([key, icon, action, active]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "esh-bar-button";
    button.dataset.tool = key;
    button.classList.toggle("active", Boolean(active));
    button.dataset.tooltip = t(`Bar.${key}`);
    button.setAttribute("aria-label", t(`Bar.${key}`));
    button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
    button.addEventListener("click", action);
    return button;
  }));
}

function createBar() {
  const bar = document.createElement("div");
  bar.id = "esh-bar";
  const { x = 8, y = 35 } = setting("barPosition");
  place(bar, x, y);
  bar.addEventListener("pointerdown", event => {
    if ( event.button !== 0 ) return;
    const rect = bar.getBoundingClientRect();
    let position = null;
    trackDrag(event, ev => {
      position = {
        x: Math.min(97, Math.max(0, (rect.left + ev.clientX - event.clientX) / window.innerWidth * 100)),
        y: Math.min(90, Math.max(0, (rect.top + ev.clientY - event.clientY) / window.innerHeight * 100))
      };
      place(bar, position.x, position.y);
    }, () => game.settings.set(ID, "barPosition", position));
  });
  return bar;
}

function place(bar, x, y) {
  bar.style.left = `${x}vw`;
  bar.style.top = `${y}vh`;
}
