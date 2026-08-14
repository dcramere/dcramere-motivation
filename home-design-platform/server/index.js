const path = require('path');
const fs = require('fs');
const express = require('express');
const { buildProductsRouter } = require('./routes/products');
const { buildRecommendRouter } = require('./routes/recommend');

const DATA_PATH = path.join(__dirname, '..', 'data', 'products.json');
const PORT = process.env.PORT || 4173;

let products = [];
function loadProducts() {
  products = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  console.log(`Loaded ${products.length} products from ${path.relative(process.cwd(), DATA_PATH)}`);
}
loadProducts();

const app = express();
app.use(express.json());

app.use('/api/products', buildProductsRouter(() => products));
app.use('/api/recommend', buildRecommendRouter(() => products));

app.get('/api/health', (req, res) => res.json({ ok: true, products: products.length }));

// Dev convenience: reload the catalog from disk without restarting the server.
app.post('/api/reload', (req, res) => {
  loadProducts();
  res.json({ ok: true, products: products.length });
});

app.use(express.static(path.join(__dirname, '..', 'public')));

app.listen(PORT, () => {
  console.log(`Home Design Platform running at http://localhost:${PORT}`);
});
