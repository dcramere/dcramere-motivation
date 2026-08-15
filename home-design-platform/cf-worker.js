// Pure static-asset deploy: no server-side API on Cloudflare. The frontend
// (public/js/api.js) detects that /api/* isn't available and falls back to
// public/js/local-engine.js, which runs the same catalog/recommender logic
// in the browser against public/data/products.json.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
