import fs from 'fs';

const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_clean.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_clean.cjs');

products.forEach(p => {
    // 1. Fix inconsistent gender subcategories
    if (p.gender === 'Men') {
        if (p.subCategory === 'Gowns') p.subCategory = 'Sweaters';
        if (p.subCategory === 'Blouses') p.subCategory = 'T-Shirts';
        if (p.subCategory === 'Skirts') p.subCategory = 'Shorts';
    }

    // 2. Refine loremflickr keyword to match the exact item so images look correct
    // e.g., 'sunglasses', 'sneakers', 'hoodies'
    let keyword = p.subCategory ? p.subCategory.toLowerCase() : 'clothing';
    
    // Append gender context for clothing, remove it for neutral things
    let genderKey = p.gender === 'Men' ? 'man' : 'woman';
    let queryTags = `${keyword},${genderKey}`;
    
    if (p.category === 'Accessories' || p.category === 'Footwear') {
        queryTags = `${keyword},fashion`;
    }
    
    p.image = `https://loremflickr.com/800/1000/${encodeURIComponent(queryTags)}?lock=${p.id + 3000}`;
});

const output = `export const PRODUCTS = ${JSON.stringify(products, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_clean.cjs');
console.log('Products cleaned and images made hyper-specific!');
