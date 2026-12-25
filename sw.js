// offline support: keeps a copy of the game (and its sound files) on the phone
const CACHE = 'mini-ttt-v2', PAGE = './index.html';
const SOUNDS = ['UIButtonClick.wav', 'click.wav', 'MenuOpen.mp3', 'MenuClose.mp3', 'OX_DRAW.mp3', 'Victory.wav', 'GameOver.wav',
    'FestivalVictory.mp3', 'SpinWheel.wav', 'CoinCollect.wav', 'purchase.mp3', 'CorrectAnswer.mp3', 'WrongAnswer.mp3'];
self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(PAGE, { cache: 'reload' }))
        .then(() => Promise.all(SOUNDS.map(f => c.add(f).catch(() => {})))))     // a sound that is not uploaded is simply skipped
        .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mini-ttt-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
    const q = e.request, u = new URL(q.url);
    if (q.method !== 'GET' || u.origin !== location.origin) return;               // Firebase goes straight to the network
    if (q.mode === 'navigate') {
        const fresh = fetch(q.url, { cache: 'no-cache' }).then(r => {
            if (!r.ok) return r;
            const copy = r.clone();
            return caches.open(CACHE).then(c => c.put(PAGE, copy)).then(() => r);
        });
        e.waitUntil(fresh.catch(() => {}));                                      // update in the background for next time
        e.respondWith(caches.match(PAGE).then(hit => hit || fresh));             // open instantly from the saved copy
        return;
    }
    const name = u.pathname.split('/').pop();
    if (!SOUNDS.includes(name)) return;
    e.respondWith(caches.match(q.url).then(hit => hit || fetch(q.url).then(r => {
        if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(q.url, copy))); }
        return r;
    })));
});
