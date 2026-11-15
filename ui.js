/* Skrip tampilan bersama (halaman pembeli & dasbor admin).
   Ringan: hanya mengatur penanda tab yang bergeser dan animasi saat angka berubah.
   Jika skrip ini gagal dimuat, semua fitur tetap berfungsi seperti biasa. */
(function () {
  'use strict';

  /* ---------- Penanda tab yang bergeser halus ---------- */
  function setupTabs(nav) {
    var ind = document.createElement('span');
    ind.className = 'tab-ind';
    ind.setAttribute('aria-hidden', 'true');
    nav.insertBefore(ind, nav.firstChild);
    nav.classList.add('has-ind');

    var raf = 0;
    function place(animate) {
      var on = nav.querySelector('.tab[aria-selected="true"]');
      if (!on || !nav.offsetWidth) return;
      ind.style.transition = animate === false ? 'none' : '';
      ind.style.width = on.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
      if (animate !== false) {
        var l = on.offsetLeft, r = l + on.offsetWidth;
        if (l < nav.scrollLeft || r > nav.scrollLeft + nav.clientWidth) {
          nav.scrollTo({ left: l - (nav.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
        }
      }
    }
    function later(animate) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { place(animate); });
    }

    new MutationObserver(function () { later(true); })
      .observe(nav, { attributes: true, attributeFilter: ['aria-selected'], subtree: true, childList: true, characterData: true });
    window.addEventListener('resize', function () { later(false); });
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { later(false); });
      ro.observe(nav);
      nav.querySelectorAll('.tab').forEach(function (t) { ro.observe(t); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { later(false); });
    later(false);
  }
  document.querySelectorAll('.tabs').forEach(setupTabs);

  /* ---------- Angka yang berubah muncul dengan animasi singkat ---------- */
  var sel = '#rmonth,#rtoday,#rweek,#rtotal,#rbuyers,#rorders,#pcount,#saldo,#qcount,#ubal,#total,#dbal,#dpay_amt';
  var targets = document.querySelectorAll(sel);
  if (targets.length) {
    var mo = new MutationObserver(function (list) {
      list.forEach(function (m) {
        var el = m.target.nodeType === 1 ? m.target : m.target.parentNode;
        if (!el || !el.classList) return;
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
      });
    });
    targets.forEach(function (el) { mo.observe(el, { childList: true, characterData: true, subtree: true }); });
  }
})();
