import { START_PENDING_DETAIL } from "./phone-lifecycle.ts";
import { START_IDENTITY_CHANGED, providerDetail, TIMEOUT_STOPPING, TIMEOUT_STOPPED, TIMEOUT_UNCONFIRMED } from "./start-policy.ts";
import type { PillKind } from "@/components/ui/pill";

type StatusPhone = {
  state: string;
  state_detail?: string | null;
  setup_failed?: number;
  android_state?: string;
  keeping?: number;
};

/** The same current status appears on cards, lists, and the phone screen. */
export function phoneStatus(phone: StatusPhone): { kind: PillKind; label: string; title: string; description: string } {
  if (phone.keeping) return { kind: "booting", label: "keeping", title: "Keeping this phone",
    description: "Renewing storage retention. The phone will stop again when this finishes." };
  if (phone.state_detail === START_IDENTITY_CHANGED)
    return { kind: "needsyou", label: "check phone", title: "Check the codespace", description: START_IDENTITY_CHANGED };
  if (phone.state === "stopping" && phone.state_detail === TIMEOUT_STOPPING)
    return { kind: "stopping", label: "timed out", title: "Startup timed out", description: TIMEOUT_STOPPING };
  if (phone.state === "stopped" && phone.state_detail === TIMEOUT_STOPPED)
    return { kind: "stopped", label: "timed out", title: "Startup timed out", description: TIMEOUT_STOPPED };
  if (phone.state === "booting" && phone.state_detail === TIMEOUT_UNCONFIRMED)
    return { kind: "needsyou", label: "check stop", title: "Stop unconfirmed", description: TIMEOUT_UNCONFIRMED };
  switch (phone.state) {
    case "stopping": return { kind: "stopping", label: "stopping", title: "Stopping the codespace",
      description: "Waiting for GitHub to finish stopping this phone." };
    case "stopped": return { kind: "stopped", label: "stopped", title: "Phone stopped",
      description: "Wake it to resume the same device." };
    case "pending": return { kind: "booting", label: "creating", title: "Creating the codespace",
      description: "Waiting for GitHub to create this phone." };
    case "booting": {
      if (phone.setup_failed) {
        return { kind: "needsyou", label: "setup failed", title: "Setup failed",
          description: phone.state_detail ?? "Phone setup failed. Setup will retry automatically." };
      }
      if (phone.state_detail && phone.state_detail !== START_PENDING_DETAIL && !providerDetail(phone.state_detail))
        return { kind: "booting", label: "setting up", title: "Setting up Android", description: phone.state_detail };
      return { kind: "booting", label: "starting", title: "Starting the codespace",
        description: phone.state_detail ?? "Checking the codespace. The Lab will retry automatically." };
    }
    case "running": {
      if (phone.android_state === "stopping") return { kind: "stopping", label: "stopping", title: "Stopping Android",
        description: "Saving Android. Then GitHub stops the codespace." };
      if (phone.android_state === "ready") return { kind: "running", label: "running", title: "Live screen", description: "Android is ready." };
      if (phone.android_state === "failed") return { kind: "needsyou", label: "Android failed", title: "Android boot failed",
        description: "The codespace is running, but Android failed to start." };
      return { kind: "booting", label: "starting Android", title: "Starting Android",
        description: "The codespace is running. Waiting for Android to finish starting." };
    }
    default: return { kind: "needsyou", label: "failed", title: "Phone unavailable",
      description: phone.state_detail ?? "The phone status is unavailable." };
  }
}

/** Clarify historical messages without rewriting the stored activity log. */
export function phoneEventMessage(message: string): string {
  if (message === "Phone ready") return "Phone runner ready";
  if (message === "Phone setup started") return "Android setup started";
  const codespaceMessages: Record<string, string> = {
    "Codespace Provisioning": "Codespace creation started",
    "Codespace Creating": "Codespace creation started",
    "Codespace Starting": "Codespace start reported by GitHub",
    "Codespace Available": "Codespace available; Android readiness checked separately",
    "Codespace ShuttingDown": "Codespace stop reported by GitHub",
    "Codespace Shutdown": "Codespace stopped",
  };
  return codespaceMessages[message] ?? message;
}
