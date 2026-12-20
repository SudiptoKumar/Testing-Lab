import type { Article } from "./article";

export const PRICING: Article = {
  path: "/pricing",
  title: "Android Testing Lab pricing: free",
  description: "Android Testing Lab is free. It has no plans and needs no credit card. Phones run on the Codespaces hours in your GitHub plan: about 30 h a month on GitHub Free and about 45 h on Pro.",
  answer: "[Android Testing Lab](/) is free. It has no plans, no paid tier and needs no credit card. Each phone runs in a GitHub Codespace on your own account, so it uses the Codespaces hours that your GitHub plan includes: about 30 hours a month on GitHub Free and about 45 hours on GitHub Pro, on a 4-core machine.",
  published: "2026-12-06",
  updated: "2026-12-06",
  readMin: 2,
  keywords: ["Android Testing Lab pricing", "Android Testing Lab price", "is Android Testing Lab free", "free Android emulator online pricing", "Android Testing Lab cost"],
  sections: [
    { id: "what-you-pay", title: "What you pay", blocks: [
      { table: { head: ["Service", "Cost"], rows: [
        ["Android Testing Lab", "Free. No plans, no card. Limits come from GitHub: your Codespaces hours and storage are shared across your whole account, and your plan caps how many codespaces run at once"],
        ["GitHub Free", "About 30 hours of phone time a month, included"],
        ["GitHub Pro", "About 45 hours of phone time a month, included"],
        ["Self-host", "Free. MIT license. You run it on your own server"],
      ] } },
    ] },
    { id: "hours-run-out", title: "When the hours run out", blocks: [
      { list: [
        ["Default", "GitHub stops the codespace. Your phone comes back next month, with its data, if GitHub has not deleted the stopped codespace first (after 30 days by default)."],
        ["If you want more time", "Set a Codespaces spending limit on GitHub. GitHub bills you, not Android Testing Lab."],
        ["Save hours", "Stop the phone when you do not use it. A stopped phone uses no compute hours."],
      ] },
      { facts: true },
    ] },
  ],
  faq: [
    ["Is Android Testing Lab free?", "Yes. Android Testing Lab never bills you. You sign in with GitHub and give no credit card."],
    ["Why is Android Testing Lab free?", "Android Testing Lab does not host the phone. The emulator runs in your own GitHub Codespace, on hours GitHub already gives you. Android Testing Lab only starts it and streams the screen."],
    ["Will Android Testing Lab stay free?", "The code is open source under the MIT license, so you can always self-host it for free."],
    ["Is there a team or business plan?", "No. Each person uses their own GitHub account. For many devices at once, see [the comparison](/compare)."],
  ],
  related: [
    { href: "/compare", title: "Free Android emulators online, compared" },
    { href: "/run-android-emulator-in-the-cloud-free", title: "Run an Android emulator in the cloud for free" },
    { href: "/self-host", title: "Self-host Android Testing Lab" },
  ],
};
