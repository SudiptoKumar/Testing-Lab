import { icon } from '../ui/icons.js';

export function renderLab(): string {
  return `
    <section class="page-intro">
      <div class="container page-intro-inner">
        <div><p class="eyebrow">WORKSPACE / APK INSPECTION</p><h1>Device workspace</h1><p>Inspect an APK in this browser, run capability checks and open the Android runtime separately.</p></div>
        <div class="session-indicator" id="session-status"><span class="status-dot status-dot-neutral" aria-hidden="true"></span><span>No connected device session</span></div>
      </div>
    </section>
    <section class="workspace-section">
      <div class="container lab-layout">
        <div class="lab-main-column">
          <section class="panel panel-apk" aria-labelledby="apk-title">
            <div class="panel-heading">
              <div class="panel-title-group"><span class="panel-icon">${icon('upload', 20)}</span><div><h2 id="apk-title">APK manager</h2><p>Local inspection only. The file is not uploaded to a server.</p></div></div>
              <span class="capability-tag tag-live">Browser local</span>
            </div>
            <div class="upload-zone" id="upload-zone">
              <div class="upload-symbol">${icon('file-check', 24)}</div>
              <strong>Select an Android APK</strong>
              <p>Single-file .apk packages · Maximum 250 MB</p>
              <label class="button button-primary button-small" for="apk-file">Choose APK ${icon('upload', 16)}</label>
              <input id="apk-file" class="visually-hidden" type="file" accept=".apk,application/vnd.android.package-archive" aria-describedby="apk-file-help" />
              <span id="apk-file-help" class="upload-help">The browser reads the file to calculate SHA-256 and inspect its ZIP directory.</span>
            </div>
            <div id="apk-error" class="inline-message message-info" role="status" aria-live="polite" hidden></div>
            <div id="apk-details" class="apk-details" hidden>
              <div class="apk-file-row"><span class="apk-file-icon">${icon('file-check', 20)}</span><div class="apk-file-name"><strong id="apk-name">APK name</strong><small id="apk-size">File size</small></div><span id="apk-compatibility" class="capability-tag">Not checked</span></div>
              <div class="apk-metadata-grid">
                <div><span>SHA-256</span><code id="apk-sha">—</code></div>
                <div><span>Native ABI folders</span><strong id="apk-abis">—</strong></div>
                <div><span>Native libraries</span><strong id="apk-native-count">—</strong></div>
                <div><span>Analysis time</span><strong id="apk-time">—</strong></div>
              </div>
              <ul id="apk-notes" class="note-list"></ul>
              <div class="panel-actions">
                <button class="button button-secondary button-small" id="copy-sha" type="button" disabled aria-describedby="apk-actions-help">${icon('copy', 16)} Copy SHA-256</button>
                <button class="button button-quiet button-small" id="clear-apk" type="button" disabled aria-describedby="apk-actions-help">${icon('trash-2', 16)} Clear file</button>
              </div>
              <p class="disabled-reason" id="apk-actions-help">Copy SHA-256 and Clear file become available after an APK is analyzed.</p>
            </div>
          </section>

          <section class="panel runtime-panel" aria-labelledby="runtime-title">
            <div class="panel-heading">
              <div class="panel-title-group"><span class="panel-icon">${icon('smartphone', 20)}</span><div><h2 id="runtime-title">Android runtime</h2><p>Runs in a separate tab on its own origin.</p></div></div>
              <span class="capability-tag tag-next">External handoff</span>
            </div>
            <div class="runtime-empty-state">
              <div class="runtime-empty-icon">${icon('monitor', 24)}</div>
              <h3>No device session is connected</h3>
              <p>This workspace does not draw a simulated phone. Open the real WasmDroid page in another tab to boot Android.</p>
              <a class="button button-primary" id="open-runtime" href="https://wasmdroid.dev/" target="_blank" rel="noopener noreferrer"><span id="runtime-label">Open WasmDroid runtime</span> ${icon('external-link', 16)}</a>
              <p class="runtime-transfer-note">After it opens, select the same APK again in the runtime tab. Automatic file transfer is not available in this release.</p>
            </div>
            <div class="runtime-boundary"><span>${icon('info', 16)}</span><p><strong>Session boundary:</strong> this site cannot observe Android boot, app installation, taps, logs or navigation in the separate runtime tab.</p></div>
          </section>
        </div>

        <aside class="lab-side-column">
          <section class="panel preflight-panel" aria-labelledby="preflight-title">
            <div class="panel-heading panel-heading-compact"><div class="panel-title-group"><span class="panel-icon">${icon('activity', 20)}</span><div><h2 id="preflight-title">Browser preflight</h2><p>Checks this tab's capabilities.</p></div></div></div>
            <button class="button button-secondary button-full" id="run-preflight" type="button">Run preflight ${icon('arrow-right', 16)}</button>
            <div id="preflight-summary" class="preflight-summary" aria-live="polite"><span class="summary-indicator summary-neutral" aria-hidden="true"></span><span>Not run yet</span></div>
            <div id="preflight-results" class="preflight-results"><p class="muted-copy">Run the check to inspect browser support, JSPI, WebGL 2, memory estimate and local storage.</p></div>
            <p class="small-note">Memory is a browser-reported estimate, not a measurement of free RAM. Runtime-origin isolation is checked separately.</p>
          </section>

          <section class="panel report-panel" aria-labelledby="report-title">
            <div class="panel-heading panel-heading-compact"><div class="panel-title-group"><span class="panel-icon">${icon('clipboard-list', 20)}</span><div><h2 id="report-title">Evidence export</h2><p>Download local inspection results.</p></div></div></div>
            <button class="button button-secondary button-full" id="download-report" type="button">Download JSON report ${icon('download', 16)}</button>
            <button class="button button-disabled button-full" type="button" disabled aria-describedby="screenshot-disabled-reason">Capture screenshot ${icon('scan', 16)}</button>
            <p class="disabled-reason" id="screenshot-disabled-reason">Unavailable: the external runtime does not expose a screenshot bridge to this website.</p>
            <p class="small-note">The report marks device boot, installation and app navigation as unverified unless a future runtime bridge supplies evidence.</p>
          </section>

          <section class="panel limits-panel" aria-labelledby="limits-title">
            <div class="panel-heading panel-heading-compact"><div class="panel-title-group"><span class="panel-icon">${icon('shield-alert', 20)}</span><div><h2 id="limits-title">Current limits</h2><p>Read before testing.</p></div></div></div>
            <ul class="limits-list">
              <li>ARM64 native libraries are required for the tested runtime.</li>
              <li>Split APK archives are not accepted by this inspector.</li>
              <li>Browser runtime may need about 3 GB of memory.</li>
              <li>Real hardware, sensors and Play Integrity are not emulated.</li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  `;
}
