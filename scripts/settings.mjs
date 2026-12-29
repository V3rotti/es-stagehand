import { ID } from "./constants.mjs";
import { refreshPanel } from "./panel.mjs";
import { onBattleChange } from "./battle.mjs";
import { refreshAlternate } from "./alternate.mjs";
import { applyParty } from "./party.mjs";
import { refreshPoints } from "./points.mjs";
import { loadPlacements, refreshPortraits } from "./portraits.mjs";
import { applySidebar } from "./sidebar.mjs";
import { SpeakerConfig, refreshSpeaking } from "./speaking.mjs";
import { getView } from "./stage.mjs";
import { refreshStatus } from "./status.mjs";
import { rebuildToolbar } from "./toolbar.mjs";

export function registerSettings() {
  const { ArrayField, BooleanField, ColorField, NumberField, ObjectField, StringField } = foundry.data.fields;
  const add = (key, data) => game.settings.register(ID, key, {
    name: `ES-STAGEHAND.Settings.${key}.Name`,
    hint: `ES-STAGEHAND.Settings.${key}.Hint`,
    config: true,
    ...data
  });

  add("fixToolbar", { scope: "client", type: new BooleanField({ initial: true }), onChange: applyStageClasses });
  add("avoidSidebar", {
    scope: "client",
    type: new BooleanField({ initial: true }),
    onChange: () => {
      refreshPortraits();
      applySidebar();
    }
  });
  add("fitSprites", { scope: "world", type: new BooleanField({ initial: true }), onChange: applyStageClasses });
  add("portraitSize", {
    scope: "world",
    type: new NumberField({ initial: 2.4, min: 0.5, max: 4, step: 0.1, nullable: false }),
    range: { min: 0.5, max: 4, step: 0.1 },
    onChange: applyStageClasses
  });
  add("groupTools", { scope: "world", type: new BooleanField({ initial: true }), onChange: rebuildToolbar });
  add("shopButton", { scope: "world", type: new BooleanField({ initial: true }), requiresReload: true });
  add("statusLooks", {
    scope: "world",
    type: new StringField({
      initial: "party",
      choices: {
        off: "ES-STAGEHAND.Settings.statusLooks.Off",
        party: "ES-STAGEHAND.Settings.statusLooks.Party",
        all: "ES-STAGEHAND.Settings.statusLooks.All"
      }
    }),
    onChange: refreshStatus
  });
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
  // The panel shows the state of these, so it is redrawn with them.
  const addState = (key, type, refresh) => add(key, {
    scope: "world",
    config: false,
    type,
    onChange: value => {
      refresh(value);
      refreshPanel();
    }
  });
  const refreshParty = () => {
    const view = getView();
    if ( view ) applyParty(view);
  };
  addState("absent", new ArrayField(new StringField()), refreshParty);
  addState("partyShifts", new ObjectField(), refreshParty);
  addState("points", new ObjectField(), refreshPoints);
  addState("sceneLinks", new ObjectField(), refreshAlternate);
  addState("battle", new ObjectField(), onBattleChange);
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
