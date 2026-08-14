const express = require('express');
const { CATEGORIES } = require('../../import/schema');

function buildProductsRouter(getProducts) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const products = getProducts();
    const { category, store, minPrice, maxPrice, size, color, roomType, style, q } = req.query;

    let results = products;

    if (category) {
      const wanted = String(category).split(',');
      results = results.filter((p) => wanted.includes(p.category));
    }
    if (store) {
      const wanted = String(store).split(',');
      results = results.filter((p) => wanted.includes(p.store));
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

    res.json({ total: results.length, products: results });
  });

  router.get('/facets', (req, res) => {
    const products = getProducts();
    res.json({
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
    });
  });

  router.get('/:id', (req, res) => {
    const product = getProducts().find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  });

  return router;
}

module.exports = { buildProductsRouter };
