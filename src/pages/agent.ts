import { icon } from '../ui/icons.js';

const tools = [
  [
    'lab.preflight',
    'Browser capability check',
    'UI logic available',
    'Runs in the lab page; no MCP endpoint.'
  ],
  [
    'lab.upload_apk',
    'Select and inspect APK',
    'UI logic available',
    'Local file picker, SHA-256 and ZIP ABI inspection.'
  ],
  [
    'lab.start_device',
    'Open Android runtime',
    'Handoff only',
    'Opens the configured runtime in a new tab; no device session is returned.'
  ],
  [
    'lab.install',
    'Install APK in Android',
    'Not implemented',
    'Requires runtime-side file transfer and package-installer control.'
  ],
  ['lab.launch', 'Launch installed package', 'Not implemented', 'Requires a verified guest-control command.'],
  [
    'lab.tap',
    'Tap screen coordinates',
    'Not implemented',
    'Requires a runtime control channel and coordinate mapping.'
  ],
  ['lab.swipe', 'Swipe the screen', 'Not implemented', 'Requires a runtime control channel.'],
  ['lab.type', 'Type text', 'Not implemented', 'Requires keyboard input forwarding.'],
  ['lab.back', 'Send Android Back', 'Not implemented', 'Requires guest input control.'],
  [
    'lab.screenshot',
    'Capture Android screenshot',
    'Not implemented',
    'Requires screenshot bytes or a runtime screenshot endpoint.'
  ],
  [
    'lab.app_info',
    'Read installed app details',
    'Not implemented',
    'Requires package-manager output from the guest.'
  ],
  [
    'lab.export_report',
    'Export test evidence',
    'Browser report available',
    'The website exports its own preflight and APK-inspection evidence only.'
  ],
  ['lab.stop', 'Stop Android session', 'Not implemented', 'No session lifecycle API is connected.']
];

export function renderAgent(): string {
  const rows = tools
    .map(([name, description, status, detail]) => {
      const active =
        status === 'UI logic available' || status === 'Handoff only' || status === 'Browser report available';
      const statusClass = active ? 'tag-live' : 'tag-next';
      return `<tr><td><code>${name}</code></td><td>${description}</td><td><span class="capability-tag ${statusClass}">${status}</span><small class="table-detail">${detail}</small></td></tr>`;
    })
    .join('');

  return `
    <section class="page-intro">
      <div class="container page-intro-inner">
        <div><p class="eyebrow">AUTOMATION / PLAYWRIGHT / MCP</p><h1>AI agent connection</h1><p>Use Playwright to operate the website. Android guest control is not connected yet.</p></div>
        <div class="session-indicator"><span class="status-dot status-dot-neutral"></span><span>MCP server not included</span></div>
      </div>
    </section>
    <section class="section-block agent-content-section">
      <div class="container agent-grid">
        <div class="agent-main">
          <section class="panel" aria-labelledby="agent-tools-title">
            <div class="panel-heading"><div class="panel-title-group"><span class="panel-icon">${icon('bot', 20)}</span><div><h2 id="agent-tools-title">Planned agent tools</h2><p>Capability status for this source package.</p></div></div></div>
            <div class="table-wrap"><table class="tool-table"><thead><tr><th scope="col">Tool</th><th scope="col">Purpose</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table></div>
            <div class="notice notice-warning"><span>${icon('info', 20)}</span><p><strong>No MCP server is included in this release.</strong> The names above are an interface plan, not callable MCP tools. Only the browser UI and external runtime handoff exist.</p></div>
          </section>
          <section class="panel" aria-labelledby="playwright-title">
            <div class="panel-heading"><div class="panel-title-group"><span class="panel-icon">${icon('code', 20)}</span><div><h2 id="playwright-title">Playwright inspection flow</h2><p>Executable example for the current browser UI.</p></div></div><button class="icon-button" id="copy-playwright" type="button" aria-label="Copy Playwright example">${icon('copy', 16)}</button></div>
            <pre class="code-block"><code>import { chromium } from 'playwright';

const baseUrl = process.env.LAB_URL ?? 'http://127.0.0.1:4173';
const apkPath = process.env.APK_PATH;
if (!apkPath) throw new Error('Set APK_PATH to a local .apk file.');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto(baseUrl + '/lab');
await page.getByRole('button', { name: /Run preflight/ }).click();
await page.locator('#apk-file').setInputFiles(apkPath);
await page.locator('#apk-details').waitFor({ state: 'visible' });
const downloadPromise = page.waitForEvent('download');
await page.getByRole('button', { name: /Download JSON report/ }).click();
const download = await downloadPromise;
await download.saveAs(process.env.REPORT_PATH ?? 'android-lab-report.json');
console.log('Website inspection report saved. Android install and navigation were not tested.');
await browser.close();</code></pre>
            <p class="small-note">The example automates website controls only. It does not install or operate an Android app in the separate runtime.</p>
          </section>
        </div>
        <aside class="agent-side">
          <section class="panel"><div class="panel-heading panel-heading-compact"><div class="panel-title-group"><span class="panel-icon">${icon('terminal', 20)}</span><div><h2>Run locally</h2><p>After dependencies are installed.</p></div></div></div><pre class="command-block"><code>npm install
npm run dev</code></pre><pre class="command-block"><code>npm install -D playwright
npx playwright install chromium</code></pre><p class="small-note">The Playwright package is optional and is not part of the website runtime.</p></section>
          <section class="panel"><div class="panel-heading panel-heading-compact"><div class="panel-title-group"><span class="panel-icon">${icon('shield-check', 20)}</span><div><h2>Agent safety boundary</h2><p>Current release behavior.</p></div></div></div><ul class="limits-list"><li>APK files are selected in the agent's browser context.</li><li>No APK upload endpoint or server-side storage exists.</li><li>No MCP credentials or secrets are embedded in the site.</li><li>Do not run untrusted APKs on a host that contains secrets.</li></ul></section>
          <section class="panel"><div class="panel-heading panel-heading-compact"><div class="panel-title-group"><span class="panel-icon">${icon('book-open', 20)}</span><div><h2>Next integration gate</h2><p>Before adding MCP tools.</p></div></div></div><p class="body-copy">Fork the runtime, add a verified guest-control bridge, define session lifecycle and screenshot transport, then test the complete flow on the actual cloud Chromium environment.</p><a class="text-link" href="https://github.com/Aditya1404Sal/wasmdroid" target="_blank" rel="noopener noreferrer">Review upstream source ${icon('arrow-up-right', 16)}</a></section>
        </aside>
      </div>
    </section>
  `;
}
