import { icon } from '../ui/icons.js';

export function renderHome(): string {
  return `
    <section class="hero-section hero-centered">
      <div class="container hero-center">
        <h1>Test Android apps. Right here.</h1>
        <p class="hero-description">A real Android phone in your own cloud space.</p>
        <div class="hero-actions">
          <a class="button button-primary" href="https://emuly.xyz" target="_blank" rel="noopener noreferrer">Sign in with GitHub ${icon('arrow-right', 20)}</a>
        </div>
        <div class="phone-frame">
          <img src="/wallpaper-a.png" alt="Android home screen running in the lab" width="522" height="914" />
        </div>
      </div>
    </section>

    <section class="section-block" id="options">
      <div class="container">
        <div class="section-heading section-heading-center">
          <h2>Three ways to test</h2>
        </div>
        <div class="option-grid">
          <article class="step-card option-card">
            <div class="step-icon">${icon('cloud', 24)}</div>
            <h3>Cloud Android</h3>
            <p>Your own GitHub Codespace. Lite video and touch. We do not host it.</p>
            <ul class="option-list">
              <li>${icon('check', 16)} About 30 hours a month free</li>
              <li>${icon('check', 16)} No card</li>
              <li>${icon('check', 16)} GitHub sign-in</li>
            </ul>
            <div class="option-actions">
              <a class="button button-primary" href="https://emuly.xyz" target="_blank" rel="noopener noreferrer">Start cloud ${icon('arrow-right', 20)}</a>
              <a class="button button-secondary" href="https://github.com/codewarnab/emuly" target="_blank" rel="noopener noreferrer">GitHub / self-host ${icon('external-link', 16)}</a>
            </div>
          </article>
          <article class="step-card option-card">
            <div class="step-icon">${icon('globe', 24)}</div>
            <h3>In-browser Android</h3>
            <p>Android runs in this tab. No account, no phone.</p>
            <ul class="option-list">
              <li>${icon('check', 16)} About 440 MB first visit</li>
              <li>${icon('check', 16)} Needs strong RAM</li>
              <li>${icon('check', 16)} Chrome or Edge</li>
            </ul>
            <div class="option-actions">
              <a class="button button-secondary" href="/lab" data-nav>Open in browser ${icon('arrow-right', 20)}</a>
              <a class="button button-secondary" href="https://android-lab-runtime.pages.dev" target="_blank" rel="noopener noreferrer">Open runtime ${icon('external-link', 16)}</a>
            </div>
          </article>
          <article class="step-card option-card">
            <div class="step-icon">${icon('smartphone', 24)}</div>
            <h3>Real phone</h3>
            <p>Mirror your own phone with Paneless.</p>
            <ul class="option-list">
              <li>${icon('check', 16)} Windows and Linux</li>
              <li>${icon('check', 16)} USB or Wi-Fi</li>
              <li>${icon('check', 16)} Local only</li>
            </ul>
            <div class="option-actions">
              <a class="button button-secondary" href="https://github.com/Stiviemain/paneless/releases" target="_blank" rel="noopener noreferrer">Use my phone ${icon('arrow-right', 20)}</a>
              <a class="button button-secondary" href="https://github.com/Stiviemain/paneless" target="_blank" rel="noopener noreferrer">Paneless on GitHub ${icon('external-link', 16)}</a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section-block" id="start">
      <div class="container">
        <div class="section-heading">
          <h2>Start in three steps</h2>
        </div>
        <ol class="start-steps">
          <li><span class="start-step-number">1</span><div><h3>Sign in with GitHub</h3><p>Codespace access only. Never your repositories.</p></div></li>
          <li><span class="start-step-number">2</span><div><h3>Your phone boots</h3><p>Android starts in your own cloud space.</p></div></li>
          <li><span class="start-step-number">3</span><div><h3>Install and test</h3><p>Drop an APK. Watch, touch, stop anytime.</p></div></li>
        </ol>
        <p class="honest-line">${icon('shield-check', 20)} Nothing here is unlimited. Cloud hours belong to your GitHub account.</p>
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
