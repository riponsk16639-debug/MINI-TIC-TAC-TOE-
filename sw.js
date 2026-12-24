// offline support: keeps a copy of the game on the phone
const CACHE = 'mini-ttt-v1', PAGE = './index.html';
self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(PAGE, { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mini-ttt-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET' || e.request.mode !== 'navigate') return;     // only the game page; Firebase goes straight to the network
    const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(r => {
        if (!r.ok) return r;
        const copy = r.clone();
        return caches.open(CACHE).then(c => c.put(PAGE, copy)).then(() => r);
    });
    e.waitUntil(fresh.catch(() => {}));                                          // update in the background for next time
    e.respondWith(caches.match(PAGE).then(hit => hit || fresh));                 // open instantly from the saved copy
});
