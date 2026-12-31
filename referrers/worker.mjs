// Retain only the promised daily expiry of previously aggregated counts.
export default {
  async scheduled(event, env) {
    await env.DB.prepare("DELETE FROM ad_referrers WHERE day < date('now','+9 hours','-29 days')").run();
  },
  fetch() {
    return new Response(null, { status: 410 });
  }
};
