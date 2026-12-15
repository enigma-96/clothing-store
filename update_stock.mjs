import fs from 'fs';

const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_stock.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_stock.cjs');

products.forEach((p, i) => {
    // Generate a pseudo-random stable stock value between 0 and 50 based on product ID
    const rng = (p.id * 83) % 100;
    if (rng < 15) {
        p.stock = 0; // 15% out of stock
    } else if (rng < 35) {
        p.stock = (p.id % 5) + 1; // 20% low stock (1-5)
    } else {
        p.stock = 10 + (p.id % 40); // 65% normally stocked
    }
});

const output = `export const PRODUCTS = ${JSON.stringify(products, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_stock.cjs');
console.log('Stock levels added to all products!');
