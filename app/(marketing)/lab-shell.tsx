import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/shell/topbar";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { SELF_HOST } from "../../lib/selfhost";
import { AuthSlot } from "./auth-slot";
import styles from "./landing.module.css";
import tokens from "./tokens.module.css";

export const cloud = "/login?next=/app";
const siteName = "Android Testing Lab";

export function labMetadata(
  path: string,
  title: string,
  description: string,
): Metadata {
  const url = new URL(path, "https://apptestlab.vercel.app").href;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName,
      locale: "en_US",
      url,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

function LabHeader({ guide, textHeader }: { guide: boolean; textHeader?: boolean }) {
  return (
    <header className={styles.header}>
      <nav aria-label="Main" className={styles.nav}>
        <Brand />
        <div className={styles.controls}>
          <ThemeToggle textOnly={textHeader} />
          {guide ? (
            <Link prefetch={false} href="/#ways-to-test">
              All options
            </Link>
          ) : (
            <AuthSlot selfHost={SELF_HOST} />
          )}
        </div>
      </nav>
    </header>
  );
}

function LabFooter({ guide }: { guide: boolean }) {
  return (
    <footer className={styles.footer}>
      <span>Android Testing Lab</span>
      <nav aria-label="Footer">
        {guide && (
          <Link prefetch={false} href="/">
            Home
          </Link>
        )}
        <Link prefetch={false} href="/faq">
          FAQ
        </Link>
        <Link prefetch={false} href="/privacy">
          Privacy
        </Link>
        {!guide && (
          <a
            href="https://github.com/codewarnab/emuly"
            target="_blank"
            rel="noopener noreferrer"
          >
            Built on Emuly by codewarnab (MIT)
          </a>
        )}
      </nav>
    </footer>
  );
}

export function LabShell({
  children,
  guide = false,
  textHeader,
}: {
  children: ReactNode;
  guide?: boolean;
  textHeader?: boolean;
}) {
  return (
    <div className={tokens.lab}>
      <LabHeader guide={guide} textHeader={textHeader} />
      <main
        id="main-content"
        tabIndex={-1}
        className={guide ? styles.guide : styles.wrap}
      >
        {children}
      </main>
      <LabFooter guide={guide} />
    </div>
  );
}
