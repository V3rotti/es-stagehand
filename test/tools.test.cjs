// Checks the session tools against the same kind of stand-in as stage.test.cjs.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const TYPES = { ".mjs": "text/javascript", ".css": "text/css" };
const svg = (color, w = 1600, h = 900) => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><rect width='100%25' height='100%25' fill='${color}'/></svg>`;

const html = `<!doctype html><link rel=stylesheet href=/styles/stagehand.css><style>
body{margin:0} #exalted-scenes-player-view,.es-player-view,.es-pv-background,.es-pv-cast{position:absolute;inset:0}
#exalted-scenes-player-view{height:900px}
.es-pv-bg-media{position:absolute;width:100%;height:100%;object-fit:cover} .es-pv-cast{z-index:10;pointer-events:none}
.es-pv-character--hero{position:absolute;left:var(--char-x);bottom:0;width:60px;height:100px;transform:translateX(-50%)}
</style><div id=exalted-scenes-player-view></div><section id=tab style="position:fixed;right:0;width:300px;height:100%;z-index:200;background:#222;color:#ddd;display:flex;flex-direction:column"><div style="flex:1">ES</div></section><script>
const store={}, hooks={}; window.calls=[]; window.answer=null;
class Field{constructor(o){this.initial=o?.initial??{}}}
class List{constructor(){this.initial=[]}}
window.CONFIG={statusEffects:["poisoned","dead","blinded"].map(id=>({id,img:"/"+id+".svg"}))};
window.Sequencer={Database:{entryExists:p=>p.startsWith("jb2a.icon"),getAllFileEntries:p=>["/"+p+".webm"]}};
window.foundry={helpers:{media:{VideoHelper:{hasVideoExtension:p=>/\.webm$/.test(p)}}},utils:{debounce:f=>f,randomID:()=>"p"+Math.random(),deepClone:o=>structuredClone(o)},data:{fields:{ArrayField:List,BooleanField:Field,ColorField:Field,NumberField:Field,ObjectField:Field,StringField:Field}},
 applications:{instances:new Map(),api:{ApplicationV2:class{},DialogV2:{prompt:async o=>(calls.push(o),answer),wait:async o=>(calls.push(o),answer)}}}};
const effects={a:[],b:[],c:[],d:[]};
const actors=Object.fromEntries("abcd".split("").map(id=>[id,{id,type:'character',hasPlayerOwner:true,statuses:new Set(),appliedEffects:effects[id],system:{attributes:{hp:{value:20,max:20}}}}]));
const chars="abcd".split("").map(id=>({id,name:"PC "+id,actorId:id}));
const scenes=[{id:'day',name:'Street'},{id:'nite',name:'Street at Night',background:"${svg("navy")}"}];
let live='day'; window.setLive=v=>live=v;
const api={characters:{get:i=>chars.find(c=>c.id===i),getAll:()=>chars},scenes:{get:i=>scenes.find(s=>s.id===i),getAll:()=>scenes,update:async(i,d)=>{calls.push(['update',i]);Object.assign(scenes.find(s=>s.id===i),d);return {success:true}},addCastMembers:async(i,ids)=>{const s=scenes.find(s=>s.id===i);s.cast=[...s.cast,...ids.map(id=>({id}))];Hooks.callAll('es-stagehand.refreshPanel');return {success:true}}},broadcast:{getActiveSceneId:()=>live}};
const maps=[{id:'land',name:'Landing'},{id:'map',name:'Road Battle'}]; let activeMap=maps[0];
maps.forEach(m=>m.activate=async()=>{activeMap=m}); maps.get=i=>maps.find(m=>m.id===i); maps.contents=[...maps]; Object.defineProperty(maps,'active',{get:()=>activeMap});
window.actors=actors; window.scenes=scenes; window.effects=effects;
const change={};
window.game={modules:{get:i=>i==='exalted-scenes'?{active:true,api}:null},user:{isGM:true,isActiveGM:true},users:[],scenes:maps,actors:{get:i=>actors[i]},i18n:{format:k=>k},socket:{on(){},emit(){}},
 settings:{settings:new Map(),register:(m,k,d)=>{store[k]??=d.type.initial===undefined?'':d.type.initial;change[k]=d.onChange},registerMenu(){},get:(m,k)=>store[k],set:async(m,k,v)=>{await null;store[k]=structuredClone(v);change[k]?.(store[k])}}};
window.ChatMessage={create:async d=>calls.push(d)}; const tab={id:"exalted-scenes-sidebar-panel",element:document.getElementById("tab")};
window.ui={es:tab,notifications:{warn(){},error(){}}}; window.store=store;
window.Hooks={once:(n,f)=>(hooks[n]??=[]).push(f),on:(n,f)=>(hooks[n]??=[]).push(f),callAll:(n,...a)=>hooks[n]?.forEach(f=>f(...a)),call:(n,...a)=>hooks[n]?.forEach(f=>f(...a))};
</script><script type=module>import '/scripts/main.mjs'; Hooks.call('init'); Hooks.call('ready'); window.ok=true</script>`;

(async () => {
  const server = http.createServer((req, res) => {
    if ( req.url === "/" ) return res.setHeader("content-type", "text/html").end(html);
    const file = path.join(root, req.url);
    if ( !fs.existsSync(file) ) return res.writeHead(404).end();
    res.setHeader("content-type", TYPES[path.extname(file)] ?? "text/plain").end(fs.readFileSync(file));
  }).listen(0);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  process.on("exit", () => errors.length && console.error(errors));
  page.on("pageerror", e => errors.push(e.stack));
  page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errors.push(m.text()));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction("window.ok").catch(() => assert.fail(`module did not start: ${errors}`));
  assert.equal(await page.locator("#tab .esh-panel button").count(), 1, "only the party without a scene");

  const draw = () => page.evaluate(bg => {
    const hero = (id, x) => `<div class="es-pv-character es-pv-character--hero" data-id="${id}" style="--char-x:${x}%"><div class=es-pv-hero-visual>${id}</div></div>`;
    document.querySelector("#exalted-scenes-player-view").innerHTML = `<div class=es-player-view><div class=es-pv-background><img class=es-pv-bg-media src="${bg}"></div><div class=es-pv-cast data-preset=top-center>${hero("a", 20)}${hero("b", 40)}${hero("c", 60)}${hero("d", 80)}</div></div>`;
  }, svg("tan", 1600, 1800));
  await draw();
  const tool = key => page.locator(`#tab .esh-panel [data-tool=${key}]`);
  await tool("Battle").waitFor();
  assert.equal(await page.locator("#tab .esh-panel button").count(), 5);
  await page.evaluate(() => document.querySelector("#tab").replaceChildren("ES again"));
  await tool("Battle").waitFor();
  const middle = async id => { const b = await page.locator(`[data-id=${id}]`).boundingBox(); return b && Math.round(b.x + b.width / 2); };

  // Prepared scenes: a button in the scene list of Exalted Scenes, which shows them instead of the folders.
  const dock = () => page.evaluate(() => {
    const tab = document.querySelector("#tab");
    tab.querySelector(":scope > section:not(.esh-panel)")?.remove();
    const section = document.createElement("section");
    section.innerHTML = "<input data-search=scene><div class=es-gm-live-dock__folder-nav><button data-action=navigate-scene-folder>Root</button></div><div class=es-gm-live-dock__folder-grid>folders</div><div class=es-gm-live-dock__scene-list>none</div>";
    tab.prepend(section);
  });
  await page.evaluate("Object.assign(scenes[0], { preparation: {}, cast: [] }); scenes[1].tags = ['dark']");
  await dock();
  const toggle = page.locator(".esh-prepared-toggle");
  assert.equal((await toggle.innerText()).trim(), "ES-STAGEHAND.Prepared.Title (1)");
  await toggle.click();
  assert.equal(await page.locator(".esh-prepared article").count(), 1);
  assert(!(await page.locator(".es-gm-live-dock__folder-grid").isVisible()));
  assert.equal(await page.locator(".esh-prepared [data-action=broadcast-scene]").getAttribute("data-scene-id"), "day");
  await dock();
  await page.locator(".esh-prepared article").waitFor();
  await page.locator("input[data-search=scene]").fill("nothing like that");
  await page.locator(".esh-prepared article").waitFor({ state: "detached" });
  await page.locator("input[data-search=scene]").fill("");
  await page.locator("[data-action=navigate-scene-folder]").click();
  assert.equal(await page.locator(".esh-prepared").count(), 0);
  assert(await page.locator(".es-gm-live-dock__folder-grid").isVisible());
  await page.evaluate("delete scenes[0].preparation; delete scenes[1].tags; document.querySelector('#tab > section:not(.esh-panel)').remove()");

  // Party: absent characters disappear and the rest close the gap.
  await page.evaluate("answer = ['b', 'c']");
  await tool("Party").click();
  await page.waitForFunction("store.partyShifts.day");
  assert.equal(await middle("b"), null);
  assert.deepEqual([await middle("a"), await middle("d")], [560, 1040]);
  assert.equal(await page.evaluate("JSON.stringify(store.absent)"), '["b","c"]');
  await draw();
  await page.waitForTimeout(100);
  assert.equal(await middle("a"), 560, "the gap stays closed after a redraw");
  await page.evaluate("game.settings.set('', 'absent', [])");
  await page.waitForFunction(() => document.querySelector("[data-id=b]").getBoundingClientRect().width > 0);
  assert.equal(await middle("a"), 320);

  // Adding the party: only while the scene is live, without absent characters, at the size of the others.
  const at = (x, layoutMode = "hero-half") => ({ x, y: 75, scale: 0.3, flipped: false, layer: 1, layoutMode });
  assert.equal(await tool("AddParty").count(), 0, "a stage without a known scene has no button");
  await page.evaluate(positions => {
    document.querySelector(".es-player-view").dataset.sceneId = "desk";
    scenes.push({ id: "desk", cast: [{ id: "a" }, { id: "npc" }], layoutSettings: { preset: "top-center", size: "xlarge", positions } });
    scenes.push({ id: "old", lastUsed: 5, cast: [], layoutSettings: { preset: "top-center", positions: { b: { ...positions.a, x: 24 }, c: { ...positions.a, x: 34 } } } });
    return game.settings.set("", "absent", ["d"]);
  }, { a: at(14), b: at(30, "freeform") });
  await tool("AddParty").click();
  await tool("AddParty").waitFor({ state: "detached" });
  const desk = await page.evaluate("scenes.find(s => s.id === 'desk')");
  assert.deepEqual(desk.cast.map(c => c.id), ["a", "npc", "b", "c"]);
  assert.deepEqual(desk.layoutSettings, { preset: "top-center", size: "xlarge", positions: { a: at(14), b: at(24), c: at(34) } });
  await page.evaluate("game.settings.set('', 'absent', [])");
  await tool("AddParty").waitFor();
  await page.evaluate("document.querySelector('.es-player-view').classList.add('es-player-view--preview'); Hooks.callAll('es-stagehand.refreshPanel')");
  assert.equal(await tool("AddParty").count(), 0, "a preview can't be changed");
  await page.evaluate("document.querySelector('.es-player-view').classList.remove('es-player-view--preview'); delete document.querySelector('.es-player-view').dataset.sceneId; scenes.length = 2; Hooks.callAll('es-stagehand.refreshPanel')");

  const place = (...args) => page.evaluate(async list => (await import("/scripts/cast.mjs")).placeNewcomers(...list), args);
  const scene = (cast, positions, lastUsed = 0) => ({ lastUsed, cast: cast.map(id => ({ id })), layoutSettings: { preset: "top-center", positions } });
  const party = ["a", "b", "c", "d"];
  const usual = scene([], { a: at(20), b: at(30), c: at(40), d: at(50) }, 9);
  const xs = places => Object.fromEntries(Object.entries(places).map(([id, { x }]) => [id, x]));
  assert.deepEqual(xs(await place(scene([], {}), party, party, [usual])), { a: 20, b: 30, c: 40, d: 50 }, "an empty scene gets the usual lineup");
  assert.deepEqual(xs(await place(scene([], {}), ["a", "d"], party, [usual])), { a: 27.5, d: 42.5 }, "without gaps for absent characters");
  assert.deepEqual(await place(scene(["a"], {}), ["b"], party, [usual]), {}, "Exalted Scenes keeps spreading a scene without saved places");
  assert.deepEqual(await place(scene([], {}), ["b"], party, []), {});
  assert.deepEqual(xs(await place(scene(["a", "c"], { a: at(20), c: at(30) }), ["b", "d"], party, [usual])), { b: 40, d: 50 }, "a taken spot is not used twice");
  assert.deepEqual(xs(await place(scene(["a", "c"], { a: at(10), c: at(90) }), ["b"], party, [])), { b: 50 }, "no room at the sides");

  // Points: placed relative to the picture (here cropped to its middle half), secret until revealed.
  await page.evaluate("answer = { label: 'Locked chest' }");
  await tool("Points").click();
  await page.mouse.click(800, 225);
  await page.waitForFunction("store.points.day?.length === 1");
  const point = await page.evaluate("store.points.day[0]");
  assert.deepEqual([point.x, point.y, point.revealed], [50, 37.5, false]);
  const marker = page.locator(".esh-point");
  await tool("Points").click();
  await page.waitForTimeout(100);
  assert.equal(await marker.count(), 0, "a secret point is not on the stage outside of editing");
  await page.locator(".esh-point-reveal").click();
  await page.waitForFunction("store.points.day[0].revealed");
  let box = await marker.boundingBox();
  assert.deepEqual([Math.round(box.x + 10), Math.round(box.y + 10)], [800, 225]);
  await tool("Points").click();
  await page.mouse.move(800, 225);
  await page.mouse.down();
  await page.mouse.move(400, 450, { steps: 3 });
  await page.mouse.up();
  await page.waitForFunction("store.points.day[0].x === 25");
  assert(await page.evaluate("store.points.day[0].revealed && store.points.day[0].y === 50"), "a drag moves the point and keeps it revealed");
  await tool("Points").click();
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.waitForTimeout(100);
  box = await marker.boundingBox();
  assert.equal(Math.round(box.x + 10), 300, "the point stays on the same spot of the picture");
  await page.setViewportSize({ width: 1600, height: 900 });

  // Conditions: symbols from JB2A, or the icon of the condition where there is none.
  const symbols = id => page.locator(`[data-id=${id}] > .esh-status > *`).evaluateAll(list => list.map(e => `${e.tagName} ${e.getAttribute("src")}`));
  assert.deepEqual(await symbols("a"), []);
  await page.evaluate("actors.a.system.attributes.hp.value = 5; actors.a.statuses.add('poisoned').add('blinded').add('thinking'); actors.d.statuses.add('dead'); effects.c.push({ name: 'Contamination Level 1' }); Hooks.call('updateActor')");
  assert.deepEqual(await symbols("a"), ["VIDEO /jb2a.icon.poison.dark_green.webm", "IMG /blinded.svg", "VIDEO /jb2a.icon.drop.red.webm"]);
  assert.deepEqual(await symbols("c"), ["VIDEO /jb2a.icon.poison.purple.webm"]);
  assert.deepEqual(await symbols("b"), []);
  assert.match(await page.locator("[data-id=d] .es-pv-hero-visual").evaluate(e => getComputedStyle(e).filter), /grayscale\(1\)/);

  // Alternate picture: the button only exists for a scene with one, which is chosen in the scene editor.
  assert.equal(await tool("Alternate").count(), 0);
  await page.evaluate(() => {
    const element = document.createElement("form");
    element.id = "editor";
    element.style.cssText = "position:fixed;top:0;left:0;z-index:300;background:#fff";
    element.innerHTML = "<div class=es-scene-editor__panel--scene><section class=es-scene-editor__section><input name=background></section></div><button type=button data-action=save>Save</button>";
    document.body.append(element);
    Hooks.call("renderApplicationV2", { sceneId: "day", element });
  });
  const night = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>`;
  await page.locator(".esh-alternate-field input").fill(night);
  await page.locator(".esh-alternate-field input").blur();
  assert.equal(await page.evaluate("store.sceneLinks.day"), undefined, "nothing is saved before the scene is");
  await page.locator("[data-action=save]").click();
  await page.waitForFunction("store.sceneLinks.day?.alternate");
  await page.evaluate("document.querySelector('#editor').remove()");
  await tool("Alternate").click();
  await page.waitForSelector(".esh-alternate");
  assert.equal(await page.locator(".esh-alternate").getAttribute("src"), night);
  await tool("Alternate").click();
  await page.waitForSelector(".esh-alternate", { state: "detached" });
  await page.evaluate("game.settings.set('', 'sceneLinks', { day: { night: 'nite', showAlternate: true } })");
  await page.waitForSelector(".esh-alternate");
  assert.equal(await tool("Alternate").count(), 1, "a linked scene from v1.2 still works");
  await page.evaluate("answer = { battle: 'map', text: 'The road is narrow.' }");
  await tool("Links").click();
  await page.waitForFunction("store.sceneLinks.day.battle === 'map' && store.sceneLinks.day.night === 'nite'");

  await page.evaluate("game.settings.set('', 'statusLooks', 'off')");
  assert.equal(await page.locator(".esh-status").count(), 0, "condition symbols can be turned off");

  // To battle and back. The covered stage has no size, and redraws there must not move the portraits.
  await page.evaluate(() => {
    const portrait = document.createElement("div");
    portrait.className = "es-pv-character";
    portrait.dataset.id = "npc";
    portrait.innerHTML = "<div class=es-pv-portrait style='width:100px;height:150px'></div>";
    document.querySelector(".es-pv-cast").append(portrait);
  });
  await page.evaluate("game.settings.set('', 'portraits', { day: { npc: { x: 60, y: 40, scale: 1 } } })");
  const npc = async () => { const b = await page.locator("[data-id=npc]").boundingBox(); return b && [b.x + b.width / 2, b.y + b.height / 2].map(Math.round); };
  await page.waitForTimeout(100);
  assert.deepEqual(await npc(), [960, 360]);
  await tool("Battle").click();
  await page.waitForSelector("#esh-battle-card");
  assert.match(await page.locator("#esh-battle-card").innerText(), /Road Battle\s+The road is narrow\./);
  assert(!(await page.locator("#exalted-scenes-player-view").isVisible()));
  assert.equal(await page.evaluate("game.scenes.active.id"), "map");
  await page.evaluate("document.querySelector('.es-pv-cast').append(document.createElement('i'))");
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.waitForTimeout(100);
  await tool("Back").click();
  await page.waitForFunction("game.scenes.active.id === 'land'");
  await page.waitForTimeout(100);
  assert.deepEqual(await npc(), [720, 360], "the portrait returns to its place, also on a resized stage");
  await page.setViewportSize({ width: 1600, height: 900 });
  assert(await page.locator("#exalted-scenes-player-view").isVisible());
  await tool("Battle").click();
  await page.waitForFunction("store.battle.active");
  await page.evaluate("setLive('nite'); Hooks.call('exalted-scenes.sceneBroadcast')");
  await page.waitForFunction("!store.battle.active");
  assert.equal(await page.evaluate("game.scenes.active.id"), "map", "a new scene does not change the map");

  assert.deepEqual(errors, []);
  if ( process.argv[2] ) await page.screenshot({ path: process.argv[2] });
  console.log("All tool checks passed");
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
