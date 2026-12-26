import { ID, exalted } from "./constants.mjs";
import { currentSceneId } from "./stage.mjs";

/**
 * Open the scene editor of Exalted Scenes on its Atmosphere tab. Saving there keeps the atmosphere with
 * the scene and applies it to the live scene. The editor is not part of the public API, so the
 * Directing Desk opens instead when it cannot be loaded.
 */
export async function openAtmosphere() {
  const sceneId = currentSceneId();
  if ( !sceneId ) return;
  try {
    // The address has to match the one Exalted Scenes loads from, or it would run a second time.
    const { src } = document.querySelector('script[src*="/exalted-scenes/scripts/main.js"]');
    const { SceneEditor } = await import(new URL("apps/SceneEditor.js", src));
    const editor = new SceneEditor(sceneId);
    await editor.render({ force: true });
    editor.element.querySelector('[data-action="tab-switch"][data-tab="atmosphere"]').click();
  } catch ( err ) {
    console.error(`${ID} | Could not open the scene editor of Exalted Scenes`, err);
    exalted()?.ui.openGMPanel();
  }
}
