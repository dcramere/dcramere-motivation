/**
 * Talks to the Express API when one is running (npm start). When deployed
 * as plain static assets with no backend (e.g. Cloudflare Workers assets),
 * those requests fail and every method falls back to LocalEngine, which
 * computes the same thing client-side against data/products.json.
 */

async function tryJson(promiseFactory) {
  try {
    const res = await promiseFactory();
    if (!res.ok) throw new Error(`status ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new Error('not json');
    return await res.json();
  } catch (err) {
    return null;
  }
}

const Api = {
  async getFacets() {
    const remote = await tryJson(() => fetch('/api/products/facets'));
    return remote || LocalEngine.getFacets();
  },
  async getProducts(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const remote = await tryJson(() => fetch(`/api/products?${qs.toString()}`));
    return remote || LocalEngine.getProducts(params);
  },
  async getRoomTypes() {
    const remote = await tryJson(() => fetch('/api/recommend/room-types'));
    return remote || LocalEngine.getRoomTypes();
  },
  async recommend(payload) {
    const remote = await tryJson(() =>
      fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    );
    return remote || LocalEngine.recommend(payload);
  },
};

window.Api = Api;
