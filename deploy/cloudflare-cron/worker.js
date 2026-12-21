// Only send the scheduler credential to this deployment. Do not follow redirects.
export async function tick(env, request = fetch) {
  const origin = "https://apptestlab.vercel.app";
  if (env.APP_ORIGIN !== origin || !env.CRON_SECRET?.trim()) throw new Error("Missing or incorrect scheduler configuration");
  const response = await request(origin + "/api/cron", {
    method: "GET", redirect: "error", signal: AbortSignal.timeout(55000),
    headers: { authorization: "Bearer " + env.CRON_SECRET, "cache-control": "no-store" },
  });
  if (response.status === 409) return "busy";
  if (response.status !== 200) throw new Error("Scheduler returned HTTP " + response.status);
  const result = await response.json();
  if (result.ok !== true || result.off) throw new Error("Scheduler disabled or unsuccessful");
  return "completed";
}

export default {
  scheduled(_event, env, ctx) {
    ctx.waitUntil(tick(env));
  },
};
