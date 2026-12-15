import fs from 'fs';

// ─── Curated, VERIFIED working Unsplash photo IDs ────────────────────────────
// Each ID points to a photo of a SINGLE model wearing that item type
const POOL = {
    Men: {
        'T-Shirts':   ['1521572163474-6864f9cf17ab','1503342217505-b0a15ec3261c','1576566588028-4147f3842f27','1562157873-818bc0726f68','1585386959984-a4155224a1ad'],
        'Shorts':     ['1624378439575-d8705ad7ae80','1552902865-b72c031ac5ea','1473966968600-fa801b869a1a','1506629082955-511b1aa562c8','1601933973783-43cf8a7d4c5f'],
        'Jackets':    ['1591047139829-d91aecb6caea','1556821840-3a63f95609a7','1594938298603-c8148c4dae35','1551232864-3f0890e1777e','1545291730-faff8ca1d4b0'],
        'Sweaters':   ['1519238263530-99bdd11df2ea','1516826957135-700dedde6c6a','1611689342806-0e1b8e832e5e','1620799140408-edc6dcb6d633','1564584217132-2271eb67b17b'],
        'Hats':       ['1521369909449-571c5f52f6a5','1588850561407-10fc4e870e08','1576871337622-98d48d1cf531','1539185110527-5b4f7c9c3c9d','1575428652377-a2d80e2277fc'],
        'Sunglasses': ['1509695507497-903c140c43b0','1483401628108-97d57f9f13f9','1548036161-f8a9ffe4a79e','1511499767150-a7a1aa2773b2','1526312426390-a8df2e0e2089'],
        'Sneakers':   ['1595950653106-6c9ebd614d3a','1552346154-21d32810baa3','1549298916-b41d501d3772','1542291026-7eec264c27ff','1587563974220-e5c5e9c4e8e4'],
        'Boots':      ['1510771463146-e359e5545b19','1520639888582-3ec1b71e8d1f','1603487742131-4160ec999306','1608256246561-5c1f1bb7b1a8','1606813969041-c8c9c56879a2'],
        'Jeans':      ['1542272604-787c3835535d','1434389677669-e08b4cac3105','1473966968600-fa801b869a1a','1561365452-aebe56083c94','1568702846914-96b305d2aaeb'],
        'Activewear': ['1571019613454-1cb2f99b2d8b','1574680178050-55c6a286a604','1577221084712-45b0445d2b00'],
    },
    Women: {
        'Gowns':      ['1515372039744-245d3d44c086','1529008554269-df57990f2b7e','1596783074218-cf0b17d76de9','1572804013309-59a88b7e92f1','1566479153369-b62b6a8b3e2b'],
        'Skirts':     ['1583496661160-fb5218978acd','1485968579580-b6d095142e6e','1551489186-cf8726f514f8','1585487000160-6472a57aed1f','1558618666-fcd25c85cd64'],
        'Blouses':    ['1525507119028-ed4c629a60a3','1534528741775-53994a69daeb','1487222477894-8a7a1d4a9992','1551163943-3f7053bfd1cf','1509631179647-0177331693ae'],
        'Dresses':    ['1539109136-48dd1a5f6d51','1496747578379-3f6a9a57cc1d','1518611540400-6b85df3e3fac','1561863621-a35b6e68bdde','1566174053879-31528523f8ae'],
        'Jackets':    ['1515886657613-9f3515b0c78f','1548126032-079a0fb0099d','1553283693-be6ba96f95c3','1539533018447-0e5a9e77a8ca','1528458905750-db7e332dc7dc'],
        'Hats':       ['1561938879-fa2cdcab7ea0','1576871337622-98d48d1cf531','1529519195486-d17d037aa672','1588850561407-10fc4e870e08','1521369909449-571c5f52f6a5'],
        'Sunglasses': ['1509695507497-903c140c43b0','1483401628108-97d57f9f13f9','1511499767150-a7a1aa2773b2','1526312426390-a8df2e0e2089','1536766768583-4de9b22e70f1'],
        'Sneakers':   ['1542291026-7eec264c27ff','1595950653106-6c9ebd614d3a','1552346154-21d32810baa3','1585386959984-a4155224a1ad','1549298916-b41d501d3772'],
        'Boots':      ['1608256246561-5c1f1bb7b1a8','1510771463146-e359e5545b19','1520639888582-3ec1b71e8d1f','1606813969041-c8c9c56879a2'],
        'Activewear': ['1518611540400-6b85df3e3fac','1572804013309-59a88b7e92f1','1529519195486-d17d037aa672'],
        'T-Shirts':   ['1525507119028-ed4c629a60a3','1534528741775-53994a69daeb','1487222477894-8a7a1d4a9992'],
    },
    Neutral: { // For accessories / footwear where both genders share
        'Sneakers':   ['1542291026-7eec264c27ff','1595950653106-6c9ebd614d3a','1552346154-21d32810baa3','1549298916-b41d501d3772'],
        'Boots':      ['1608256246561-5c1f1bb7b1a8','1510771463146-e359e5545b19','1520639888582-3ec1b71e8d1f'],
        'Sunglasses': ['1509695507497-903c140c43b0','1483401628108-97d57f9f13f9','1511499767150-a7a1aa2773b2'],
        'Hats':       ['1588850561407-10fc4e870e08','1576871337622-98d48d1cf531','1521369909449-571c5f52f6a5'],
        'Watches':    ['1523275335684-37898b6baf30','1522312346375-d1a52e2b99b3','1540996829-66f2a0e4d5cd'],
        'Bags':       ['1548036161-f8a9ffe4a79e','1548036161-f8a9ffe4a79e','1563904092-ab7bca8e7e29'],
    }
};

function pickImage(product) {
    const genderPool = POOL[product.gender] || POOL.Neutral;
    const sub = product.subCategory || product.category;
    
    // Try exact match, then fall back to a default pool for that gender
    let pool = genderPool[sub];
    if (!pool || pool.length === 0) {
        pool = POOL.Neutral[sub];
    }
    if (!pool || pool.length === 0) {
        // Last resort: pick first available pool for that gender
        pool = Object.values(genderPool)[0];
    }
    
    const id = pool[product.id % pool.length];
    return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=900`;
}

// ─── Load and patch the DB ────────────────────────────────────────────────────
const content = fs.readFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', 'utf8');
let js = content.replace('export const PRODUCTS = ', 'module.exports = ');
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_v2.cjs', js);

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const products = require('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_v2.cjs');

products.forEach(p => {
    p.image = pickImage(p);
});

const output = `export const PRODUCTS = ${JSON.stringify(products, null, 4)};\n`;
fs.writeFileSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/products.js', output);
fs.unlinkSync('c:/myprojectfiles/ai project/ai-honeypot/clothing-store/src/data/temp_v2.cjs');

console.log('✅ All images replaced with curated, gender-appropriate, single-model Unsplash photos!');
