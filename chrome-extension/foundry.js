chrome.runtime.onMessage.addListener(message => {
  if ( message?.type !== "voice" ) return;
  window.postMessage({ source: "es-stagehand-discord", users: message.users }, window.location.origin);
});
