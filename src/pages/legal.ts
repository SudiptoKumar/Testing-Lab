import { icon } from '../ui/icons.js';

export function renderPrivacy(): string {
  return `
    <section class="page-intro"><div class="container page-intro-inner"><div><p class="eyebrow">LEGAL DRAFT / REVIEW REQUIRED</p><h1>Privacy notice</h1><p>Draft for product review. This is not legal advice or a statement of regulatory compliance.</p></div><span class="capability-tag tag-next">Not approved</span></div></section>
    <section class="legal-section"><div class="container legal-document">
      <div class="notice notice-warning"><span>${icon('circle-alert', 20)}</span><p><strong>Legal review required.</strong> The operating entity, legal region, retention policy and final runtime hosting arrangement have not been confirmed. Do not publish this draft as a final privacy policy.</p></div>
      <p class="legal-updated">Draft version 0.1 · 17 December 2026</p>
      <h2>1. What this release does</h2><p>Android Lab is a browser-based interface for inspecting a selected APK and opening a separate Android runtime. The current release does not require an account and does not provide a server-side APK upload endpoint.</p>
      <h2>2. APK files and inspection</h2><p>When you select an APK, the browser reads the file locally to calculate a SHA-256 digest and inspect its ZIP central directory for native ABI folders. The file is not sent to Android Lab servers by this website. If you choose to open the separate WasmDroid runtime, that runtime is operated separately and has its own processing, storage and network behavior. Review its current documentation before using it.</p>
      <h2>3. Reports and browser storage</h2><p>JSON reports are generated in the browser and downloaded to your device. This release does not intentionally send report contents to an analytics service. The separate runtime may use browser storage such as the Origin Private File System for its Android image and saved device state.</p>
      <h2>4. Third-party services</h2><p>The runtime link currently points to the upstream WasmDroid service. Opening it takes you to a different origin subject to that service's policies. No analytics, advertising or third-party tracking scripts are included in this website source.</p>
      <h2>5. Security and untrusted applications</h2><p>APK files are executable software. Only test applications you trust, and do not assume that browser isolation makes a malicious application harmless. Do not use this release to test applications containing personal or confidential data.</p>
      <h2>6. Contact and operator details</h2><p>Operator identity, contact address, governing law and data-protection contact details must be added after the project owner confirms the operating entity and legal region.</p>
      <h2>7. Changes</h2><p>This draft must be updated before release if accounts, analytics, server-side uploads, cloud Android workers or additional third-party services are introduced.</p>
    </div></section>
  `;
}

export function renderTerms(): string {
  return `
    <section class="page-intro"><div class="container page-intro-inner"><div><p class="eyebrow">LEGAL DRAFT / REVIEW REQUIRED</p><h1>Terms of use</h1><p>Draft for product review. Not a contract and not legal advice.</p></div><span class="capability-tag tag-next">Not approved</span></div></section>
    <section class="legal-section"><div class="container legal-document">
      <div class="notice notice-warning"><span>${icon('circle-alert', 20)}</span><p><strong>Legal review required.</strong> The legal region, operating entity, liability position and third-party runtime terms have not been confirmed.</p></div>
      <p class="legal-updated">Draft version 0.1 · 17 December 2026</p>
      <h2>1. Service description</h2><p>Android Lab provides browser-side APK metadata inspection, browser capability checks, report export and a link to a separately operated Android runtime. Features may change during development.</p>
      <h2>2. Your applications</h2><p>You are responsible for having the rights and permissions needed to test each application. Do not upload, install or test software that you are not authorized to use. The current website inspector reads the selected file locally; the separate runtime may require you to select the APK again.</p>
      <h2>3. No compatibility guarantee</h2><p>APK ABI detection is a limited inspection, not a guarantee that an application will install, launch or work. Runtime behavior depends on browser capabilities, available memory, graphics support, Android version and application requirements.</p>
      <h2>4. Third-party runtime</h2><p>The Android runtime is a separate service. It may have its own terms, privacy notice, availability limits, network routing and storage behavior. Android Lab does not control or warrant that service.</p>
      <h2>5. Prohibited use</h2><p>Do not use the service to distribute malware, compromise systems, evade lawful security controls, violate intellectual-property rights or access data without authorization.</p>
      <h2>6. Availability and risk</h2><p>The software is provided as a development tool. Test environments may fail, reset or lose state. Keep independent backups and do not rely on this release for production decisions or safety-critical testing.</p>
      <h2>7. Operator and governing law</h2><p>The operating entity, contact information, governing law, dispute process and final liability terms must be completed by the owner after legal review.</p>
    </div></section>
  `;
}
