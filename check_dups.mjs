import('./src/data/products.js').then(m => {
    const p = m.PRODUCTS;
    const seen = new Set();
    let dups = 0;
    p.forEach(x => { if (seen.has(x.image)) dups++; seen.add(x.image); });
    console.log('Total:', p.length, '| Duplicates:', dups);
});
