import { ID, exalted, setting, stockpile, t } from "./constants.mjs";

/** Give every character on stage whose linked actor runs a Stockpile shop a button that opens it. */
export function decorateShops(view) {
  if ( !setting("shopButton") || !stockpile() ) return;
  for ( const element of view.querySelectorAll(".es-pv-character[data-id]") ) {
    if ( !element.dataset.eshShops ) {
      element.dataset.eshShops = "true";
      // A shop can be opened, closed or linked while the scene is live.
      element.addEventListener("pointerenter", () => updateButton(element));
    }
    updateButton(element);
  }
}

function findActor(element) {
  const { actorId } = exalted()?.characters.get(element.dataset.id) ?? {};
  return actorId ? game.actors.get(actorId) ?? null : null;
}

function hasShop(actor) {
  const shops = Array.from(stockpile().shopsForActor(actor) ?? []);
  return shops.some(shop => game.user.isGM || shop.open);
}

function updateButton(element) {
  const actor = findActor(element);
  const existing = element.querySelector(".esh-shop-button");
  if ( !actor || !hasShop(actor) ) return existing?.remove();
  if ( existing ) return;

  let actions = element.querySelector(":scope > .es-pv-portrait-actions");
  if ( !actions ) {
    actions = document.createElement("div");
    actions.className = "es-pv-portrait-actions";
    element.append(actions);
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "es-hero-control esh-shop-button";
  button.dataset.tooltip = t("Shop.Open");
  button.setAttribute("aria-label", t("Shop.Open"));
  button.innerHTML = '<i class="fas fa-store" inert></i>';
  // Exalted Scenes starts dragging or opens the poses on these events.
  for ( const type of ["pointerdown", "mousedown"] ) button.addEventListener(type, ev => ev.stopPropagation());
  button.addEventListener("click", async event => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await stockpile().openShopForActor(actor);
    } catch ( err ) {
      console.error(`${ID} | Could not open the shop`, err);
      ui.notifications.error(t("Shop.Failed"));
    }
  });
  actions.append(button);
}
