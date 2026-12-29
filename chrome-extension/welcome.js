const state = document.querySelector("#state");
const agree = document.querySelector("#agree");
const stop = document.querySelector("#stop");

async function render() {
  const { consent } = await chrome.storage.local.get("consent");
  state.textContent = consent ? "The extension is on." : "The extension is off until you agree.";
  agree.hidden = !!consent;
  stop.hidden = !consent;
}

agree.addEventListener("click", () => chrome.storage.local.set({ consent: true }));
stop.addEventListener("click", () => chrome.storage.local.remove("consent"));
chrome.storage.onChanged.addListener(render);
render();
