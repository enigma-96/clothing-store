import fs from 'fs';

// Read and evaluate current products
const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_products2.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const existingProducts = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_products2.cjs');

const brands = ['Aura Core', 'Vanguard Elite', 'Neo-Thread', 'Cyberwear Legacy'];
const subCategories = {
    'Outerwear': ['Jackets', 'Coats', 'Vests', 'Windbreakers'],
    'Tops': ['T-Shirts', 'Hoodies', 'Sweaters', 'Gowns', 'Blouses'],
    'Bottoms': ['Jeans', 'Trousers', 'Shorts', 'Skirts', 'Sweatpants'],
    'Footwear': ['Sneakers', 'Boots', 'Sandals', 'Loafers'],
    'Accessories': ['Hats', 'Watches', 'Bags', 'Sunglasses'],
};

const newProducts = [];
let idCounter = 1;

// First update existing products
existingProducts.forEach((p, i) => {
    p.id = idCounter++;
    p.brand = brands[i % brands.length];
    
    const subs = subCategories[p.category];
    const nameLower = p.name.toLowerCase();
    let assigned = subs[0];
    for (const sub of subs) {
        // e.g., 'T-Shirts' match 'tee', 'shirt'
        const matchStr = sub.toLowerCase().replace('s', '');
        if (nameLower.includes(matchStr) || (sub === 'T-Shirts' && nameLower.includes('tee'))) {
            assigned = sub; break;
        }
    }
    p.subCategory = assigned;
    newProducts.push(p);
});

// We need 200 items to ensure filters look full
const totalNeeded = 200;
let baseIndex = 0;

while (newProducts.length < totalNeeded) {
    const baseProduct = existingProducts[baseIndex % existingProducts.length];
    const newP = { ...baseProduct, id: idCounter++ };
    
    const variations = ['Pro', 'Elite', 'Essential', 'Ultra', 'V2', 'Classic', 'Signature'];
    newP.name = `${baseProduct.name} ${variations[idCounter % variations.length]}`;
    newP.price = Math.floor(baseProduct.price * (0.8 + Math.random() * 0.4)); // +/- 20%
    newP.brand = brands[idCounter % brands.length];
    
    // Ensure user requested subcategories exist
    if (newProducts.length % 15 === 0) {
        newP.category = 'Tops';
        newP.subCategory = 'Gowns';
        newP.gender = 'Women';
        newP.name = `Aura Evening Gown ${idCounter}`;
        newP.image = "https://images.unsplash.com/photo-1566160983949-c12140b957bb?auto=format&fit=crop&q=80&w=800";
    } else if (newProducts.length % 16 === 0) {
        newP.category = 'Bottoms';
        newP.subCategory = 'Skirts';
        newP.gender = 'Women';
        newP.name = `Vanguard Pleated Skirt ${idCounter}`;
        newP.image = "https://images.unsplash.com/photo-1583496661160-c5dcb4c6f1fa?auto=format&fit=crop&q=80&w=800";
    } else if (newProducts.length % 17 === 0) {
        newP.category = 'Accessories';
        newP.subCategory = 'Hats';
        newP.name = `Streetwear Hat ${idCounter}`;
        newP.gender = idCounter % 2 === 0 ? "Women" : "Men";
        newP.image = "https://images.unsplash.com/photo-1521369909029-2afed882ba28?auto=format&fit=crop&q=80&w=800";
    } else {
        newP.gender = idCounter % 2 === 0 ? "Women" : "Men";
        // inherit subCategory from base, or re-roll
        const subs = subCategories[newP.category];
        newP.subCategory = subs[idCounter % subs.length];
    }

    newProducts.push(newP);
    baseIndex++;
}

const output = `export const PRODUCTS = ${JSON.stringify(newProducts, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_products2.cjs');
console.log('Products upgraded successfully with brands and subcategories! Total: ' + newProducts.length);
