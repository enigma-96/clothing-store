import fs from 'fs';

const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_fix.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const existingProducts = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_fix.cjs');

existingProducts.forEach(p => {
    // Generate a reliable fashion placeholder that differentiates genders
    let keyword = p.gender === 'Men' ? 'menswear,man' : 'womenswear,woman';
    if (p.category === 'Footwear') keyword = 'sneakers,shoes';
    if (p.category === 'Accessories') keyword = 'accessories,fashion';
    
    // Using loremflickr with a lock ID ensures the same image is returned consistently
    p.image = `https://loremflickr.com/800/1000/${keyword}?lock=${p.id + 500}`;
});

const output = `export const PRODUCTS = ${JSON.stringify(existingProducts, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_fix.cjs');
console.log('Images fixed using loremflickr.com!');
