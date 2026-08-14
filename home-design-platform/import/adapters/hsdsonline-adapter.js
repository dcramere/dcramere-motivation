/**
 * hsdsonline.com — DISABLED.
 *
 * https://www.hsdsonline.com/robots.txt (checked 2026-08-14) explicitly
 * disallows ClaudeBot site-wide:
 *
 *   User-agent: ClaudeBot
 *   Disallow: /
 *
 * and separately blocks every crawler from the product listing paths:
 *
 *   User-agent: *
 *   Disallow: /products/
 *
 * Do not enable live scraping against this store. If you obtain explicit
 * written permission, an API key, or a licensed data feed from hsdsonline.com,
 * implement fetchProducts() below to call that sanctioned source instead of
 * scraping HTML, and update compliance.notes to record how permission was
 * granted.
 */

const meta = {
  id: 'hsdsonline',
  name: 'HSDS Online',
  sourceUrl: 'https://www.hsdsonline.com/',
  compliance: {
    isLiveScrape: true,
    robotsChecked: '2026-08-14',
    allowed: false,
    notes:
      'robots.txt disallows ClaudeBot site-wide and disallows /products/ for all crawlers. Do not scrape. Revisit only with explicit permission or a licensed feed.',
  },
};

async function fetchProducts() {
  throw new Error(
    `Adapter "${meta.id}" is disabled: ${meta.compliance.notes}`
  );
}

module.exports = { meta, fetchProducts };
