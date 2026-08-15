#!/usr/bin/env node
/**
 * Copies data/products.json into public/data/products.json so it can be
 * served as a static asset (used by public/js/local-engine.js when the
 * site runs with no backend, e.g. deployed to Cloudflare Workers assets).
 * Run this whenever data/products.json changes, before deploying.
 */

const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'data', 'products.json');
const destDir = path.join(__dirname, '..', 'public', 'data');
const dest = path.join(destDir, 'products.json');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log(`Copied ${path.relative(process.cwd(), src)} -> ${path.relative(process.cwd(), dest)}`);
