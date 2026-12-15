import fs from 'fs';

const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_dedup.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_dedup.cjs');

// Find duplicate URLs and list which products share them
const seen = new Map(); // url -> first product id
const duplicates = []; // products that reuse a url

products.forEach(p => {
    const key = p.image;
    if (seen.has(key)) {
        duplicates.push({ id: p.id, name: p.name, gender: p.gender, subCategory: p.subCategory, image: key });
    } else {
        seen.set(key, p.id);
    }
});

console.log(`Found ${duplicates.length} duplicate image assignments:`);
duplicates.forEach(d => console.log(`  #${d.id} ${d.name} [${d.gender}/${d.subCategory}]`));

// Replacement pool — fresh IDs not used anywhere else in the current DB
const UNIQUE_REPLACEMENTS = [
    '1516257984-b1b4d707412e', // men shirt
    '1547171572-f3adc681df74', // men jacket
    '1608228088942-52dae31f5bfa', // women dress
    '1554412933-0d5e4f2c5bb8', // women skirt
    '1600596542815-662e4a345d1b', // sneaker
    '1512436991641-6745cae5d6a6', // women blouse
    '1548454782-15d189d609d3', // men coat
    '1614094082869-89082c9f4519', // men tshirt
];

let repIdx = 0;
const usedUrls = new Set(products.map(p => p.image));

duplicates.forEach(dup => {
    // Find a replacement not already in use
    let newId;
    do {
        newId = UNIQUE_REPLACEMENTS[repIdx % UNIQUE_REPLACEMENTS.length];
        repIdx++;
    } while (usedUrls.has(`https://images.unsplash.com/photo-${newId}?auto=format&fit=crop&q=80&w=900`) && repIdx < 100);

    const newUrl = `https://images.unsplash.com/photo-${newId}?auto=format&fit=crop&q=80&w=900`;
    const product = products.find(p => p.id === dup.id);
    product.image = newUrl;
    usedUrls.add(newUrl);
    console.log(`  Patched #${dup.id}: ${newUrl}`);
});

const output = `export const PRODUCTS = ${JSON.stringify(products, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_dedup.cjs');
console.log('\n✅ All duplicates patched!');
