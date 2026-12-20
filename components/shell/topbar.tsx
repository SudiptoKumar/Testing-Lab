import Link from "next/link";
import { CopyName } from "@/components/shell/copy-name";
import { CommandHint } from "@/components/shell/keyboard-tools";
import s from "@/components/console.module.css";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { UserMenu } from "@/components/shell/user-menu";


export function Brand() {
  return (
    <Link href="/" className={s.brand}>
      <svg className={s.dot} viewBox="0 0 256 256" aria-hidden="true"><rect x="13" y="13" width="230" height="230" rx="56" fill="#ffffff" stroke="#101828" strokeWidth="10" /><path d="M108 66 92 40M148 66l16-26" stroke="#027a6b" strokeWidth="12" strokeLinecap="round" /><circle cx="90" cy="36" r="10" fill="#027a6b" /><circle cx="166" cy="36" r="10" fill="#027a6b" /><path d="M128 62l70 142h-36l-34-76-34 76H58z" fill="#101828" /><rect x="96" y="164" width="64" height="18" fill="#027a6b" /></svg>
      Android Testing Lab
    </Link>
  );
}

export function Avatar({ initials, login, avatarUrl }: { initials: string; login: string; avatarUrl?: string | null }) {
  return <UserMenu initials={initials} login={login} avatarUrl={avatarUrl} />;
}

export function Topbar({
  nav,
  breadcrumb,
  children,
}: {
  /** main nav labels; "on" marks the active one */
  nav?: Array<{ label: string; on?: boolean }>;
  /** breadcrumb on phone pages: ["Phones", "phone-quiet-falcon"] */
  breadcrumb?: string[];
  /** right side (quota chip, pill, buttons, avatar) */
  children: React.ReactNode;
}) {
  return (
    <header className={s.topbar}>
      <Brand />
      {nav && (
        <nav className={s.topnav} aria-label="Main">
          {nav.map((n) => (
            <Link href={n.label === "Phones" ? "/app" : n.label === "Usage" ? "/app#usage" : n.label === "Settings" ? "/app/settings/hours" : "/app#phones"} key={n.label} className={n.on ? s.on : ""}>
              {n.label}
            </Link>
          ))}
        </nav>
      )}
      {breadcrumb && (
        <nav className={`${s.topnav} ${s.crumb}`} aria-label="Breadcrumb">
          <Link href="/app">Phones</Link>
          
          <CopyName name={breadcrumb[breadcrumb.length - 1]} />
        </nav>
      )}
      <div className={s.spacer} />
      <CommandHint />
      <ThemeToggle />
      {children}
    </header>
  );
}
