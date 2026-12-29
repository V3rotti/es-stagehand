/*
 * Reads the StreamKit voice overlay. Each person is a list item with their Discord user ID. Some class
 * names end in a build hash, so only the stable part is matched.
 */
const HEARTBEAT_MS = 5000;
let last = "";
let consent = false;

function readUsers() {
  const users = new Map();
  for ( const row of document.querySelectorAll("[data-userid]") ) {
    const id = row.dataset.userid;
    const name = row.querySelector("[class*='name' i]")?.textContent.trim() || id;
    const speaking = [row, ...row.querySelectorAll("img")].some(element => /speaking/i.test(element.getAttribute("class") ?? ""));
    users.set(id, { id, name, speaking });
  }
  return [...users.values()];
}

function report(force = false) {
  if ( !consent ) return;
  const users = readUsers();
  const state = JSON.stringify(users);
  if ( !force && state === last ) return;
  last = state;
  chrome.runtime.sendMessage({ type: "voice", users }).catch(() => {});
}

new MutationObserver(() => report()).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["class", "data-userid"],
  childList: true,
  subtree: true
});
setInterval(() => report(true), HEARTBEAT_MS);

async function readConsent() {
  consent = !!(await chrome.storage.local.get("consent")).consent;
  report(true);
}
chrome.storage.onChanged.addListener(changes => { if ( changes.consent ) readConsent(); });
readConsent();
