/**
 * Generates simple inline-SVG "cutout" icons for products, tinted by color.
 *
 * There are no real product photos here (see README — no store has been
 * scraped yet), so this draws honest placeholder silhouettes instead of
 * faking photography. Icons are transparent-background so they work both
 * as catalog thumbnails and as draggable cutouts on the Room Planner canvas.
 */

const COLOR_HEX = {
  White: '#f2f0ea',
  Black: '#2b2b2b',
  Walnut: '#6b4226',
  Oak: '#c9a066',
  Grey: '#8a8f98',
  Navy: '#1f2a44',
  Sage: '#87997a',
};

function hexFor(color) {
  return COLOR_HEX[color] || '#9aa0a8';
}

function iconPath(category) {
  switch (category) {
    case 'beds':
      return `
        <rect x="6" y="34" width="88" height="26" rx="4" />
        <rect x="6" y="20" width="14" height="40" rx="3" />
        <rect x="14" y="46" width="72" height="14" rx="3" fill-opacity="0.55" />`;
    case 'tables':
      return `
        <rect x="10" y="30" width="80" height="8" rx="2" />
        <rect x="16" y="38" width="4" height="30" />
        <rect x="80" y="38" width="4" height="30" />
        <rect x="16" y="38" width="4" height="30" transform="translate(0,0)" />
        <rect x="30" y="38" width="4" height="30" opacity="0" />`;
    case 'mirrors':
      return `
        <ellipse cx="50" cy="42" rx="26" ry="34" fill="none" stroke-width="6" />
        <rect x="46" y="74" width="8" height="14" />`;
    case 'lamps':
      return `
        <polygon points="34,32 66,32 76,54 24,54" />
        <rect x="48" y="54" width="4" height="26" />
        <rect x="34" y="80" width="32" height="5" rx="2" />`;
    case 'cabinets':
      return `
        <rect x="16" y="16" width="68" height="64" rx="3" fill="none" stroke-width="5" />
        <line x1="50" y1="16" x2="50" y2="80" stroke-width="4" />
        <circle cx="42" cy="48" r="2.5" />
        <circle cx="58" cy="48" r="2.5" />`;
    case 'furniture':
      return `
        <rect x="14" y="34" width="72" height="28" rx="8" />
        <rect x="10" y="26" width="14" height="36" rx="6" />
        <rect x="76" y="26" width="14" height="36" rx="6" />
        <rect x="18" y="60" width="8" height="14" rx="2" fill-opacity="0.7" />
        <rect x="74" y="60" width="8" height="14" rx="2" fill-opacity="0.7" />`;
    case 'electronics':
      return `
        <rect x="12" y="20" width="76" height="46" rx="4" fill="none" stroke-width="6" />
        <rect x="42" y="70" width="16" height="6" rx="2" />
        <rect x="30" y="76" width="40" height="4" rx="2" />`;
    default:
      return `<rect x="20" y="20" width="60" height="60" rx="6" />`;
  }
}

function productSvgMarkup(category, color) {
  const fill = hexFor(color);
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${category}">
    <g fill="${fill}" stroke="${fill}" stroke-linecap="round" stroke-linejoin="round">
      ${iconPath(category)}
    </g>
  </svg>`;
}

window.PlaceholderArt = { productSvgMarkup, hexFor, COLOR_HEX };
