/**
 * kirpalani.com — DISABLED.
 *
 * robots.txt (checked 2026-08-14) does not disallow ClaudeBot or product
 * pages outright, but the site actively serves a Cloudflare managed
 * JS/bot-challenge ("Just a moment...") to non-browser requests, including
 * on the homepage and sitemap.xml. Getting past that would require
 * defeating their bot detection (e.g. headless-browser automation tuned to
 * solve the challenge), which is bot-detection evasion — not something this
 * project will do, regardless of what robots.txt alone permits.
 *
 * If kirpalani.com offers a product feed, affiliate API, or grants explicit
 * permission for automated access, implement fetchProducts() below against
 * that sanctioned channel and update compliance.notes accordingly.
 */

const meta = {
  id: 'kirpalani',
  name: 'Kirpalani',
  sourceUrl: 'https://www.kirpalani.com/en',
  compliance: {
    isLiveScrape: true,
    robotsChecked: '2026-08-14',
    allowed: false,
    notes:
      'robots.txt itself is permissive, but the site enforces an active Cloudflare bot-challenge on requests without a real browser session. Bypassing it would be bot-detection evasion. Do not scrape. Revisit with a sanctioned feed/API or explicit permission.',
  },
};

async function fetchProducts() {
  throw new Error(
    `Adapter "${meta.id}" is disabled: ${meta.compliance.notes}`
  );
}

module.exports = { meta, fetchProducts };
