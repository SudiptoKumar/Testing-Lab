// Free scheduler: Cloudflare Workers Cron (every minute) -> GET /api/cron.
// The secret lives only in the Worker secret store and in Vercel env, set by
// the owner. 409 means another scheduler pass holds the lease: that is OK.
export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      const res = await fetch(`${env.APP_ORIGIN}/api/cron`, {
        headers: { authorization: `Bearer ${env.CRON_SECRET}` },
      });
      if (!res.ok && res.status !== 409) throw new Error(`cron ping failed: ${res.status}`);
    })());
  },
};
