# Homebase — Home Design Platform (MVP)

A central catalog + planning tool for furnishing a room: browse products
(beds, tables, mirrors, lamps, cabinets, furniture, electronics) from
multiple stores, get a budget-aware furniture recommendation for a room, and
arrange picks on a photo of the actual space.

**Live (sample data):** https://dcramere-home-design.dcramere.workers.dev

This is a self-contained Node/Express + vanilla-JS app, separate from the
rest of this repo (which hosts an unrelated paid app at the repo root).

## Running it

```bash
cd home-design-platform
npm install
npm start        # http://localhost:4173
```

## Deploying (Cloudflare Workers)

The frontend works two ways: talking to the Express API above when one's
running, or — with no backend at all — computing everything client-side
(`public/js/local-engine.js` + `local-recommender.js`) against a static copy
of the catalog at `public/data/products.json`. `public/js/api.js` tries the
API first and falls back automatically, so the same `public/` folder can be
deployed as plain static assets.

`wrangler.toml` + `cf-worker.js` deploy it that way to Cloudflare Workers,
mirroring how the repo root's app is deployed (same `account_id`, same
assets-binding pattern, separate Worker name so it doesn't collide):

```bash
cd home-design-platform
npm install
npx wrangler login          # or set CLOUDFLARE_API_TOKEN
npm run deploy               # syncs data/products.json -> public/data/, then wrangler deploy
```

This publishes to `https://dcramere-home-design.dcramere.workers.dev`.
No auth gate is applied (unlike the root app) — this is meant to be public.
Whenever `data/products.json` changes (e.g. after running an importer),
re-run `npm run deploy` (or just `npm run build:static`) so the static copy
stays in sync before the next deploy.

## Architecture

```
home-design-platform/
├── wrangler.toml, cf-worker.js  Cloudflare Workers deploy config (static-assets only, no auth gate)
├── scripts/sync-static-data.js  copies data/products.json -> public/data/products.json before deploy
├── data/products.json         canonical product catalog (generated/merged by importers)
├── import/                    pluggable multi-store data pipeline
│   ├── schema.js               canonical Product schema + validator
│   ├── run-import.js           CLI: runs an adapter, validates, merges into data/products.json
│   └── adapters/
│       ├── sample-adapter.js       synthetic demo catalog (no scraping)
│       ├── csv-feed-adapter.js     generic importer for a CSV product feed
│       ├── hsdsonline-adapter.js   DISABLED — see "Why no real store data yet"
│       └── kirpalani-adapter.js    DISABLED — see "Why no real store data yet"
├── server/
│   ├── index.js                Express app, serves API + public/
│   ├── routes/products.js      GET /api/products (filters), /api/products/facets
│   ├── routes/recommend.js     POST /api/recommend (budget optimizer)
│   └── lib/recommender.js      the allocation/scoring algorithm
└── public/                    frontend (no build step — plain HTML/CSS/JS)
    ├── index.html
    ├── data/products.json      static copy of the catalog, used when there's no backend (see below)
    ├── css/styles.css
    └── js/
        ├── browse.js            catalog grid + filters (category, store, room, color, price, search)
        ├── recommend.js         budget/room recommender UI
        ├── planner.js           photo upload + drag/drop/resize room arranger + PNG export
        ├── placeholder-art.js   generates SVG "cutout" icons per category/color
        ├── api.js               calls /api/*, falls back to local-engine.js if unavailable
        ├── local-engine.js      browser port of the products API, reads public/data/products.json
        ├── local-recommender.js browser port of server/lib/recommender.js
        └── app.js               tabs + product detail modal
```

## Why no real store data yet

The task that kicked this off named two candidate sources. Both are
currently blocked for automated access, and this project does not work
around either block:

- **hsdsonline.com** — `robots.txt` explicitly disallows `ClaudeBot`
  site-wide (`User-agent: ClaudeBot / Disallow: /`), and separately blocks
  every crawler from `/products/`, where the listings live. That's the site
  operator's explicit policy against automated collection.
- **kirpalani.com** — `robots.txt` itself doesn't block crawling, but the
  site enforces an active Cloudflare bot-challenge on non-browser requests
  (confirmed on both the homepage and `sitemap.xml`). Getting past that
  would mean defeating their bot detection, which this project won't do.

Both adapters exist as disabled stubs (`import/adapters/hsdsonline-adapter.js`,
`import/adapters/kirpalani-adapter.js`) that explain the block and where to
wire in a compliant integration (an official API, a licensed data feed, or
explicit written permission) if one becomes available. `run-import.js`
refuses to execute any adapter whose `compliance.allowed` is `false`.

**In the meantime, the catalog is a synthetic sample dataset** (84 products,
3 demo "stores" at budget/mid/premium price tiers, spread across all 7
categories) generated by `import/adapters/sample-adapter.js`. It's enough to
exercise every feature end-to-end — filtering, the budget recommender, the
room planner — with realistic-looking data.

## Adding a real store later

1. Check that store's `robots.txt` and Terms of Service, or get explicit
   permission / an API key / a licensed product feed. Don't scrape a site
   that has said no, and don't route around bot-detection to get a yes.
2. If they give you a data feed/export, use or extend
   `import/adapters/csv-feed-adapter.js` — no scraping involved, just
   parsing a file you're authorized to use:
   ```bash
   npm run import:csv -- path/to/feed.csv "Store Name"
   ```
3. If they grant crawling permission or you have an API, write a new file in
   `import/adapters/<store>-adapter.js` exporting `{ meta, fetchProducts() }`
   per `import/schema.js`, with `meta.compliance.allowed = true` and a note
   on how permission was obtained. Wire it into `run-import.js`'s adapter
   lookup.
4. Run `node import/run-import.js <adapter-name>` — it validates every
   product against the schema and merges by `id` into `data/products.json`.
   Restart the server (or `POST /api/reload`) to pick up the new data.

Products from different stores coexist in the same catalog automatically —
`store`, `storeTier`, and per-product `sizes`/`colors` are just fields on the
common schema, so the recommender and browse UI already handle multiple
stores.

## The recommender

`POST /api/recommend` takes `{ budget, roomType, style? }` and returns a
furniture package. It's a **deterministic scoring/allocation algorithm**
(`server/lib/recommender.js`), not a call to a hosted AI model:

1. Fill each room type's *required* slots (e.g. a bed for a bedroom) with
   the cheapest in-stock, in-budget, style-matching option.
2. Fill *optional* slots (nightstand, lamp, mirror, …) in priority order
   while budget remains, picking the best-rated option that still fits.
3. Spend any leftover budget upgrading picks to higher-rated alternatives in
   the same subcategory.
4. Return the picks plus up to 3 same-subcategory alternatives per item (for
   manual swaps by size/color/store/price) and a plain-language summary of
   what was prioritized and what didn't fit.

### Swapping in a real AI model later

The algorithm above only needs the product schema — no external API key. If
you want an LLM in the loop (e.g. to turn the structured picks into richer
natural-language advice, or to re-rank candidates using a text description
of the room), the integration point is `buildReasoning()` and the candidate
lists inside `recommend()` in `server/lib/recommender.js`. Keep any API key
in an environment variable, never hardcoded, and never send it to the
browser.

## The room planner

Upload a photo of the empty space (stays entirely client-side — nothing is
uploaded to the server), drag product cutouts from the tray onto it,
move/resize them, and export the composed arrangement as a PNG. There's no
computer-vision "auto-place" here; it's a manual arranger backed by the
recommender's picks.

## What's intentionally out of scope for this MVP

- Persistent storage / accounts / carts / checkout (all product/browse state
  is in-memory from `data/products.json`; nothing is purchased here).
- Real product photography — see "Why no real store data yet" above;
  showing invented photos as if they were real store images would be
  misleading, so items render as tinted SVG silhouettes instead.
- A second real store integration — the pipeline supports it
  (`import/adapters/`), but no second store has granted access yet.
