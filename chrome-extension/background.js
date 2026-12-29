const FOUNDRY_TABS = ["https://*.forge-vtt.com/*", "http://localhost/*"];
const OVERLAY = "https://streamkit.discord.com/overlay/voice/";

// Nothing is read until the person agrees on this page, so it opens right after installing.
chrome.runtime.onInstalled.addListener(async () => {
  const { consent } = await chrome.storage.local.get("consent");
  if ( !consent ) chrome.runtime.openOptionsPage();
});
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.runtime.onMessage.addListener((message, sender) => {
  if ( message?.type !== "voice" || !sender.tab || !sender.url?.startsWith(OVERLAY) ) return;
  const report = { type: "voice", users: message.users };
  // The hidden overlay sits inside a Foundry tab and only reports to that one.
  if ( sender.frameId !== 0 ) return void chrome.tabs.sendMessage(sender.tab.id, report, { frameId: 0 }).catch(() => {});
  // One in a tab of its own is the channel the person picked last, so Foundry loads that from now on.
  chrome.storage.local.set({ overlay: sender.url });
  forward(report);
});

async function forward(report) {
  const tabs = await chrome.tabs.query({ url: FOUNDRY_TABS });
  // Tabs that were open before the extension was installed have no listener yet.
  await Promise.allSettled(tabs.map(tab => chrome.tabs.sendMessage(tab.id, report, { frameId: 0 })));
}
