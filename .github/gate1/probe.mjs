// Gate 1 probe: open stock local page, click Start, screenshot periodically,
// then try APK file-input install. Evidence only; verdict judged from screenshots.
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const apk = process.argv[2] || "";
const out = "gate1-out";
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now();
const stamp = () => `${Math.round((Date.now() - t0) / 1000)}s`;
const log = (...a) => console.log(`[${stamp()}]`, ...a);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome",
  headless: "new",
  args: [
    "--no-sandbox", "--disable-dev-shm-usage",
    "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
    "--enable-features=WebAssemblyJSPromiseIntegration",
    "--window-size=1400,1000", "--mute-audio",
  ],
});
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 1000 });
page.on("console", (m) => log("console", m.type(), m.text().slice(0, 300)));
page.on("pageerror", (e) => log("pageerror", String(e).slice(0, 300)));
page.on("requestfailed", (r) => log("reqfail", r.url().slice(0, 160), r.failure()?.errorText));

async function shot(name) {
  await page.screenshot({ path: `${out}/${name}.png` }).catch((e) => log("shot fail", name, e.message));
  const text = await page.evaluate(() => document.body?.innerText?.slice(0, 1500) || "").catch(() => "");
  fs.writeFileSync(`${out}/${name}.txt`, text);
  log(name, "text:", text.replace(/\s+/g, " ").slice(0, 300));
  return text;
}

await page.goto("http://127.0.0.1:8497/", { waitUntil: "domcontentloaded", timeout: 120000 });
await new Promise((r) => setTimeout(r, 15000));
await shot("00-loaded");

// Click a Start-like button if present.
const clicked = await page.evaluate(() => {
  const els = [...document.querySelectorAll("button, [role=button], a")];
  const hit = els.find((e) => /^\s*start\b/i.test(e.innerText || "")) ||
              els.find((e) => /start/i.test(e.innerText || ""));
  if (hit) { hit.click(); return (hit.innerText || "").trim().slice(0, 80); }
  return "";
});
log("clicked:", clicked || "(no Start button found)");
await shot("01-after-start-click");

// Poll up to 50 min: screenshot every 60s, stop early on obvious error text.
let booted = false;
for (let i = 1; i <= 50; i++) {
  await new Promise((r) => setTimeout(r, 60000));
  const text = await shot(`boot-${String(i).padStart(2, "0")}`);
  if (/could not|failed|error|not supported|unsupported/i.test(text) && i > 3) {
    log("error text seen, continuing 2 more polls");
  }
  const canvas = await page.evaluate(() =>
    [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}`)).catch(() => []);
  log("canvases:", canvas.join(",") || "none");
  if (canvas.some((c) => parseInt(c) >= 720) && i >= 3) { booted = true; log("large canvas present, treating as booted candidate"); break; }
}
await shot("02-boot-final");
log("booted candidate:", booted);

// APK install attempt via file input, if any.
if (apk && fs.existsSync(apk)) {
  const inputs = await page.$$("input[type=file]");
  const accepts = await page.evaluate(() =>
    [...document.querySelectorAll("input[type=file]")].map((i) => i.accept || "(none)"));
  log("file inputs:", inputs.length, "accepts:", accepts.join(" | "));
  // Use the real Install APK button + file chooser (first input was wrong in run 1).
  let uploaded = false;
  try {
    const [chooser] = await Promise.all([
      page.waitForFileChooser({ timeout: 30000 }),
      page.evaluate(() => {
        const el = [...document.querySelectorAll("button, [role=button]")]
          .find((e) => /install apk/i.test(e.innerText || ""));
        if (!el) throw new Error("Install APK button not found");
        el.click();
      }),
    ]);
    await chooser.accept([apk]);
    uploaded = true;
    log("APK sent via Install APK chooser");
  } catch (e) { log("chooser fail", e.message); }
  if (!uploaded && inputs.length) {
    const idx = Math.max(0, accepts.findIndex((a) => /apk/i.test(a)));
    await inputs[idx].uploadFile(apk).catch((e) => log("upload fail", e.message));
    uploaded = true;
  }
  if (uploaded) {
    for (let i = 1; i <= 6; i++) {
      await new Promise((r) => setTimeout(r, 60000));
      await shot(`apk-${String(i).padStart(2, "0")}`);
    }
  }
} else {
  log("no APK file, install step skipped");
}
await shot("03-final");
await browser.close();
log("probe done");
