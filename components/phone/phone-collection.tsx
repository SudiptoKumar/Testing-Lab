"use client";
import { phoneHref } from "@/lib/shared/keyboard";
import { startTransition, useEffect, useState, ViewTransition } from "react";
import Link from "next/link";
import type { PhoneRow } from "@/lib/shared/fixtures";
import { PhoneCard } from "@/components/phone/phone-card";
import { PhoneMutation, KeepPhone } from "@/components/phone/phone-mutations";
import type { Retention } from "@/lib/data/retention";
import { PILL_LABEL, Pill } from "@/components/ui/pill";
import { ArrowRight, Clock, LayoutGrid, List } from "lucide-react";
import s from "@/components/console.module.css";

type Item = { card: PhoneRow; state: string; codespace: string | null; lastUsed: string | null; retention: Retention | null };
export function PhoneCollection({ phones, userId }: { phones: Item[]; userId: number }) {
  const [choice, setChoice] = useState<"grid" | "list" | null>(null);
  const key = `emuly-phone-view-${userId}`;
  useEffect(() => {
    try {
      const value = localStorage.getItem(key);
      setChoice(value === "grid" || value === "list" ? value : null);
    } catch { /* The automatic view still works when storage is unavailable. */ }
  }, [key]);
  // Name the screen type only when the phones differ; with one type it is noise.
  const mixed = new Set(phones.map(phone => phone.card.screen)).size > 1;
  const view = choice ?? (phones.length > 6 ? "list" : "grid");
  function choose(value: "grid" | "list") {
    // A transition lets <ViewTransition> morph each phone between the grid and the list.
    startTransition(() => setChoice(value));
    try { localStorage.setItem(key, value); } catch { /* Keep this session's choice. */ }
  }
  return <section aria-label="Phones">
    <div className={s.collectionTools} role="group" aria-label="Phone view">
      <button type="button" className={s.viewToggle} aria-pressed={view === "grid"} aria-label="Card grid" title="Card grid" onClick={() => choose("grid")}>
        <LayoutGrid size={16} strokeWidth={1.75} aria-hidden />
      </button>
      <button type="button" className={s.viewToggle} aria-pressed={view === "list"} aria-label="Compact list" title="Compact list" onClick={() => choose("list")}>
        <List size={16} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
    {view === "grid" ? <div className={s.grid}>{phones.map(phone => <ViewTransition key={phone.card.id} name={`phone-${phone.card.id}`} share="phone-morph" default="none"><div><PhoneCard phone={phone.card} showScreen={mixed} controlState={phone.state} retention={phone.retention} codespace={phone.codespace} /></div></ViewTransition>)}</div>
      : <ul className={s.phoneList}>{phones.map(phone => <ViewTransition key={phone.card.id} name={`phone-${phone.card.id}`} share="phone-morph" default="none"><li className={s.phoneRow}>
        <div><Link className={s.name} href={phoneHref(phone.card.id)}>{phone.card.name}</Link><Pill kind={phone.card.state}>{phone.card.statusLabel ?? PILL_LABEL[phone.card.state]}</Pill>{mixed && <span className={s.screenTag}>{phone.card.screen}</span>}</div>
        <div className={s.rowDetails}><span><Clock size={16} strokeWidth={1.75} aria-hidden /> Last used: {phone.lastUsed ? `${phone.lastUsed.slice(0, 16).replace("T", " ")} UTC` : "Not recorded"}</span>{phone.retention && <>
          <span className={phone.retention.warning ? s.retentionWarning : undefined}>{phone.retention.message}</span>
          {phone.retention.canKeep && phone.state !== "keeping" && <KeepPhone id={phone.card.id} />}
        </>}</div>
        <div className={s.acts}><PhoneMutation id={phone.card.id} state={phone.state} /><Link className={s.cardLink} href={phoneHref(phone.card.id)}>Open phone<ArrowRight size={16} strokeWidth={1.75} aria-hidden /></Link></div>
      </li></ViewTransition>)}</ul>}
  </section>;
}
