chrome.runtime.onMessage.addListener(message => {
  if ( message?.type !== "voice" ) return;
  window.postMessage({ source: "es-stagehand-discord", users: message.users }, window.location.origin);
});

/*
 * Load the overlay of the last voice channel out of sight, so that it needs no tab. It talks to the
 * Discord app on this computer, which is why Chrome asks once for access to the local network.
 */
const isGame = /\/game\/?$/.test(location.pathname);
let frame = null;

function showOverlay(overlay) {
  if ( !isGame || !overlay || (frame?.src === overlay) ) return;
  frame?.remove();
  frame = document.createElement("iframe");
  frame.allow = "local-network-access; loopback-network";
  frame.src = overlay;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
  document.documentElement.append(frame);
}

async function update() {
  const { consent, overlay } = await chrome.storage.local.get(["consent", "overlay"]);
  if ( consent ) return showOverlay(overlay);
  frame?.remove();
  frame = null;
}

chrome.storage.onChanged.addListener(update);
update();
