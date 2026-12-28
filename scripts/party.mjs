import { ID, exalted, setting, t } from "./constants.mjs";
import { TRANSLATE } from "./sidebar.mjs";
import { actorOf, characterSelector, currentSceneId, isPartyActor, writeRules } from "./stage.mjs";

const { DialogV2 } = foundry.applications.api;

/** The shifts this client is saving right now. */
let pending = null;

/** Leave out the characters of absent players and close the gaps between the half-body sprites. */
export function applyParty(view) {
  const absent = new Set(setting("absent"));
  const rules = [...absent].map(id => `${characterSelector(id)} { display: none !important; }`);
  if ( absent.size ) {
    for ( const [id, shift] of Object.entries(readShifts(view, absent)) ) {
      rules.push(`${characterSelector(id)} { --esh-shift: ${shift}vw; ${TRANSLATE} }`);
    }
  }
  writeRules("party", rules);
}

/**
 * How far each sprite moves in this scene. The GM works it out once and shares it, so that a sprite
 * dragged later ends up in the same place for everybody.
 */
function readShifts(view, absent) {
  const cast = view.querySelector(".es-pv-cast");
  const sceneId = currentSceneId(view);
  if ( !cast || !sceneId || cast.dataset.preset === "freeform" ) return {};
  const party = [...cast.querySelectorAll(".es-pv-character--hero:not(.es-pv-character--hero-full)[data-id]")]
    .filter(element => isPartyActor(actorOf(element.dataset.id)))
    .map(element => ({ id: element.dataset.id, x: parseFloat(element.style.getPropertyValue("--char-x")) }))
    .filter(({ x }) => Number.isFinite(x));
  if ( !party.some(({ id }) => absent.has(id)) ) return {};

  const key = party.map(({ id }) => `${id}${absent.has(id) ? "-" : "+"}`).sort().join("");
  const saved = setting("partyShifts")[sceneId];
  if ( saved?.key === key ) return saved.shifts;
  if ( !game.user.isActiveGM ) return {};
  if ( pending?.key === key && pending.sceneId === sceneId ) return pending.shifts;
  const shifts = closeGaps(party, absent);
  pending = { sceneId, key, shifts };
  game.settings.set(ID, "partyShifts", { ...setting("partyShifts"), [sceneId]: { key, shifts } })
    .finally(() => pending = null);
  return shifts;
}

/**
 * Spread the present characters evenly around the middle of the whole group.
 * @returns {Record<string, number>} The movement of each present character, in percent of the stage.
 */
export function closeGaps(party, absent) {
  const xs = party.map(({ x }) => x);
  const [min, max] = [Math.min(...xs), Math.max(...xs)];
  const present = party.filter(({ id }) => !absent.has(id)).sort((a, b) => a.x - b.x);
  const usual = (max - min) / Math.max(1, party.length - 1);
  const gap = present.length > 1 ? Math.min((max - min) / (present.length - 1), usual * 1.5) : 0;
  const first = ((min + max) / 2) - (gap * (present.length - 1) / 2);
  return Object.fromEntries(present.map(({ id, x }, i) => [id, Math.round((first + (gap * i) - x) * 100) / 100]));
}

export async function openPartyDialog() {
  const absent = new Set(setting("absent"));
  const party = (exalted()?.characters.getAll() ?? [])
    .map(({ id, name }) => ({ id, name, actor: actorOf(id) }))
    .filter(({ actor }) => isPartyActor(actor));
  if ( !party.length ) return ui.notifications.warn(t("Party.Empty"));

  const content = document.createElement("div");
  for ( const { id, name } of party ) {
    const label = document.createElement("label");
    label.className = "esh-check";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.name = id;
    box.toggleAttribute("checked", !absent.has(id));
    label.append(box, ` ${name}`);
    content.append(label);
  }
  const online = document.createElement("button");
  online.type = "button";
  online.className = "esh-online";
  online.textContent = t("Party.Online");
  content.append(online);

  const result = await DialogV2.prompt({
    window: { title: t("Party.Title"), icon: "fa-solid fa-users" },
    content: content.innerHTML,
    rejectClose: false,
    render: (event, dialog) => {
      const root = dialog.element;
      root.querySelector(".esh-online").addEventListener("click", () => {
        const active = game.users.filter(user => user.active && !user.isGM);
        for ( const { id, actor } of party ) {
          root.querySelector(`[name="${CSS.escape(id)}"]`).checked = active.some(user => user.character?.id === actor.id);
        }
      });
    },
    ok: {
      label: t("Save"),
      callback: (event, button) => party.filter(({ id }) => !button.form.elements[id].checked).map(({ id }) => id)
    }
  });
  if ( Array.isArray(result) ) await game.settings.set(ID, "absent", result);
}
