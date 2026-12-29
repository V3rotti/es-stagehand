import { setting, t } from "./constants.mjs";

/** The category in the left toolbar that collects the buttons of the Wand & Widgets modules. */
const CATEGORY = "esh-wands";
const AUTHOR = /^wand\s*(&|and)\s*widgets$/i;

/** Their buttons carry the id of their module. */
function isWandTool(name) {
  const module = game.modules.get(name);
  return !!module?.active && [...module.authors ?? []].some(author => AUTHOR.test(author.name));
}

export function initToolbar() {
  // This has to run after the other modules have added their buttons, so it registers after "ready".
  setTimeout(() => {
    Hooks.on("getSceneControlButtons", groupTools);
    rebuildToolbar();
  }, 0);
}

export function rebuildToolbar() {
  ui.controls?.render({ reset: true });
}

export function groupTools(controls) {
  if ( !setting("groupTools") ) return;
  const moved = [];
  for ( const control of Object.values(controls) ) {
    for ( const [name, tool] of Object.entries(control.tools ?? {}) ) {
      if ( !isWandTool(name) ) continue;
      delete control.tools[name];
      moved.push(tool);
    }
  }
  if ( !moved.length ) return;
  // A category needs one tool that can stay selected. This one does nothing, the canvas stays as it was.
  const rest = { name: "select", order: 0, title: t("Toolbar.Select"), icon: "fa-solid fa-arrow-pointer" };
  moved.sort((a, b) => a.order - b.order).forEach((tool, index) => tool.order = index + 1);
  controls[CATEGORY] = {
    name: CATEGORY,
    order: Object.keys(controls).length + 100,
    title: "Wand & Widgets",
    icon: "fa-solid fa-wand-magic-sparkles",
    visible: moved.some(tool => tool.visible !== false),
    activeTool: rest.name,
    tools: Object.fromEntries([rest, ...moved].map(tool => [tool.name, tool]))
  };
}
