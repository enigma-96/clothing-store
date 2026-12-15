import fs from 'fs';

const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_products.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_products.cjs');

// Stable fashion unsplash IDs:
const menImages = [
    "1516257984-b1b4d707412e", "1472099645785-5658abf4ff4e", "1492288991661-058aa541ff43",
    "1503341504253-dff4815485f1", "1507114845806-0347f6150324", "1550246140-5119ae4790b8",
    "1480455624313-e276097fc610", "1537213455110-38890ddb00c3", "1600091166341-d8ec717e1320",
    "1594938328876-0f8aaade1f5d", "1507003211169-0a1dd7228f2d", "1617137968427-ec56d9a4dfac"
];
const womenImages = [
    "1515886657613-9f3515b0c78f", "1434389670869-c69bf9c5af22", "1483985988355-763728e1935b",
    "1485231190289-48c66a8eed61", "1503342217505-b0a15ec3261c", "1550614000-4b95d4eb95bb",
    "1611042553484-eb0613cb9d5d", "1618244972963-fbb1978280f8", "1591561521481-ed6d721110ef",
    "1608248543803-ba4f8c70ae0b", "1529139574466-a30ec4fbd46c", "1581338834647-320d778d9760"
];

products.forEach((p, i) => {
    p.gender = i % 2 === 0 ? "Women" : "Men"; // Alternate gender
    
    // Replace broken or random images with stable curated ones
    const pool = p.gender === "Men" ? menImages : womenImages;
    const imgId = pool[i % pool.length];
    p.image = `https://images.unsplash.com/photo-${imgId}?auto=format&fit=crop&q=80&w=800`;
});

const output = `export const PRODUCTS = ${JSON.stringify(products, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_products.cjs');
console.log('Products updated successfully!');
