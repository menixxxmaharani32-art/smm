// Titik masuk Vercel. Urutan di bawah penting, jangan ditukar.
const express = require('express');
const { authed, vipOf, gatePage, fail, homeHtml } = require('./backend-inti');
const app = express();

// Video loading (harus sebelum gerbang akses agar tampil juga di halaman masuk)
function video(url, b64) {
  const BUF = Buffer.from(b64, 'base64');
  app.get(url, (req, res) => {
    res.set('Cache-Control', 'public, max-age=3600').type('mp4');
    const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (!r) return res.send(BUF);
    const n = BUF.length, a = r[1] ? +r[1] : n - +r[2], b = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1;
    if (!(a >= 0 && a <= b)) return res.status(416).end();
    res.status(206).set({ 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${n}` }).send(BUF.subarray(a, b + 1));
  });
}
video('/loading.mp4', require('./loading-video'));
video('/bg.mp4', require('./bg-video'));

// ===== Gerbang akses: situs hanya untuk pemilik akun buatan admin =====
app.use(async (req, res, next) => {
  try {
    const p = req.path.toLowerCase().replace(/\/+$/, '') || '/';
    if (/^\/vip\//.test(p)) return res.status(404).json({ ok: false, error: 'Fitur sudah dihapus.' });
    if (p === '/loginadmn' || p === '/admin' || p.startsWith('/admin/') || p === '/masuk' || p === '/keluar') return next();
    if ((p !== '/' && authed(req)) || await vipOf(req)) return next();
    res.setHeader('Cache-Control', 'no-store');
    if (p === '/') return res.type('html').send(await gatePage());
    res.status(401).json({ ok: false, error: 'Silakan masuk dengan akun dari admin.' });
  } catch (e) { fail(res, e); }
});

// Templat QRIS JB dikirim terpisah agar halaman utama ringan dan gambarnya tersimpan di peramban
const QJ = require('./aset').QJ;
app.get('/qj/:n.webp', (req, res, next) => {
  if (!Object.prototype.hasOwnProperty.call(QJ, req.params.n)) return next();
  res.set('Cache-Control', 'private, max-age=604800').type('image/webp').send(Buffer.from(QJ[req.params.n], 'base64'));
});

require('./backend-admin')(app);
require('./backend-fitur')(app);

app.get('/', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.type('html').send(await homeHtml());
});
app.use((req, res) => res.redirect('/'));
module.exports = app;
