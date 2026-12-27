/* Mất mạng vẫn mở lại được trang "Bắt đầu từ đây" và bài trình bày ngắn.
   Có mạng thì luôn lấy bản mới. Bản cất sẵn chỉ dùng khi không tải được, hoặc mạng chậm quá 3,5 giây.
   Chỉ giữ tệp của chính trang này. Không giữ phim, tệp PDF, và không gửi gì đi đâu. */
'use strict';
const KHO = 'tn03-cat-san-1', CHO = 3500, BO = /^(?!.*\/media\/dem\/).*\.(mp4|m4a|mp3|pdf|zip|docx|xlsx|ino)$/i;   // giọng đếm giúp thì giữ
let voi = 0;   // tới lúc này thì dùng ngay bản cất sẵn, vì mạng đang quá chậm

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tn03-') && k !== KHO) await caches.delete(k);
  await self.clients.claim();
})()));

// cất một tệp, bỏ bản cũ của chính tệp đó
async function cat(ten, x) {
  const k = await caches.open(KHO);
  for (const q of await k.keys(ten, { ignoreSearch: true })) if (q.url !== ten) await k.delete(q);
  await k.put(ten, x);
}
async function lay(e, ten) {
  const san = await caches.match(ten, { cacheName: KHO });
  if (san && Date.now() < voi) return san;
  const mang = fetch(e.request);
  e.waitUntil(mang.then(x => x.ok && x.type === 'basic' && !x.redirected ? cat(ten, x.clone()) : null).catch(() => {}));
  if (!san) return mang;
  let cham = false;
  const x = await Promise.race([mang.catch(() => null), new Promise(ok => setTimeout(() => { cham = true; ok(); }, CHO))]);
  if (x) return x;
  if (cham) voi = Date.now() + 60000;
  return san;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || BO.test(u.pathname)) return;
  e.respondWith(lay(e, r.mode === 'navigate' ? u.origin + u.pathname : u.origin + u.pathname + u.search));
});
// lần đầu mở trang, các tệp đã tải trước khi có bộ cất này: trang gửi danh sách sang để cất nốt
self.addEventListener('message', e => {
  const ds = e.data && e.data.giu; if (!Array.isArray(ds)) return;
  e.waitUntil((async () => {
    const k = await caches.open(KHO); let thieu = 0;
    for (const s of ds) {
      const u = new URL(s, location.href); if (u.origin !== location.origin || BO.test(u.pathname)) continue;
      const ten = u.origin + u.pathname + u.search; if (await k.match(ten)) continue;
      try { const x = await fetch(ten); if (x.ok) await cat(ten, x); else thieu++; } catch { thieu++; }
    }
    if (e.source) e.source.postMessage({ catXong: !thieu });
  })());
});
