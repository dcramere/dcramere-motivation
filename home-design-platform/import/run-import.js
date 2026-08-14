#!/usr/bin/env node
/**
 * Usage:
 *   node import/run-import.js sample
 *   node import/run-import.js csv <path-to-file.csv> [storeName]
 *
 * Runs the chosen adapter, validates every product against the canonical
 * schema, and merges the result into data/products.json (matched/replaced
 * by id, everything else left alone).
 */

const fs = require('fs');
const path = require('path');
const { validateProduct } = require('./schema');

const DATA_PATH = path.join(__dirname, '..', 'data', 'products.json');

async function loadAdapter(args) {
  const kind = args[0];
  if (kind === 'sample') {
    return require('./adapters/sample-adapter');
  }
  if (kind === 'csv') {
    const csvPath = args[1];
    const storeName = args[2];
    if (!csvPath) {
      throw new Error('Usage: node import/run-import.js csv <path-to-file.csv> [storeName]');
    }
    const { buildAdapter } = require('./adapters/csv-feed-adapter');
    return buildAdapter(path.resolve(csvPath), storeName);
  }
  if (kind === 'hsdsonline' || kind === 'kirpalani') {
    return require(`./adapters/${kind}-adapter`);
  }
  throw new Error(`Unknown adapter "${kind}". Known: sample, csv, hsdsonline (disabled), kirpalani (disabled)`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('Usage: node import/run-import.js <sample|csv|hsdsonline|kirpalani> [...args]');
    process.exit(1);
  }

  const adapter = await loadAdapter(args);

  if (adapter.meta.compliance && adapter.meta.compliance.allowed === false) {
    console.error(`Refusing to run adapter "${adapter.meta.id}": ${adapter.meta.compliance.notes}`);
    process.exit(1);
  }

  console.log(`Running adapter "${adapter.meta.id}" (${adapter.meta.name})...`);
  const incoming = await adapter.fetchProducts();

  const errors = [];
  incoming.forEach((p, i) => {
    const errs = validateProduct(p);
    if (errs.length) errors.push(`  [${i}] ${p.id || '(no id)'}: ${errs.join(', ')}`);
  });
  if (errors.length) {
    console.error(`Validation failed for ${errors.length} product(s):\n${errors.join('\n')}`);
    process.exit(1);
  }

  let existing = [];
  if (fs.existsSync(DATA_PATH)) {
    existing = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  }

  const byId = new Map(existing.map((p) => [p.id, p]));
  incoming.forEach((p) => byId.set(p.id, p));
  const merged = Array.from(byId.values());

  fs.writeFileSync(DATA_PATH, JSON.stringify(merged, null, 2) + '\n');
  console.log(`Wrote ${merged.length} products (${incoming.length} from this run) to ${path.relative(process.cwd(), DATA_PATH)}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
