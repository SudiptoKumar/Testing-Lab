import Link from "next/link";
import { CopyName } from "@/components/shell/copy-name";
import { CommandHint } from "@/components/shell/keyboard-tools";
import s from "@/components/console.module.css";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { UserMenu } from "@/components/shell/user-menu";


export function Brand() {
  return (
    <Link href="/" className={s.brand}>
      <img className={s.dot} src="/icon.svg" alt="" width={22} height={22} style={{ borderRadius: 6 }} />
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
