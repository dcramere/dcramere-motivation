/**
 * Generic CSV feed adapter.
 *
 * Use this when a store gives you (or you're authorized to export) a product
 * feed: an affiliate CSV, a data-partnership export, a manual spreadsheet,
 * etc. This adapter does not fetch anything itself — it only parses a local
 * file — so it carries no scraping/compliance risk.
 *
 * Expected CSV columns (header row required):
 *   store,name,category,subcategory,price,sizes,colors,roomTypes,style,
 *   description,image,sourceUrl
 *
 * - sizes / colors / roomTypes / style are pipe-separated, e.g. "Twin|Full|Queen"
 * - category must be one of import/schema.js CATEGORIES
 */

const fs = require('fs');
const path = require('path');
const { CATEGORIES } = require('../schema');

function parseCsvLine(line) {
  // Minimal CSV parser: handles quoted fields with commas, no embedded newlines.
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function slugify(...parts) {
  return parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function buildAdapter(csvPath, storeNameOverride) {
  const meta = {
    id: `csv:${path.basename(csvPath)}`,
    name: storeNameOverride || `CSV feed (${path.basename(csvPath)})`,
    sourceUrl: null,
    compliance: {
      isLiveScrape: false,
      robotsChecked: null,
      allowed: true,
      notes: 'Local file import. Confirm you have the right to use this data before importing.',
    },
  };

  async function fetchProducts() {
    const raw = fs.readFileSync(csvPath, 'utf8');
    const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const rows = lines.slice(1).map(parseCsvLine);

    return rows.map((cols, idx) => {
      const row = {};
      headers.forEach((h, i) => { row[h] = cols[i] || ''; });

      const category = row.category.toLowerCase().trim();
      const store = storeNameOverride || row.store || 'Unknown Store';

      return {
        id: slugify(store, row.name, idx),
        store,
        storeTier: 'unknown',
        name: row.name,
        category: CATEGORIES.includes(category) ? category : category,
        subcategory: row.subcategory || row.name,
        style: (row.style || '').split('|').filter(Boolean),
        roomTypes: (row.roomtypes || '').split('|').filter(Boolean),
        price: Number(row.price) || 0,
        currency: 'USD',
        sizes: (row.sizes || '').split('|').filter(Boolean),
        colors: (row.colors || '').split('|').filter(Boolean),
        rating: null,
        inStock: true,
        description: row.description || '',
        image: { category, seed: idx },
        sourceUrl: row.sourceurl || null,
      };
    });
  }

  return { meta, fetchProducts };
}

module.exports = { buildAdapter };
