export const ID = "es-stagehand";
export const PLAYER_VIEW = "#exalted-scenes-player-view";
export const DESK_ID = "exalted-scenes-directing-desk";

/** The public API of Exalted Scenes, or null while it is not available. */
export const exalted = () => game.modules.get("exalted-scenes")?.api ?? null;

/** The public API of The Stockpile, or null when it is not active. */
export const stockpile = () => {
  const module = game.modules.get("the-stockpile");
  return module?.active ? module.api ?? null : null;
};

export const setting = key => game.settings.get(ID, key);
export const t = (key, data) => game.i18n.format(`ES-STAGEHAND.${key}`, data ?? {});
