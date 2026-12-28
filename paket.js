// Paket layanan (pengganti pesanan massal): disimpan di tabel settings, kunci "packages"
module.exports = function mountPaket(app, d) {
  const { rest, saveSettings, getSettings, adminOnly, run, enc, mkFn, sellUnit, num, avgTime } = d;
  const parse = (s) => { try { const a = JSON.parse(s.packages || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };

  // Lengkapi isi paket dengan nama, harga jual, min/maks, dan waktu rata-rata terbaru
  async function detail(s) {
    const list = parse(s);
    const ids = [...new Set(list.flatMap((p) => p.items.map((i) => i.sid)))];
    if (!ids.length) return [];
    const rows = await rest('services', '?select=id,name,price:data->>price,min:data->>min,max:data->>max,avg_time:data->>avg_time&id=in.(' + ids.map(enc).join(',') + ')');
    const by = Object.fromEntries(rows.map((r) => [String(r.id), r]));
    const mk = mkFn(s);
    return list.map((p) => ({
      id: p.id, name: p.name,
      items: p.items.map((i) => {
        const r = by[i.sid];
        if (r && !i.qty && i.rp) i.qty = Math.floor((i.rp * 1000) / sellUnit(r.price, mk(i.sid)));
        return r ? { sid: i.sid, qty: i.qty, label: i.label || r.name, name: r.name, price: sellUnit(r.price, mk(i.sid)), min: num(r.min), max: num(r.max), avg_time: avgTime(r.avg_time) }
          : { sid: i.sid, qty: i.qty, label: i.label || '', name: 'Layanan sudah tidak tersedia', missing: true };
      }),
    }));
  }

  app.get('/api/admin/packages', adminOnly, run(async () => ({ status: true, data: await detail(await getSettings()) })));

  app.post('/api/admin/packages', adminOnly, run(async (req, res) => {
    const bad = (error) => { res.status(400); return { status: false, error }; };
    const b = req.body || {};
    const list = parse(await getSettings());
    if (b.remove) { await saveSettings({ packages: JSON.stringify(list.filter((p) => p.id !== String(b.remove))) }); return { status: true }; }
    const name = String(b.name || '').trim() || 'Paket FYP';
    if (!name || name.length > 60) return bad('Nama paket maksimal 60 karakter.');
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 10) return bad('Isi paket 1 sampai 10 layanan.');
    const items = b.items.map((i) => ({ sid: String((i && i.sid) || '').trim(), qty: parseInt(i && i.qty, 10) || 0, label: String((i && i.label) || '').trim() }));
    for (const i of items) {
      if (!i.label || i.label.length > 40) return bad('Nama layanan wajib diisi (maksimal 40 karakter).');
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(i.sid)) return bad('ID layanan tidak valid.');
      const [r] = await rest('services', '?select=id,min:data->>min,max:data->>max&id=eq.' + enc(i.sid));
      if (!r) return bad('ID ' + i.sid + ' tidak ditemukan.');
      if (i.qty < 1 || i.qty < num(r.min) || (num(r.max) && i.qty > num(r.max))) return bad('Jumlah ID ' + i.sid + ' harus ' + num(r.min) + ' sampai ' + num(r.max) + '.');
    }
    const old = list.find((p) => p.id === String(b.id || ''));
    if (old) Object.assign(old, { name, items });
    else {
      if (list.length >= 20) return bad('Maksimal 20 paket.');
      list.push({ id: Date.now().toString(36), name, items });
    }
    await saveSettings({ packages: JSON.stringify(list) });
    return { status: true };
  }));

  return { detail };
};
