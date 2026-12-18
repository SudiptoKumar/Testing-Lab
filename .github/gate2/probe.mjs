// Gate 2 restore diagnostic probe (CI only, puppeteer-core).
// Never clicks Start unless saved-phone preload is proven ready.
// Expected outcome with pinned v0.0.1 + wisp=0: kernel-only visit refusal, fail fast.
import puppeteer from "puppeteer-core";
import fs from "node:fs";
const apk = process.argv[2] || "", out = "gate2-out";
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), stamp = () => `${Math.round((Date.now() - t0) / 1000)}s`;
const log = (...a) => console.log(`[${stamp()}]`, ...a);
const net = [];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-features=WebAssemblyJSPromiseIntegration", "--window-size=1400,1000", "--mute-audio"] });
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 1000 });
await page.evaluateOnNewDocument(() => {
  const evidence = { chunks: [], requests: [], errors: [] };
  Object.defineProperty(window, "__gate2RestoreProbe", { value: evidence });
  navigator.serviceWorker?.addEventListener("message", ({ data }) => {
    if (data?.channel !== "android-lab/runtime-progress") return;
    if (data.type === "chunk-progress" && typeof data.path === "string") evidence.chunks.push(data.path);
    if (data.type === "asset-request") evidence.requests.push({ path: data.path, method: data.method });
    if (data.type === "asset-error") evidence.errors.push({ path: data.path, message: data.message });
  });
});
page.on("console", m => { const t = m.text(); if (!/WebGL: INVALID/.test(t)) log("console", m.type(), t.slice(0, 2000)); });
page.on("pageerror", e => log("pageerror", String(e).slice(0, 1000)));
page.on("request", r => { net.push(`${r.method()} ${r.url()}`); });
page.on("requestfailed", r => log("reqfail", r.url().slice(0, 200), r.failure()?.errorText));
page.on("response", r => { if (r.status() >= 400) log("http", r.status(), r.url().slice(0, 200)); });
async function sample(label) {
  const s = await page.evaluate(async () => {
    const evidence = window.__gate2RestoreProbe ?? { chunks: [], requests: [], errors: [] };
    const controller = navigator.serviceWorker?.controller;
    const diagnostics = controller ? await new Promise(resolve => {
      const ch = new MessageChannel();
      const finish = v => { clearTimeout(to); ch.port1.close(); resolve(v); };
      const to = setTimeout(() => finish(null), 3000);
      ch.port1.onmessage = e => finish(e.data);
      try { controller.postMessage({ type: "android-lab-sw-diagnostics" }, [ch.port2]); } catch { finish(null); }
    }) : null;
    const text = document.body?.innerText ?? "";
    const a = window.android;
    const start = document.querySelector(".android-circle[data-kind='ready'] button#start, button#start");
    return {
      url: location.href, coi: window.crossOriginIsolated, sab: typeof SharedArrayBuffer,
      controllerPath: controller ? new URL(controller.scriptURL).pathname : null,
      diagnostics, marks: a?.marks ?? null, state: a?.state ?? null,
      visit: a?.facts?.visit ?? null, served: a?.facts?.served ?? null,
      relay: a?.facts?.relay ?? null, restore: a?.facts?.restore ?? null,
      verifiedChunks: [...new Set(evidence.chunks)], assetErrors: evidence.errors,
      keptInBrowser: /kept in your browser/i.test(text),
      freshFallback: /saved phone did not restore|android starts fresh/i.test(text),
      startPresent: !!start, startEnabled: !!start && !start.disabled,
      pageText: text.slice(0, 2000)
    };
  }).catch(e => ({ error: String(e) }));
  log("SAMPLE", label, JSON.stringify(s));
  return s;
}
async function shot(name) {
  await page.screenshot({ path: `${out}/${name}.png` }).catch(e => log("shot fail", name, e.message));
  const text = await page.evaluate(() => document.body?.innerText?.slice(0, 3000) || "").catch(() => "");
  fs.writeFileSync(`${out}/${name}.txt`, text);
}
await page.goto("http://127.0.0.1:8498/", { waitUntil: "domcontentloaded", timeout: 120000 });
let verdict = "TIMEOUT_NO_VERDICT", last = null;
for (let i = 0; i < 36; i++) {
  await new Promise(r => setTimeout(r, 5000));
  last = await sample(`poll-${i}`);
  const kernelOnly = Number.isFinite(last?.marks?.ready) && Array.isArray(last?.visit?.items) && last.visit.items.length === 1 && last.visit.items[0] === "kernel";
  if (kernelOnly) { verdict = "RESTORE_PLAN_REFUSED_KERNEL_ONLY_VISIT"; break; }
  if (last?.freshFallback && Number.isFinite(last?.marks?.ready)) { verdict = "FRESH_FALLBACK_BEFORE_START"; break; }
  if (last?.keptInBrowser && last?.startEnabled && last?.visit?.persistent === true && last?.visit?.front === true && !last?.freshFallback) { verdict = "PRELOAD_READY"; break; }
}
log("VERDICT", verdict);
await shot("diagnostic-final");
fs.writeFileSync(`${out}/diagnostic.json`, JSON.stringify({ verdict, last }, null, 2));
if (verdict === "PRELOAD_READY") {
  await page.evaluate(() => document.querySelector("button#start")?.click());
  log("Start clicked after proven preload");
  for (let i = 1; i <= 4; i++) { await new Promise(r => setTimeout(r, 30000)); await shot(`boot-${i}`); await sample(`boot-${i}`); }
  if (apk && fs.existsSync(apk)) {
    try {
      const [chooser] = await Promise.all([page.waitForFileChooser({ timeout: 30000 }), page.evaluate(() => { const el = [...document.querySelectorAll("button,[role=button]")].find(e => /install apk/i.test(e.innerText || "")); if (!el) throw new Error("Install APK not found"); el.click(); })]);
      await chooser.accept([apk]); log("APK via chooser");
      for (let i = 1; i <= 4; i++) { await new Promise(r => setTimeout(r, 30000)); await shot(`apk-${i}`); }
    } catch (e) { log("chooser fail", e.message); }
  }
} else {
  log("Start NOT clicked (preload not proven). No fresh boot launched.");
}
fs.writeFileSync(`${out}/network.log`, net.join("\n") + "\n");
log("network total", net.length, "session hits", net.filter(u => u.includes("/session")).length, "turnstile", net.filter(u => /turnstile|challenges\.cloudflare/.test(u)).length, "wisp", net.filter(u => u.includes("/wisp")).length);
await browser.close(); log("probe done", verdict);
