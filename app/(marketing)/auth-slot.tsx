"use client";

import { useSyncExternalStore } from "react";
import { NavAuth } from "@/components/marketing/nav-auth";
import styles from "./landing.module.css";

const subscribe = () => () => {};

// Reserve the signed-in width without emitting NavAuth's inline server placeholder under CSP.
export function AuthSlot({ selfHost }: { selfHost: boolean }) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? (
    <NavAuth selfHost={selfHost} />
  ) : (
    <span className={styles.reserve} aria-hidden="true">
      Console
    </span>
  );
}
