import { icon } from '../ui/icons.js';

export function renderHome(): string {
  return `
    <section class="hero-section">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow"><span class="eyebrow-mark"></span> ANDROID APP TESTING WORKSPACE</p>
          <h1>Inspect an APK.<br /><span class="heading-accent">Run Android in a browser.</span></h1>
          <p class="hero-description">A browser-based workspace for Android developers and AI testing agents. Inspect an APK locally, then choose: cloud Android in your own GitHub Codespace (Emuly), Android in your browser, or mirror your real phone (Paneless).</p>
          <div class="hero-actions">
            <a class="button button-primary" href="/lab" data-nav>Open testing lab ${icon('arrow-right', 20)}</a>
            <a class="button button-secondary" href="#options">See all options</a>
          </div>
          <div class="hero-facts">
            <span>${icon('lock', 16)} APK stays in your browser</span>
            <span>${icon('code', 16)} Open-source runtime</span>
            <span>${icon('shield-check', 16)} No account in MVP</span>
          </div>
        </div>
        <div class="hero-aside">
          <div class="status-card-head">
            <div>
              <p class="eyebrow">RUNTIME HANDOFF</p>
              <h2>Separate Android tab</h2>
            </div>
            <span class="status-dot status-dot-neutral" aria-hidden="true"></span><span class="status-label">Not connected</span>
          </div>
          <div class="runtime-flow">
            <div class="flow-row">
              <span class="flow-icon">${icon('file-check', 20)}</span>
              <div><strong>Local APK inspection</strong><small>SHA-256 and native ABI detection</small></div>
              <span class="flow-state">Available</span>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-row">
              <span class="flow-icon">${icon('monitor', 20)}</span>
              <div><strong>Browser runtime</strong><small>Opens on a separate origin</small></div>
              <span class="flow-state">Handoff</span>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-row">
              <span class="flow-icon">${icon('bot', 20)}</span>
              <div><strong>AI automation</strong><small>Playwright flow documented</small></div>
              <span class="flow-state flow-state-muted">Planned</span>
            </div>
          </div>
          <div class="status-card-foot"><span>${icon('info', 16)} No embedded phone is simulated here.</span></div>
        </div>
      </div>
    </section>


    <section class="section-block section-border" id="options">
      <div class="container">
        <div class="section-heading">
          <div><p class="eyebrow">THREE OPTIONS</p><h2>Choose how Android runs</h2></div>
          <p>Emuly is the lite cloud path. In-browser needs no account. Paneless uses your real phone and stays local.</p>
        </div>
        <div class="option-grid">
          <article class="step-card option-card">
            <span class="step-number">OPTION 1</span>
            <div class="step-icon">${icon('cloud', 24)}</div>
            <h3>Emuly — cloud Android</h3>
            <p>Real Android emulator in the cloud, streamed lite to your browser. It runs in your own GitHub Codespace — we do not host it.</p>
            <ul class="option-list">
              <li>${icon('check', 16)} Lite on phone — video + touch, adb and scrcpy too</li>
              <li>${icon('check', 16)} Free, no card — about 30 h/month on GitHub Free</li>
              <li>${icon('check', 16)} Fast KVM hardware acceleration, MIT open source</li>
              <li>${icon('info', 16)} Needs your GitHub sign-in — not anonymous, not unlimited</li>
            </ul>
            <div class="option-actions">
              <a class="button button-primary" href="https://emuly.xyz" target="_blank" rel="noopener noreferrer">Open Emuly ${icon('external-link', 16)}</a>
              <a class="button button-secondary" href="https://github.com/codewarnab/emuly" target="_blank" rel="noopener noreferrer">GitHub / self-host ${icon('external-link', 16)}</a>
            </div>
          </article>
          <article class="step-card option-card">
            <span class="step-number">OPTION 2</span>
            <div class="step-icon">${icon('monitor', 24)}</div>
            <h3>In-browser Android</h3>
            <p>Android runs inside your browser tab. No phone and no install. Best on desktop Chrome or Edge.</p>
            <ul class="option-list">
              <li>${icon('check', 16)} No real phone needed</li>
              <li>${icon('check', 16)} Inspect your APK here first</li>
              <li>${icon('info', 16)} First visit downloads about 440 MB, then cached</li>
              <li>${icon('info', 16)} Heavy RAM — weak phones may crash</li>
            </ul>
            <div class="option-actions">
              <a class="button button-primary" href="/lab" data-nav>Open testing lab ${icon('arrow-right', 16)}</a>
              <a class="button button-secondary" href="https://android-lab-runtime.pages.dev" target="_blank" rel="noopener noreferrer">Open runtime ${icon('external-link', 16)}</a>
            </div>
          </article>
          <article class="step-card option-card">
            <span class="step-number">OPTION 3</span>
            <div class="step-icon">${icon('smartphone', 24)}</div>
            <h3>Paneless — real-phone mirror</h3>
            <p>Download Paneless for Windows or Linux, connect your own phone by USB or Wi-Fi, and use its apps in a desktop window or a local browser tab.</p>
            <ul class="option-list">
              <li>${icon('check', 16)} Lite and fast — no 440 MB download</li>
              <li>${icon('check', 16)} Real phone, real apps, MIT open source</li>
              <li>${icon('info', 16)} Needs a real Android phone — not cloud, not virtual</li>
              <li>${icon('info', 16)} Local only — phone and PC on your own network</li>
            </ul>
            <div class="option-actions">
              <a class="button button-primary" href="https://github.com/Stiviemain/paneless/releases" target="_blank" rel="noopener noreferrer">${icon('download', 16)} Download Paneless</a>
              <a class="button button-secondary" href="https://github.com/Stiviemain/paneless" target="_blank" rel="noopener noreferrer">Paneless on GitHub ${icon('external-link', 16)}</a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section-block ">
      <div class="container">
        <div class="section-heading">
          <div><p class="eyebrow">WORKFLOW</p><h2>Three clear steps</h2></div>
          <p>The current release handles local APK inspection and runtime handoff. Installation confirmation and device control remain separate integration work.</p>
        </div>
        <div class="step-grid">
          <article class="step-card"><span class="step-number">01</span><div class="step-icon">${icon('upload', 24)}</div><h3>Select an APK</h3><p>Choose a single APK. The browser calculates its SHA-256 and inspects ZIP entries for native ABI folders.</p></article>
          <article class="step-card"><span class="step-number">02</span><div class="step-icon">${icon('activity', 24)}</div><h3>Check readiness</h3><p>Run a real browser preflight for JSPI, WebGL 2, secure context, memory estimate and local storage support.</p></article>
          <article class="step-card"><span class="step-number">03</span><div class="step-icon">${icon('external-link', 24)}</div><h3>Open Android</h3><p>Open the separate WasmDroid runtime and select the same APK there. This site does not claim to install it remotely.</p></article>
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container capability-grid">
        <div>
          <p class="eyebrow">CURRENT RELEASE</p>
          <h2>Useful now.<br />Clear about what is next.</h2>
          <p class="section-lead">The workspace does not store uploaded APKs, run them on a server, or claim a device session that it cannot observe.</p>
          <a class="text-link" href="/lab" data-nav>Inspect an APK ${icon('arrow-right', 16)}</a>
        </div>
        <div class="capability-list">
          <div class="capability-item"><span class="capability-check">${icon('check', 16)}</span><div><strong>Local APK analysis</strong><small>File signature, ZIP central directory, ABI and SHA-256</small></div><span class="capability-tag tag-live">Available</span></div>
          <div class="capability-item"><span class="capability-check">${icon('check', 16)}</span><div><strong>Browser preflight</strong><small>Checks the capabilities exposed by the current browser</small></div><span class="capability-tag tag-live">Available</span></div>
          <div class="capability-item"><span class="capability-check">${icon('check', 16)}</span><div><strong>External runtime handoff</strong><small>Opens the upstream runtime in another tab</small></div><span class="capability-tag tag-live">Available</span></div>
          <div class="capability-item"><span class="capability-pending">${icon('clock', 16)}</span><div><strong>Automated APK transfer</strong><small>Requires a runtime-side bridge</small></div><span class="capability-tag tag-next">Next stage</span></div>
          <div class="capability-item"><span class="capability-pending">${icon('clock', 16)}</span><div><strong>MCP device control</strong><small>Requires verified runtime commands and session channel</small></div><span class="capability-tag tag-next">Next stage</span></div>
        </div>
      </div>
    </section>

    <section class="section-block section-cta-wrap">
      <div class="container">
        <div class="section-cta">
          <div><p class="eyebrow">START WITH A LOCAL CHECK</p><h2>Open the testing workspace</h2><p>No account is required. Your selected APK remains in this browser tab.</p></div>
          <a class="button button-light" href="/lab" data-nav>Go to testing lab ${icon('arrow-right', 20)}</a>
        </div>
      </div>
    </section>
  `;
}
