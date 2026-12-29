// Loads the extension in Chromium with stand-ins for StreamKit, Foundry and the Discord app, and checks
// that the overlay keeps working inside the Foundry tab after its own tab is closed.
const http = require("http"), https = require("https"), crypto = require("crypto"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "esh-"));
const [key, cert] = ["key.pem", "cert.pem"].map(name => path.join(temp, name));
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "1", "-subj", "/CN=streamkit.discord.com"], { stdio: "ignore" });

const sockets = new Set();
const discord = http.createServer().on("upgrade", (request, socket) => {
  const accept = crypto.createHash("sha1").update(request.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  sockets.add(socket);
  socket.on("end", () => socket.end()).on("close", () => sockets.delete(socket)).on("error", () => {}).resume();
});
const say = text => sockets.forEach(socket => socket.write(Buffer.concat([Buffer.from([0x81, text.length]), Buffer.from(text)])));
const overlay = `<ul></ul><script>
  const socket = new WebSocket("ws://127.0.0.1:6463/");
  socket.onopen = () => document.querySelector("ul").innerHTML = '<li class=voice_state data-userid=123456789012345678><span class=voice_username>Tony</span></li>';
  socket.onmessage = ({ data }) => document.querySelector("li").classList.toggle("wrapper_speaking", data === "speaking");
</script>`;
const streamkit = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (request, response) => {
  response.setHeader("x-frame-options", "SAMEORIGIN");
  response.setHeader("content-type", "text/html").end(overlay);
});
const foundry = http.createServer((request, response) => response.setHeader("content-type", "text/html")
  .end("<script>window.last=null;addEventListener('message',e=>{if(e.data.source==='es-stagehand-discord')last=e.data.users[0]})</script>"));
const listen = (server, port) => new Promise((resolve, reject) => server.on("error", reject).listen(port, "127.0.0.1", () => resolve(server.address().port)));

(async () => {
  await listen(discord, 6463);
  const [streamkitPort, foundryPort] = [await listen(streamkit, 0), await listen(foundry, 0)];
  const extension = path.join(__dirname, "../chrome-extension");
  const context = await chromium.launchPersistentContext(path.join(temp, "profile"), {
    channel: "chromium",
    ignoreHTTPSErrors: true,
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      `--host-resolver-rules=MAP streamkit.discord.com:443 127.0.0.1:${streamkitPort}`,
      `--ip-address-space-overrides=127.0.0.1:${streamkitPort}=public`,
      "--ignore-certificate-errors",
      "--no-proxy-server"
    ]
  });
  const game = `http://localhost:${foundryPort}/game`;
  for ( const origin of ["https://streamkit.discord.com", game] ) await context.grantPermissions(["local-network-access"], { origin });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  const welcome = await context.newPage();
  await welcome.goto(`chrome-extension://${new URL(worker.url()).host}/welcome.html`);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(game);
  assert.equal(await page.locator("iframe").count(), 0, "nothing is loaded before a channel is known");

  const tab = await context.newPage();
  await tab.goto("https://streamkit.discord.com/overlay/voice/1/2?a=b");
  await page.waitForTimeout(1000);
  assert.equal(await page.locator("iframe").count(), 0, "nothing happens before the person agrees");
  await welcome.click("#agree");
  await page.waitForSelector("iframe", { state: "attached" });
  await tab.close();
  const speaks = async () => {
    await page.waitForFunction("last?.name === 'Tony' && !last.speaking");
    for ( let i = 0; (sockets.size !== 1) && (i < 40); i++ ) await page.waitForTimeout(50);
    assert.equal(sockets.size, 1, "only the hidden overlay is connected");
    say("speaking");
    await page.waitForFunction("last.speaking");
    say("quiet");
    await page.waitForFunction("!last.speaking");
  };
  await speaks();
  await page.reload();
  await speaks();
  await welcome.click("#stop");
  await page.waitForSelector("iframe", { state: "detached" });
  console.log("Overlay checks passed");
  await context.close();
  fs.rmSync(temp, { recursive: true });
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
