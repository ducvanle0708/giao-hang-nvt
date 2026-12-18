// App GIAO HÀNG NVT – lưu sẵn app trên máy để mở được khi mất mạng
var BAN = 'vo-gh-2.0.1', TEN = 'vo-gh-';
var FILE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(BAN).then(function (c) {
    return c.addAll(FILE.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    // chỉ xóa bản cũ của chính app này – kho còn app Đặt hàng, Xe, Xin nghỉ dùng chung tên miền
    return Promise.all(ks.filter(function (k) { return (k.indexOf(TEN) === 0 && k !== BAN) || /^vo-\d/.test(k); }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url), goc = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf(goc) !== 0) return;
  var con = u.pathname.slice(goc.length);
  if (con.indexOf('/') >= 0 || con === 'ban.json') return;   // app khác trong thư mục con, số bản: luôn lấy thẳng từ mạng
  var trang = e.request.mode === 'navigate' || con === '' || con === 'index.html';
  var khoa = trang ? './' : con;
  var mang = fetch(trang ? new Request(u.pathname, { cache: 'no-cache' }) : e.request).then(function (r) {
    if (!r.ok) throw new Error('loi');
    var ban = r.clone();
    return caches.open(BAN).then(function (c) { return c.put(khoa, ban); }).then(function () { return r; }, function () { return r; });
  });
  e.waitUntil(mang.catch(function () {}));
  // mạng yếu quá 3 giây hoặc mất mạng → dùng bản lưu sẵn
  e.respondWith(caches.open(BAN).then(function (c) { return c.match(khoa); }).then(function (san) {
    if (!san) return mang;
    return Promise.race([mang.catch(function () { return san; }), new Promise(function (ok) { setTimeout(function () { ok(san.clone()); }, 3000); })]);
  }));
});
