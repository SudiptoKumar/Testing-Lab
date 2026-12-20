import Link from "next/link";
import type { Metadata } from "next";
import { Brand } from "@/components/shell/topbar";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { NavAuth } from "@/components/marketing/nav-auth";
import { SELF_HOST } from "../../lib/selfhost";
import { SITE_DESCRIPTION, SITE_TITLE } from "../../lib/site-content";
import s from "./landing.module.css";

export const metadata: Metadata = {
  title: SITE_TITLE, description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Android Testing Lab", locale: "en_US", url: "/", title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
};

export default function LandingPage() {
  return <div className={s.root}>
    <nav className={s.nav} aria-label="Main"><Brand /><div><ThemeToggle /><NavAuth selfHost={SELF_HOST} /></div></nav>
    <main id="main-content" tabIndex={-1} className={s.wrap}>
      <section className={s.hero}>
        <div>
          <h1>Test Android apps. Right here.</h1>
          <p className={s.lead}>Sign in with GitHub. Start a cloud Android phone in your own Codespace. Install your APK, touch the screen and take screenshots — all inside this website.</p>
          <div className={s.cta}>
            <Link className={s.primary} href="/login?next=/app"><svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>Sign in with GitHub</Link>
            <Link className={s.gh} href="/app">Open my phones</Link>
          </div>
          <p className={s.note}> Codespaces access only. No repo access.  About 30 phone-hours a month on GitHub Free. Nothing here is unlimited.</p>
          <ol className={s.steps}>
            <li><strong>Sign in</strong><span>Your GitHub account, your hours.</span></li>
            <li><strong>Start phone</strong><span>Create, start, stop or delete here.</span></li>
            <li><strong>Drop APK</strong><span>Install, touch, screenshot here.</span></li>
          </ol>
        </div>
        <div className={s.device}><div className={s.phoneFrame}><img src="/wallpaper-a.png" alt="Android phone home screen" /></div></div>
      </section>
      <section className={s.facts} aria-label="Ways to test">
        <div><strong>Cloud Android</strong><span>Main way. Runs in your Codespace, streamed here.</span><span> Sign-in, APK and screenshot inside</span></div>
        <div><strong>In-browser Android</strong><span>Secondary. No account, heavy first download.</span></div>
        <div><strong>Real phone</strong><span>Secondary. Mirror your own phone locally.</span></div>
      </section>
    </main>
    <footer className={s.footer}><span>Android Testing Lab — your codespace, your phone.</span><nav aria-label="Footer"><Link href="/faq">FAQ</Link><Link href="/privacy">Privacy</Link><a href="https://github.com/codewarnab/emuly" target="_blank" rel="noopener noreferrer">Built on Emuly by codewarnab (MIT)</a></nav></footer>
  </div>;
}
