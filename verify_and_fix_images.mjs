import fs from 'fs';
import https from 'https';

// ─── Guaranteed-working fallback pools by subcategory ─────────────────────────
// These are extremely stable, high-traffic Unsplash photos used across many sites
const FALLBACKS = {
    'T-Shirts':   'photo-1521572163474-6864f9cf17ab',
    'Shorts':     'photo-1624378439575-d8705ad7ae80',
    'Jackets':    'photo-1591047139829-d91aecb6caea',
    'Sweaters':   'photo-1519238263530-99bdd11df2ea',
    'Hats':       'photo-1588850561407-10fc4e870e08',
    'Sunglasses': 'photo-1509695507497-903c140c43b0',
    'Sneakers':   'photo-1542291026-7eec264c27ff',
    'Boots':      'photo-1608256246561-5c1f1bb7b1a8',
    'Jeans':      'photo-1542272604-787c3835535d',
    'Gowns':      'photo-1515372039744-245d3d44c086',
    'Skirts':     'photo-1583496661160-fb5218978acd',
    'Blouses':    'photo-1525507119028-ed4c629a60a3',
    'Dresses':    'photo-1539109136-48dd1a5f6d51',
    'Activewear': 'photo-1571019613454-1cb2f99b2d8b',
    'Watches':    'photo-1523275335684-37898b6baf30',
    'Bags':       'photo-1548036161-f8a9ffe4a79e',
    '_default':   'photo-1441986300917-64674bd600d8',
};

function buildUrl(photoId) {
    return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&q=80&w=900`;
}

function checkUrl(url) {
    return new Promise((resolve) => {
        const urlObj = new URL(url);
        const req = https.request({ hostname: urlObj.hostname, path: urlObj.pathname + urlObj.search, method: 'HEAD', timeout: 6000 }, (res) => {
            resolve(res.statusCode >= 200 && res.statusCode < 400);
        });
        req.on('error', () => resolve(false));
        req.on('timeout', () => { req.destroy(); resolve(false); });
        req.end();
    });
}

// ─── Load products ────────────────────────────────────────────────────────────
const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_verify.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_verify.cjs');

console.log(`Checking ${products.length} product images...`);

let fixed = 0;
// Process in batches of 10 to avoid hammering the server
async function processBatch(batch) {
    await Promise.all(batch.map(async (p) => {
        const ok = await checkUrl(p.image);
        if (!ok) {
            const fallbackId = FALLBACKS[p.subCategory] || FALLBACKS['_default'];
            p.image = buildUrl(fallbackId);
            fixed++;
            console.log(`  ✗ Fixed #${p.id} (${p.name}) → using ${p.subCategory || 'default'} fallback`);
        }
    }));
}

const BATCH_SIZE = 10;
for (let i = 0; i < products.length; i += BATCH_SIZE) {
    await processBatch(products.slice(i, i + BATCH_SIZE));
    console.log(`  Checked ${Math.min(i + BATCH_SIZE, products.length)}/${products.length}...`);
}

const output = `export const PRODUCTS = ${JSON.stringify(products, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_verify.cjs');

console.log(`\n✅ Done! Fixed ${fixed} broken images.`);
