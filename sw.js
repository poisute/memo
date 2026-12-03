// オフラインでも起動できるようにするためのファイル
// アプリを更新したら CACHE の数字を上げる
//
// 動き方：起動するときは、まずiPhoneの中に保存してある版ですぐに開く。
// 同時に裏でネットから最新版を確認して保存しておき、次に開いたときからそれを使う。
// （電波が弱い場所でも、ネットの応答を待たずに一瞬で起動できる）
const CACHE = 'memo-v22';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];

self.addEventListener('install', e => {
  // ブラウザ側のキャッシュを通さず、必ず最新のファイルを保存する
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;   // 外部のページ（リンク先など）は関与しない
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? './index.html' : e.request;   // アプリを開くときは常に index.html
    const cached = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' })
      .then(res => { if (res && res.ok) cache.put(key, res.clone()); return res; })
      .catch(() => null);
    if (cached) { e.waitUntil(fresh); return cached; }   // 保存版があれば即それを返し、裏で更新
    return (await fresh) || (await cache.match('./index.html')) || Response.error();
  })());
});
