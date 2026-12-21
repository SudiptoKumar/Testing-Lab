// Launch the compiled site on loopback with a new, isolated database. No live GitHub calls.
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { startWorld, RUN } from "./world.ts";
import { contexts, seal } from "../../lib/auth/crypto-core.ts";
import { PROVIDER_RETRY, TIMEOUT_STOPPING, TIMEOUT_UNCONFIRMED, TIMEOUT_STOPPED } from "../../lib/phone/start-policy.ts";

const directory = process.env.ATL_EVIDENCE || ".verify/screens";
mkdirSync(".verify",{recursive:true});
mkdirSync(directory,{recursive:true});
const read = page => JSON.parse(readFileSync("app/(marketing)/"+page+"/commands.json","utf8"));
const own = read("own-pc"), phone = read("real-phone");
const world = await startWorld({ name:"setup-preview", skipBuild:true, fileOnly:true, log:entry=>{
  if (entry.line && /error|failed/i.test(entry.line)) console.warn(entry.line);
}});
let browser;
const errors = [];
try {
  const db = world.database;
  await db.execute("INSERT INTO billing_settings(user_id,plan_name) VALUES(1,'free')");
  await db.execute({sql:"UPDATE users SET token_cipher=?,token_expires_at='9999-01-01T00:00:00.000Z' WHERE id=1",args:[seal("verify-fake-token",world.key,contexts.githubAccess(9000001))]});
  await db.execute("INSERT INTO user_syncs (user_id,next_at) VALUES (1,9000000000000000)");
  await db.execute("UPDATE phones SET state='booting',android_state='idle' WHERE id='phone-a001'");
  browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  console.log("Chromium",browser.version(),"on Linux. Local seeded SQLite and synthetic cloud states.");
  for (const [src, expected] of [...Object.values(own).map(x => [x.path,x.sha]),[new URL(phone.source).pathname,phone.sum]]) {
    const r = await fetch(world.base+src);
    assert.equal(r.status,200,src);
    assert.equal(createHash("sha256").update(Buffer.from(await r.arrayBuffer())).digest("hex"),expected,src);
    console.log("PASS local serving and hash",src);
  }
  for (const [width,height] of [[1440,960],[393,852]]) {
    const context = await browser.newContext({viewport:{width,height},permissions:["clipboard-read","clipboard-write"],reducedMotion:"reduce",colorScheme:"light"});
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror",err => errors.push(err.message));
    await context.route("**/*",route=>new URL(route.request().url()).origin === world.base ? route.continue() : route.abort());
    async function visit(path) {
      const res=await page.goto(world.base+path,{waitUntil:"domcontentloaded"});
      assert.equal(res.status(),200,path);
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(350);
    }
    async function snap(label) {
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
      await page.waitForTimeout(160);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      if(overflow>1) console.log(label,overflow,await page.evaluate(()=>Array.from(document.querySelectorAll("body *")).filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,16).map(el=>[el.tagName,el.getAttribute("class")?.slice(0,55),Math.ceil(el.getBoundingClientRect().right)])));
      if (overflow>1) errors.push(label+" overflow "+overflow);
      await page.screenshot({fullPage:true,animations:"disabled",path:directory+"/"+label+"-"+width+".png"});
      if (overflow<=1) console.log("PASS layout",width,label);
    }
    const click = (role,name)=>page.getByRole(role,{name,exact:true}).click();
    async function copy(label,line) {
      await click("button",label);
      const actual=await page.evaluate(()=>navigator.clipboard.readText());
      assert.equal(actual,line);
      assert(!/[\r\n]/.test(actual));
    }
    await visit("/");
    assert.equal(await page.locator('a[href="/own-pc"]').count(),0);
    await snap("home");
    await visit("/own-pc");
    for (const key of ["linux","macos","windows"]) {
      const label={windows:"Windows",macos:"macOS",linux:"Linux"}[key];
      await click("tab",label);
      await page.getByText("Set up on "+label,{exact:true}).waitFor();
      await snap("own-pc-"+key);
      await copy("Copy command",own[key].commands.start);
      if(key==="linux") await snap("own-pc-copied");
      await click("button","View command");
      assert.equal(await page.getByLabel("Setup command",{exact:true}).inputValue(),own[key].commands.start);
      await page.getByText("Hide command",{exact:true}).first().click();
      await page.getByText("Status, stop or uninstall",{exact:true}).click();
      if(key==="linux") await snap("own-pc-management");
      for (const action of ["status","stop","uninstall"]) await copy("Copy "+action+" command",own[key].commands[action]);
    }
    await page.getByRole("tab",{name:"Windows"}).press("ArrowRight");
    assert.equal(await page.getByRole("tab",{name:"Linux"}).getAttribute("aria-selected"),"true");
    await click("button","Toggle dark mode");
    assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");
    await click("button","Toggle dark mode");
    await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
    await click("button","Copy command");
    await page.getByText(/Clipboard blocked/).waitFor();
    assert(await page.getByLabel("Setup command",{exact:true}).isVisible());
    await visit("/real-phone");
    for (const key of ["windows","macos","linux"]) {
      await click("tab",{windows:"Windows",macos:"macOS",linux:"Linux"}[key]);
      await click("button","USB");
      await snap("real-phone-"+key);
      await copy("Copy command",phone.commands[key].usb);
      await click("button","Wi-Fi");
      if (key === "windows") await snap("real-phone-wifi");
      await copy("Copy command",phone.commands[key].wifi);
      await page.getByText("Stop or uninstall",{exact:true}).click();
      await copy("Copy uninstall command",phone.commands[key].uninstall);
    }
    console.log("PASS clipboard (21 one-line variants), keyboard tabs and blocked clipboard",width);
    await context.addCookies([{name:"emuly_session",value:world.session,domain:"127.0.0.1",path:"/",httpOnly:true,sameSite:"Lax"}]);
    for (const [tag,state,detail,title] of [
      ["starting","booting",PROVIDER_RETRY,"Starting the codespace"],
      ["setup","booting","Installing Android and starting the runner. The first setup takes several minutes.","Setting up Android"],
      ["timeout","stopping",TIMEOUT_STOPPING,"Startup timed out"],
      ["unconfirmed","booting",TIMEOUT_UNCONFIRMED,"Stop unconfirmed"],
      ["stopped","stopped",TIMEOUT_STOPPED,"Startup timed out"],
    ]) {
      const ts=new Date(Date.now()-(tag==="starting"?332000:941000)).toISOString();
      await db.execute({sql:"UPDATE phones SET state=?,state_detail=?,last_started_at=?,created_at=? WHERE id=?",args:[state,detail,ts,ts,RUN.id]});
      if (tag === "starting") { await visit("/app"); await snap("cloud-list-fixture"); }
      await visit("/app/phones/"+RUN.id);
      if (!(await page.locator("h2").filter({hasText:title}).count())) console.log((await page.locator("body").innerText()).slice(0,520),errors);
      await page.locator("h2").filter({hasText:title}).waitFor();
      await page.getByText(detail,{exact:true}).first().waitFor();
      await snap("cloud-"+tag+"-fixture");
      if (tag==="starting" && width===393) {
        const refresh=await page.waitForRequest(req=>req.headers().rsc==="1" && req.url().includes("/app/phones/"+RUN.id),{timeout:26000});
        assert.equal(new URL(refresh.url()).hostname,"127.0.0.1");
        console.log("PASS visible pending phone automatically requested a fresh server render");
      }
    }
    await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log("PASS no unhandled browser exceptions. No Codespace created.");
} finally {
  await browser?.close();
  world.database.close();
  world.close();
}
