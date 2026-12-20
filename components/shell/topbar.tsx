import Link from "next/link";
import { CopyName } from "@/components/shell/copy-name";
import { CommandHint } from "@/components/shell/keyboard-tools";
import s from "@/components/console.module.css";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { UserMenu } from "@/components/shell/user-menu";


export function Brand() {
  return (
    <Link href="/" className={s.brand}>
      <svg className={s.dot} viewBox="0 0 256 256" aria-hidden="true"><rect x="8" y="8" width="240" height="240" rx="56" fill="#101828" /><rect x="78" y="38" width="100" height="180" rx="26" fill="none" stroke="#ffffff" strokeWidth="16" /><path d="M104 82 92 62M152 82l12-20" stroke="#027a6b" strokeWidth="10" strokeLinecap="round" /><path d="M96 126v-16a32 32 0 0 1 64 0v16z" fill="#027a6b" /><circle cx="114" cy="105" r="7" fill="#fff" /><circle cx="142" cy="105" r="7" fill="#fff" /><circle cx="128" cy="176" r="8" fill="#027a6b" /></svg>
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
