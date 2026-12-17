import { icon } from '../ui/icons.js';

export function renderHome(): string {
  return `
    <section class="hero-section">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow"><span class="eyebrow-mark"></span> ANDROID APP TESTING WORKSPACE</p>
          <h1>Inspect an APK.<br /><span class="heading-accent">Run Android in a browser.</span></h1>
          <p class="hero-description">A browser-based workspace for Android developers and AI testing agents. Inspect an APK locally, check browser readiness, then open a separately hosted Android runtime.</p>
          <div class="hero-actions">
            <a class="button button-primary" href="/lab" data-nav>Open testing lab ${icon('arrow-right', 20)}</a>
            <a class="button button-secondary" href="/agent" data-nav>AI agent setup</a>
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

    <section class="section-block section-border">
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
