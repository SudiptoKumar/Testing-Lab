// The provider clock ends at Available. Android setup and boot have their own deadlines.
export const CHECK_START_MS = 5 * 60_000;
export const START_LIMIT_MS = 15 * 60_000;
export const STOP_RECHECK_MS = 90_000;
export const TIMEOUT_STOPPING = "Startup exceeded 15 minutes. A stop was requested to protect your hours. Waiting for confirmation.";
export const TIMEOUT_STOPPED = "The codespace stopped after the 15-minute startup limit. Wake it to try again.";
export const TIMEOUT_UNCONFIRMED = "Startup timed out. The stop is unconfirmed and hours may still be used. Choose Stop or check GitHub Codespaces.";
export const START_IDENTITY_CHANGED = "The returned codespace does not match this phone. Automatic actions are paused. Check your Codespaces on GitHub.";
export const TIMEOUT_CHECK = "Startup exceeded 15 minutes. Checking the latest status before requesting a stop. Hours may still be used.";
export const PROVIDER_RETRY = "The codespace is still starting. The Lab checked again and will request a stop at 15 minutes if it has not become available.";
export const WAKE_RETRY = "The wake request did not take effect. Retrying this codespace once.";
export const START_OBSERVED: Record<string, string> = {
  Queued: "The codespace is queued. The Lab will check again automatically.",
  Awaiting: "The codespace is waiting for resources. The Lab will check again automatically.",
  Provisioning: "The codespace is being prepared. Android setup comes next.",
  Creating: "GitHub reported creation in progress. Android setup comes next.",
  Rebuilding: "The codespace is rebuilding its development container.",
  Starting: "The codespace is starting. The Lab will check again automatically.",
};
export const IN_FLIGHT = new Set([...Object.keys(START_OBSERVED), "Unavailable"]);
export function providerDetail(detail?: string | null) {
  return !detail || Object.values(START_OBSERVED).includes(detail)
    || [TIMEOUT_CHECK, START_IDENTITY_CHANGED, TIMEOUT_UNCONFIRMED, PROVIDER_RETRY, WAKE_RETRY].includes(detail)
    || detail.startsWith("GitHub reports the codespace as Unavailable.");
}
export function needsStartRefresh(row: { state: string; android_state?: string | null; state_detail?: string | null; codespace_name?: string }): boolean {
  return ["booting", "pending", "creating", "stopping"].includes(row.state) ||
    (row.state === "running" && ["idle", "booting", "stopping"].includes(row.android_state ?? "")) ||
    (row.state === "error" && Boolean(row.codespace_name?.startsWith("pending:") && row.state_detail?.startsWith("Phone creation is unconfirmed.")));
}
