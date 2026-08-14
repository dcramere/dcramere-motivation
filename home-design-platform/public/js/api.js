const Api = {
  async getFacets() {
    const res = await fetch('/api/products/facets');
    return res.json();
  },
  async getProducts(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const res = await fetch(`/api/products?${qs.toString()}`);
    return res.json();
  },
  async getRoomTypes() {
    const res = await fetch('/api/recommend/room-types');
    return res.json();
  },
  async recommend(payload) {
    const res = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Recommendation failed');
    return res.json();
  },
};

window.Api = Api;
