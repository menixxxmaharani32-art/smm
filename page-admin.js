// Halaman dasbor admin: judul, HTML, dan script klien
module.exports = {
  title: 'Dasbor admin',
  body: `
<div class="top adm-top"><div class="brand"><span class="logo">A<img class="logo-img" src="/logo" alt="" onerror="this.remove()" onload="this.parentNode.classList.add('has-img')"></span><h1 style="margin:0;font-size:1.15rem">Dasbor admin</h1></div><div style="display:flex;align-items:center;gap:8px"><button type="button" class="theme-btn" id="themeBtn" aria-label="Ganti tema" title="Ganti tema"><svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg><svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button><button class="ghost" id="bell" type="button" aria-label="Notifikasi HP">Notifikasi</button><button class="ghost" id="logout" type="button">Keluar</button></div></div>
<nav class="tabs">
<button class="tab" type="button" data-t="home" aria-selected="true">Pendapatan</button>
<button class="tab" type="button" data-t="ord" aria-selected="false">Pesanan</button>
<button class="tab" type="button" data-t="dp" id="dtab" aria-selected="false">Deposit</button>
<button class="tab" type="button" data-t="us" aria-selected="false">Pembeli</button>
<button class="tab" type="button" data-t="rec" aria-selected="false">Rekomendasi</button>
<button class="tab" type="button" data-t="pk" aria-selected="false">Paket FYP</button>
<button class="tab" type="button" data-t="pay" aria-selected="false">Pembayaran</button>
<button class="tab" type="button" data-t="set" aria-selected="false">Pengaturan</button></nav>

<div data-p="home"><div class="hm">
<section class="hero"><p class="lbl">Pendapatan bulan ini</p><div class="big" id="rmonth">…</div><p class="sub" id="rmonthsub"></p></section>
<div class="g2">
<section class="stat"><p class="lbl">Hari ini</p><div class="num" id="rtoday">…</div><p class="sub" id="rtodaysub"></p></section>
<section class="stat"><p class="lbl">Minggu ini</p><div class="num" id="rweek">…</div><p class="sub" id="rweeksub"></p></section>
<section class="stat"><p class="lbl">Total keseluruhan</p><div class="num" id="rtotal">…</div><p class="sub" id="rcount"></p></section>
<section class="stat"><p class="lbl">Pembeli terdaftar</p><div class="num" id="rbuyers">…</div><p class="sub" id="rbuyerssub"></p></section>
<section class="stat"><p class="lbl">Total pesanan</p><div class="num" id="rorders">…</div><p class="sub" id="rorderssub"></p></section>
<section class="stat" id="godp" role="button" tabindex="0"><p class="lbl">Menunggu konfirmasi</p><div class="num warn" id="pcount">…</div><p class="sub">deposit menunggu persetujuan</p></section>
</div>
<section class="box"><h2 class="ttl">Rincian Pendapatan</h2>
<div class="seg2" id="rseg"><button type="button" data-m="d" aria-selected="true">Harian</button><button type="button" data-m="w" aria-selected="false">Mingguan</button><button type="button" data-m="m" aria-selected="false">Bulanan</button></div>
<div class="rhead"><span class="muted" id="rrange"></span><b id="rsum"></b></div>
<div class="bars" id="rbars"></div><div id="rlist" style="margin-top:8px"></div>
<p class="muted" id="rnote" style="margin-top:10px;font-size:.85rem"></p></section>
<section class="box"><p class="lbl">Saldo Sprint Pedia</p><div class="saldo" id="saldo">…</div><p class="muted" id="provider"></p><button class="ghost" id="refresh" type="button" style="margin-top:14px">Segarkan saldo</button></section>
<section class="box"><p class="lbl">Pesanan menunggu saldo Sprint Pedia</p><div class="saldo" id="qcount">…</div></section>
</div></div>

<div data-p="ord" class="hide"><section class="box ordbox"><h2>Riwayat pesanan pembeli</h2>
<input id="o_q" placeholder="Cari username pembeli" autocapitalize="none" style="margin-top:12px">
<button type="button" id="o_run" style="width:100%">Proses pesanan menunggu</button><div class="err" id="o_runmsg" role="status"></div>
<div class="amts" id="o_f"><button type="button" class="chip" data-s="all" aria-pressed="true">Semua</button><button type="button" class="chip" data-s="queued" aria-pressed="false">Menunggu</button><button type="button" class="chip" data-s="pending" aria-pressed="false">Pending</button><button type="button" class="chip" data-s="processing" aria-pressed="false">Diproses</button><button type="button" class="chip" data-s="success" aria-pressed="false">Sukses</button><button type="button" class="chip" data-s="partial" aria-pressed="false">Sebagian</button><button type="button" class="chip" data-s="error" aria-pressed="false">Error</button></div>
<div id="o_list" style="margin-top:8px"></div></section></div>

<div data-p="dp" class="hide">
<section class="box"><h2>Menunggu persetujuan</h2><div id="dpend" style="margin-top:8px"></div></section>
<section class="box"><h2>Riwayat terbaru</h2><div id="ddone" style="margin-top:8px"></div></section></div>

<div data-p="us" class="hide">
<form class="box" id="tform" autocomplete="off"><h2>Tambah saldo pembeli</h2>
<label for="t_user">Username pembeli</label><input id="t_user" autocapitalize="none" required>
<label for="t_amt">Jumlah (Rp, boleh minus untuk mengurangi)</label><input id="t_amt" inputmode="numeric" required>
<div class="err" id="tmsg" role="status"></div><button type="submit">Simpan saldo</button></form>
<section class="box"><h2>Daftar pembeli</h2>
<input id="uq" placeholder="Cari username" style="margin-top:12px" autocomplete="off">
<div id="ulist" style="margin-top:8px"></div></section></div>

<div data-p="rec" class="hide">
<section class="box"><h2>Layanan rekomendasi<span class="badge" id="reccnt"></span></h2>
<div id="reclist" style="margin-top:8px"></div><div class="err" id="recmsg" role="status"></div></section>
<section class="box"><h2>Tambah layanan</h2>
<div class="row" style="margin-top:8px"><input id="rec_id" placeholder="Contoh: 1234 atau 1234, 5678" autocomplete="off" autocapitalize="none" spellcheck="false"><button type="button" id="rec_add">Tambah</button></div>
<p class="muted" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">Atau cari lewat nama:</p>
<input id="rec_q" placeholder="Cari nama layanan atau kategori" style="margin-top:8px" autocomplete="off">
<div id="recres" style="margin-top:8px"></div></section></div>

<div data-p="pk" class="hide">
<section class="box"><h2>Daftar paket FYP</h2><div id="pklist" style="margin-top:8px"></div></section>
<section class="box pkform"><h2 id="pkttl">Buat paket</h2>
<label for="pk_name">Nama paket (boleh kosong)</label><input id="pk_name" maxlength="60">
<div class="pkadd"><label for="pk_sid">ID layanan</label><input id="pk_sid" autocapitalize="none" autocomplete="off">
<label for="pk_label">Nama layanan yang dilihat pembeli</label><input id="pk_label" maxlength="40" placeholder="Contoh: Like TikTok">
<label for="pk_qty">Jumlah untuk layanan ini</label><input id="pk_qty" inputmode="numeric" placeholder="Contoh: 200">
<button type="button" class="ghost" id="pk_add">Tambah layanan ke paket</button></div>
<div id="pkitems" style="margin-top:8px"></div>
<div class="err" id="pkmsg" role="status"></div><button type="button" id="pk_save" style="width:100%">Simpan paket</button>
<button type="button" class="ghost" id="pk_new" style="width:100%">Kosongkan / buat baru</button></section></div>

<div data-p="pay" class="hide">
<form class="box" id="payf" autocomplete="off"><h2>Pengaturan pembayaran</h2>
<label for="p_dana">Nomor Dana</label><input id="p_dana" inputmode="tel" placeholder="08xxxxxxxxxx">
<label for="p_name">Atas nama</label><input id="p_name">
<label for="p_qris">Foto QRIS</label><input id="p_qris" type="file" accept="image/*">
<div id="p_prev" style="margin-top:12px"></div>
<button type="button" class="ghost hide" id="p_del">Hapus foto QRIS</button>
<div class="err" id="p_msg" role="status"></div><button type="submit" style="width:100%">Simpan pembayaran</button></form>
<form class="box" id="tutf" autocomplete="off"><h2>Tutorial unggah bukti transfer</h2>
<label for="t_text">Teks tutorial</label><textarea id="t_text" rows="5" maxlength="1500" placeholder="Contoh: 1. Setelah transfer, screenshot bukti pembayaran. 2. Tap Pilih foto bukti transfer. 3. Pilih screenshot tadi. 4. Tap Kirim bukti transfer."></textarea>
<label for="t_img">Foto tutorial</label><input id="t_img" type="file" accept="image/*">
<div id="t_prev" style="margin-top:12px"></div>
<button type="button" class="ghost hide" id="t_del">Hapus foto tutorial</button>
<div class="err" id="t_msg" role="status"></div><button type="submit" style="width:100%">Simpan tutorial</button></form></div>

<div data-p="set" class="hide">
<form class="box" id="mtf" autocomplete="off"><h2>Mode maintenance</h2>
<p id="mt_state" style="margin-top:8px;font-weight:700">Status: …</p>
<label for="mt_msg">Pesan untuk pembeli</label><input id="mt_msg" maxlength="200" placeholder="Opsional">
<div class="err" id="mt_say" role="status"></div>
<div class="row"><button type="submit" id="mt_btn">Aktifkan maintenance</button></div></form>
<form class="box" id="cpf" autocomplete="off"><h2>Captcha pendaftaran</h2>
<p id="cp_state" style="margin-top:8px;font-weight:700">Status: …</p>
<label for="cp_site">Site key</label><input id="cp_site" autocapitalize="none" autocomplete="off">
<label for="cp_secret">Secret key</label><input id="cp_secret" type="password" autocomplete="new-password">
<div class="err" id="cp_msg" role="status"></div>
<div class="row"><button type="submit">Simpan</button><button type="button" class="ghost hide" id="cp_off">Matikan</button></div></form>
<form class="box" id="logof" autocomplete="off"><h2>Logo / foto profil</h2>
<div id="lg_prev" style="margin-top:12px"></div>
<label for="lg_img">Pilih foto</label><input id="lg_img" type="file" accept="image/*">
<div class="err" id="lg_msg" role="status"></div>
<div class="row"><button type="submit">Simpan logo</button><button type="button" class="ghost hide" id="lg_del">Hapus logo</button></div></form>
<form class="box" id="anf" autocomplete="off"><h2>Pemberitahuan untuk pembeli</h2>
<label for="an_t">Isi pemberitahuan</label><textarea id="an_t" rows="3" maxlength="500" placeholder="Contoh: Layanan X sedang gangguan, estimasi pulih jam 20.00 WIB."></textarea>
<div class="err" id="an_msg" role="status"></div><button type="submit">Simpan pemberitahuan</button></form>

<form class="box" id="mkf" autocomplete="off"><h2>Harga untung per layanan</h2>
<label for="mk_ids">ID layanan</label><input id="mk_ids" autocapitalize="none" placeholder="Contoh: 101, 205">
<label for="mk_pct">Harga untung (%)</label><input id="mk_pct" inputmode="decimal">
<div class="err" id="mk_msg" role="status"></div>
<div class="row"><button type="submit">Simpan</button></div>
<div id="mk_list" style="margin-top:14px"></div></form>
<form class="box" id="form" autocomplete="off"><h2>Key Sprint Pedia</h2>
<label for="secret_key">Secret key</label><input id="secret_key" type="password" autocomplete="off">
<label for="api_key">API key</label><input id="api_key" type="password" autocomplete="off">
<label for="markup">Harga untung semua layanan (%)</label><input id="markup" inputmode="decimal">
<div class="err" id="msg" role="status"></div><button type="submit">Simpan pengaturan</button></form>
<form class="box" id="waf" autocomplete="off"><h2>Kontak bantuan WhatsApp</h2>
<label for="wa_no">Nomor WhatsApp</label><input id="wa_no" inputmode="tel" placeholder="08xxxxxxxxxx">
<div class="err" id="wa_msg" role="status"></div><button type="submit">Simpan nomor</button></form>
<section class="box"><h2>Notifikasi HP</h2>
<p id="pn_st" style="margin-top:10px;font-weight:600"></p>
<div class="row" style="margin-top:10px"><button type="button" id="pn_on">Aktifkan notifikasi</button><button type="button" class="ghost hide" id="pn_test">Tes notifikasi</button></div>
<div class="err" id="pn_msg" role="status"></div></section>
<section class="box"><h2>Layanan untuk pembeli</h2>
<button type="button" id="loadsv">Impor semua layanan</button><div class="err" id="svmsg" role="status"></div></section></div>`,
  script: `
/* ---------- Tema terang / gelap (disimpan di perangkat) ---------- */
(function(){const R=document.documentElement,K='ap-theme';
 const sys=()=>matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
 const get=()=>{try{return localStorage.getItem(K)}catch(e){return null}};
 const b=document.getElementById('themeBtn');
 const apply=t=>{R.setAttribute('data-theme',t);if(b){const l=t==='light'?'Ganti ke mode gelap':'Ganti ke mode terang';b.setAttribute('aria-label',l);b.title=l}};
 apply(get()||sys());
 if(b)b.onclick=()=>{const n=R.getAttribute('data-theme')==='light'?'dark':'light';R.classList.add('theme-anim');apply(n);try{localStorage.setItem(K,n)}catch(e){}setTimeout(()=>R.classList.remove('theme-anim'),450)};
})();
const $=s=>document.querySelector(s);
const rp=n=>'Rp '+Math.round(Number(n)||0).toLocaleString('id-ID',{maximumFractionDigits:0});
const rp100=n=>'Rp '+Math.ceil((Number(n)||0)/10).toLocaleString('id-ID',{maximumFractionDigits:0}); // harga per 100, tanpa koma
async function api(p,o){const r=await fetch(p,o);if(r.status===401){location.href='/login';throw new Error('401')}return r.json()}
const post=(p,b)=>api(p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})});
const errOf=d=>typeof d.data==='string'?d.data:(d.error||'Terjadi kesalahan.');
const when=s=>new Date(s).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
const say=(el,ok,t)=>{el.style.color=ok?'var(--accent)':'';el.textContent=t};
const btn=(t,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className=cls||'';b.textContent=t;b.onclick=fn;return b};
function fill(box,arr,mk,n){n=n||40;let i=0;const more=btn('','ghost',()=>step());more.style.cssText='width:100%;margin-top:10px';
 function step(){const f=document.createDocumentFragment();arr.slice(i,i+n).forEach(x=>f.append(mk(x)));i+=n;box.insertBefore(f,more);if(i>=arr.length)more.remove();else more.textContent='Tampilkan lebih banyak ('+(arr.length-i)+')'}
 box.append(more);step()}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

let ofil='all',otm=null;
const OG={success:['Sukses','approved'],queued:['Menunggu',''],pending:['Pending',''],processing:['Diproses',''],partial:['Sebagian',''],error:['Error','rejected']};

function ordTools(o){const w=document.createElement('div');
 const act=async(url,body,ask)=>{if(!confirm(ask))return;try{const d=await post(url,body);if(!d.status)alert(errOf(d));loadOrd()}catch{alert('Tidak bisa terhubung ke server.')}};
 const det=document.createElement('details');det.className='stmenu';
 const sm=document.createElement('summary');sm.textContent='Ubah status';
 const grid=document.createElement('div');grid.className='stgrid';
 [['pending','Pending'],['processing','Diproses'],['success','Sukses'],['partial','Sebagian'],['error','Error']].forEach(x=>{
  const c=btn(x[1],'stc',()=>act('/api/admin/orders/status',{id:o.id,status:x[0]},x[0]==='error'?'Ubah ke Error? Saldo '+rp(o.price)+' dikembalikan ke pembeli. Pesanan di Sprint Pedia tidak ikut batal.':o.grp==='error'?'Ubah status ke '+x[1]+'? Saldo '+rp(o.price)+' akan DITARIK lagi dari pembeli.':'Ubah status pesanan ini ke '+x[1]+'?'));
  c.dataset.s=x[0];if(o.grp===x[0]){c.disabled=true;c.setAttribute('aria-current','true')}grid.append(c)});
 det.append(sm,grid);w.append(det);
 if(o.grp==='queued'){const h=document.createElement('button');h.type='button';h.className='ghost delord';h.textContent='Hapus pesanan';
  h.onclick=()=>act('/api/admin/orders/delete',{id:o.id},'Hapus pesanan ini? Saldo '+rp(o.price)+' dikembalikan.');w.append(h)}
 return w}
async function loadOrd(){const box=$('#o_list');
 try{const d=await api('/api/admin/orders?status='+ofil+'&q='+encodeURIComponent($('#o_q').value.trim()));box.textContent='';
  if(!d.status){box.textContent=errOf(d);return}
  if(!d.data.length){box.textContent='Belum ada pesanan.';return}
  fill(box,d.data,o=>{const r=document.createElement('div');r.className='orow';r.dataset.g=o.grp;
   const h=document.createElement('div');h.className='ohd';const n=document.createElement('b');n.textContent=o.service_name||'Pesanan #'+o.id;
   const g=OG[o.grp]||[o.grp,''];const s=document.createElement('span');s.className='pill '+g[1];s.textContent=g[0];h.append(n,s);
   const m=document.createElement('p');m.className='muted';m.textContent=o.username+(o.created_at?' · '+new Date(o.created_at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}):'');
   const t=document.createElement('p');t.className='tg muted';t.textContent=o.target||'';
   const v=document.createElement('p');v.className='ov';[['Jumlah',o.quantity?Number(o.quantity).toLocaleString('id-ID'):'-'],['Harga',rp(o.price)]].forEach(x=>{const c=document.createElement('span'),k=document.createElement('small'),val=document.createElement('b');k.textContent=x[0];val.textContent=x[1];c.append(k,val);v.append(c)});
   const tr=document.createElement('div');tr.className='otg';tr.append(t);
   if(o.target){const cp=btn('Salin','ghost',async()=>{try{await navigator.clipboard.writeText(o.target);cp.textContent='Tersalin'}catch{cp.textContent='Gagal'}setTimeout(()=>cp.textContent='Salin',1500)});tr.append(cp)}
   r.append(h,m,tr,v);
   if(o.stuck)r.append(stuckBox(o));else r.append(ordTools(o));
   
   return r})}catch{}}
document.querySelectorAll('#o_f .chip').forEach(b=>b.onclick=()=>{ofil=b.dataset.s;document.querySelectorAll('#o_f .chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));loadOrd()});
$('#o_q').addEventListener('input',()=>{clearTimeout(otm);otm=setTimeout(loadOrd,350)});
function tab(t){document.querySelectorAll('[data-p]').forEach(e=>e.classList.toggle('hide',e.dataset.p!==t));
 document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t)));
 if(t==='ord')loadOrd();if(t==='dp')loadDeposits();if(t==='us')loadUsers();if(t==='rec')loadRec();if(t==='pk')loadPk();lazyTab(t)}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>tab(b.dataset.t));
$('#godp').onclick=()=>tab('dp');
function item(t,sub,fn){const b=document.createElement('button');b.type='button';b.className='item';
 const a=document.createElement('b');a.textContent=t;const c=document.createElement('span');c.className='muted';c.textContent=sub;b.append(a,c);b.onclick=fn;return b}
function img2url(file,max,q){return new Promise((ok,no)=>{const u=URL.createObjectURL(file);const im=new Image();
 im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};
 im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Gambar tidak bisa dibaca.'))};im.src=u})}

/* ---------- Ringkasan & pengaturan ---------- */
async function balance(){$('#provider').textContent='Mengambil saldo…';
 try{const d=await api('/api/profile');
  if(d.status){$('#saldo').textContent=rp(d.data.balance);$('#provider').textContent='Terhubung sebagai '+d.data.username}
  else{$('#saldo').textContent='—';$('#provider').textContent=errOf(d)}}catch{}}
let RV=null,rmode='d';
const D1=864e5,NL=String.fromCharCode(10),ymd=t=>new Date(t).toISOString().slice(0,10),pd=s=>Date.parse(s+'T00:00:00Z');
const MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],HR=['Min','Sen','Sel','Rab','Kam','Jum','Sab'],HRF=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const kk=n=>n>=1e6?(n/1e6).toFixed(n%1e6?1:0).replace('.',',')+' jt':n>=1e3?Math.round(n/1e3)+' rb':String(n);
function big(el,n){el.textContent='';const s=document.createElement('small');s.textContent='Rp';el.append(s,' '+Math.round(Number(n)||0).toLocaleString('id-ID'))}
function sumR(a,b){let s=0,c=0;for(let t=pd(a);t<=pd(b);t+=D1){const e=RV.daily[ymd(t)];if(e){s+=e[0];c+=e[1]}}return[s,c]}
function periods(){const t0=pd(RV.now),out=[];
 if(rmode==='d')for(let i=0;i<14;i++){const t=t0-i*D1,s=ymd(t),d=new Date(t),r=sumR(s,s);out.push({v:r[0],c:r[1],sh:String(d.getUTCDate()),sh2:HR[d.getUTCDay()],lbl:HRF[d.getUTCDay()]+', '+d.getUTCDate()+' '+MON[d.getUTCMonth()]})}
 else if(rmode==='w'){const dow=(new Date(t0).getUTCDay()+6)%7;for(let i=0;i<8;i++){const st=t0-dow*D1-i*7*D1,en=st+6*D1,r=sumR(ymd(st),ymd(en)),a=new Date(st),b=new Date(en);out.push({v:r[0],c:r[1],sh:String(a.getUTCDate()),sh2:MON[a.getUTCMonth()],lbl:a.getUTCDate()+' '+MON[a.getUTCMonth()]+' - '+b.getUTCDate()+' '+MON[b.getUTCMonth()]})}}
 else{const n=new Date(t0);for(let i=0;i<6;i++){const st=Date.UTC(n.getUTCFullYear(),n.getUTCMonth()-i,1),en=Date.UTC(n.getUTCFullYear(),n.getUTCMonth()-i+1,0),r=sumR(ymd(st),ymd(en)),d=new Date(st);out.push({v:r[0],c:r[1],sh:MON[d.getUTCMonth()],sh2:String(d.getUTCFullYear()).slice(2),lbl:MON[d.getUTCMonth()]+' '+d.getUTCFullYear()})}}
 return out}
function drawRev(){if(!RV||!RV.has_date)return;const P=periods(),R=P.slice().reverse(),max=Math.max(1,...P.map(x=>x.v));
 $('#rrange').textContent=rmode==='d'?'14 hari terakhir':rmode==='w'?'8 minggu terakhir':'6 bulan terakhir';
 $('#rsum').textContent=rp(P.reduce((a,x)=>a+x.v,0))+' · '+P.reduce((a,x)=>a+x.c,0)+' pesanan';
 const bx=$('#rbars');bx.textContent='';bx.style.gridTemplateColumns='repeat('+R.length+',1fr)';
 R.forEach(x=>{const c=document.createElement('div');c.className='bc';const t=document.createElement('span');t.className='bv';t.textContent=x.v?kk(x.v):'';
  const b=document.createElement('i');b.style.height=Math.max(3,Math.round(x.v/max*110))+'px';if(!x.v)b.className='z';
  const l=document.createElement('b');l.textContent=x.sh;const l2=document.createElement('small');l2.textContent=x.sh2;c.append(t,b,l,l2);bx.append(c)});
 const ls=$('#rlist');ls.textContent='';
 P.forEach((x,i)=>{const r=document.createElement('div');r.className='rr'+(i===0?' now':'');const a=document.createElement('div'),t=document.createElement('b');t.textContent=x.lbl;
  if(i===0){const g=document.createElement('em');g.textContent=rmode==='d'?'Hari ini':rmode==='w'?'Minggu ini':'Bulan ini';t.append(' ',g)}
  const s=document.createElement('p');s.className='muted';s.textContent=x.c+' pesanan';a.append(t,s);
  const v=document.createElement('span');v.className=x.v?'pos':'muted';v.textContent=rp(x.v);r.append(a,v);ls.append(r)})}
document.querySelectorAll('#rseg button').forEach(b=>b.onclick=()=>{rmode=b.dataset.m;document.querySelectorAll('#rseg button').forEach(x=>x.setAttribute('aria-selected',String(x===b)));drawRev()});
async function loadRevenue(){
 try{const d=await api('/api/admin/revenue');
  if(!d.status){$('#rnote').textContent=errOf(d);return}
  RV=d;big($('#rtotal'),d.total);$('#rcount').textContent=Number(d.orders).toLocaleString('id-ID')+' pesanan';
  if(d.all_orders!==undefined){$('#rorders').textContent=Number(d.all_orders).toLocaleString('id-ID');$('#rorderssub').textContent=(d.has_date?'Hari ini +'+d.all_today+NL+'Bulan ini +'+d.all_month+NL:'')+Number(d.orders).toLocaleString('id-ID')+' sukses'}
  if(d.buyers){$('#rbuyers').textContent=Number(d.buyers.total).toLocaleString('id-ID');$('#rbuyerssub').textContent='Hari ini +'+d.buyers.today+NL+'Bulan ini +'+d.buyers.month}
  if(!d.has_date){$('#rnote').textContent='Data tanggal pesanan belum tersedia, hanya total yang ditampilkan.';return}
  const t0=pd(d.now),wk=t0-((new Date(t0).getUTCDay()+6)%7)*D1,n=new Date(t0),Y=n.getUTCFullYear(),M=n.getUTCMonth();
  const m=sumR(ymd(Date.UTC(Y,M,1)),d.now),pm=sumR(ymd(Date.UTC(Y,M-1,1)),ymd(Date.UTC(Y,M,0))),td=sumR(d.now,d.now),yd=sumR(ymd(t0-D1),ymd(t0-D1)),w=sumR(ymd(wk),d.now),pw=sumR(ymd(wk-7*D1),ymd(wk-D1));
  big($('#rmonth'),m[0]);$('#rmonthsub').textContent=m[1]+' pesanan · Bulan lalu '+rp(pm[0]);
  big($('#rtoday'),td[0]);$('#rtodaysub').textContent=td[1]+' pesanan'+NL+'Kemarin '+rp(yd[0]);
  big($('#rweek'),w[0]);$('#rweeksub').textContent=w[1]+' pesanan'+NL+'Minggu lalu '+rp(pw[0]);
  $('#rnote').textContent='';drawRev()}
 catch{}}
function syncAll(){return post('/api/admin/orders/sync').then(d=>{if(d&&d.status)$('#qcount').textContent=d.queued||0;loadRevenue()}).catch(()=>{})}
$('#refresh').onclick=()=>{balance();syncAll();loadRevenue()};
async function init(){const d=await api('/api/settings');
 $('#secret_key').placeholder=d.secret_key||'Belum diisi';$('#api_key').placeholder=d.api_key||'Belum diisi';$('#markup').value=d.markup_percent||'0';
 if(d.secret_key&&d.api_key)balance();else{$('#saldo').textContent='—';$('#provider').textContent=''}}
$('#form').onsubmit=async e=>{e.preventDefault();
 const d=await post('/api/settings',{secret_key:$('#secret_key').value.trim(),api_key:$('#api_key').value.trim(),markup_percent:$('#markup').value.trim()});
 say($('#msg'),d.ok,d.ok?'Pengaturan tersimpan.':errOf(d));
 if(d.ok){$('#secret_key').value='';$('#api_key').value='';init()}};
async function loadWa(){try{const d=await api('/api/admin/wa');if(d.status)$('#wa_no').value=d.wa||''}catch{}}
$('#waf').onsubmit=async e=>{e.preventDefault();
 const d=await post('/api/admin/wa',{wa:$('#wa_no').value.trim()});
 say($('#wa_msg'),d.status,d.status?(d.wa?'Tersimpan. Pembeli bisa chat ke +'+d.wa+'.':'Nomor dihapus. Tombol bantuan disembunyikan.'):errOf(d));
 if(d.status)$('#wa_no').value=d.wa||''};
$('#loadsv').onclick=async()=>{const m=$('#svmsg');say(m,true,'Mengimpor semua layanan, tunggu sebentar…');
 try{const d=await post('/api/services/sync');d.status?say(m,true,d.count+' layanan berhasil diimpor. '+(d.ditahan?'Layanan lama TIDAK dihapus karena daftar dari Sprint Pedia tampak tidak lengkap.':d.removed+' layanan lama dihapus.')+(d.removedRec?' '+d.removedRec+' layanan rekomendasi yang sudah hilang dari Sprint Pedia dihapus dari daftar.':'')):say(m,false,errOf(d))}catch{}};

/* ---------- Deposit ---------- */
function depRow(x,pending){const row=document.createElement('div');row.className='dcard';
 const h=document.createElement('div');h.className='dcard-h';
 const av=document.createElement('span');av.className='av';av.textContent=String(x.username||'?').charAt(0).toUpperCase();
 const who=document.createElement('div');const a=document.createElement('b');a.textContent=x.username;
 const m=document.createElement('small');m.className='muted dd';m.textContent=when(x.created_at);who.append(a,m);h.append(av,who);
 const v=document.createElement('div');v.className='amt';v.textContent=rp(x.amount);
 const sp=document.createElement('span');
 if(!pending){sp.className='pill '+(x.status==='approved'?'approved':'rejected');sp.textContent=x.status==='approved'?'Disetujui':'Ditolak';h.append(sp);row.append(h,v);return row}
 sp.className='pill pending';sp.textContent=x.has_proof?'Bukti diunggah':'Belum ada bukti';h.append(sp);row.append(h,v);
 const bar=document.createElement('div');bar.className='row';
 if(x.has_proof){const pb=btn('Lihat bukti','ghost',async()=>{
  const old=row.querySelector('img');if(old){old.remove();pb.textContent='Lihat bukti';return}
  pb.disabled=true;try{const d=await api('/api/admin/deposits/'+x.id+'/proof');
   if(d.proof){const i=document.createElement('img');i.src=d.proof;i.alt='Bukti transfer';i.className='proof';row.append(i);pb.textContent='Sembunyikan bukti'}
   else alert(errOf(d))}catch{}pb.disabled=false});bar.append(pb)}
 const ok=btn('Setujui','',async()=>{
  if(!confirm('Setujui deposit '+rp(x.amount)+' untuk '+x.username+'? Saldo langsung masuk ke akun pembeli.'))return;
  ok.disabled=no.disabled=true;
  try{const d=await post('/api/admin/deposits/'+x.id+'/approve');if(!d.status)alert(errOf(d));loadDeposits();loadUsers()}catch{ok.disabled=no.disabled=false}});
 const no=btn('Tolak','ghost',async()=>{
  if(!confirm('Tolak deposit '+rp(x.amount)+' dari '+x.username+'?'))return;
  ok.disabled=no.disabled=true;
  try{const d=await post('/api/admin/deposits/'+x.id+'/reject');if(!d.status)alert(errOf(d));loadDeposits()}catch{ok.disabled=no.disabled=false}});
 bar.append(ok,no);row.append(bar);return row}
async function loadDeposits(){
 try{const [p,h]=await Promise.all([api('/api/admin/deposits'),api('/api/admin/deposits?status=done')]);
  const pe=$('#dpend'),dn=$('#ddone');pe.textContent='';dn.textContent='';
  const n=p.data?p.data.length:0;$('#pcount').textContent=n;$('#dtab').textContent=n?'Deposit ('+n+')':'Deposit';
  if(!p.status)pe.textContent=errOf(p);else if(!n)pe.textContent='Tidak ada deposit yang menunggu.';else p.data.forEach(x=>pe.append(depRow(x,true)));
  if(!h.status)dn.textContent=errOf(h);else if(!h.data.length)dn.textContent='Belum ada riwayat.';else h.data.forEach(x=>dn.append(depRow(x,false)))}catch{}}

/* ---------- Pembeli ---------- */
async function loadUsers(){const d=await api('/api/admin/users?q='+encodeURIComponent($('#uq').value.trim()));const box=$('#ulist');box.textContent='';
 if(!d.status){box.textContent=errOf(d);return}
 if(!d.data.length){box.textContent='Belum ada pembeli.';return}
 fill(box,d.data,u=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;border-top:1px solid var(--line)';
  const it=item(u.username,'Saldo '+rp(u.balance),()=>{$('#t_user').value=u.username;$('#t_amt').focus()});it.style.cssText='flex:1;min-width:0;border-top:0';
  const del=document.createElement('button');del.type='button';del.className='ghost';del.textContent='Hapus';del.style.cssText='width:auto;padding:8px 12px;color:var(--danger);border-color:var(--danger)';
  del.onclick=async()=>{if(!confirm('Hapus pembeli '+u.username+'? Saldo, riwayat pesanan, dan riwayat deposit pembeli ini ikut terhapus. Tidak bisa dibatalkan.'))return;
   del.disabled=true;try{const d=await post('/api/admin/users/delete',{username:u.username});if(d.status)loadUsers();else{alert(errOf(d));del.disabled=false}}catch{del.disabled=false}};
  const rs=document.createElement('button');rs.type='button';rs.className='ghost';rs.textContent='Reset';rs.style.cssText='width:auto;padding:8px 12px';
  rs.onclick=async()=>{if(!confirm('Reset password '+u.username+'? Password lama langsung tidak berlaku dan diganti password sementara yang baru.'))return;
   rs.disabled=true;try{const d=await post('/api/admin/users/password',{username:u.username});
    if(d.status)prompt('Password sementara untuk '+u.username+'. Salin lalu kirim ke pembeli (hanya tampil sekali):',d.password);else alert(errOf(d))}catch{}rs.disabled=false};
  row.append(it,rs,del);return row})}
let tm;$('#uq').oninput=()=>{clearTimeout(tm);tm=setTimeout(loadUsers,300)};
$('#tform').onsubmit=async e=>{e.preventDefault();
 const d=await post('/api/admin/topup',{username:$('#t_user').value.trim(),amount:$('#t_amt').value.trim()});
 say($('#tmsg'),d.status,d.status?('Berhasil. Saldo sekarang '+rp(d.balance)):errOf(d));
 if(d.status){$('#t_amt').value='';loadUsers()}};

/* ---------- Rekomendasi ---------- */
let REC=[];
function drawRec(){const box=$('#reclist');box.textContent='';$('#reccnt').textContent=REC.length+'/20';
 if(!REC.length){box.textContent='Belum ada layanan rekomendasi.';return}
 REC.forEach((x,i)=>{const row=document.createElement('div');row.className='rrow';
  const no=document.createElement('span');no.className='rno';no.textContent=i+1;
  const tx=document.createElement('div');tx.className='rtx';
  const n=document.createElement('b');n.textContent=x.name;
  const m=document.createElement('small');m.textContent='ID '+x.id+' | '+x.category+' | '+rp100(x.price)+' / 100 | ⏱ '+(x.avg_time||'belum ada data');
  tx.append(n,m);
  const bar=document.createElement('div');bar.className='rbar';
  bar.append(btn('Naik','ghost',()=>moveRec(i,-1)),btn('Turun','ghost',()=>moveRec(i,1)),btn('Hapus','ghost',()=>{REC.splice(i,1);saveRec()}));
  row.append(no,tx,bar);box.append(row)})}
let recT=null;
function saveRecSoon(){clearTimeout(recT);recT=setTimeout(async()=>{try{const d=await post('/api/admin/recommended',{ids:REC.map(x=>x.id)});say($('#recmsg'),d.status,d.status?'Urutan tersimpan.':errOf(d))}catch{}},500)}
// Geser halus: urutan diubah langsung di layar (animasi), penyimpanan menyusul di latar belakang tanpa memuat ulang daftar
function moveRec(i,d){const j=i+d;if(j<0||j>=REC.length)return;
 const box=$('#reclist'),rows=[...box.children],ya=rows[i]?rows[i].offsetTop:0,yb=rows[j]?rows[j].offsetTop:0,st=box.scrollTop;
 const t=REC[i];REC[i]=REC[j];REC[j]=t;drawRec();box.scrollTop=st;
 const nr=[...box.children],na=nr[j],nb=nr[i];
 if(na&&nb&&rows.length===nr.length){
  [[na,ya-na.offsetTop],[nb,yb-nb.offsetTop]].forEach(p=>{p[0].style.transition='none';p[0].style.transform='translateY('+p[1]+'px)'});
  na.offsetHeight;
  [na,nb].forEach(e=>{e.style.transition='transform .25s ease';e.style.transform=''});
  na.classList.add('moved');setTimeout(()=>na.classList.remove('moved'),700);
  na.scrollIntoView({block:'nearest',behavior:'smooth'})}
 saveRecSoon()}
async function loadRec(){try{const d=await api('/api/admin/recommended');if(d.status){REC=d.data;drawRec()}else $('#reclist').textContent=errOf(d)}catch{}}
async function saveRec(){try{const d=await post('/api/admin/recommended',{ids:REC.map(x=>x.id)});
  say($('#recmsg'),d.status,d.status?'Tersimpan. Langsung tampil di halaman pembeli.':errOf(d));await loadRec();searchRec()}catch{}}
async function searchRec(){const q=$('#rec_q').value.trim();const box=$('#recres');box.textContent='';if(q.length<2)return;
 try{const d=await api('/api/admin/services/search?q='+encodeURIComponent(q));
  if(!d.status){box.textContent=errOf(d);return}
  if(!d.data.length){box.textContent='Layanan tidak ditemukan.';return}
  d.data.forEach(x=>{const has=REC.some(r=>r.id===x.id);
   const it=item(x.name,(has?'Sudah ditambahkan | ':'')+x.category+' | '+rp100(x.price)+' / 100',()=>{
    if(has)return;if(REC.length>=20){say($('#recmsg'),false,'Maksimal 20 layanan rekomendasi.');return}
    REC.push(x);saveRec()});
   if(has)it.style.opacity='.55';box.append(it)})}catch{}}
async function addRecById(){const m=$('#recmsg'),inp=$('#rec_id'),v=inp.value.trim();if(!v)return;
 try{const d=await api('/api/admin/services/lookup?ids='+encodeURIComponent(v));
  if(!d.status){say(m,false,errOf(d));return}
  let add=0,dup=0,full=false;
  for(const x of d.data){if(REC.some(r=>r.id===x.id)){dup++;continue}if(REC.length>=20){full=true;break}REC.push(x);add++}
  if(add){await saveRec();inp.value=''}
  const nf=d.notFound||[],parts=[];
  if(add)parts.push(add+' layanan ditambahkan');if(dup)parts.push(dup+' sudah ada');
  if(full)parts.push('batas 20 layanan tercapai');if(nf.length)parts.push('ID tidak ditemukan: '+nf.join(', '));
  say(m,add>0&&!nf.length&&!full,parts.join('. ')||'Tidak ada yang ditambahkan.')}catch{}}
$('#rec_add').onclick=addRecById;$('#rec_id').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addRecById()}};
let rtm;$('#rec_q').oninput=()=>{clearTimeout(rtm);rtm=setTimeout(searchRec,350)};

/* ---------- Pembayaran (QRIS & Dana) ---------- */
let newQris='';
function showQris(u){const b=$('#p_prev');b.textContent='';if(!u)return;
 const i=document.createElement('img');i.src=u;i.alt='QRIS';i.style.cssText='max-width:100%;border-radius:12px;background:#fff';b.append(i)}
async function loadPay(){const d=await api('/api/admin/payment');if(!d.status)return;
 $('#p_dana').value=d.dana||'';$('#p_name').value=d.dana_name||'';showQris(d.qris);$('#p_del').classList.toggle('hide',!d.qris)}
$('#p_qris').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{newQris=await img2url(f,1000,.92);showQris(newQris);say($('#p_msg'),true,'Foto dipilih. Tap Simpan pembayaran.')}catch(x){newQris='';say($('#p_msg'),false,x.message)}};
$('#payf').onsubmit=async e=>{e.preventDefault();
 const b={dana:$('#p_dana').value.trim(),dana_name:$('#p_name').value.trim()};if(newQris)b.qris=newQris;
 const d=await post('/api/admin/payment',b);say($('#p_msg'),d.status,d.status?'Pengaturan pembayaran tersimpan.':errOf(d));
 if(d.status){newQris='';$('#p_qris').value='';loadPay()}};
$('#p_del').onclick=async()=>{if(!confirm('Hapus foto QRIS?'))return;
 const d=await post('/api/admin/payment',{dana:$('#p_dana').value.trim(),dana_name:$('#p_name').value.trim(),remove_qris:true});
 say($('#p_msg'),d.status,d.status?'Foto QRIS dihapus.':errOf(d));newQris='';$('#p_qris').value='';loadPay()};

/* ---------- Tutorial unggah bukti transfer ---------- */
let newTut='';
async function tutImg(f){let m=1200,q=.85,u;for(let i=0;i<5;i++){u=await img2url(f,m,q);if(u.length<=600000)return u;m=Math.round(m*.8);q=Math.max(.5,q-.08)}return u}
function showTut(u){const b=$('#t_prev');b.textContent='';if(!u)return;
 const i=document.createElement('img');i.src=u;i.alt='Tutorial transfer';i.style.cssText='max-width:100%;border-radius:12px;background:#fff';b.append(i)}
async function loadTut(){const d=await api('/api/admin/tutorial');if(!d.status)return;
 $('#t_text').value=d.text||'';showTut(d.img);$('#t_del').classList.toggle('hide',!d.img)}
$('#t_img').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{newTut=await tutImg(f);showTut(newTut);say($('#t_msg'),true,'Foto dipilih. Tap Simpan tutorial.')}catch(x){newTut='';say($('#t_msg'),false,x.message)}};
$('#tutf').onsubmit=async e=>{e.preventDefault();
 const b={text:$('#t_text').value.trim()};if(newTut)b.img=newTut;
 const d=await post('/api/admin/tutorial',b);say($('#t_msg'),d.status,d.status?'Tutorial tersimpan. Pratinjau di bawah adalah yang tampil ke pembeli.':errOf(d));
 if(d.status){newTut='';$('#t_img').value='';loadTut()}};
$('#t_del').onclick=async()=>{if(!confirm('Hapus foto tutorial?'))return;
 const d=await post('/api/admin/tutorial',{remove_img:true});
 say($('#t_msg'),d.status,d.status?'Foto tutorial dihapus.':errOf(d));newTut='';$('#t_img').value='';loadTut()};

/* ---------- Harga untung per layanan ---------- */
async function loadMk(){const box=$('#mk_list');try{const d=await api('/api/admin/markups');if(!d.status)return;box.textContent='';
 d.data.forEach(x=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--line)';
  const tx=document.createElement('div');tx.style.cssText='flex:1;min-width:0';
  const n=document.createElement('b');n.textContent=x.name;n.style.cssText='display:block;word-break:break-word';
  const m=document.createElement('small');m.className='muted';m.textContent='ID '+x.id+' | untung '+x.percent+'% | '+rp100(x.price)+' / 100';
  tx.append(n,m);
  const del=btn('Hapus','ghost',async()=>{del.disabled=true;try{const r=await post('/api/admin/markups',{remove:x.id});if(r.status)loadMk();else{alert(errOf(r));del.disabled=false}}catch{del.disabled=false}});
  del.style.cssText='width:auto;padding:8px 12px';row.append(tx,del);box.append(row)})}catch{}}
$('#mkf').onsubmit=async e=>{e.preventDefault();
 const d=await post('/api/admin/markups',{ids:$('#mk_ids').value,percent:$('#mk_pct').value});
 if(d.status){let t='Tersimpan ('+d.saved.length+' layanan).';if(d.notFound&&d.notFound.length)t+=' ID tidak ditemukan: '+d.notFound.join(', ');say($('#mk_msg'),true,t);$('#mk_ids').value='';loadMk()}else say($('#mk_msg'),false,errOf(d))};

/* ---------- Captcha pendaftaran ---------- */
function drawCp(on){$('#cp_state').textContent=on?'Status: Aktif':'Status: Nonaktif';$('#cp_state').style.color=on?'var(--ok)':'var(--muted)';$('#cp_off').classList.toggle('hide',!on)}
async function loadCp(){try{const d=await api('/api/admin/captcha');if(d.status){$('#cp_site').value=d.site||'';$('#cp_secret').value='';$('#cp_secret').placeholder=d.has_secret?'Sudah diisi':'';drawCp(!!(d.site&&d.has_secret))}}catch{}}
$('#cpf').onsubmit=async e=>{e.preventDefault();
 const d=await post('/api/admin/captcha',{site:$('#cp_site').value.trim(),secret:$('#cp_secret').value.trim()});
 say($('#cp_msg'),d.status,d.status?'Captcha aktif.':errOf(d));if(d.status)loadCp()};
$('#cp_off').onclick=async()=>{if(!confirm('Matikan captcha pendaftaran?'))return;
 const d=await post('/api/admin/captcha',{off:true});say($('#cp_msg'),d.status,d.status?'Captcha dimatikan.':errOf(d));if(d.status)loadCp()};

/* ---------- Mode maintenance ---------- */
let mtOn=false;
function drawMt(){$('#mt_state').textContent=mtOn?'Status: AKTIF':'Status: Nonaktif';$('#mt_state').style.color=mtOn?'var(--danger)':'var(--ok)';$('#mt_btn').textContent=mtOn?'Matikan maintenance':'Aktifkan maintenance'}
async function loadMt(){try{const d=await api('/api/admin/maintenance');if(d.status){mtOn=!!d.on;$('#mt_msg').value=d.msg||'';drawMt()}}catch{}}
$('#mtf').onsubmit=async e=>{e.preventDefault();const want=!mtOn;
 if(want&&!confirm('Aktifkan maintenance? Pembeli tidak bisa masuk atau memesan sampai dimatikan. Admin tetap bisa masuk.'))return;
 const d=await post('/api/admin/maintenance',{on:want,msg:$('#mt_msg').value.trim()});
 say($('#mt_say'),d.status,d.status?(want?'Maintenance aktif.':'Maintenance dimatikan.'):errOf(d));if(d.status){mtOn=want;drawMt()}};

/* ---------- Logo / foto profil ---------- */
let newLogo='';
function showLogo(u){const b=$('#lg_prev');b.textContent='';if(!u)return;
 const i=document.createElement('img');i.src=u;i.alt='Logo';i.style.cssText='width:96px;height:96px;object-fit:cover;border-radius:22px;border:1px solid var(--line2)';b.append(i)}
async function loadLogo(){try{const d=await api('/api/admin/logo');if(d.status){showLogo(d.has?'/logo?t='+Date.now():'');$('#lg_del').classList.toggle('hide',!d.has)}}catch{}}
$('#lg_img').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{newLogo=await img2url(f,320,.9);showLogo(newLogo);say($('#lg_msg'),true,'Foto dipilih. Tap Simpan logo.')}catch(x){newLogo='';say($('#lg_msg'),false,x.message)}};
$('#logof').onsubmit=async e=>{e.preventDefault();if(!newLogo){say($('#lg_msg'),false,'Pilih foto dulu.');return}
 const d=await post('/api/admin/logo',{img:newLogo});say($('#lg_msg'),d.status,d.status?'Logo tersimpan.':errOf(d));
 if(d.status){newLogo='';$('#lg_img').value='';loadLogo()}};
$('#lg_del').onclick=async()=>{if(!confirm('Hapus logo dan kembali ke huruf A?'))return;
 const d=await post('/api/admin/logo',{remove:true});say($('#lg_msg'),d.status,d.status?'Logo dihapus.':errOf(d));newLogo='';$('#lg_img').value='';loadLogo()};

$('#logout').onclick=async()=>{try{await fetch('/api/logout',{method:'POST'})}catch{}location.href='/login'};
async function loadAn(){try{const d=await api('/api/admin/announce');if(d.status)$('#an_t').value=d.text||''}catch{}}
$('#anf').onsubmit=async e=>{e.preventDefault();const d=await post('/api/admin/announce',{text:$('#an_t').value});
 say($('#an_msg'),d.status,d.status?(d.text?'Pemberitahuan tersimpan.':'Pemberitahuan dikosongkan (disembunyikan).'):errOf(d))};
// Dasbor dibuka lebih ringan: hanya data beranda & deposit yang dimuat awal. Data Pembayaran dan Pengaturan (termasuk foto QRIS/tutorial yang besar) baru diambil saat tabnya dibuka.
init();loadDeposits();loadRevenue();setTimeout(syncAll,2500);
const lazyDone={};
function once(k,fn){if(!lazyDone[k]){lazyDone[k]=1;fn()}}
function lazyTab(t){if(t==='pay')once('pay',()=>{loadPay();loadTut()});if(t==='set')once('set',()=>{loadMt();loadMk();loadCp();loadLogo();loadWa();loadAn()})}
/* ---------- Notifikasi push (seperti alzDev) ---------- */
const PUSH_OK=('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
let pushOn=false,lastEv=0;
function b64Key(b){const p='='.repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,'+').replace(/_/g,'/')),a=new Uint8Array(r.length);for(let i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a}
function paintPush(){const st=$('#pn_st'),on=$('#pn_on'),ts=$('#pn_test'),bl=$('#bell');
 bl.textContent=pushOn?'Notifikasi On':'Notifikasi';bl.classList.toggle('ghost',!pushOn);
 if(!PUSH_OK){st.textContent='Browser ini belum mendukung notifikasi.';on.classList.add('hide');return}
 if(Notification.permission==='denied'){st.textContent='Notifikasi diblokir. Izinkan lewat pengaturan situs di browser.';on.classList.add('hide');return}
 st.textContent=pushOn?'Aktif di perangkat ini':'Belum aktif';
 on.textContent=pushOn?'Matikan notifikasi':'Aktifkan notifikasi';ts.classList.toggle('hide',!pushOn)}
async function pushSub(){const reg=await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
 const k=await api('/api/admin/push/key');if(!k.key)throw new Error('Kunci notifikasi belum siap. Jalankan push.sql di Supabase.');
 const kb=b64Key(k.key);let sub=await reg.pushManager.getSubscription();
 if(sub){const cur=sub.options&&sub.options.applicationServerKey?new Uint8Array(sub.options.applicationServerKey):null;
  if(cur&&(cur.length!==kb.length||cur.some((v,i)=>v!==kb[i]))){await sub.unsubscribe();sub=null}}
 if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:kb});
 const d=await post('/api/admin/push/subscribe',sub.toJSON());if(!d.ok)throw new Error(d.error||'Gagal menyimpan langganan.')}
async function pushUnsub(){const reg=await navigator.serviceWorker.getRegistration('/sw.js');const sub=reg&&await reg.pushManager.getSubscription();
 if(sub){try{await post('/api/admin/push/unsubscribe',{endpoint:sub.endpoint})}catch{}await sub.unsubscribe()}}
async function togglePush(){const m=$('#pn_msg');m.textContent='';
 try{if(pushOn){if(!confirm('Matikan notifikasi di HP ini?'))return;await pushUnsub();pushOn=false}
  else{const p=await Notification.requestPermission();if(p!=='granted'){say(m,false,'Izin notifikasi tidak diberikan.');paintPush();return}await pushSub();pushOn=true;say(m,true,'Notifikasi aktif. Coba tombol Tes notifikasi.')}}
 catch(e){say(m,false,e.message||'Gagal mengaktifkan notifikasi.');alert(e.message||'Gagal mengaktifkan notifikasi.')}paintPush()}
$('#pn_on').onclick=togglePush;$('#bell').onclick=togglePush;
$('#pn_test').onclick=async()=>{const m=$('#pn_msg');try{const d=await post('/api/admin/push/test');say(m,d.ok&&d.total>0&&d.sent===d.total,!d.ok?errOf(d):d.total===0?'Belum ada HP terdaftar. Ketuk Notifikasi dulu.':d.sent===d.total?'Server berhasil mengirim ke '+d.sent+' perangkat. Kalau belum muncul, masalahnya di pengaturan HP (baterai/izin).':'Server gagal mengirim ('+d.sent+'/'+d.total+', kode '+d.codes.join(',')+'). Matikan lalu aktifkan lagi notifikasinya.')}catch{}};
async function initPush(){if(!PUSH_OK){paintPush();return}
 try{const reg=await navigator.serviceWorker.getRegistration('/sw.js');const sub=reg&&await reg.pushManager.getSubscription();
  pushOn=!!sub&&Notification.permission==='granted';
  if(pushOn)pushSub().catch(()=>{})}catch{}paintPush()}
// Saat dasbor terbuka: segarkan angka deposit/pesanan otomatis, dan tampilkan notifikasi lokal jika push belum aktif
async function pollEvents(){try{const d=await api('/api/admin/push/events?since='+lastEv);if(!d.ok)return;
 const ev=d.events||[];if(lastEv===0){lastEv=ev.length?ev[ev.length-1].id:-1;return}
 if(!ev.length)return;lastEv=ev[ev.length-1].id;
 if(ev.some(e=>e.type==='deposit'))loadDeposits();loadRevenue();
 if(!pushOn&&'Notification' in window&&Notification.permission==='granted')ev.forEach(e=>{try{new Notification(e.title,{body:e.body,tag:'alzz-'+e.id})}catch{}})}catch{}}
initPush();pollEvents();setInterval(()=>{if(!document.hidden)pollEvents()},25000);
// Bagian Pengaturan & Pembayaran bisa dilipat; hanya yang pertama terbuka agar tidak panjang
document.querySelectorAll('[data-p="set"]>.box,[data-p="pay"]>.box').forEach((b,i)=>{const h=b.querySelector(':scope>h2');if(!h)return;b.classList.add('fold');if(i>0)b.classList.add('closed');h.onclick=()=>b.classList.toggle('closed')});

if(['home','ord','dp','us','rec','pk','pay','set'].includes(location.hash.slice(1)))tab(location.hash.slice(1));

/* ---------- Paket ---------- */
let PKI=[],pkId='';
function pkRow(title,sub2,buttons){const row=document.createElement('div');row.className='rrow';
 const tx=document.createElement('div');tx.className='rtx';tx.style.gridColumn='1 / 3';
 const b=document.createElement('b');b.textContent=title;const s=document.createElement('small');s.textContent=sub2;s.style.whiteSpace='pre-line';tx.append(b,s);
 const bar=document.createElement('div');bar.className='rbar';bar.append(...buttons);row.append(tx,bar);return row}
function pkCard(p,buttons){const mk=(t,c,x)=>{const e=document.createElement(t);e.className=c||'';if(x!=null)e.textContent=x;return e};
 const card=mk('article','pkc'),head=mk('div','pkc-h');let total=0,miss=false;const ul=mk('ul');
 p.items.forEach(i=>{if(i.missing)miss=true;else total+=Math.ceil(i.qty*i.price/1000);
  const li=mk('li',i.missing?'bad':''),tx=mk('div');tx.append(mk('b','',i.label||i.name),mk('small','','ID '+i.sid+(i.missing?', layanan tidak tersedia':i.avg_time?', waktu '+i.avg_time:'')));
  li.append(tx,mk('span','pkc-q',Number(i.qty||0).toLocaleString('id-ID')));ul.append(li)});
 const nm=mk('div');nm.append(mk('h3','',p.name),mk('small','',p.items.length+' layanan'));const pr=mk('div','pkc-p');pr.append(mk('small','','Harga jual'),mk('strong','',miss?'Perlu diperbaiki':rp(total)));head.append(nm,pr);
 const bar=mk('div','pkc-a');bar.append(...buttons);card.append(head,ul,bar);return card}
function drawPkItems(){const box=$('#pkitems');box.textContent='';$('#pkttl').textContent=pkId?'Ubah paket':'Buat paket';
 PKI.forEach((x,i)=>box.append(pkRow(x.qty+' '+(x.label||x.name),'ID '+x.sid+' | '+x.name+' | ⏱ '+(x.avg_time||'belum ada data'),[btn('Hapus','ghost',()=>{PKI.splice(i,1);drawPkItems()})])))}
function pkReset(){PKI=[];pkId='';$('#pk_name').value='';$('#pk_sid').value='';$('#pk_label').value='';$('#pk_qty').value='';drawPkItems()}
async function loadPk(){const box=$('#pklist');try{const d=await api('/api/admin/packages');if(!d.status){box.textContent=errOf(d);return}
 box.textContent=d.data.length?'':'Belum ada paket. Buat paket pertama di formulir Buat paket.';
 d.data.forEach(p=>box.append(pkCard(p,[
  btn('Ubah','ghost',()=>{pkId=p.id;PKI=p.items.slice();$('#pk_name').value=p.name;say($('#pkmsg'),true,'');drawPkItems();$('#pkttl').scrollIntoView({behavior:'smooth',block:'start'})}),
  btn('Hapus','ghost danger',async()=>{if(!confirm('Hapus paket '+p.name+'?'))return;await post('/api/admin/packages',{remove:p.id});if(pkId===p.id)pkReset();loadPk()})])))}catch{box.textContent='Gagal memuat paket.'}}
$('#pk_add').onclick=async()=>{const m=$('#pkmsg'),sid=$('#pk_sid').value.trim(),qty=parseInt($('#pk_qty').value,10)||0,label=$('#pk_label').value.trim();
 if(!sid||!qty||!label){say(m,false,'Isi ID layanan, nama layanan, dan jumlah.');return}
 if(PKI.length>=10){say(m,false,'Maksimal 10 layanan per paket.');return}
 try{const d=await api('/api/admin/services/lookup?ids='+encodeURIComponent(sid));
  if(!d.status||!d.data.length){say(m,false,d.status?'ID tidak ditemukan.':errOf(d));return}
  const x=d.data[0];PKI.push({sid:x.id,qty,label,name:x.name,avg_time:x.avg_time});$('#pk_sid').value='';$('#pk_label').value='';$('#pk_qty').value='';say(m,true,'');drawPkItems()}
 catch{say(m,false,'Koneksi bermasalah.')}};
$('#pk_save').onclick=async()=>{const m=$('#pkmsg');try{const d=await post('/api/admin/packages',{id:pkId,name:$('#pk_name').value,items:PKI.map(x=>({sid:x.sid,qty:x.qty,label:x.label||x.name.slice(0,40)}))});
 if(d.status){pkReset();say(m,true,'Paket tersimpan.');loadPk()}else say(m,false,errOf(d))}catch{say(m,false,'Koneksi bermasalah.')}};
$('#pk_new').onclick=()=>{pkReset();say($('#pkmsg'),true,'')};

$('#o_run').onclick=async()=>{const b=$('#o_run'),m=$('#o_runmsg');b.disabled=true;say(m,true,'Memproses…');let total=0,d;
 try{do{d=await post('/api/admin/orders/queue');if(!d.status)break;total+=d.processed}while(d.processed>0&&d.queued>0);
  if(!d.status)say(m,false,errOf(d));
  else say(m,!d.queued&&!d.stuck.length,total+' pesanan terkirim, '+d.queued+' masih menunggu. '+d.reason+(d.stuck.length?' Tersangkut saat dikirim: #'+d.stuck.join(', #')+'. Cek dulu di Sprint Pedia sebelum diproses manual.':''))}
 catch{say(m,false,'Koneksi bermasalah, coba lagi.')}
 loadOrd();b.disabled=false};

function stuckBox(o){const w=document.createElement('div');
 const p=document.createElement('p');p.className='muted';p.textContent='Tersangkut (#'+o.id+'). Cek di Sprint Pedia, lalu pilih:';
 const inp=document.createElement('input');inp.placeholder='ID pesanan Sprint Pedia (jika sudah ada)';
 const send=async(action,ask)=>{if(!confirm(ask))return;try{const d=await post('/api/admin/orders/stuck',{id:o.id,action,providerId:inp.value});if(!d.status)alert(errOf(d));else loadOrd()}catch{alert('Koneksi bermasalah, coba lagi.')}};
 w.append(p,inp,btn('Sudah ada di Sprint Pedia','ghost',()=>send('sent','Hubungkan pesanan #'+o.id+' dengan ID tersebut?')),
  btn('Belum ada, antrekan lagi','ghost',()=>send('resend','Yakin pesanan #'+o.id+' TIDAK ada di Sprint Pedia? Jika ternyata ada, pesanan akan terkirim dua kali.')));
 return w}
`,
};
