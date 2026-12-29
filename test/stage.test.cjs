// Runs the module in Chromium against a small stand-in for Foundry, Exalted Scenes and The Stockpile.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const TYPES = { ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json" };
const px = color => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='760' height='764'><rect width='760' height='764' fill='${color}'/></svg>`;

const page_html = `<!doctype html><link rel=stylesheet href=/styles/stagehand.css><style>
body{margin:0} #exalted-scenes-player-view{position:fixed;inset:0}
.es-pv-character--hero{position:absolute;left:var(--char-x);bottom:0;transform:translateX(-50%)}
.es-pv-hero-visual{position:relative;display:flex;align-items:flex-end;justify-content:center}
.es-pv-hero-sprite{display:block;height:65vh;width:auto;transform:scale(var(--char-scale,1));transform-origin:center bottom}
.es-pv-cast{position:absolute;inset:0;display:flex;justify-content:center;align-items:flex-start} .es-pv-character{position:relative} .es-pv-portrait{width:80px;height:110px;background:gold}
.es-player-view{position:absolute;inset:0}
.es-hero-toolbar{position:absolute;width:383px;height:49px;transform:translateX(-50%)}
.es-pv-character--hero>.es-hero-toolbar:popover-open{position:fixed;top:auto;right:auto;left:anchor(center);bottom:calc(anchor(bottom) + 52px);margin:0}
.es-pv-portrait-actions{position:absolute;left:50%;inset-block-start:0;opacity:0;pointer-events:none}
#exalted-scenes-directing-desk{position:fixed;inset:0;container:es-directing-desk/inline-size;display:none}
.ec-workspace{display:grid;grid-template-columns:minmax(0,1fr) 196px 350px;height:600px}
</style><div id=exalted-scenes-directing-desk class="exalted-scenes es-directing-desk"><main class=ec-workspace><section></section><section class=ec-characters></section><aside></aside></main></div>
<div id=exalted-scenes-player-view><div class=es-player-view></div></div>
<script>
const store={}, hooks={}; window.calls=[];
class Field{constructor(o){this.initial=o?.initial??{}}}
window.foundry={utils:{debounce:f=>f,randomID:()=>"p1",deepClone:o=>structuredClone(o)},data:{fields:{ArrayField:class{constructor(){this.initial=[]}},BooleanField:Field,ColorField:Field,NumberField:Field,ObjectField:Field,StringField:Field}},applications:{instances:new Map(),api:{ApplicationV2:class{},DialogV2:{prompt:async o=>{calls.push(o);return dialogAnswer},wait:async o=>dialogAnswer}}}};
const chars={eren:{id:'eren',actorId:'A1',states:{}},mada:{id:'mada',actorId:'A2',heroStates:{'base-neutral':{img:"${px("red")}",label:'Neutral'},'base-speaking':{img:"${px("lime")}",label:'Speaking'},'base-furious':{img:"${px("blue")}",label:'Furious'}}}};
const ww={active:true,authors:new Set([{name:'Wand & Widgets'}])};
const mods={sessionflow:ww,'exalted-scenes':{active:true,api:{characters:{get:i=>chars[i],getAll:()=>Object.values(chars)},broadcast:{getActiveSceneId:()=>'scene1'}}},'the-stockpile':{active:true,api:{shopsForActor:a=>a.id==='A1'?[{id:'s',open:false}]:[],openShopForActor:async a=>calls.push(a.id)}}};
window.game={modules:{get:i=>mods[i]},user:{isGM:true,isActiveGM:true},actors:{get:id=>({id,testUserPermission:()=>false})},users:[{isGM:false,character:{id:'A2'},color:'#3366ff'}],i18n:{format:k=>k},socket:{on(){},emit:(c,d)=>calls.push(d)},
 settings:{settings:new Map(),register:(m,k,d)=>store[k]??=d.type.initial,registerMenu(){},get:(m,k)=>store[k],set:async(m,k,v)=>{store[k]=v}}};
window.ui={notifications:{error(){}}}; window.store=store;
window.Hooks={once:(n,f)=>(hooks[n]??=[]).push(f),on:(n,f)=>(hooks[n]??=[]).push(f),call:(n,...a)=>hooks[n]?.forEach(f=>f(...a))};
</script><script type=module>import '/scripts/main.mjs'; Hooks.call('init'); store.speakers={'111':'mada'}; Hooks.call('ready'); window.ok=true</script>`;

(async () => {
  const server = http.createServer((req, res) => {
    if ( req.url === "/" ) return res.setHeader("content-type", "text/html").end(page_html);
    const file = path.join(root, req.url);
    if ( !fs.existsSync(file) ) return res.writeHead(404).end();
    res.setHeader("content-type", TYPES[path.extname(file)] ?? "text/plain").end(fs.readFileSync(file));
  }).listen(0);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errors.push(m.text()));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction("window.ok", null, { timeout: 5000 }).catch(() => assert.fail(`module did not start: ${errors}`));

  // Characters appear after the module is ready, as they do when a scene goes live.
  await page.evaluate(src => {
    const hero = (id, x) => `<div class="es-pv-character es-pv-character--hero" data-id="${id}" style="--char-x:${x}%;--char-scale:.3"><div class=es-pv-hero-visual><img class=es-pv-hero-sprite src="${src}"></div><div class=es-hero-toolbar popover=manual>bar</div><div class=es-pv-portrait-actions></div></div>`;
    document.querySelector(".es-player-view").innerHTML = hero("eren", 30) + hero("mada", 60);
  }, px("red"));
  await page.waitForSelector(".esh-shop-button", { state: "attached" });
  const box = await page.locator("[data-id=mada]").boundingBox();
  assert(Math.abs(box.height - 900 * .65 * .3) < 2, `box fits the sprite: ${JSON.stringify(box)}`);

  await page.evaluate(() => {
    const element = document.querySelector("[data-id=mada]");
    element.querySelector(".es-hero-toolbar").showPopover({ source: element });
  });
  const bar = await page.locator("[data-id=mada] .es-hero-toolbar").boundingBox();
  assert(Math.abs(bar.x + bar.width / 2 - 960) < 12, `toolbar is at the character: ${JSON.stringify(bar)}`);

  assert.equal(await page.locator(".esh-shop-button").count(), 1);
  await page.locator("[data-id=eren]").hover();
  await page.locator(".esh-shop-button").click();
  assert.deepEqual(await page.evaluate("calls"), ["A1"]);

  // Portraits: bigger by default, movable, resizable and hideable. The redraw keeps the placement.
  const draw = () => page.evaluate(() => {
    document.querySelector(".es-pv-cast")?.remove();
    document.querySelector(".es-player-view").insertAdjacentHTML("beforeend", `<div class=es-pv-cast data-preset=top-center><div class=es-pv-character data-id=npc onclick="calls.push('emotion')"><div class=es-pv-portrait></div></div></div>`);
  });
  await draw();
  const npc = page.locator("[data-id=npc]");
  await npc.locator(".esh-portrait-tools").waitFor({ state: "attached" });
  let at = await npc.boundingBox();
  assert.equal(Math.round(at.width), 192);
  await page.mouse.move(at.x + 20, at.y + 20);
  await page.mouse.down();
  await page.mouse.move(at.x + 320, at.y + 220, { steps: 5 });
  await page.mouse.up();
  let moved = await npc.boundingBox();
  assert(Math.abs(moved.x - at.x - 300) < 2 && Math.abs(moved.y - at.y - 200) < 2, `portrait follows the pointer: ${JSON.stringify({ at, moved })}`);
  assert.deepEqual(await page.evaluate("calls"), ["A1"], "a drag is not a click");
  await npc.locator(".esh-portrait-larger").click();
  assert.equal(Math.round((await npc.boundingBox()).width), 221);
  await npc.hover({ position: { x: 20, y: 20 } });
  await page.mouse.wheel(0, 100);
  await page.waitForFunction("store.portraits.scene1?.npc?.scale === 2.6");
  await page.mouse.wheel(0, -100);
  await page.waitForFunction("store.portraits.scene1?.npc?.scale === 2.76");
  await npc.locator(".esh-portrait-visibility").click();
  await page.waitForFunction("store.portraits.scene1?.npc?.hidden === true");
  await draw();
  await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-id=npc] .es-pv-portrait")).opacity === "0.4");
  moved = await npc.boundingBox();
  assert.equal(Math.round(moved.width), 221);
  await npc.click({ position: { x: 20, y: 20 } });
  assert.deepEqual(await page.evaluate("calls"), ["A1", "emotion"], "a plain click still works");
  await npc.locator(".esh-portrait-reset").click();
  assert(Math.abs((await npc.boundingBox()).x - at.x) < 2, "reset puts it back in the row");
  await page.evaluate(() => { game.user.isGM = false; });
  await draw();
  await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-id=npc]")).display === "none");
  await page.evaluate(() => { game.user.isGM = true; document.querySelector(".es-pv-cast").remove(); });

  // The last change to a portrait is saved after a moment.
  await page.waitForTimeout(400);

  // Sidebar: covered characters move aside on this screen, and the saved places stay as they are.
  await page.evaluate(src => {
    document.body.insertAdjacentHTML("beforeend", "<div id=sidebar style='position:fixed;right:0;top:0;width:300px;height:100%;z-index:99'></div>");
    const hero = (id, x) => `<div class="es-pv-character es-pv-character--hero" data-id="${id}" style="position:absolute;--char-x:${x}%;--char-scale:.3"><div class=es-pv-hero-visual><img class=es-pv-hero-sprite src="${src}"></div><button>b</button></div>`;
    document.querySelector(".es-player-view").insertAdjacentHTML("beforeend", `<div class=es-pv-cast data-preset=top-center>${hero("s1", 30)}${hero("s2", 80)}${hero("s3", 90)}<div class=es-pv-character data-id=npc><div class=es-pv-portrait></div></div></div>`);
    store.portraits = { scene1: { npc: { x: 95, y: 50 } } };
  }, px("red"));
  await page.evaluate(async () => (await import("/scripts/portraits.mjs")).loadPlacements());
  const side = async id => { const b = await page.locator(`.es-pv-cast [data-id=${id}]`).boundingBox(); return { center: Math.round(b.x + b.width / 2), right: Math.round(b.x + b.width), width: b.width }; };
  await page.waitForFunction(() => document.querySelector("[data-id=s3]").getBoundingClientRect().right < 1301);
  const [s1, s2, s3] = [await side("s1"), await side("s2"), await side("s3")];
  assert.equal(s1.center, 480, "characters with enough room stay");
  assert(Math.abs(s3.right - 1300) <= 1, JSON.stringify(s3));
  assert(Math.abs(s3.center - s2.center - s2.width * 0.6) <= 2, "neighbors make room");
  assert((await side("npc")).right <= 1300, "placed portraits too");
  // Exalted Scenes adds the way of the pointer to the saved place.
  await page.evaluate(() => {
    const element = document.querySelector("[data-id=s3]");
    element.addEventListener("pointerdown", down => {
      const start = parseFloat(element.style.getPropertyValue("--char-x"));
      element.onpointermove = move => element.style.setProperty("--char-x", `${start + (move.clientX - down.clientX) / 16}%`);
      element.setPointerCapture(down.pointerId);
      element.onpointerup = () => element.onpointermove = null;
    });
  });
  await page.mouse.move(s3.center, 890);
  await page.mouse.down();
  await page.mouse.move(s3.center - 160, 890, { steps: 4 });
  await page.mouse.up();
  assert(Math.abs((await side("s3")).center - s3.center + 160) <= 1, "a moved character follows the pointer at once");
  await page.evaluate(() => { document.querySelector("[data-id=s3]").style.setProperty("--char-x", "90%"); document.querySelector("#sidebar").style.width = "40px"; });
  await page.waitForFunction(() => Math.abs(document.querySelector("[data-id=s3]").getBoundingClientRect().x + document.querySelector("[data-id=s3]").offsetWidth / 2 - 1440) < 2);
  assert.equal((await side("s2")).center, 1280, "everybody returns when the sidebar closes");
  await page.evaluate(() => { document.querySelector("#sidebar").style.width = "300px"; store.avoidSidebar = false; });
  await page.waitForTimeout(100);
  assert.equal((await side("s3")).center, 1440, "the setting turns it off");
  await page.evaluate(() => { document.querySelector(".es-pv-cast").remove(); document.querySelector("#sidebar").remove(); });

  const talk = speaking => page.evaluate(s => window.postMessage({ source: "es-stagehand-discord", users: [{ id: "111", name: "Tony", speaking: s }] }, location.origin), speaking);
  const src = () => page.locator("[data-id=mada] img").getAttribute("src");
  await talk(true);
  await page.waitForSelector("[data-id=mada].esh-speaking");
  assert((await src()).includes("lime"), "speaking pose is shown");
  await talk(false);
  await page.waitForSelector("[data-id=mada]:not(.esh-speaking)");
  assert((await src()).includes("red"), "neutral pose comes back");

  await page.evaluate(src => document.querySelector("[data-id=mada] img").src = src, px("blue"));
  await talk(true);
  await page.waitForSelector("[data-id=mada].esh-speaking");
  assert((await src()).includes("lime"), "speaking pose also replaces a chosen emotion");
  const glow = () => page.locator("[data-id=mada]").evaluate(e => e.style.getPropertyValue("--esh-speaking-color"));
  assert.equal(await glow(), "#3366ff", "the glow has the player's color");
  const writes = await page.evaluate(() => new Promise(resolve => {
    let count = 0;
    const observer = new MutationObserver(records => count += records.length);
    observer.observe(document.querySelector("[data-id=mada]"), { attributes: true, subtree: true });
    setTimeout(() => { observer.disconnect(); resolve(count); }, 300);
  }));
  assert.equal(writes, 0, "the highlight does not keep redrawing itself");
  await talk(false);
  await page.waitForSelector("[data-id=mada]:not(.esh-speaking)");
  assert((await src()).includes("blue"), "the chosen emotion comes back");
  assert.equal(await glow(), "");

  const toolbar = await page.evaluate(() => {
    const tool = (name, order) => ({ name, order, button: true });
    const controls = { tokens: { tools: { select: tool("select", 0), sessionflow: tool("sessionflow", 5), sizeSnap: tool("sizeSnap", 6) } } };
    Hooks.call("getSceneControlButtons", controls);
    const group = controls["esh-wands"];
    return { tokens: Object.keys(controls.tokens.tools), group: Object.keys(group.tools), active: group.activeTool, visible: group.visible };
  });
  assert.deepEqual(toolbar, { tokens: ["select", "sizeSnap"], group: ["select", "sessionflow"], active: "select", visible: true });

  await page.evaluate(() => {
    const element = document.querySelector("#exalted-scenes-directing-desk");
    element.style.display = "block";
    document.querySelector("#exalted-scenes-player-view").remove();
    Hooks.call("renderApplicationV2", { id: element.id, element }, element);
  });
  const width = async () => (await page.locator(".ec-characters").boundingBox()).width;
  assert.equal(await width(), 320);
  const handle = await page.locator(".esh-divider--characters").boundingBox();
  await page.mouse.move(handle.x + 6, 300);
  await page.mouse.down();
  await page.mouse.move(handle.x - 94, 300, { steps: 4 });
  await page.mouse.up();
  assert.equal(await width(), 420);
  await page.waitForFunction("store.deskLayout.characters === 420");
  await page.mouse.dblclick(handle.x - 94, 300);
  assert.equal(await width(), 320);

  assert.deepEqual(errors, []);
  console.log("All checks passed");
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
