// Runs the StreamKit reader against a stand-in for Discord's overlay markup.
const fs = require("fs"), path = require("path"), assert = require("assert");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<ul><li class="Voice_voiceState__a1 voice_state" data-userid="123456789012345678"><img class="Voice_avatar__b2 voice_avatar" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><div class="Voice_user__c voice_username"><span class="Voice_name__d">Tony</span></div></li></ul>
    <script>window.sent=[];window.chrome={runtime:{sendMessage:async m=>{sent.push(m)}},storage:{local:{get:async()=>({consent:true})},onChanged:{addListener(){}}}}</script>`);
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, "../chrome-extension/streamkit.js"), "utf8") });
  await page.evaluate(() => document.querySelector("img").classList.add("Voice_avatarSpeaking__e"));
  await page.waitForFunction("sent.length > 1");
  assert.deepEqual(await page.evaluate("sent.map(m => m.users[0])"), [false, true].map(speaking => ({ id: "123456789012345678", name: "Tony", speaking })));
  console.log("Extension checks passed");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
