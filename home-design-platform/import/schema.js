/**
 * Canonical product schema every store adapter must produce.
 * Adapters live in import/adapters/*.js and each export:
 *   { meta: { id, name, sourceUrl, compliance }, fetchProducts(): Promise<Product[]> }
 *
 * compliance must be filled in honestly before an adapter is allowed to run
 * live scraping against a real store — see import/adapters/README.md.
 */

const CATEGORIES = [
  'beds',
  'tables',
  'mirrors',
  'lamps',
  'cabinets',
  'furniture',
  'electronics',
];

const ROOM_TYPES = [
  'bedroom',
  'living-room',
  'dining-room',
  'office',
  'entryway',
  'bathroom',
];

const STYLES = [
  'modern',
  'minimalist',
  'classic',
  'rustic',
  'industrial',
  'coastal',
];

function validateProduct(p) {
  const errors = [];
  if (!p.id) errors.push('missing id');
  if (!p.store) errors.push('missing store');
  if (!p.name) errors.push('missing name');
  if (!CATEGORIES.includes(p.category)) errors.push(`invalid category: ${p.category}`);
  if (typeof p.price !== 'number' || p.price <= 0) errors.push('invalid price');
  if (!Array.isArray(p.sizes) || p.sizes.length === 0) errors.push('missing sizes');
  if (!Array.isArray(p.colors) || p.colors.length === 0) errors.push('missing colors');
  if (!Array.isArray(p.roomTypes) || p.roomTypes.length === 0) errors.push('missing roomTypes');
  return errors;
}

module.exports = { CATEGORIES, ROOM_TYPES, STYLES, validateProduct };
