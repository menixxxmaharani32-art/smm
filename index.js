const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' })); // foto QRIS / bukti transfer dikirim sebagai data kecil
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  // halaman admin, login, dan API tidak boleh disimpan cache (tombol Back tidak bisa membuka dasbor setelah logout)
  if (req.path.startsWith('/api') || req.path === '/admin' || req.path === '/login') res.set('Cache-Control', 'no-store');
  next();
});

// CSS & skrip tampilan dibaca sekali. URL memakai kode versi (?v=...) sehingga browser boleh menyimpannya lama
// (halaman terbuka lebih cepat) dan otomatis mengambil yang baru saat file berubah.
const readAsset = (read) => { try { return read(); } catch (e) { console.error('aset tampilan tidak terbaca:', e.message); return ''; } };
// nama file ditulis langsung supaya ikut terbawa saat deploy ke Vercel
const CSS_TEXT = readAsset(() => fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8'));
const UI_TEXT = readAsset(() => fs.readFileSync(path.join(__dirname, 'ui.js'), 'utf8'));
const ver = (t) => crypto.createHash('md5').update(t).digest('hex').slice(0, 8);
const CSS_V = ver(CSS_TEXT), UI_V = ver(UI_TEXT);
const CACHE_LONG = 'public, max-age=31536000, immutable';
app.get('/style.css', (req, res) => { res.set('Cache-Control', req.query.v ? CACHE_LONG : 'no-cache'); res.type('css').send(CSS_TEXT); });
app.get('/ui.js', (req, res) => { res.set('Cache-Control', req.query.v ? CACHE_LONG : 'no-cache'); res.type('js').send(UI_TEXT); });

/* ================= Auth: cookie bertanda tangan ================= */
const secret = () => process.env.SESSION_SECRET || '';
const sign = (d) => crypto.createHmac('sha256', secret()).update(d).digest('base64url');
const hash = (v) => crypto.createHash('sha256').update(String(v)).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
// maxAge kosong (null) = cookie sesi: hilang saat browser ditutup. Diisi = diingat di perangkat.
const cookie = (name, v, maxAge) => `${name}=${v}; HttpOnly; Secure; SameSite=Strict; Path=/` + (maxAge == null ? '' : `; Max-Age=${maxAge}`);

function tokenOf(obj, ttlMs = 7 * 864e5) {
  const p = Buffer.from(JSON.stringify({ ...obj, exp: Date.now() + ttlMs })).toString('base64url');
  return p + '.' + sign(p);
}
function readTok(req, name) {
  const m = new RegExp('(?:^|;\\s*)' + name + '=([^;]+)').exec(req.headers.cookie || '');
  if (!m || !secret()) return null;
  const [p, s] = m[1].split('.');
  if (!p || !s || !safeEqual(sign(p), s)) return null;
  try {
    const d = JSON.parse(Buffer.from(p, 'base64url').toString());
    return d.exp > Date.now() ? d : null;
  } catch { return null; }
}
const readAdmin = (req) => { const t = readTok(req, 'session'); return t && t.u ? t.u : null; };
const readBuyer = (req) => { const t = readTok(req, 'bs'); return t && t.id ? t.id : null; };
// Mode maintenance: pembeli (masuk, daftar, dasbor) ditutup, admin tetap bisa masuk. Status di-cache 5 detik.
const MAINT_MSG = 'Sedang ada perbaikan sistem. Silakan coba lagi beberapa saat lagi.';
let maintCache = { t: 0, on: false, msg: MAINT_MSG };
async function maintState() {
  if (Date.now() - maintCache.t < 5000) return maintCache;
  try {
    const rows = await rest('settings', '?select=key,value&key=in.(maintenance,maintenance_msg)');
    const m = {};
    (rows || []).forEach((x) => { m[x.key] = x.value; });
    maintCache = { t: Date.now(), on: m.maintenance === '1', msg: m.maintenance_msg || MAINT_MSG };
  } catch (e) { maintCache.t = Date.now() - 3000; } // gagal baca: pakai nilai terakhir, coba lagi 2 detik
  return maintCache;
}
const maintReply = (res, m) => { res.status(503); return { status: false, maintenance: true, error: m.msg }; };
const adminOnly = (req, res, next) => (readAdmin(req) ? next() : res.status(401).json({ ok: false, status: false }));
const buyerOnly = async (req, res, next) => {
  try { const m = await maintState(); if (m.on) return res.status(503).json({ status: false, maintenance: true, error: m.msg }); } catch (e) { /* abaikan */ }
  const id = readBuyer(req);
  if (!id) return res.status(401).json({ status: false, error: 'Silakan masuk dulu.' });
  req.buyerId = id;
  next();
};

const hashPw = (pw) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
};
const checkPw = (pw, stored) => {
  const [salt, h] = String(stored).split(':');
  if (!salt || !h) return false;
  const x = crypto.scryptSync(pw, salt, 32);
  const y = Buffer.from(h, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Pembatas sederhana: maksimal 10 percobaan per 10 menit per IP
const hits = new Map();
const limited = (req, k) => {
  const key = k + clientIp(req);
  const now = Date.now();
  const a = (hits.get(key) || []).filter((t) => now - t < 600000);
  a.push(now);
  hits.set(key, a);
  return a.length > 10;
};

/* ================= Pembatas pendaftaran per IP (disimpan di Supabase, berlaku lintas instance) ================= */
const clientIp = (req) => String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x').trim();
const ipKey = (req, k) => k + ':' + crypto.createHash('sha256').update(clientIp(req) + '|' + secret()).digest('hex').slice(0, 32);
const REG_MAX = 3, REG_WINDOW = 36e5; // maksimal 3 akun baru per jam per IP
async function regBlocked(req) {
  try {
    const since = new Date(Date.now() - REG_WINDOW).toISOString();
    const rows = await rest('rate_hits', '?select=id&key=eq.' + encodeURIComponent(ipKey(req, 'reg')) + '&created_at=gt.' + encodeURIComponent(since) + '&limit=' + REG_MAX);
    return rows.length >= REG_MAX;
  } catch (e) { console.error('rate_hits (jalankan rate_limit.sql):', e.message); return false; } // tabel belum ada: jangan blokir semua orang
}
async function regRecord(req) {
  try {
    await rest('rate_hits', '', { method: 'POST', body: { key: ipKey(req, 'reg') } });
    rest('rate_hits', '?created_at=lt.' + encodeURIComponent(new Date(Date.now() - 864e5).toISOString()), { method: 'DELETE' }).catch(() => {});
  } catch (e) { console.error('catat rate_hits:', e.message); }
}

/* ================= Supabase (REST, kunci server) ================= */
const sb = (t) => `${process.env.SUPABASE_URL}/rest/v1/${t}`;
const dbHead = () => {
  const k = process.env.SUPABASE_SERVICE_KEY || '';
  const h = { apikey: k, 'Content-Type': 'application/json' };
  if (k.startsWith('eyJ')) h.Authorization = 'Bearer ' + k; // hanya untuk kunci legacy (JWT)
  return h;
};
async function rest(table, qs = '', opt = {}) {
  const r = await fetch(sb(table) + qs, {
    method: opt.method || 'GET',
    headers: { ...dbHead(), ...(opt.prefer ? { Prefer: opt.prefer } : {}) },
    body: opt.body !== undefined ? JSON.stringify(opt.body) : undefined,
  });
  if (!r.ok) {
    const e = new Error('Supabase error ' + r.status + ' ' + (await r.text()).slice(0, 200));
    e.status = r.status;
    throw e;
  }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
async function rpc(fn, args) {
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: dbHead(), body: JSON.stringify(args) });
  if (!r.ok) throw new Error('Supabase error ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}
const getSettings = async () => Object.fromEntries((await rest('settings', '?select=key,value&key=not.in.(pay_qris,pay_tutor_img,site_logo)')).map((x) => [x.key, x.value]));
const saveSettings = (obj) =>
  rest('settings', '', { method: 'POST', prefer: 'resolution=merge-duplicates', body: Object.entries(obj).map(([key, value]) => ({ key, value })) });

const num = (v) => Number(v) || 0;
const mask = (v) => (v ? v.slice(0, 4) + '••••' + v.slice(-4) : '');
const enc = encodeURIComponent;
const clean = (o, keys) =>
  Object.fromEntries(keys.filter((k) => o && o[k] !== undefined && String(o[k]).trim() !== '').map((k) => [k, String(o[k]).trim()]));
const run = (fn) => async (req, res) => {
  try { res.json(await fn(req, res)); } catch (e) { console.error(e.message); res.status(500).json({ status: false, ok: false, error: e.message }); }
};

// Panggil API Sprint Pedia memakai key yang tersimpan
// Waktu terakhir Sprint Pedia terdeteksi tidak merespons/maintenance (dipakai agar pesanan baru tidak memotong saldo sia-sia)
let provDownAt = 0;
async function provider(pathName, params, ms = 6000) {
  const s = await getSettings();
  if (!s.secret_key || !s.api_key) return { status: false, error: 'Key belum diisi.' };
  let t;
  try {
    const r = await fetch('https://sprintpedia.id/api/' + pathName, {
      method: 'POST',
      body: new URLSearchParams({ secret_key: s.secret_key, api_key: s.api_key, ...params }),
      signal: AbortSignal.timeout(ms), // jangan menunggu tanpa batas: fungsi Vercel dibatasi ~10 detik
    });
    t = await r.text();
  } catch (e) {
    provDownAt = Date.now();
    const to = !!e && (e.name === 'TimeoutError' || e.name === 'AbortError'); // permintaan sempat terkirim tapi tidak ada balasan: hasil TIDAK PASTI
    return { status: false, down: true, timeout: to, error: 'Sprint Pedia tidak merespons.' };
  }
  try { return JSON.parse(t); }
  catch (e) { provDownAt = Date.now(); return { status: false, down: true, error: 'Sprint Pedia sedang maintenance.' }; } // balasan bukan JSON (halaman maintenance)
}
let lastDownNote = 0;
async function notifyDown() { // beri tahu admin, maksimal 1x per 10 menit
  if (Date.now() - lastDownNote < 600000) return;
  lastDownNote = Date.now();
  await notify('provider', 'Sprint Pedia gangguan', 'Server Sprint Pedia tidak merespons. Pesanan baru gagal dan saldo pembeli dikembalikan otomatis.', '/admin');
}

// Semua layanan dari database (cache 30 detik)
let cache = { t: 0, rows: null };
async function allServices() {
  if (cache.rows && Date.now() - cache.t < 30000) return cache.rows;
  const rows = [];
  for (let off = 0; ; off += 1000) {
    const part = await rest('services', '?select=id,category,name,price:data->>price,min:data->>min,max:data->>max,avg_time:data->>avg_time&order=category.asc,name.asc,id.asc&limit=1000&offset=' + off);
    rows.push(...part);
    if (part.length < 1000) break;
  }
  cache = { t: Date.now(), rows };
  return rows;
}
// Waktu rata-rata pengerjaan dari Sprint Pedia (field avg_time); kosong jika "-" / tidak ada
const avgTime = (v) => {
  let t = String(v == null ? '' : v).replace(/<\s*\/?\s*br\s*\/?>|<\/\s*(p|div|li)\s*>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  t = t.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  return t && !/^[-–—\s]+$/.test(t) && t.toLowerCase() !== 'null' ? t.slice(0, 300) : '';
};
const sellUnit = (cost, m) => Math.ceil(num(cost) * (1 + m / 100)); // harga jual per 1000
// Harga untung: persen untuk semua layanan (markup_percent), bisa ditimpa per layanan lewat id (svc_markup = {"id": persen})
const svcMk = (s) => { try { const o = JSON.parse(s.svc_markup || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
const mkFn = (s) => {
  const g = num(s.markup_percent), o = svcMk(s);
  return (id) => { const v = o[String(id)]; return v !== undefined && v !== null && v !== '' && isFinite(Number(v)) ? Number(v) : g; };
};

/* ================= API: admin ================= */
// Rapikan nilai: buang spasi/baris baru, tanda kutip pembungkus (sering ikut tersalin ke Vercel), dan samakan bentuk karakter unicode
const norm = (v) => {
  let t = String(v == null ? '' : v).normalize('NFKC').trim();
  if (t.length >= 2 && /^(["'`“”‘’]).*(["'`“”‘’])$/s.test(t)) t = t.slice(1, -1).trim();
  return t;
};
const envOf = (...names) => { for (const n of names) if (process.env[n] != null && norm(process.env[n]) !== '') return norm(process.env[n]); return ''; };

app.post('/api/login', (req, res) => {
  const ADMIN_USER = envOf('ADMIN_USER', 'ADMIN_USERNAME');
  const ADMIN_PASS = envOf('ADMIN_PASS', 'ADMIN_PASSWORD');
  if (!ADMIN_USER || !ADMIN_PASS || !secret())
    return res.status(500).json({ ok: false, error: 'Environment variable belum diatur di Vercel (ADMIN_USER, ADMIN_PASS, SESSION_SECRET) atau belum di-redeploy.' });
  if (limited(req, 'admin')) return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  // username tidak peka huruf besar/kecil; spasi, kutip, dan karakter unicode dinormalkan di kedua sisi
  const username = norm((req.body || {}).username);
  const password = norm((req.body || {}).password);
  const okUser = safeEqual(username.toLowerCase(), ADMIN_USER.toLowerCase());
  const okPass = safeEqual(password, ADMIN_PASS);
  if (!(okUser && okPass)) {
    // hanya tampil di Vercel > Logs; tidak memuat isi username/password
    console.warn('Login admin gagal: username ' + (okUser ? 'cocok' : 'beda') + ' (env ' + ADMIN_USER.length + ' huruf, input ' + username.length + '), password ' + (okPass ? 'cocok' : 'beda') + ' (env ' + ADMIN_PASS.length + ' huruf, input ' + password.length + ')');
    return res.status(401).json({ ok: false, error: 'Username atau password salah.' });
  }
  const keep = !!(req.body || {}).remember; // "Ingat saya": 30 hari di perangkat ini
  res.setHeader('Set-Cookie', cookie('session', tokenOf({ u: username }, keep ? 30 * 864e5 : 12 * 36e5), keep ? 30 * 86400 : null));
  res.json({ ok: true });
});
app.post('/api/logout', (req, res) => { res.setHeader('Set-Cookie', cookie('session', '', 0)); res.json({ ok: true }); });

app.get('/api/settings', adminOnly, run(async () => {
  const s = await getSettings();
  return { ok: true, secret_key: s.secret_key ? 'Sudah diisi' : '', api_key: s.api_key ? 'Sudah diisi' : '', markup_percent: s.markup_percent || '0' };
}));
app.post('/api/settings', adminOnly, run(async (req, res) => {
  const { secret_key, api_key, markup_percent } = req.body || {};
  const data = {};
  if (secret_key) data.secret_key = String(secret_key);
  if (api_key) data.api_key = String(api_key);
  if (markup_percent !== undefined && String(markup_percent).trim() !== '') {
    const m = Number(markup_percent);
    if (!(m >= 0 && m <= 1000)) { res.status(400); return { ok: false, error: 'Harga untung harus antara 0 dan 1000 persen.' }; }
    data.markup_percent = String(m);
  }
  if (!Object.keys(data).length) { res.status(400); return { ok: false, error: 'Tidak ada yang diubah.' }; }
  await saveSettings(data);
  return { ok: true };
}));

app.get('/api/profile', adminOnly, run(() => provider('profile')));

app.post('/api/services/sync', adminOnly, run(async () => {
  const d = await provider('services', {}, 20000);
  if (!d.status || !Array.isArray(d.data)) return d;
  if (!d.data.length) return { status: false, error: 'Sprint Pedia mengirim daftar kosong. Tidak ada yang diubah.' };
  const now = new Date().toISOString();
  const rows = d.data.map((x) => ({ id: String(x.id), category: x.category || '', name: x.name || x.title || '', data: x, updated_at: now }));
  for (let i = 0; i < rows.length; i += 500)
    await rest('services', '', { method: 'POST', prefer: 'resolution=merge-duplicates', body: rows.slice(i, i + 500) });
  // Layanan yang tidak ikut diperbarui berarti sudah dihapus di Sprint Pedia
  const lama = 'updated_at=lt.' + enc(now);
  let removed = 0;
  let ditahan = false;
  // pengaman: kalau yang akan hilang lebih banyak dari yang diterima, daftar dari Sprint Pedia mungkin tidak lengkap
  const banyak = await rest('services', '?select=id&' + lama + '&limit=1&offset=' + rows.length);
  if (banyak.length) ditahan = true;
  else {
    const hapus = await rest('services', '?select=id&' + lama, { method: 'DELETE', prefer: 'return=representation' });
    removed = (hapus || []).length;
  }
  cache.rows = null;
  // Layanan rekomendasi yang sudah hilang dari Sprint Pedia otomatis dihapus dari daftar rekomendasi
  let removedRec = 0;
  try {
    const have = new Set(rows.map((r) => r.id));
    const st = await getSettings();
    const cur = recIds(st);
    const keepIds = cur.filter((i) => have.has(i));
    if (keepIds.length !== cur.length) {
      removedRec = cur.length - keepIds.length;
      await saveSettings({ recommended: JSON.stringify(keepIds) });
    }
  } catch (e) { /* gagal membersihkan rekomendasi tidak menggagalkan impor */ }
  return { status: true, count: rows.length, removed, ditahan, removedRec };
}));
// Riwayat pesanan semua pembeli (admin): bisa dicari per username dan difilter per status
app.get('/api/admin/orders', adminOnly, run(async (req) => {
  const q = String(req.query.q || '').toLowerCase().replace(/[^\p{L}\p{N}_ .-]/gu, '');
  const want = String(req.query.status || 'all');
  let filter = '';
  if (q) {
    const us = await rest('users', '?select=id&username=ilike.*' + q + '*&limit=50');
    if (!us.length) return { status: true, data: [] };
    filter = '&user_id=in.(' + us.map((u) => enc(u.id)).join(',') + ')';
  }
  const tail = '&order=id.desc&limit=300' + filter;
  let rows;
  try { rows = await rest('orders', '?select=id,user_id,service_name,target,quantity,price,status,created_at,manual_status' + tail); }
  catch (e) {
    try { rows = await rest('orders', '?select=id,user_id,service_name,target,quantity,price,status,created_at' + tail); }
    catch (e2) { rows = await rest('orders', '?select=id,user_id,service_name,target,quantity,price,status' + tail); }
  }
  rows = rows.map((o) => ({ ...o, grp: stGroup(o.status) })).filter((o) => want === 'all' || o.grp === want).slice(0, 100);
  const ids = [...new Set(rows.map((o) => o.user_id).filter(Boolean))];
  const names = {};
  if (ids.length) (await rest('users', '?select=id,username&id=in.(' + ids.map(enc).join(',') + ')')).forEach((u) => { names[u.id] = u.username; });
  return { status: true, data: rows.map((o) => ({ id: o.id, username: o.user_id ? (names[o.user_id] || '(akun dihapus)') : 'Admin', service_name: o.service_name, target: o.target, quantity: o.quantity, price: o.price, grp: o.grp, manual: !!o.manual_status, stuck: o.status === 'sending', created_at: o.created_at || null })) };
}));
app.get('/api/admin/users', adminOnly, run(async (req) => {
  const q = String(req.query.q || '').toLowerCase().replace(/[^\p{L}\p{N}_ .-]/gu, '');
  const rows = await rest('users', '?select=username,balance,created_at&order=created_at.desc&limit=100' + (q ? '&username=ilike.*' + q + '*' : ''));
  return { status: true, data: rows };
}));
app.post('/api/admin/topup', adminOnly, run(async (req) => {
  const username = String((req.body || {}).username || '').trim().toLowerCase();
  const amount = parseInt((req.body || {}).amount, 10);
  if (!username || !amount) return { status: false, error: 'Isi username dan jumlah saldo.' };
  const [u] = await rest('users', '?select=id&username=eq.' + enc(username));
  if (!u) return { status: false, error: 'Pembeli tidak ditemukan.' };
  const nb = await rpc('adjust_balance', { p_user: u.id, p_delta: amount });
  if (nb === null) return { status: false, error: 'Saldo tidak boleh menjadi minus.' };
  return { status: true, balance: nb };
}));

app.post('/api/admin/users/delete', adminOnly, run(async (req) => {
  const username = String((req.body || {}).username || '').trim().toLowerCase();
  if (!username) return { status: false, error: 'Username wajib diisi.' };
  const [u] = await rest('users', '?select=id&username=eq.' + enc(username));
  if (!u) return { status: false, error: 'Pembeli tidak ditemukan.' };
  // riwayat pesanan & deposit dihapus dulu supaya tidak terhalang relasi (foreign key) di Supabase
  await rest('orders', '?user_id=eq.' + enc(u.id), { method: 'DELETE' });
  await rest('deposits', '?user_id=eq.' + enc(u.id), { method: 'DELETE' });
  await rest('users', '?id=eq.' + enc(u.id), { method: 'DELETE' });
  return { status: true };
}));

// Reset password pembeli: admin membuat password sementara (acak), lalu mengirimnya ke pembeli.
// Password lama tidak bisa dilihat (disimpan sebagai hash); pembeli bisa menggantinya sendiri lewat menu ganti password.
app.post('/api/admin/users/password', adminOnly, run(async (req) => {
  const username = String((req.body || {}).username || '').trim().toLowerCase();
  if (!username) return { status: false, error: 'Username wajib diisi.' };
  const [u] = await rest('users', '?select=id&username=eq.' + enc(username));
  if (!u) return { status: false, error: 'Pembeli tidak ditemukan.' };
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(10);
  let pw = '';
  for (let i = 0; i < 10; i++) pw += abc[bytes[i] % abc.length];
  await rest('users', '?id=eq.' + enc(u.id), { method: 'PATCH', body: { password_hash: hashPw(pw) } });
  return { status: true, password: pw };
}));

/* ================= API: publik & pembeli ================= */
// Layanan rekomendasi: daftar id layanan (urut) disimpan di tabel settings, kunci "recommended"
const recIds = (s) => { try { const a = JSON.parse(s.recommended || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch (e) { return []; } };
const paket = require('./paket')(app, { rest, getSettings, saveSettings, adminOnly, run, enc, mkFn, sellUnit, num, avgTime });
// Katalog boleh dilihat tanpa login (mode maintenance tetap berlaku)
const guestOk = async (req, res, next) => {
  try { const m = await maintState(); if (m.on) return res.status(503).json({ status: false, maintenance: true, error: m.msg }); } catch (e) { /* abaikan */ }
  next();
};
app.get('/api/catalog', guestOk, run(async () => {
  const st = await getSettings();
  const mk = mkFn(st);
  const rows = await allServices();
  const packages = await paket.detail(st).catch(() => []);
  return { status: true, packages, rec: recIds(st), data: rows.map((x) => ({ id: x.id, category: x.category, name: x.name, price: sellUnit(x.price, mk(x.id)), min: num(x.min), max: num(x.max), avg_time: avgTime(x.avg_time) })) };
}));

// Captcha "saya bukan robot" (Cloudflare Turnstile) untuk pendaftaran. Aktif jika Site key & Secret key diisi di dasbor admin.
const captchaCfg = async () => { const st = await getSettings(); return st.turnstile_site && st.turnstile_secret ? { site: st.turnstile_site, secret: st.turnstile_secret } : null; };
app.get('/api/captcha', run(async () => { const c = await captchaCfg(); return { status: true, site: c ? c.site : '' }; }));
app.get('/api/admin/captcha', adminOnly, run(async () => { const st = await getSettings(); return { status: true, site: st.turnstile_site || '', has_secret: !!st.turnstile_secret }; }));
app.post('/api/admin/captcha', adminOnly, run(async (req, res) => {
  const b = req.body || {};
  if (b.off) { await saveSettings({ turnstile_site: '', turnstile_secret: '' }); return { status: true, on: false }; }
  const st = await getSettings();
  const site = String(b.site || '').trim() || st.turnstile_site || '';
  const secret = String(b.secret || '').trim() || st.turnstile_secret || '';
  if (!site || !secret) { res.status(400); return { status: false, error: 'Isi Site key dan Secret key.' }; }
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(site) || secret.length > 200) { res.status(400); return { status: false, error: 'Site key atau Secret key tidak valid.' }; }
  await saveSettings({ turnstile_site: site, turnstile_secret: secret });
  return { status: true, on: true };
}));
app.post('/api/buyer/register', run(async (req, res) => {
  const mt = await maintState(); if (mt.on) return maintReply(res, mt);
  if (limited(req, 'reg')) return { status: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' };
  const cap = await captchaCfg();
  if (cap) {
    const tok = String((req.body || {}).cf || '');
    if (!tok) return { status: false, error: 'Centang "Saya bukan robot" dulu.' };
    let ok = false;
    try {
      const rv = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: cap.secret, response: tok }), signal: AbortSignal.timeout(5000) });
      ok = !!((await rv.json()).success);
    } catch (e) { return { status: false, error: 'Verifikasi robot belum bisa diproses. Coba lagi.' }; }
    if (!ok) return { status: false, error: 'Verifikasi "saya bukan robot" gagal. Coba lagi.' };
  }
  if (await regBlocked(req)) return { status: false, error: 'Pendaftaran dari jaringan ini sudah mencapai batas (maksimal ' + REG_MAX + ' akun per jam). Coba lagi nanti.' };
  const username = String((req.body || {}).username || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  if (username.length < 6 || username.length > 30) return { status: false, error: 'Username 6 sampai 30 karakter (boleh spasi).' };
  if (password.length < 6 || password.length > 72) return { status: false, error: 'Password minimal 6 karakter.' };
  try {
    await rest('users', '', { method: 'POST', body: { username, password_hash: hashPw(password) } });
    await regRecord(req);
    await notify('user', 'Pembeli baru', username + ' baru saja mendaftar.', '/admin#us');
    return { status: true }; // tidak otomatis login: pembeli diminta masuk sendiri
  } catch (e) {
    if (e.status === 409) return { status: false, error: 'Username sudah dipakai.' };
    throw e;
  }
}));
app.post('/api/buyer/login', run(async (req, res) => {
  const mt = await maintState(); if (mt.on) return maintReply(res, mt);
  if (limited(req, 'blogin')) return { status: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' };
  const username = String((req.body || {}).username || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  const [u] = username ? await rest('users', '?select=id,password_hash&username=eq.' + enc(username)) : [];
  if (!u || !checkPw(password, u.password_hash)) return { status: false, error: 'Username atau password salah.' };
  const keep = !!(req.body || {}).remember; // "Ingat saya": 30 hari di perangkat ini
  res.setHeader('Set-Cookie', cookie('bs', tokenOf({ id: u.id }, keep ? 30 * 864e5 : 864e5), keep ? 30 * 86400 : null));
  return { status: true };
}));
app.post('/api/buyer/logout', (req, res) => { res.setHeader('Set-Cookie', cookie('bs', '', 0)); res.json({ status: true }); });
app.get('/api/buyer/me', buyerOnly, run(async (req) => {
  const [u] = await rest('users', '?select=username,balance&id=eq.' + enc(req.buyerId));
  return u ? { status: true, username: u.username, balance: num(u.balance) } : { status: false, error: 'Akun tidak ditemukan.' };
}));
// Pembeli mengganti password sendiri (wajib mengisi password lama)
app.post('/api/buyer/password', buyerOnly, run(async (req) => {
  if (limited(req, 'pw')) return { status: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' };
  const b = req.body || {}, oldp = String(b.old || ''), np = String(b.next || '');
  if (np.length < 6 || np.length > 72) return { status: false, error: 'Password baru minimal 6 karakter.' };
  if (np === oldp) return { status: false, error: 'Password baru harus berbeda dari yang lama.' };
  const [u] = await rest('users', '?select=password_hash&id=eq.' + enc(req.buyerId));
  if (!u || !checkPw(oldp, u.password_hash)) return { status: false, error: 'Password lama salah.' };
  await rest('users', '?id=eq.' + enc(req.buyerId), { method: 'PATCH', body: { password_hash: hashPw(np) } });
  return { status: true };
}));
app.get('/api/buyer/orders', buyerOnly, run(async (req) => {
  await maybeQueue();
  if (Date.now() - lastSync > 60000) { lastSync = Date.now(); await syncOrders(8).catch(() => {}); } // maksimal 1x per menit
  await maybeQueue();
  const tail = '&order=id.desc&limit=20&user_id=eq.' + enc(req.buyerId);
  let data;
  try { data = await rest('orders', '?select=id,service_name,target,quantity,price,status,created_at' + tail); }
  catch (e) {
    try { data = await rest('orders', '?select=id,service_name,target,quantity,price,status' + tail); }
    catch (e2) { data = await rest('orders', '?select=id,target,price' + tail); } // cadangan jika kolom belum ada
  }
  return { status: true, data };
}));

// Notifikasi pesanan baru ke HP admin (error apa pun diabaikan, tidak mengganggu pesanan)
async function notifyOrder(uid, serviceName, qty, total, queued, info) {
  try {
    const [u] = await rest('users', '?select=username&id=eq.' + enc(uid));
    const who = (u && u.username) || 'Pembeli';
    const rpf = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
    if (queued) { // saldo Sprint Pedia belum cukup: pesanan ditahan sampai admin top up
      const i = info || {};
      await notify('order', 'Saldo Sprint Pedia kurang',
        who + ' pesan ' + serviceName + ' x' + qty + ' (' + rpf(total) + '). Pesanan ditahan.' +
        (i.cost > 0 ? ' Modal ' + rpf(i.cost) + '.' : '') + (i.bal != null ? ' Saldo Sprint Pedia ' + rpf(i.bal) + '.' : '') + ' Top up agar terkirim.', '/admin#ord');
    } else {
      await notify('order', 'Pesanan baru', who + ' memesan ' + serviceName + ' x' + qty + ' (' + rpf(total) + ')', '/admin#ord');
    }
  } catch (e) { console.error('notifyOrder:', e.message); }
}

// Simpan pesanan beserta modalnya saat itu. Jika kolom "cost" belum dibuat di Supabase, simpan tanpa modal.
async function insertOrder(body, qs = '', opt = {}) {
  try { return await rest('orders', qs, { ...opt, method: 'POST', body }); }
  catch (e) {
    if (e.status !== 400 || !/\bcost\b/.test(e.message)) throw e;
    const { cost, ...tanpaModal } = body;
    return rest('orders', qs, { ...opt, method: 'POST', body: tanpaModal });
  }
}

// Saldo dipotong dulu (atomik); jika provider menolak, saldo dikembalikan.
app.post('/api/buyer/order', buyerOnly, run(async (req) => {
  const { service, target, quantity } = req.body || {};
  const qty = parseInt(quantity, 10);
  const tgt = String(target || '').trim();
  if (!service || !tgt || !(qty > 0)) return { status: false, error: 'Lengkapi link target dan jumlah.' };
  const [sv] = await rest('services', '?select=id,name,price:data->>price,min:data->>min,max:data->>max&id=eq.' + enc(String(service)));
  if (!sv) return { status: false, error: 'Layanan tidak ditemukan.' };
  const min = num(sv.min), max = num(sv.max);
  if (qty < min || (max && qty > max)) return { status: false, error: 'Jumlah harus antara ' + min + ' dan ' + max + '.' };
  const mk = mkFn(await getSettings());
  const total = Math.ceil((qty * sellUnit(sv.price, mk(sv.id))) / 1000);
  if (!(total > 0)) return { status: false, error: 'Harga layanan belum valid. Hubungi admin.' };
  const uid = req.buyerId;
  if (Date.now() - provDownAt < 60000) return { status: false, error: 'Penyedia layanan sedang gangguan/maintenance. Saldo Anda tidak dipotong, coba lagi beberapa saat lagi.' };
  const left = await rpc('adjust_balance', { p_user: uid, p_delta: -total });
  if (left === null) return { status: false, error: 'Saldo tidak cukup untuk pesanan ini.' };
  const refund = () => rpc('adjust_balance', { p_user: uid, p_delta: total });
  const cost = (num(sv.price) * qty) / 1000; // modal di Sprint Pedia
  const bal = await providerBalance();
  let queue = bal !== null && bal < cost; // saldo Sprint Pedia kurang: pesanan ditahan (Pending)
  let d = null;
  if (!queue) {
    try { d = await provider('order', { service: sv.id, target: tgt, quantity: String(qty) }, 8000); }
    catch (e) { await refund(); throw e; }
    if (d && d.timeout) { // belum pasti terkirim atau tidak: jangan refund (bisa jadi pesanan sudah masuk di Sprint Pedia)
      let oid = '';
      try { const [r] = await insertOrder({ cost, user_id: uid, service_id: sv.id, service_name: sv.name, target: tgt, quantity: qty, price: total, provider_order_id: null, status: 'pending' }, '?select=id', { prefer: 'return=representation' }); oid = r ? r.id : ''; }
      catch (e) { await refund(); return { status: false, error: 'Pesanan gagal diproses. Saldo Anda dikembalikan. Coba lagi nanti atau hubungi admin.' }; }
      await notify('provider', 'Pesanan perlu dicek', 'Pesanan #' + oid + ' (' + sv.name + ' x' + qty + ') tidak mendapat balasan dari Sprint Pedia. Cek di Sprint Pedia. Jika tidak ada, kembalikan saldo pembeli lewat Top up.', '/admin#ord');
      return { status: true, total, balance: left };
    }
    if (d && d.down) {
      await refund();
      await notifyDown();
      return { status: false, error: 'Penyedia layanan sedang gangguan/maintenance. Saldo Anda dikembalikan, coba lagi beberapa saat lagi.' };
    }
    if (!d || !d.status) {
      if (noBalance(d)) queue = true;
      else {
        console.error('Provider menolak pesanan:', JSON.stringify(d));
        await refund();
        return { status: false, error: 'Pesanan gagal diproses. Saldo Anda dikembalikan. Coba lagi nanti atau hubungi admin.' };
      }
    }
  }
  if (queue) {
    try {
      await insertOrder({ cost, user_id: uid, service_id: sv.id, service_name: sv.name, target: tgt, quantity: qty, price: total, provider_order_id: null, status: 'queued' });
    } catch (e) {
      console.error('Gagal mengantrekan pesanan:', e.message);
      await refund();
      return { status: false, error: 'Pesanan gagal diproses. Saldo Anda dikembalikan. Coba lagi nanti atau hubungi admin.' };
    }
    await notifyOrder(uid, sv.name, qty, total, true, { cost, bal });
    return { status: true, queued: true, total, balance: left };
  }
  const pid = d.data && (d.data.id || d.data.order_id);
  try {
    await insertOrder({ cost, user_id: uid, service_id: sv.id, service_name: sv.name, target: tgt, quantity: qty, price: total, provider_order_id: pid ? String(pid) : null });
  } catch (e) { console.error('Gagal mencatat pesanan:', e.message); }
  await notifyOrder(uid, sv.name, qty, total, false);
  return { status: true, total, balance: left };
}));

app.post('/api/buyer/status', buyerOnly, run(async (req) => {
  const id = parseInt((req.body || {}).id, 10);
  if (!id) return { status: false, error: 'Pesanan tidak valid.' };
  let o;
  try { [o] = await rest('orders', '?select=id,status,provider_order_id,manual_status&id=eq.' + id + '&user_id=eq.' + enc(req.buyerId)); }
  catch (e) { [o] = await rest('orders', '?select=id,status,provider_order_id&id=eq.' + id + '&user_id=eq.' + enc(req.buyerId)); }
  if (!o) return { status: false, error: 'Pesanan tidak ditemukan.' };
  if (o.manual_status) return { status: true, state: String(o.status) }; // status diatur admin: jangan ditimpa Sprint Pedia
  if (!o.provider_order_id && ['queued', 'sending'].includes(o.status)) return { status: true, state: 'pending' };
  if (!o.provider_order_id) return { status: false, error: 'Status belum bisa dicek untuk pesanan ini.' };
  const d = await provider('status', { id: o.provider_order_id });
  const st = d && d.status && d.data && typeof d.data === 'object' ? d.data.status : null;
  if (!st) return { status: false, error: 'Status belum tersedia.' };
  const r = await applyProviderStatus(o, st);
  return { status: true, state: String(st), refunded: r.refunded };
}));

// Contoh data mentah layanan dari Sprint Pedia (untuk mengecek field apa saja yang dikirim API)
app.get('/api/admin/service-sample', adminOnly, run(async () => ({
  status: true,
  data: await rest('services', '?select=id,category,name,data&limit=3'),
})));

/* ---- Admin: layanan rekomendasi ---- */
const svcRow = (r, mk) => ({ id: String(r.id), category: r.category, name: r.name, price: sellUnit(r.price, mk(r.id)), avg_time: avgTime(r.avg_time) });
app.get('/api/admin/recommended', adminOnly, run(async () => {
  const s = await getSettings();
  const ids = recIds(s);
  if (!ids.length) return { status: true, data: [] };
  const m = mkFn(s);
  const rows = await rest('services', '?select=id,category,name,price:data->>price,avg_time:data->>avg_time&id=in.(' + ids.map(enc).join(',') + ')');
  const by = Object.fromEntries(rows.map((r) => [String(r.id), r]));
  return { status: true, data: ids.filter((i) => by[i]).map((i) => svcRow(by[i], m)) };
}));
app.post('/api/admin/recommended', adminOnly, run(async (req, res) => {
  const raw = (req.body || {}).ids;
  if (!Array.isArray(raw)) { res.status(400); return { status: false, error: 'Data tidak valid.' }; }
  const ids = [...new Set(raw.map((x) => String(x).trim()).filter((x) => x && x.length <= 40))];
  if (ids.length > 20) { res.status(400); return { status: false, error: 'Maksimal 20 layanan rekomendasi.' }; }
  await saveSettings({ recommended: JSON.stringify(ids) });
  return { status: true };
}));
// Cari layanan lewat ID (dipakai untuk menambah rekomendasi dengan mengetik ID layanan; boleh banyak ID dipisah koma/spasi)
app.get('/api/admin/services/lookup', adminOnly, run(async (req, res) => {
  const ids = [...new Set(String(req.query.ids || '').split(/[\s,;]+/).filter(Boolean))].slice(0, 20);
  const valid = ids.filter((i) => /^[A-Za-z0-9_-]{1,40}$/.test(i));
  if (!valid.length) { res.status(400); return { status: false, error: 'Masukkan ID layanan yang valid (angka/huruf).' }; }
  let rows = [];
  try { rows = await rest('services', '?select=id,category,name,price:data->>price,avg_time:data->>avg_time&id=in.(' + valid.map(enc).join(',') + ')'); } catch (e) { rows = []; }
  const m = mkFn(await getSettings());
  const data = valid.map((i) => rows.find((r) => String(r.id) === i)).filter(Boolean).map((r) => svcRow(r, m));
  const found = new Set(data.map((x) => x.id));
  return { status: true, data, notFound: valid.filter((i) => !found.has(i)) };
}));
app.get('/api/admin/services/search', adminOnly, run(async (req) => {
  const q = String(req.query.q || '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().replace(/\s+/g, '*');
  if (q.length < 2) return { status: true, data: [] };
  const m = mkFn(await getSettings());
  const rows = await rest('services', '?select=id,category,name,price:data->>price,avg_time:data->>avg_time&or=(name.ilike.*' + enc(q) + '*,category.ilike.*' + enc(q) + '*)&order=name.asc&limit=30');
  return { status: true, data: rows.map((r) => svcRow(r, m)) };
}));

/* ---- Admin: harga untung per layanan (menimpa harga untung semua layanan) ---- */
app.get('/api/admin/markups', adminOnly, run(async () => {
  const st = await getSettings();
  const o = svcMk(st);
  const ids = Object.keys(o);
  const g = num(st.markup_percent);
  if (!ids.length) return { status: true, global: g, data: [] };
  const rows = await rest('services', '?select=id,category,name,price:data->>price&id=in.(' + ids.map(enc).join(',') + ')');
  const by = Object.fromEntries(rows.map((x) => [String(x.id), x]));
  const data = ids.map((id) => { const x = by[id], p = Number(o[id]); return { id, percent: p, name: x ? x.name : 'Layanan tidak ditemukan', price: x ? sellUnit(x.price, p) : 0 }; });
  return { status: true, global: g, data };
}));
app.post('/api/admin/markups', adminOnly, run(async (req, res) => {
  const b = req.body || {};
  const o = svcMk(await getSettings());
  if (b.remove) { delete o[String(b.remove)]; await saveSettings({ svc_markup: JSON.stringify(o) }); return { status: true }; }
  const valid = [...new Set(String(b.ids || '').split(/[\s,;]+/).filter(Boolean))].slice(0, 50).filter((i) => /^[A-Za-z0-9_-]{1,40}$/.test(i));
  const p = Number(b.percent);
  if (!valid.length) { res.status(400); return { status: false, error: 'Masukkan ID layanan yang valid.' }; }
  if (String(b.percent === undefined ? '' : b.percent).trim() === '' || !(p >= 0 && p <= 1000)) { res.status(400); return { status: false, error: 'Harga untung harus antara 0 dan 1000 persen.' }; }
  const rows = await rest('services', '?select=id&id=in.(' + valid.map(enc).join(',') + ')');
  const have = new Set(rows.map((x) => String(x.id)));
  const saved = valid.filter((i) => have.has(i));
  if (!saved.length) { res.status(404); return { status: false, error: 'ID layanan tidak ditemukan.' }; }
  if (Object.keys(o).length + saved.filter((i) => !(i in o)).length > 500) { res.status(400); return { status: false, error: 'Maksimal 500 layanan.' }; }
  saved.forEach((i) => { o[i] = p; });
  await saveSettings({ svc_markup: JSON.stringify(o) });
  return { status: true, saved, notFound: valid.filter((i) => !have.has(i)) };
}));

// Pendapatan penjualan = jumlah harga semua pesanan pembeli (hari ini & bulan ini dihitung menurut WIB)
app.get('/api/admin/revenue', adminOnly, run(async () => {
  // "Pendapatan" = UNTUNG: harga jual ke pembeli dikurangi modal di Sprint Pedia (hanya pesanan sukses).
  // Modal = yang tersimpan saat pesanan dibuat. Pesanan lama tanpa modal tersimpan diperkirakan dari persen untung,
  // bukan dari harga layanan sekarang (harga Sprint Pedia berubah-ubah, hasilnya bisa minus palsu).
  const mkf = mkFn(await getSettings());
  const profitOf = (o) => {
    const p = num(o.price), c = num(o.cost);
    return p - (c > 0 ? c : p / (1 + mkf(o.service_id) / 100));
  };
  const sels = ['price,status,created_at,service_id,cost', 'price,status,created_at,service_id', 'price,status,created_at', 'price,status'];
  let si = 0, hasDate = true, total = 0, today = 0, month = 0, count = 0, daily = {};
  let allOrders = 0, allToday = 0, allMonth = 0; // semua pesanan (semua status)
  const wib = (t) => new Date(new Date(t).getTime() + 7 * 36e5).toISOString();
  const nowW = wib(Date.now());
  const dayKey = nowW.slice(0, 10), monKey = nowW.slice(0, 7);
  for (let off = 0; off < 100000; off += 1000) {
    let part;
    try { part = await rest('orders', '?select=' + sels[si] + '&order=id.asc&limit=1000&offset=' + off); }
    catch (e) {
      if (off === 0 && si < sels.length - 1) { si++; hasDate = si < 3; off -= 1000; continue; }
      throw e;
    }
    for (const o of part) {
      allOrders++;
      if (hasDate && o.created_at) { const aw = wib(o.created_at); if (aw.slice(0, 7) === monKey) { allMonth++; if (aw.slice(0, 10) === dayKey) allToday++; } }
      if (stGroup(o.status) !== 'success') continue; // hanya pesanan yang sukses
      const p = profitOf(o);
      total += p; count++;
      if (hasDate && o.created_at) {
        const w = wib(o.created_at);
        const dk = w.slice(0, 10); (daily[dk] = daily[dk] || [0, 0]); daily[dk][0] += p; daily[dk][1]++;
        if (w.slice(0, 7) === monKey) { month += p; if (w.slice(0, 10) === dayKey) today += p; }
      }
    }
    if (part.length < 1000) break;
  }
  // Jumlah pembeli yang mendaftar (total, hari ini, bulan ini menurut WIB)
  const buyers = { total: 0, today: 0, month: 0 };
  try {
    for (let off = 0; off < 100000; off += 1000) {
      let part;
      try { part = await rest('users', '?select=created_at&order=id.asc&limit=1000&offset=' + off); }
      catch (e) { if (off) throw e; part = await rest('users', '?select=id&order=id.asc&limit=1000&offset=0'); } // tanpa kolom tanggal: hanya total
      for (const u of part) {
        buyers.total++;
        if (u.created_at) { const w = wib(u.created_at); if (w.slice(0, 7) === monKey) { buyers.month++; if (w.slice(0, 10) === dayKey) buyers.today++; } }
      }
      if (part.length < 1000) break;
    }
  } catch (e) { console.error('Hitung pembeli gagal:', e.message); }
  Object.keys(daily).forEach((k) => { daily[k][0] = Math.round(daily[k][0]); });
  return { status: true, total: Math.round(total), today: Math.round(today), month: Math.round(month), orders: count, all_orders: allOrders, all_today: allToday, all_month: allMonth, has_date: hasDate, daily, now: dayKey, buyers };
}));

const stGroup = (s) => {
  const t = String(s || '').toLowerCase();
  if (t === 'queued' || t === 'sending') return 'queued'; // "Menunggu": ditahan karena saldo Sprint Pedia kurang
  if (!t || /pend|wait/.test(t)) return 'pending';
  if (/part/.test(t)) return 'partial';
  if (/succ|complet|sukses|selesai|done/.test(t)) return 'success';
  if (/err|fail|gagal|cancel|refund|reject/.test(t)) return 'error';
  if (/proc|progress|run/.test(t)) return 'processing';
  return 'pending';
};
// Perbarui status pesanan yang belum selesai langsung dari Sprint Pedia
// Terapkan status baru dari Sprint Pedia. Jika pesanan yang masih Pending/Diproses berubah jadi Error/Canceled,
// saldo pembeli dikembalikan SEKALI (atomik: hanya satu proses yang berhasil mengubah status, jadi tidak bisa ganda).
async function applyProviderStatus(o, st) {
  const next = String(st);
  if (next === String(o.status)) return { changed: false, refunded: false };
  const was = stGroup(o.status), now = stGroup(next);
  const hit = await rest('orders', '?select=id,user_id,price&id=eq.' + o.id + '&status=eq.' + enc(o.status), { method: 'PATCH', prefer: 'return=representation', body: { status: next } });
  if (!hit || !hit.length) return { changed: false, refunded: false };
  let refunded = false;
  if (now === 'error' && (was === 'pending' || was === 'processing')) {
    try { await rpc('adjust_balance', { p_user: hit[0].user_id, p_delta: num(hit[0].price) }); refunded = true; }
    catch (e) { console.error('Refund otomatis gagal untuk pesanan #' + o.id + ':', e.message); }
  }
  return { changed: true, refunded };
}
async function syncOrders(limit) {
  let rows;
  try { rows = await rest('orders', '?select=id,status,provider_order_id&provider_order_id=not.is.null&or=(manual_status.is.null,manual_status.eq.false)&order=id.desc&limit=300'); }
  catch (e) {
    try { rows = await rest('orders', '?select=id,status,provider_order_id&provider_order_id=not.is.null&order=id.desc&limit=300'); } // kolom manual_status belum ada
    catch (e2) { return { checked: 0, updated: 0 }; }
  }
  const todo = rows.filter((o) => ['pending', 'processing'].includes(stGroup(o.status))).slice(0, limit);
  let updated = 0;
  await Promise.all(todo.map(async (o) => {
    try {
      const d = await provider('status', { id: o.provider_order_id });
      const st = d && d.status && d.data && typeof d.data === 'object' ? d.data.status : null;
      if (st && (await applyProviderStatus(o, st)).changed) updated++;
    } catch (e) { /* lewati, dicoba lagi nanti */ }
  }));
  return { checked: todo.length, updated };
}
let lastSync = 0;
app.post('/api/admin/orders/sync', adminOnly, run(async () => {
  const q = await processQueue(20);
  const sy = await syncOrders(30);
  return { status: true, ...sy, processed: q.processed, queued: q.waiting };
}));

app.post('/api/admin/orders/queue', adminOnly, run(async () => {
  const q = await processQueue(5);
  const stuck = await rest('orders', '?select=id&status=eq.sending&limit=50').catch(() => []);
  return { status: true, processed: q.processed, queued: q.waiting, reason: q.reason || '', stuck: stuck.map((o) => o.id) };
}));

// Pesanan tersangkut (status "sending"): admin memutuskan setelah mengecek di Sprint Pedia
app.post('/api/admin/orders/stuck', adminOnly, run(async (req) => {
  const b = req.body || {};
  const id = parseInt(b.id, 10);
  const pid = String(b.providerId || '').trim();
  if (!id || !['sent', 'resend'].includes(b.action)) return { status: false, error: 'Permintaan tidak valid.' };
  if (b.action === 'sent' && !/^[A-Za-z0-9_-]{1,40}$/.test(pid)) return { status: false, error: 'Isi ID pesanan dari Sprint Pedia.' };
  const body = b.action === 'sent' ? { status: 'pending', provider_order_id: pid } : { status: 'queued' };
  const hit = await rest('orders', '?select=id&id=eq.' + id + '&status=eq.sending', { method: 'PATCH', prefer: 'return=representation', body });
  return hit && hit.length ? { status: true } : { status: false, error: 'Status pesanan sudah berubah. Muat ulang.' };
}));

// Admin: ubah status pesanan. Masuk ke Error = saldo dikembalikan, keluar dari Error = saldo ditarik lagi.
app.post('/api/admin/orders/status', adminOnly, run(async (req) => {
  const b = req.body || {};
  const id = parseInt(b.id, 10);
  const next = String(b.status || '');
  if (!id || !['pending', 'processing', 'success', 'partial', 'error'].includes(next)) return { status: false, error: 'Permintaan tidak valid.' };
  const [o] = await rest('orders', '?select=id,user_id,price,status&id=eq.' + id);
  if (!o) return { status: false, error: 'Pesanan tidak ditemukan.' };
  if (o.status === 'sending') return { status: false, error: 'Pesanan sedang dikirim. Coba lagi sebentar.' };
  const was = stGroup(o.status), price = num(o.price);
  if (was === next) return { status: false, error: 'Status sudah sama.' };
  const charge = was === 'error' && o.user_id;
  if (charge && (await rpc('adjust_balance', { p_user: o.user_id, p_delta: -price })) === null) return { status: false, error: 'Saldo pembeli tidak cukup untuk ditarik lagi.' };
  let hit;
  try { hit = await rest('orders', '?select=id&id=eq.' + id + '&status=eq.' + enc(o.status), { method: 'PATCH', prefer: 'return=representation', body: { status: next, manual_status: true } }); }
  catch (e) { if (charge) await rpc('adjust_balance', { p_user: o.user_id, p_delta: price }); throw e; }
  if (!hit || !hit.length) {
    if (charge) await rpc('adjust_balance', { p_user: o.user_id, p_delta: price });
    return { status: false, error: 'Status pesanan sudah berubah. Muat ulang.' };
  }
  if (next === 'error' && o.user_id) await rpc('adjust_balance', { p_user: o.user_id, p_delta: price });
  return { status: true };
}));

// Admin: hapus pesanan yang masih Menunggu (belum dikirim), saldo dikembalikan
app.post('/api/admin/orders/delete', adminOnly, run(async (req) => {
  const id = parseInt((req.body || {}).id, 10);
  if (!id) return { status: false, error: 'Pesanan tidak valid.' };
  const hit = await rest('orders', '?select=id,user_id,price&id=eq.' + id + '&status=eq.queued', { method: 'DELETE', prefer: 'return=representation' });
  if (!hit || !hit.length) return { status: false, error: 'Hanya pesanan Menunggu yang bisa dihapus. Muat ulang.' };
  if (hit[0].user_id) await rpc('adjust_balance', { p_user: hit[0].user_id, p_delta: num(hit[0].price) });
  return { status: true };
}));

/* ---- Antrean pesanan saat saldo Sprint Pedia kurang ---- */
const noBalance = (d) => /saldo|balance|insufficient|funds/i.test(JSON.stringify(d || ''));
async function providerBalance() {
  try {
    const d = await provider('profile', {}, 2000);
    const b = d && d.status && d.data ? Number(d.data.balance) : NaN;
    return Number.isFinite(b) ? b : null;
  } catch (e) { return null; }
}
let queueBusy = false, lastQueue = 0;
async function processQueue(limit) {
  const out = { processed: 0, waiting: 0 };
  if (queueBusy) return out;
  queueBusy = true;
  try {
    let rows;
    try { rows = await rest('orders', '?select=id,user_id,service_id,target,quantity,price&status=eq.queued&order=id.asc&limit=100'); }
    catch (e) { out.reason = 'Database tidak bisa dibaca.'; return out; }
    const mulai = Date.now();
    if (rows.length) {
      const ids = [...new Set(rows.map((o) => String(o.service_id)))];
      const svs = await rest('services', '?select=id,price:data->>price&id=in.(' + ids.map(enc).join(',') + ')');
      const priceOf = Object.fromEntries(svs.map((x) => [String(x.id), num(x.price)]));
      let bal = await providerBalance();
      const back = (id) => rest('orders', '?id=eq.' + id, { method: 'PATCH', body: { status: 'queued' } }).catch(() => {});
      for (const o of rows) {
        // berhenti sebelum batas waktu fungsi Vercel, supaya pesanan tidak tersangkut di tengah kirim
        if (out.processed >= limit || Date.now() - mulai > 2500) break;
        const cost = ((priceOf[String(o.service_id)] || 0) * num(o.quantity)) / 1000;
        if (bal !== null && bal < cost) { // yang mahal dilewati dulu, tidak menahan pesanan lain
          out.reason = 'Saldo Sprint Pedia terbaca Rp ' + Math.floor(bal) + ', pesanan #' + o.id + ' butuh Rp ' + Math.ceil(cost) + '.';
          continue;
        }
        // klaim dulu (hanya jika masih antre) supaya tidak terkirim dua kali
        const [c] = (await rest('orders', '?select=id&id=eq.' + o.id + '&status=eq.queued', { method: 'PATCH', prefer: 'return=representation', body: { status: 'sending' } })) || [];
        if (!c) continue;
        let d;
        try { d = await provider('order', { service: String(o.service_id), target: o.target, quantity: String(o.quantity) }, 6000); }
        catch (e) { await back(o.id); out.reason = 'Sprint Pedia tidak bisa dihubungi.'; break; }
        if (d && d.status) {
          const pid = d.data && (d.data.id || d.data.order_id);
          await rest('orders', '?id=eq.' + o.id, { method: 'PATCH', body: { status: 'pending', provider_order_id: pid ? String(pid) : null } });
          out.processed++;
          if (cost > 0) await rest('orders', '?id=eq.' + o.id, { method: 'PATCH', body: { cost } }).catch(() => {});
          if (bal !== null) bal -= cost;
        } else if (d && d.timeout) { // tidak pasti: jangan kirim ulang (bisa ganda)
          await rest('orders', '?id=eq.' + o.id, { method: 'PATCH', body: { status: 'pending' } }).catch(() => {});
          await notify('provider', 'Pesanan perlu dicek', 'Pesanan antre #' + o.id + ' tidak mendapat balasan dari Sprint Pedia. Cek di Sprint Pedia. Jika tidak ada, kembalikan saldo pembeli lewat Top up.', '/admin#ord');
          break;
        }
        else if (noBalance(d) || (d && (d.down || d.error === 'Key belum diisi.'))) { await back(o.id); out.reason = 'Balasan Sprint Pedia: ' + JSON.stringify(d.data || d.error || d.message || d).slice(0, 200); if (d.down || d.error === 'Key belum diisi.') break; } // tetap antre
        else {
          console.error('Pesanan antre ditolak:', JSON.stringify(d));
          await rpc('adjust_balance', { p_user: o.user_id, p_delta: num(o.price) }).catch(() => {}); // saldo pembeli dikembalikan
          await rest('orders', '?id=eq.' + o.id, { method: 'PATCH', body: { status: 'error' } }).catch(() => {});
        }
      }
    }
    try { out.waiting = (await rest('orders', '?select=id&status=eq.queued&limit=1000')).length; } catch (e) { /* abaikan */ }
    return out;
  } finally { queueBusy = false; }
}
const maybeQueue = async () => { // dipicu aktivitas pembeli, maksimal 1x per menit
  if (Date.now() - lastQueue < 60000) return;
  lastQueue = Date.now();
  await processQueue(5).catch(() => {});
};

// Refill (garansi) lewat Sprint Pedia
// Batalkan pesanan (Cancel/Batalkan di API Sprint Pedia). Saldo dikembalikan hanya jika pembatalan berhasil.
app.post('/api/buyer/cancel', buyerOnly, run(async (req) => {
  if (limited(req, 'cancel')) return { status: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' };
  const id = parseInt((req.body || {}).id, 10);
  if (!id) return { status: false, error: 'Pesanan tidak valid.' };
  const [o] = await rest('orders', '?select=id,status,price,provider_order_id&id=eq.' + id + '&user_id=eq.' + enc(req.buyerId));
  if (!o) return { status: false, error: 'Pesanan tidak ditemukan.' };
  const g = stGroup(o.status);
  if (g !== 'queued' && g !== 'pending' && g !== 'processing') return { status: false, error: 'Pesanan ini sudah selesai dan tidak bisa dibatalkan.' };
  if (g === 'pending' || g === 'processing') { // sudah dikirim ke provider: minta provider membatalkan dulu
    if (!o.provider_order_id) return { status: false, error: 'Pesanan belum punya ID provider. Hubungi admin.' };
    let d = null;
    try { d = await provider('cancel', { id: o.provider_order_id }); } catch (e) { d = null; }
    if (!d || !d.status) return { status: false, error: (d && (d.error || d.message)) || 'Provider menolak pembatalan. Pesanan mungkin sudah diproses.' };
  }
  // atomik: hanya satu permintaan yang bisa menandai batal, jadi saldo tidak dikembalikan dua kali
  const hit = await rest('orders', '?select=id&id=eq.' + id + '&user_id=eq.' + enc(req.buyerId) + '&status=eq.' + enc(o.status), { method: 'PATCH', prefer: 'return=representation', body: { status: 'Canceled' } });
  if (!hit || !hit.length) return { status: false, error: 'Status pesanan sudah berubah. Muat ulang halaman.' };
  const left = await rpc('adjust_balance', { p_user: req.buyerId, p_delta: num(o.price) });
  return { status: true, balance: left, message: 'Pesanan dibatalkan dan saldo dikembalikan.' };
}));
app.post('/api/buyer/refill', buyerOnly, run(async (req) => {
  if (limited(req, 'refill')) return { status: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' };
  const id = parseInt((req.body || {}).id, 10);
  if (!id) return { status: false, error: 'Pesanan tidak valid.' };
  const [o] = await rest('orders', '?select=id,status,provider_order_id&id=eq.' + id + '&user_id=eq.' + enc(req.buyerId));
  if (!o) return { status: false, error: 'Pesanan tidak ditemukan.' };
  if (!o.provider_order_id) return { status: false, error: 'Pesanan ini belum diproses, belum bisa refill.' };
  if (!['success', 'partial'].includes(stGroup(o.status))) return { status: false, error: 'Refill hanya bisa untuk pesanan yang sudah selesai (Sukses).' };
  const d = await provider('refill', { id: o.provider_order_id });
  if (d && d.status) {
    const x = d.data, rid = x && typeof x === 'object' ? (x.id_refill || x.refill || x.id || '') : (x || '');
    try { await rest('refills', '', { method: 'POST', body: { user_id: req.buyerId, order_id: id, refill_id: String(rid || ''), status: 'Processing' } }); }
    catch (e) { console.error('Catat refill gagal:', e.message); }
    return { status: true, message: 'Permintaan refill sudah dikirim ke provider.' };
  }
  console.error('Refill ditolak:', JSON.stringify(d));
  const why = d && (typeof d.data === 'string' ? d.data : (d.error || d.message));
  return { status: false, error: why ? 'Refill ditolak: ' + String(why).slice(0, 160) : 'Refill ditolak. Layanan ini mungkin tidak mendukung refill atau belum waktunya.' };
}));

// Riwayat refill milik pembeli (tabel refills; jalankan refills.sql sekali)
app.get('/api/buyer/refills', buyerOnly, run(async (req) => {
  let rows;
  try { rows = await rest('refills', '?select=id,order_id,refill_id,status,created_at&order=id.desc&limit=50&user_id=eq.' + enc(req.buyerId)); }
  catch (e) { return { status: true, data: [] }; }
  const ids = [...new Set(rows.map((r) => r.order_id))].filter(Number.isInteger);
  let os = [];
  if (ids.length) { try { os = await rest('orders', '?select=id,service_name&id=in.(' + ids.join(',') + ')&user_id=eq.' + enc(req.buyerId)); } catch (e) { os = []; } }
  const by = Object.fromEntries(os.map((o) => [o.id, o.service_name]));
  return { status: true, data: rows.map((r) => ({ ...r, service_name: by[r.order_id] || '' })) };
}));
app.post('/api/buyer/refill-status', buyerOnly, run(async (req) => {
  const id = parseInt((req.body || {}).id, 10);
  if (!id) return { status: false, error: 'Data tidak valid.' };
  const [r] = await rest('refills', '?select=id,refill_id,status&id=eq.' + id + '&user_id=eq.' + enc(req.buyerId));
  if (!r) return { status: false, error: 'Data tidak ditemukan.' };
  if (r.refill_id) {
    try {
      const d = await provider('refill_status', { id: r.refill_id });
      const st = d && d.status && d.data && (d.data.status || (typeof d.data === 'string' ? d.data : ''));
      if (st) { await rest('refills', '?id=eq.' + id, { method: 'PATCH', body: { status: String(st) } }); return { status: true, state: String(st) }; }
    } catch (e) { /* biarkan status terakhir */ }
  }
  return { status: true, state: r.status };
}));

/* ================= Nomor WhatsApp bantuan ================= */
// Disimpan di tabel settings (kunci "wa_number"), tampil di halaman pembeli sebagai tombol chat
const normWa = (v) => {
  let d = String(v == null ? '' : v).replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d.length >= 9 && d.length <= 15 ? d : null;
};
// Pemberitahuan untuk pembeli (isi dari dasbor admin; kosong = disembunyikan)
app.get('/api/announce', run(async () => ({ status: true, text: (await getSettings()).announce || '' })));
app.get('/api/admin/announce', adminOnly, run(async () => ({ status: true, text: (await getSettings()).announce || '' })));
app.post('/api/admin/announce', adminOnly, run(async (req, res) => {
  const t = String((req.body || {}).text || '').trim();
  if (t.length > 500) { res.status(400); return { status: false, error: 'Maksimal 500 karakter.' }; }
  await saveSettings({ announce: t });
  return { status: true, text: t };
}));
app.get('/api/wa', run(async () => ({ status: true, wa: (await getSettings()).wa_number || '' })));
app.get('/api/admin/wa', adminOnly, run(async () => ({ status: true, wa: (await getSettings()).wa_number || '' })));
app.post('/api/admin/wa', adminOnly, run(async (req, res) => {
  const v = normWa((req.body || {}).wa);
  if (v === null) { res.status(400); return { status: false, error: 'Nomor WhatsApp tidak valid. Contoh: 08123456789.' }; }
  await saveSettings({ wa_number: v });
  return { status: true, wa: v };
}));

app.get('/api/maintenance', run(async () => { const m = await maintState(); return { status: true, on: m.on, msg: m.msg }; }));
app.get('/api/admin/maintenance', adminOnly, run(async () => { maintCache.t = 0; const m = await maintState(); return { status: true, on: m.on, msg: m.msg === MAINT_MSG ? '' : m.msg }; }));
app.post('/api/admin/maintenance', adminOnly, run(async (req) => {
  const b = req.body || {};
  const on = !!b.on;
  const msg = String(b.msg || '').trim().slice(0, 200);
  await saveSettings({ maintenance: on ? '1' : '0', maintenance_msg: msg });
  maintCache = { t: Date.now(), on, msg: msg || MAINT_MSG };
  return { status: true, on };
}));

// Logo / foto profil: dipilih dari dasbor admin, tampil di halaman masuk, halaman pembeli, dan dasbor
const LOGO_RE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
const getLogo = async () => { const r = await rest('settings', '?select=value&key=eq.site_logo'); return (r && r[0] && r[0].value) || ''; };
app.get('/logo', async (req, res) => {
  try {
    const m = LOGO_RE.exec(await getLogo());
    if (!m) return res.status(404).end();
    res.set({ 'Content-Type': m[1], 'Cache-Control': 'public, max-age=60' });
    res.send(Buffer.from(m[2], 'base64'));
  } catch (e) { res.status(404).end(); }
});
app.get('/api/admin/logo', adminOnly, run(async () => ({ status: true, has: LOGO_RE.test(await getLogo()) })));
app.post('/api/admin/logo', adminOnly, run(async (req, res) => {
  const b = req.body || {};
  if (b.remove) { await rest('settings', '?key=eq.site_logo', { method: 'DELETE' }); return { status: true, has: false }; }
  const v = String(b.img || '');
  if (v.length > 400000 || !LOGO_RE.test(v)) { res.status(400); return { status: false, error: 'Gambar tidak valid atau terlalu besar.' }; }
  await saveSettings({ site_logo: v });
  return { status: true, has: true };
}));

const { notify } = require('./push')(app, { rest, adminOnly, run, enc });
require('./deposit')(app, { rest, rpc, getSettings, saveSettings, adminOnly, buyerOnly, run, enc, notify });

/* ================= Halaman ================= */
const page = (title, body, script, cls) => `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<script>try{var t=localStorage.getItem('ap-theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=${CSS_V}"></head><body class="${cls || ''}"><main class="${cls || ''}">${body}</main><script>${script}</script><script src="/ui.js?v=${UI_V}" defer></script></body></html>`;

const LOGIN = page('Alzz Pedia', `
<div class="brand"><span class="logo">A<img class="logo-img" src="/logo" alt="" onerror="this.remove()" onload="this.parentNode.classList.add('has-img')"></span><span>Alzz Pedia</span></div>
<h1>Masuk</h1><p class="muted">Masuk untuk melihat layanan dan memesan.</p>
<section class="box" id="auth"><form id="f" autocomplete="on">
<label for="u">Username</label><input id="u" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
<label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required>
<label class="remember"><input type="checkbox" id="rem"><span>Ingat saya</span></label>
<div class="err" id="e" role="alert"></div>
<button type="submit" style="width:100%">Masuk</button></form>
<p class="muted" style="margin-top:18px;text-align:center">Belum punya akun? <a href="/#daftar" style="color:var(--accent);font-weight:700">Daftar</a></p></section>`, `
document.getElementById('f').onsubmit=async ev=>{ev.preventDefault();const e=document.getElementById('e');e.textContent='';
try{const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:document.getElementById('u').value.trim(),password:document.getElementById('p').value,remember:document.getElementById('rem').checked})});
const d=await r.json();if(d.ok)location.href='/admin';else e.textContent=d.error||'Gagal masuk.';}catch{e.textContent='Tidak bisa terhubung ke server.'}};`, 'auth');

const ADMIN_PAGE = require('./page-admin');
const BUYER_PAGE = require('./page-buyer');
const ADMIN = page(ADMIN_PAGE.title, ADMIN_PAGE.body, ADMIN_PAGE.script, 'wide adm');
const BUYER = page(BUYER_PAGE.title, BUYER_PAGE.body, BUYER_PAGE.script);

/* ================= Rute halaman ================= */
app.get('/', (req, res) => res.type('html').send(BUYER));
app.get('/login', (req, res) => (readAdmin(req) ? res.redirect('/admin') : res.type('html').send(LOGIN)));
app.get('/admin', (req, res) => (readAdmin(req) ? res.type('html').send(ADMIN) : res.redirect('/login')));

module.exports = app;
