import { ID } from "./constants.mjs";
import { loadPlacements } from "./portraits.mjs";
import { SpeakerConfig, refreshSpeaking } from "./speaking.mjs";

export function registerSettings() {
  const { BooleanField, ColorField, NumberField, ObjectField, StringField } = foundry.data.fields;
  const add = (key, data) => game.settings.register(ID, key, {
    name: `ES-STAGEHAND.Settings.${key}.Name`,
    hint: `ES-STAGEHAND.Settings.${key}.Hint`,
    config: true,
    ...data
  });

  add("fixToolbar", { scope: "client", type: new BooleanField({ initial: true }), onChange: applyStageClasses });
  add("fitSprites", { scope: "world", type: new BooleanField({ initial: true }), onChange: applyStageClasses });
  add("portraitSize", {
    scope: "world",
    type: new NumberField({ initial: 1.6, min: 0.5, max: 4, step: 0.1, nullable: false }),
    range: { min: 0.5, max: 4, step: 0.1 },
    onChange: applyStageClasses
  });
  add("shopButton", { scope: "world", type: new BooleanField({ initial: true }), requiresReload: true });
  add("speakingGlow", { scope: "world", type: new BooleanField({ initial: true }), onChange: applyStageClasses });
  add("speakingColor", {
    scope: "world",
    type: new ColorField({ initial: "#f4c95d", nullable: false }),
    onChange: applyStageClasses
  });
  add("speakingPose", {
    scope: "world",
    type: new StringField({ initial: "speaking", blank: true }),
    onChange: refreshSpeaking
  });

  add("speakers", { scope: "world", config: false, type: new ObjectField(), onChange: refreshSpeaking });
  add("portraits", { scope: "world", config: false, type: new ObjectField(), onChange: loadPlacements });
  add("deskLayout", { scope: "client", config: false, type: new ObjectField() });

  game.settings.registerMenu(ID, "speakerConfig", {
    name: "ES-STAGEHAND.Speakers.Title",
    label: "ES-STAGEHAND.Speakers.Open",
    hint: "ES-STAGEHAND.Speakers.Hint",
    icon: "fa-brands fa-discord",
    type: SpeakerConfig,
    restricted: true
  });
}

/** Mirror the visual settings onto the body, where the stylesheet reads them. */
export function applyStageClasses() {
  const { body } = document;
  body.classList.toggle("esh-fix-toolbar", game.settings.get(ID, "fixToolbar"));
  body.classList.toggle("esh-fit-sprites", game.settings.get(ID, "fitSprites"));
  body.classList.toggle("esh-speaking-glow", game.settings.get(ID, "speakingGlow"));
  body.style.setProperty("--esh-portrait-scale", game.settings.get(ID, "portraitSize"));
  body.style.setProperty("--esh-speaking-color", String(game.settings.get(ID, "speakingColor")));
}
