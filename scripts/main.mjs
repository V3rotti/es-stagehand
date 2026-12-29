import { DESK_ID, ID, PLAYER_VIEW } from "./constants.mjs";
import { applyStageClasses, registerSettings } from "./settings.mjs";
import { attachDesk } from "./desk.mjs";
import { initPanel, refreshPanel } from "./panel.mjs";
import { initBattle } from "./battle.mjs";
import { applyAlternate, initAlternate } from "./alternate.mjs";
import { applyParty } from "./party.mjs";
import { decoratePoints, refreshPoints } from "./points.mjs";
import { decoratePortraits, initPortraits } from "./portraits.mjs";
import { decorateShops } from "./shop.mjs";
import { applySidebar, initSidebar } from "./sidebar.mjs";
import { applySpeaking, initSpeaking } from "./speaking.mjs";
import { applyStatus, initStatus } from "./status.mjs";
import { initToolbar } from "./toolbar.mjs";

Hooks.once("init", registerSettings);

Hooks.once("ready", () => {
  // The toolbar does not depend on a live scene or on Exalted Scenes being active.
  initToolbar();
  if ( !game.modules.get("exalted-scenes")?.active ) return;
  applyStageClasses();
  initSpeaking();
  initPortraits();
  initStatus();
  initBattle();
  initAlternate();
  initPanel();
  window.addEventListener("resize", refreshPoints);
  watchStage();
  const desk = foundry.applications.instances.get(DESK_ID);
  if ( desk?.element ) attachDesk(desk.element);
});

Hooks.on("renderApplicationV2", (app, element) => {
  if ( app.id === DESK_ID ) attachDesk(app.element ?? element);
});

/**
 * Exalted Scenes redraws its stage often and without a hook for each change, so the characters are
 * decorated whenever nodes are added, at most once per frame.
 */
function watchStage() {
  let queued = false;
  const refresh = () => {
    queued = false;
    const view = document.querySelector(PLAYER_VIEW);
    if ( !view ) return refreshPanel();
    const steps = [
      decorateShops, applyParty, applySidebar, decoratePortraits, applyAlternate, decoratePoints, applyStatus, applySpeaking, refreshPanel
    ];
    for ( const run of steps ) {
      try {
        run(view);
      } catch ( err ) {
        console.error(`${ID} | Could not update the stage`, err);
      }
    }
  };
  const queue = () => {
    if ( queued ) return;
    queued = true;
    requestAnimationFrame(refresh);
  };

  const stage = new MutationObserver(queue);
  // Portraits and points are placed by the size of the stage, which it only has while it is visible.
  const size = new ResizeObserver(queue);
  // Dragging a sprite only changes its style. This runs before the next frame, so it never shows under the sidebar.
  const moves = new MutationObserver(() => applySidebar());
  initSidebar(queue);
  let watched = null;
  const watchView = () => {
    const view = document.querySelector(PLAYER_VIEW);
    if ( view === watched ) return;
    stage.disconnect();
    size.disconnect();
    moves.disconnect();
    watched?.removeEventListener("load", queue, true);
    watched = view;
    if ( !view ) return queue();
    stage.observe(view, { childList: true, subtree: true });
    size.observe(view);
    moves.observe(view, { attributes: true, attributeFilter: ["style"], subtree: true });
    // The width of a sprite is only known once its picture has loaded.
    view.addEventListener("load", queue, true);
    queue();
  };
  new MutationObserver(watchView).observe(document.body, { childList: true });
  watchView();
  queue();
}
