const FOUNDRY_TABS = ["https://*.forge-vtt.com/*", "http://localhost/*"];

chrome.runtime.onMessage.addListener((message, sender) => {
  if ( message?.type !== "voice" || !sender.url?.startsWith("https://streamkit.discord.com/") ) return;
  forward(message);
});

async function forward(message) {
  const tabs = await chrome.tabs.query({ url: FOUNDRY_TABS });
  // Tabs that were open before the extension was installed have no listener yet.
  await Promise.allSettled(tabs.map(tab => chrome.tabs.sendMessage(tab.id, message)));
}
