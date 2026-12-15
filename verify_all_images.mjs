import https from 'https';
import fs from 'fs';

// Read PRODUCTS
const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/temp_products_verify.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('./temp_products_verify.cjs');

function checkUrl(url) {
    return new Promise((resolve) => {
        try {
            const urlObj = new URL(url);
            const req = https.request({ 
                hostname: urlObj.hostname, 
                path: urlObj.pathname + urlObj.search, 
                method: 'HEAD',
                timeout: 5000 
            }, (res) => {
                resolve({ url, ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode });
            });
            req.on('error', () => resolve({ url, ok: false, status: 'Error' }));
            req.on('timeout', () => {
                req.destroy();
                resolve({ url, ok: false, status: 'Timeout' });
            });
            req.end();
        } catch (e) {
            resolve({ url, ok: false, status: 'Invalid URL' });
        }
    });
}

(async () => {
    console.log(`Checking ${products.length} products...`);
    const results = [];
    // Process in batches of 10 to avoid socket hangup
    for (let i = 0; i < products.length; i += 10) {
        const batch = products.slice(i, i + 10);
        const batchResults = await Promise.all(batch.map(p => checkUrl(p.image).then(r => ({ id: p.id, ...r }))));
        results.push(...batchResults);
        process.stdout.write('.');
    }
    console.log('\n');

    const broken = results.filter(r => !r.ok);
    if (broken.length === 0) {
        console.log('✅ All 101 product images are loading correctly!');
    } else {
        console.log(`❌ Found ${broken.length} broken images:`);
        broken.forEach(b => console.log(`  #${b.id}: ${b.status} - ${b.url}`));
    }
    
    fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/temp_products_verify.cjs');
})();
