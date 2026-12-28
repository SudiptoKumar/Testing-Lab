import { proofRecorded } from "./own-pc/access";
import Link from "next/link";
import { preload } from "react-dom";
import { SITE_DESCRIPTION, SITE_TITLE } from "../../lib/site-content";
import { GitHubMark } from "./github-mark";
import { cloud, labMetadata, LabShell } from "./lab-shell";
import s from "./landing.module.css";

export const metadata = labMetadata("/", SITE_TITLE, SITE_DESCRIPTION);

const options = [
  {
    title: "Cloud Android",
    detail: "Run a phone in your GitHub Codespace and control it here.",
    action: "Start cloud phone",
    href: cloud,
  },
  {
    title: "In-browser Android",
    detail: "Run Android in a desktop tab. The first download is about 440 MB.",
    action: "See browser requirements",
    href: "/in-browser",
  },
  {
    title: "Real phone",
    detail: "Mirror your Android phone on Windows, macOS or Linux with one command.",
    action: "Set up phone mirroring",
    href: "/real-phone",
  },
  {
    title: "AI Testers",
    detail: "20 AI users test your app in parallel. Android + iOS. Model cost applies.",
    action: "See AI tester setup",
    href: "/ai-testers",
  },
  ...(proofRecorded() ? [{
    title: "Own PC",
    detail: "Run a private Android session on a computer you manage.",
    action: "Set up Own PC", href: "/own-pc",
  }] : []),
];

function CloudSteps() {
  return (
    <ol className={s.steps}>
      <li>
        <strong>Sign in</strong>
        <span>Use your GitHub account.</span>
      </li>
      <li>
        <strong>Start a phone</strong>
        <span>Create or resume a phone.</span>
      </li>
      <li>
        <strong>Drop your APK</strong>
        <span>Install and test your app.</span>
      </li>
    </ol>
  );
}

function CloudIntro() {
  preload("/wallpaper-a.png", { as: "image", fetchPriority: "high" });
  return (
    <section className={s.hero} aria-labelledby="lab-title">
      <div className={s.intro}>
        <h1 id="lab-title">
          Test Android apps. <span>Right here.</span>
        </h1>
        <p className={s.lead}>
          Sign in with GitHub. Start a cloud Android phone in your own
          Codespace. Install your APK, touch the screen and take screenshots
          here.
        </p>
        <div className={s.cta}>
          <a className={s.primary} href={cloud}>
            <GitHubMark />
            Sign in with GitHub
          </a>
          <Link prefetch={false} className={s.secondary} href="/app">
            Open my phones
          </Link>
        </div>
        <p className={s.note}>
          Codespaces access only. No repository access. Usage counts toward your
          GitHub allowance.
        </p>
        <CloudSteps />
      </div>
      <div className={s.phoneFrame}>
        <picture>
          <img
            src="/wallpaper-a.png"
            width="522"
            height="914"
            alt="Android phone home screen"
            fetchPriority="high"
          />
        </picture>
      </div>
    </section>
  );
}

function TestOptions() {
  return (
    <section
      id="ways-to-test"
      className={s.options}
      aria-labelledby="options-title"
      tabIndex={-1}
    >
      <h2 id="options-title">Choose how to test</h2>
      <div className={s.facts}>
        {options.map(({ title, detail, action, href }) => (
          <a key={href} href={href} className={s.factCard}>
            <h3>{title}</h3>
            <p>{detail}</p>
            <span className={s.factAction}>{action}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <LabShell>
      <CloudIntro />
      <TestOptions />
    </LabShell>
  );
}
