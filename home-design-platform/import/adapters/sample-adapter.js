/**
 * Sample/demo adapter.
 *
 * This does NOT scrape anything. It generates a synthetic catalog so the
 * platform is usable end-to-end before any real store is connected. It
 * exists to unblock development while we don't yet have a compliant way to
 * pull real inventory from a store (see ../adapters/README.md).
 */

const STORES = [
  { name: 'Sample Value Furnishings', tier: 'budget', multiplier: 0.7 },
  { name: 'Sample Home Co.', tier: 'mid', multiplier: 1.0 },
  { name: 'Sample Modern Living', tier: 'premium', multiplier: 1.6 },
];

const COLORS = ['White', 'Black', 'Walnut', 'Oak', 'Grey', 'Navy', 'Sage'];

const CATALOG = [
  // category, subcategory, base price, sizes, roomTypes, styles
  ['beds', 'Platform Bed Frame', 260, ['Twin', 'Full', 'Queen', 'King'], ['bedroom'], ['modern', 'minimalist']],
  ['beds', 'Upholstered Bed Frame', 340, ['Full', 'Queen', 'King'], ['bedroom'], ['classic', 'coastal']],
  ['beds', 'Storage Bed Frame', 420, ['Queen', 'King'], ['bedroom'], ['modern', 'industrial']],
  ['beds', 'Canopy Bed Frame', 520, ['Queen', 'King'], ['bedroom'], ['classic', 'rustic']],
  ['tables', 'Coffee Table', 140, ['Small (36in)', 'Medium (48in)', 'Large (60in)'], ['living-room'], ['modern', 'minimalist']],
  ['tables', 'Dining Table', 420, ['4-Seat', '6-Seat', '8-Seat'], ['dining-room'], ['classic', 'rustic']],
  ['tables', 'Side Table', 65, ['Small (18in)', 'Medium (22in)'], ['living-room', 'bedroom'], ['modern', 'coastal']],
  ['tables', 'Console Table', 180, ['Standard (48in)', 'Long (60in)'], ['entryway', 'living-room'], ['industrial', 'modern']],
  ['tables', 'Nightstand', 90, ['Single Drawer', 'Double Drawer'], ['bedroom'], ['modern', 'minimalist']],
  ['mirrors', 'Wall Mirror', 75, ['Small (20in)', 'Medium (30in)', 'Large (40in)'], ['living-room', 'entryway', 'bathroom'], ['modern', 'classic']],
  ['mirrors', 'Full-Length Mirror', 110, ['Standard (63in)', 'Tall (71in)'], ['bedroom'], ['minimalist', 'modern']],
  ['mirrors', 'Vanity Mirror', 95, ['Tabletop', 'Wall-Mounted'], ['bedroom', 'bathroom'], ['classic', 'coastal']],
  ['lamps', 'Floor Lamp', 85, ['Standard (58in)', 'Tall (65in)'], ['living-room', 'office', 'bedroom'], ['modern', 'industrial']],
  ['lamps', 'Table Lamp', 45, ['Small (14in)', 'Medium (20in)'], ['living-room', 'bedroom', 'office'], ['classic', 'coastal']],
  ['lamps', 'Pendant Lamp', 65, ['Single', 'Cluster (3-Light)'], ['dining-room', 'living-room'], ['modern', 'industrial']],
  ['cabinets', 'Storage Cabinet', 210, ['Small (2-Door)', 'Large (3-Door)'], ['living-room', 'office'], ['modern', 'minimalist']],
  ['cabinets', 'Sideboard', 340, ['Standard (55in)', 'Long (70in)'], ['dining-room', 'living-room'], ['classic', 'rustic']],
  ['cabinets', 'TV Cabinet', 260, ['Compact (48in)', 'Wide (65in)'], ['living-room'], ['modern', 'industrial']],
  ['cabinets', 'Wardrobe', 380, ['2-Door', '3-Door'], ['bedroom'], ['classic', 'modern']],
  ['furniture', 'Sofa', 620, ['Loveseat (2-Seat)', 'Standard (3-Seat)', 'Sectional'], ['living-room'], ['modern', 'coastal']],
  ['furniture', 'Armchair', 260, ['Standard', 'Oversized'], ['living-room', 'bedroom'], ['classic', 'modern']],
  ['furniture', 'Bookshelf', 150, ['Short (4-Shelf)', 'Tall (6-Shelf)'], ['office', 'living-room'], ['industrial', 'minimalist']],
  ['furniture', 'Ottoman', 95, ['Round', 'Square', 'Storage'], ['living-room'], ['coastal', 'modern']],
  ['furniture', 'Dining Bench', 130, ['4ft', '5ft'], ['dining-room', 'entryway'], ['rustic', 'industrial']],
  ['electronics', 'TV (Smart)', 450, ['43in', '55in', '65in'], ['living-room', 'bedroom'], ['modern']],
  ['electronics', 'Soundbar', 130, ['Compact', 'Standard'], ['living-room'], ['modern']],
  ['electronics', 'Smart Speaker', 60, ['Compact', 'Standard'], ['living-room', 'bedroom', 'office'], ['modern', 'minimalist']],
  ['electronics', 'Space Heater', 55, ['Compact', 'Standard'], ['bedroom', 'office', 'living-room'], ['modern']],
];

function slugify(...parts) {
  return parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function pickColors(seedIndex) {
  const count = 2 + (seedIndex % 3); // 2-4 colors
  const start = seedIndex % COLORS.length;
  const out = [];
  for (let i = 0; i < count; i++) out.push(COLORS[(start + i) % COLORS.length]);
  return [...new Set(out)];
}

const meta = {
  id: 'sample',
  name: 'Sample Demo Catalog',
  sourceUrl: null,
  compliance: {
    isLiveScrape: false,
    robotsChecked: null,
    allowed: true,
    notes:
      'Synthetic placeholder data generated for development/demo purposes. Not sourced from any real store.',
  },
};

async function fetchProducts() {
  const products = [];
  let seed = 0;

  for (const [category, subcategory, basePrice, sizes, roomTypes, styles] of CATALOG) {
    for (const store of STORES) {
      seed++;
      const id = slugify(store.name, subcategory, seed);
      const price = Math.round(basePrice * store.multiplier * (0.92 + (seed % 5) * 0.04));
      products.push({
        id,
        store: store.name,
        storeTier: store.tier,
        name: `${subcategory} - ${store.name}`,
        category,
        subcategory,
        style: styles,
        roomTypes,
        price,
        currency: 'USD',
        sizes,
        colors: pickColors(seed),
        rating: Math.round((3.6 + ((seed * 7) % 14) / 10) * 10) / 10,
        inStock: seed % 11 !== 0,
        description: `${subcategory} in the ${styles.join('/')} style from ${store.name} (${store.tier} tier).`,
        image: { category, seed },
      });
    }
  }

  return products;
}

module.exports = { meta, fetchProducts };
