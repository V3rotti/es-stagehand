/*
 * Reads the StreamKit voice overlay. Its class names end in a build hash, so only the stable part is
 * matched. The Discord user ID is taken from the avatar address: /avatars/<user id>/<picture>.
 */
const HEARTBEAT_MS = 5000;
let last = "";

function readUsers() {
  const users = new Map();
  for ( const avatar of document.querySelectorAll("img[src*='/avatars/']") ) {
    const id = avatar.src.match(/\/(?:avatars|users)\/(\d{15,21})\//)?.[1];
    if ( !id ) continue;
    const row = avatar.closest("li, [class*='voiceState' i], [class*='voice_state' i]") ?? avatar.parentElement;
    const name = row.querySelector("[class*='name' i]")?.textContent.trim() || id;
    const speaking = [avatar, row].some(element => /speaking/i.test(element.getAttribute("class") ?? ""));
    users.set(id, { id, name, speaking });
  }
  return [...users.values()];
}

function report(force = false) {
  const users = readUsers();
  const state = JSON.stringify(users);
  if ( !force && state === last ) return;
  last = state;
  chrome.runtime.sendMessage({ type: "voice", users }).catch(() => {});
}

new MutationObserver(() => report()).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["class", "src"],
  childList: true,
  subtree: true
});
setInterval(() => report(true), HEARTBEAT_MS);
report(true);
