// Gate2 offline-NIC CI probe (Playwright-core + system Chrome, fresh profile).
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { attachRestoreProbe } from "../../gate2-candidate/examples/gate2-restore-probe.mjs";

const apk = process.argv[2] || "";
const out = "gate2-out";
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now();
const stamp = () => `${Math.round((Date.now() - t0) / 1000)}s`;
const log = (...a) => console.log(`[${stamp()}]`, ...a);
const net = [], sockets = [], verdict = { preload: null, restored: null, home: false, apk: false, errors: [] };

const context = await chromium.launchPersistentContext("/tmp/gate2nic-profile", {
  executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome",
  headless: true,
  viewport: { width: 1400, height: 1000 },
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader", "--enable-features=WebAssemblyJSPromiseIntegration",
    "--window-size=1400,1000", "--mute-audio", "--log-net-log=/tmp/gate2-netlog.json"],
});
const page = context.pages()[0] || (await context.newPage());
page.on("console", (m) => log("console", m.type(), m.text().slice(0, 300)));
page.on("pageerror", (e) => { log("pageerror", String(e).slice(0, 300)); verdict.errors.push(String(e).slice(0, 200)); });
context.on("request", (r) => net.push(`${r.method()} ${r.url()} range=${r.headers().range || ""}`));
context.on("response", (r) => { if (r.status() >= 400) log("http", r.status(), r.url().slice(0, 180)); });
context.on("requestfailed", (r) => log("reqfail", r.url().slice(0, 180), r.failure()?.errorText));
page.on("websocket", (s) => { sockets.push(s.url()); log("SOCKET", s.url()); });

async function shot(name) {
  await page.screenshot({ path: `${out}/${name}.png` }).catch((e) => log("shot fail", name, e.message));
  const text = await page.evaluate(() => document.body?.innerText?.slice(0, 2000) || "").catch(() => "");
  fs.writeFileSync(`${out}/${name}.txt`, text);
  log(name, "url", page.url(), "text:", text.replace(/\s+/g, " ").slice(0, 320));
  return text;
}

try {
  const manifest = JSON.parse(fs.readFileSync("gate2-candidate/runtime-site/chunk-manifest.json", "utf8"));
  const probe = await attachRestoreProbe(page, manifest, { log: (s) => log("probe", String(s).slice(0, 600)) });
  await page.goto("http://127.0.0.1:8498/", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForURL("**/vendor/**", { timeout: 120000 }).catch(() => log("no vendor redirect yet"));
  await shot("00-loaded");
  const iso = await page.evaluate(() => ({ coi: window.crossOriginIsolated, sab: typeof SharedArrayBuffer, sw: navigator.serviceWorker?.controller?.scriptURL || null })).catch((e) => ({ err: e.message }));
  log("isolation", JSON.stringify(iso));

  const { startClickedAt } = await probe.startAfterPreload({ timeoutMs: 15 * 60_000 });
  verdict.preload = "PASS";
  log("start clicked, waiting restored");
  await page.waitForFunction(() => window.android?.facts?.restore?.outcome === "restored", null, { timeout: 180000 });
  verdict.restored = { outcome: "restored", msSinceStart: Date.now() - startClickedAt };
  log("RESTORED msSinceStart", verdict.restored.msSinceStart);
  await probe.sample("restored");
  // wait for scanout/home: canvas present + Running text or 90s settle with periodic shots
  for (let i = 1; i <= 6; i++) {
    await new Promise((r) => setTimeout(r, 20000));
    const text = await shot(`home-${String(i).padStart(2, "0")}`);
    const canvas = await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}`)).catch(() => []);
    log("canvases", canvas.join(",") || "none");
    if (canvas.some((c) => parseInt(c) >= 720)) { verdict.home = true; if (i >= 2) break; }
  }
  await shot("02-home-final");

  if (apk && fs.existsSync(apk)) {
    let uploaded = false;
    try {
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser", { timeout: 30000 }),
        page.evaluate(() => { const el = [...document.querySelectorAll("button,[role=button]")].find((e) => /install apk/i.test(e.innerText || "")); if (!el) throw new Error("Install APK not found"); el.click(); }),
      ]);
      await chooser.setFiles(apk);
      uploaded = true; log("APK via chooser", apk);
    } catch (e) { log("chooser fail", e.message); verdict.errors.push("chooser: " + e.message); }
    if (uploaded) {
      for (let i = 1; i <= 10; i++) {
        await new Promise((r) => setTimeout(r, 30000));
        const text = await shot(`apk-${String(i).padStart(2, "0")}`);
        if (/function keyboard|welcome|set up|setup/i.test(text)) verdict.apkText = true;
      }
      verdict.apk = uploaded;
    }
  } else log("no APK file", apk);
  await probe.sample("after-apk").catch(() => {});
  probe.stop();
} catch (e) {
  log("PROBE FAIL", e.message);
  verdict.errors.push(e.message);
  await shot("99-fail").catch(() => {});
}
await shot("03-final").catch(() => {});
fs.writeFileSync(`${out}/network.log`, net.join("\n") + "\n");
const counts = {
  total: net.length,
  session: net.filter((u) => u.includes("/session")).length,
  turnstile: net.filter((u) => /turnstile|challenges\.cloudflare/i.test(u)).length,
  wisp: net.filter((u) => u.includes("/wisp")).length,
  websockets: sockets.length,
  outbound: net.filter((u) => !/127\.0\.0\.1|localhost|data:|blob:/.test(u)),
};
verdict.network = counts;
log("network", JSON.stringify({ ...counts, outbound: counts.outbound.slice(0, 10) }));
fs.writeFileSync(`${out}/verdict.json`, JSON.stringify(verdict, null, 2));
await context.close();
log("probe done");
