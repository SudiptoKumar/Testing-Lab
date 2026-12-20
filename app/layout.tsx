import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Public_Sans, Sora } from "next/font/google";
import "./globals.css";
import { UIProvider } from "@/components/ui/ui-provider";
import { WebMcpLoader } from "@/components/webmcp/webmcp-loader";
import { DevServiceWorker } from "@/components/dev-service-worker";

const body = Public_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Sora({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const themeScript = `(function(){try{var q=matchMedia("(prefers-color-scheme: dark)");function apply(){var p=localStorage.getItem("atl-theme");document.documentElement.dataset.theme=p==="dark"?"dark":p==="system"&&q.matches?"dark":"light"}apply();q.addEventListener("change",apply);addEventListener("storage",apply)}catch(e){}})()`;

const TITLE = "Android Testing Lab — Test Android apps. Right here.";
const DESCRIPTION = "Sign in with GitHub, start a cloud Android phone in your own Codespace, install an APK and test it here.";

/** Defaults for every page. A page that sets its own openGraph or twitter replaces these whole,
    so pages without them (home, self-host) still get a title, description and URL in link previews. */
export const metadata: Metadata = {
  metadataBase: new URL("https://apptestlab.vercel.app"),
  applicationName: "Android Testing Lab",
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Android Testing Lab", locale: "en_US", url: "/", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// The per-request CSP nonce (proxy.ts) makes every route dynamic; with
// cacheComponents that must be declared, or prerendering fails the build.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning className={`${body.variable} ${display.variable}`}>
      <head><script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><a className="skip-link" href="#main-content">Skip to content</a><UIProvider>{children}</UIProvider><WebMcpLoader /><DevServiceWorker /></body>
    </html>
  );
}
