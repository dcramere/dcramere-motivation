/**
 * Client-side stand-in for the /api/* routes, used when there's no backend
 * to call (a plain static deploy, e.g. Cloudflare Workers assets). Loads
 * data/products.json once and answers the same shapes the Express API
 * returns, so api.js can fall back to this transparently.
 */

const CATEGORIES = ['beds', 'tables', 'mirrors', 'lamps', 'cabinets', 'furniture', 'electronics'];

const LocalEngine = (() => {
  let productsPromise = null;

  function loadProducts() {
    if (!productsPromise) {
      productsPromise = fetch('data/products.json').then((r) => r.json());
    }
    return productsPromise;
  }

  async function getFacets() {
    const products = await loadProducts();
    return {
      categories: CATEGORIES,
      stores: [...new Set(products.map((p) => p.store))].sort(),
      colors: [...new Set(products.flatMap((p) => p.colors))].sort(),
      sizes: [...new Set(products.flatMap((p) => p.sizes))].sort(),
      roomTypes: [...new Set(products.flatMap((p) => p.roomTypes))].sort(),
      styles: [...new Set(products.flatMap((p) => p.style))].sort(),
      priceRange: {
        min: Math.min(...products.map((p) => p.price)),
        max: Math.max(...products.map((p) => p.price)),
      },
    };
  }

  async function getProducts(params = {}) {
    const products = await loadProducts();
    let results = products;
    const { category, store, minPrice, maxPrice, size, color, roomType, style, q } = params;

    if (category) {
      const wanted = String(category).split(',').filter(Boolean);
      if (wanted.length) results = results.filter((p) => wanted.includes(p.category));
    }
    if (store) {
      const wanted = String(store).split(',').filter(Boolean);
      if (wanted.length) results = results.filter((p) => wanted.includes(p.store));
    }
    if (minPrice) results = results.filter((p) => p.price >= Number(minPrice));
    if (maxPrice) results = results.filter((p) => p.price <= Number(maxPrice));
    if (size) results = results.filter((p) => p.sizes.includes(size));
    if (color) results = results.filter((p) => p.colors.includes(color));
    if (roomType) results = results.filter((p) => p.roomTypes.includes(roomType));
    if (style) results = results.filter((p) => p.style.includes(style));
    if (q) {
      const needle = String(q).toLowerCase();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          p.subcategory.toLowerCase().includes(needle) ||
          p.description.toLowerCase().includes(needle)
      );
    }

    return { total: results.length, products: results };
  }

  async function getRoomTypes() {
    return { roomTypes: Object.keys(window.LocalRecommender.ROOM_PLANS) };
  }

  async function recommend(payload) {
    const products = await loadProducts();
    return window.LocalRecommender.recommend(products, payload);
  }

  return { getFacets, getProducts, getRoomTypes, recommend };
})();

window.LocalEngine = LocalEngine;
