import type { Article } from "./article";

// Appetize facts from appetize.io/pricing, checked 6 Dec 2026 (see lib/compare-content.ts). Check again before each update.

export const APPETIZE_ALTERNATIVES: Article = {
  path: "/alternatives/appetize",
  title: "Appetize alternatives (2026)",
  description: "Free and paid alternatives to Appetize: Android Testing Lab, BrowserStack, Genymotion Cloud, Firebase Test Lab and the local Android Studio emulator, with free time, limits and when each one fits.",
  answer: "Appetize streams Android and iOS apps in the browser. It is good for short demos and embeds, but the free plan gives 30 minutes a month in 3-minute sessions. For a free Android emulator with no session limit, use [Android Testing Lab](/): about 30 hours a month in your own GitHub Codespace. For iOS demos, Appetize is still the better choice.",
  published: "2026-12-06",
  updated: "2026-12-06",
  readMin: 4,
  keywords: ["Appetize alternatives", "Appetize alternative free", "free Appetize alternative", "Appetize.io alternative", "app streaming in browser free"],
  sections: [
    { id: "comparison", title: "Comparison", blocks: [
      { table: { head: ["Tool", "Type", "Free time (check the vendor)", "Best for"], us: "Android Testing Lab", rows: [
        ["Android Testing Lab", "Android 16 emulator in your own GitHub Codespace", "About 30 h a month on GitHub Free. No session limit", "Daily development, AI coding agents, manual tests"],
        ["[Appetize](https://appetize.io/pricing)", "Android and iOS apps streamed in the browser", "30 min a month, 3-min sessions. Paid from about $59 a month", "Demos and embeds on a website"],
        ["[BrowserStack App Live](https://www.browserstack.com/pricing?product=app-live)", "Real phones", "One-time trial, then from about $39 a month", "Tests on real hardware"],
        ["Genymotion Cloud", "Cloud Android emulators", "1 h trial on request, then $0.06 a minute (SaaS, checked 8 Dec 2026)", "QA teams, CI at scale"],
        ["Firebase Test Lab", "Automated tests on real and virtual devices", "Free daily quota", "Espresso and Robo tests"],
        ["Android Studio Emulator", "Local", "Free", "A laptop with VT-x and 16 GB of RAM"],
      ], checked: "2026-12-06" } },
    ] },
    { id: "fits", title: "When Android Testing Lab fits", blocks: [
      { list: [
        ["You need more than a few minutes", "An Android Testing Lab phone runs as long as you need, up to the Codespaces hours in your plan."],
        ["You need adb", "Android Testing Lab gives full adb, logcat, file push and pull, and scrcpy."],
        ["You use an AI coding agent", "Claude Code, Codex or Cursor can start a phone, install your APK, tap and take screenshots. See [Android for AI agents](/android-mcp-for-ai-agents)."],
      ] },
    ] },
    { id: "not-fits", title: "When Android Testing Lab does not fit", blocks: [
      { list: [
        ["iOS", "Android Testing Lab runs Android only."],
        ["A public demo on your website", "Appetize makes embeds for visitors. An Android Testing Lab phone belongs to one GitHub account."],
      ] },
      { facts: true },
    ] },
  ],
  faq: [
    ["Is there a free alternative to Appetize?", "Yes. Android Testing Lab is free and has no session limit. It gives about 30 hours a month on GitHub Free. It runs Android only."],
    ["Is Android Testing Lab the same as Emulo?", "No. Emulo is a different tool for session logs. Android Testing Lab runs Android emulators."],
    ["Do I need a credit card?", "No. You sign in with GitHub. See [pricing](/pricing)."],
  ],
  related: [
    { href: "/vs/appetize", title: "Android Testing Lab vs Appetize" },
    { href: "/compare", title: "Free Android emulators online, compared" },
    { href: "/test-apk-online", title: "Install and test an APK online, without a phone" },
  ],
};

export const VS_APPETIZE: Article = {
  path: "/vs/appetize",
  title: "Android Testing Lab vs Appetize",
  description: "Android Testing Lab vs Appetize: free time, session length, platforms, adb, agent access and where each one runs, side by side.",
  answer: "Both stream a phone to your browser. [Android Testing Lab](/) is a free Android emulator in your own GitHub Codespace, with about 30 hours a month and full adb. Appetize streams Android and iOS apps, with 30 free minutes a month in 3-minute sessions, and is made for demos and embeds.",
  published: "2026-12-06",
  updated: "2026-12-06",
  readMin: 3,
  keywords: ["Android Testing Lab vs Appetize", "Appetize vs Android Testing Lab", "Appetize comparison", "free Appetize alternative"],
  sections: [
    { id: "side-by-side", title: "Side by side", blocks: [
      { table: { head: ["", "Android Testing Lab", "Appetize"], rows: [
        ["Free time", "About 30 h a month on GitHub Free, about 45 h on Pro", "30 min a month"],
        ["Session length", "No limit. The phone stops after the idle time you set", "3 minutes on the free plan"],
        ["Paid plans", "None. Android Testing Lab is free", "From about $59 a month"],
        ["Platforms", "Android 16 (API 36)", "Android and iOS"],
        ["Where it runs", "A codespace in your GitHub account", "Appetize's cloud"],
        ["adb", "Full adb, logcat and scrcpy", "Limited debug tools"],
        ["Agent access", "HTTP API, `emuly` CLI, agent skill", "REST API and JavaScript SDK"],
        ["Embed on a website", "No", "Yes"],
        ["License", "MIT, open source", "Commercial"],
      ] } },
    ] },
    { id: "pick-emuly", title: "Pick Android Testing Lab if", blocks: [
      { list: [
        ["You test for hours, not minutes", "There is no 3-minute limit."],
        ["You want to pay nothing", "The phone uses the Codespaces hours your GitHub plan already includes."],
        ["You use an AI coding agent", "The agent installs, taps, checks your app and records a video."],
      ] },
    ] },
    { id: "pick-appetize", title: "Pick Appetize if", blocks: [
      { list: [
        ["You need iOS", "Android Testing Lab runs Android only."],
        ["You want a demo on your website", "Appetize embeds the app for any visitor."],
      ] },
      { facts: true },
    ] },
  ],
  faq: [
    ["Is Android Testing Lab free?", "Yes. See [pricing](/pricing). You give no credit card."],
    ["Can I embed an Android Testing Lab phone on my website?", "No. Each phone belongs to one GitHub account. You can share a view link with a person."],
    ["Is Android Testing Lab the same as Emulo?", "No. Emulo is a different tool for session logs. Android Testing Lab runs Android emulators."],
  ],
  related: [
    { href: "/alternatives/appetize", title: "Appetize alternatives (2026)" },
    { href: "/vs/browserstack", title: "Android Testing Lab vs BrowserStack" },
    { href: "/compare", title: "Free Android emulators online, compared" },
  ],
};
