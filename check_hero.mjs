import https from 'https';

const URLS = [
    "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&q=80&w=2000",
    "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=2000",
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&q=80&w=2000"
];

function checkUrl(url) {
    return new Promise((resolve) => {
        const urlObj = new URL(url);
        const req = https.request({ hostname: urlObj.hostname, path: urlObj.pathname + urlObj.search, method: 'HEAD' }, (res) => {
            resolve({ url, ok: res.statusCode >= 200 && res.statusCode < 400 });
        });
        req.on('error', () => resolve({ url, ok: false }));
        req.end();
    });
}

(async () => {
    const results = await Promise.all(URLS.map(checkUrl));
    results.forEach(r => console.log(`${r.ok ? '✅' : '✗'} ${r.url}`));
})();
