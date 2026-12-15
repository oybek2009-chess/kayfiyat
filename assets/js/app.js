/*
 * Kayfiyat — sahifa mantiqi: uslubni ko'rsatish va silliq almashtirish,
 * filtr, rangni nusxalash, fon rasmini yuklab olish, shisha linza.
 */
(function (K) {
  'use strict';

  const styles = K.styles;
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const STORE = 'kayfiyat:last';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Fon rangining yorqinligi: tungi yoki yorug' uslubni ajratish uchun.
  function isDark(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 110;
  }
  styles.forEach(s => { s.dark = isDark(s.bg); });

  let current = 0;
  let filter = 'all';
  let uid = 0; // har bir manzara SVG'si uchun noyob id

  /* ---------- Toast xabari ---------- */
  let toastTimer;
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 1800);
  }

  // Animatsiya sinfini qayta ishga tushirish.
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ---------- Uslubni ko'rsatish ---------- */
  function show(index, opts) {
    const o = Object.assign({ updateHash: true, animate: !reduceMotion }, opts || {});
    current = (index + styles.length) % styles.length;
    const m = styles[current];
    const s = root.style;

    s.setProperty('--bg', m.bg);
    s.setProperty('--ink', m.ink);
    s.setProperty('--accent', m.accent);
    s.setProperty('--head', m.head);
    s.setProperty('--body', m.body);
    s.setProperty('--radius', m.radius);
    s.setProperty('--case', m.upper ? 'uppercase' : 'none');
    s.setProperty('--head-style', m.headItalic ? 'italic' : 'normal');
    s.setProperty('--quote-style', m.quoteItalic ? 'italic' : 'normal');
    s.setProperty('--sky0', m.sky[0]);
    s.setProperty('--sky1', m.sky[1]);
    s.setProperty('--orbc', m.orb.color);
    s.setProperty('--g0', m.groundColors[0]);
    root.dataset.tone = m.dark ? 'dark' : 'light';
    root.style.colorScheme = m.dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', m.bg);

    $('name').textContent = m.name;
    $('quote').textContent = '«' + m.quote + '»';
    $('desc').textContent = m.desc;
    $('count').textContent = (current + 1) + ' / ' + styles.length;
    document.title = m.name + ' — Kayfiyat';

    // Orqa fon: xiralashtirilgan, harakatsiz nusxa.
    $('backdrop').innerHTML = K.renderScene(m, current, { still: true, id: 'b' });

    // Manzara: yangisi eskisining ustida silliq paydo bo'ladi.
    const holder = $('scene-art');
    const layer = document.createElement('div');
    layer.className = 'art';
    layer.innerHTML = K.renderScene(m, current, { id: 's' + (++uid) });
    if (o.animate) {
      holder.querySelectorAll('.art').forEach(old => {
        old.classList.add('out');
        setTimeout(() => old.remove(), 900);
      });
      layer.classList.add('in');
      holder.appendChild(layer);
    } else {
      holder.replaceChildren(layer);
    }
    $('scene').setAttribute('aria-label', m.name + ' uslubidagi manzara');
    // Linza ichidagi kattalashgan nusxa.
    $('lens-view').innerHTML = K.renderScene(m, current, { id: 'l' + uid });
    if (K.syncLens) K.syncLens();

    const colors = [['Fon', m.bg], ['Matn', m.ink], ["Urg'u", m.accent], ['Osmon', m.sky[0]], ['Ufq', m.sky[1]]];
    $('palette').innerHTML = colors.map(([label, c]) =>
      `<li><button type="button" class="glass" data-color="${c}" aria-label="${label} rangi ${c}, nusxalash"><i style="background:${c}"></i>${label} <span>${c}</span></button></li>`
    ).join('');

    if (o.animate) {
      ['name', 'quote', 'desc', 'palette'].forEach((id, k) => {
        const el = $(id);
        el.classList.remove('d1', 'd2', 'd3');
        if (k) el.classList.add('d' + k);
        replay(el, 'swap');
      });
    }

    document.querySelectorAll('.card').forEach(card => {
      card.setAttribute('aria-current', String(+card.dataset.index === current));
    });

    // Yangi imkoniyatlar holati.
    const fav = favs.has(m.id);
    $('fav').setAttribute('aria-pressed', String(fav));
    $('fav').setAttribute('aria-label', fav ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish");
    $('pin').href = 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(m.pinterest || m.name + ' aesthetic');
    $('lock-quote').textContent = '«' + m.quote + '»';
    if (K.Sound) K.Sound.set(m.sound);
    collectLayers();
    if (autoTimer) startAuto();

    (K.onShow || []).forEach(fn => fn(m));

    if (o.updateHash && location.hash !== '#' + m.id) history.replaceState(null, '', '#' + m.id);
    try { localStorage.setItem(STORE, m.id); } catch (_) { /* saqlash mumkin emas */ }
  }

  /* ---------- Galereya ---------- */
  function renderCards() {
    let i = 0;
    $('cards').innerHTML = styles.map((m, k) => {
      if (filter === 'light' && m.dark) return '';
      if (filter === 'dark' && !m.dark) return '';
      if (filter === 'fav' && !favs.has(m.id)) return '';
      const font = m.head.replace(/"/g, "'");
      return `<li style="--i:${i++}"><button type="button" class="card" data-index="${k}" aria-current="${k === current}" style="color:${m.ink}">` +
        `<span class="thumb">${K.renderScene(m, k, { still: true, id: 'c' + k })}</span>` +
        (favs.has(m.id) ? `<span class="heart" aria-label="Sevimli"><svg viewBox="0 0 20 20"><path d="M10 17.5l-1.2-1.1C4.4 12.5 1.7 10 1.7 6.9 1.7 4.4 3.6 2.5 6 2.5c1.5 0 2.9.7 4 1.8 1.1-1.1 2.5-1.8 4-1.8 2.4 0 4.3 1.9 4.3 4.4 0 3.1-2.7 5.6-7.1 9.5z"/></svg></span>` : '') +
        `<span class="meta glass" data-tone="${m.dark ? 'dark' : 'light'}" style="background:${m.dark ? 'rgba(10,10,20,.35)' : 'rgba(255,255,255,.45)'}">` +
        `<b style="font-family:${font};text-transform:${m.upper ? 'uppercase' : 'none'};font-style:${m.headItalic ? 'italic' : 'normal'}">${m.name}</b>` +
        `<span class="dots" aria-hidden="true"><i style="background:${m.accent}"></i><i style="background:${m.sky[0]}"></i><i style="background:${m.sky[1]}"></i></span></span>` +
        `</button></li>`;
    }).join('');
    if (filter === 'fav' && !favs.size) {
      $('cards').innerHTML = `<li class="empty">Hali sevimli uslub yo'q. Yoqqan uslubda ♥ tugmasini bosing.</li>`;
    }
  }

  /* ---------- Sevimlilar ---------- */
  const FAVS = 'kayfiyat:favs';
  const favs = new Set((() => { try { return JSON.parse(localStorage.getItem(FAVS)) || []; } catch (_) { return []; } })());
  function toggleFav() {
    const m = styles[current];
    if (favs.has(m.id)) favs.delete(m.id); else favs.add(m.id);
    try { localStorage.setItem(FAVS, JSON.stringify([...favs])); } catch (_) { /* yo'q */ }
    const on = favs.has(m.id);
    $('fav').setAttribute('aria-pressed', String(on));
    if (on && !reduceMotion) replay($('fav'), 'pop');
    toast(on ? m.name + ' sevimlilarga qo\'shildi' : m.name + ' sevimlilardan olindi');
    renderCards();
  }

  /* ---------- Avtomatik almashish ---------- */
  let autoMs = 9000;
  let autoTimer = 0;
  // Keyingi uslub: ketma-ket, tasodifiy yoki faqat sevimlilar orasidan.
  function nextAuto() {
    const order = K.autoOrder || 'seq';
    if (order === 'random') {
      let k;
      do { k = Math.floor(Math.random() * styles.length); } while (k === current && styles.length > 1);
      return k;
    }
    if (order === 'fav' && favs.size) {
      for (let i = 1; i <= styles.length; i++) {
        const k = (current + i) % styles.length;
        if (favs.has(styles[k].id)) return k;
      }
    }
    return current + 1;
  }
  function startAuto() {
    clearTimeout(autoTimer);
    root.style.setProperty('--auto-ms', autoMs + 'ms');
    replay($('progress').firstElementChild, 'run');
    autoTimer = setTimeout(() => show(nextAuto()), autoMs);
  }
  function toggleAuto() {
    const on = !autoTimer;
    document.body.classList.toggle('auto', on);
    $('auto').setAttribute('aria-pressed', String(on));
    if (on) { startAuto(); toast('Avtomatik almashish yoqildi'); }
    else { clearTimeout(autoTimer); autoTimer = 0; toast("Avtomatik almashish o'chirildi"); }
  }

  /* ---------- Qulf ekrani ---------- */
  const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  let clockTimer = 0;
  function tickClock() {
    const d = new Date();
    const lo = K.lockOpts || {}, h24 = lo.h24 !== false;
    const hh = h24 ? d.getHours() : (d.getHours() % 12 || 12);
    $('lock-time').textContent = String(hh).padStart(h24 ? 2 : 1, '0') + ':' + String(d.getMinutes()).padStart(2, '0') +
      (lo.seconds ? ':' + String(d.getSeconds()).padStart(2, '0') : '');
    $('lock-date').textContent = `${DAYS[d.getDay()]}, ${d.getDate()}-${MONTHS[d.getMonth()]}`;
  }
  function setZen(on) {
    document.body.classList.toggle('zen', on);
    clearInterval(clockTimer);
    if (on) {
      tickClock();
      clockTimer = setInterval(tickClock, 1000);
      const fs = document.documentElement.requestFullscreen;
      if (fs && (K.lockOpts || {}).fullscreen !== false) document.documentElement.requestFullscreen().catch(() => {});
      $('zen-exit').focus();
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (K.syncLens) requestAnimationFrame(K.syncLens);
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('zen')) setZen(false);
  });

  /* ---------- Parallaks ---------- */
  let layers = [], px = 0, py = 0, tpx = 0, tpy = 0, praf = 0;
  function collectLayers() {
    const art = $('scene-art').lastElementChild;
    layers = [...(art ? art.querySelectorAll('.layer') : []), ...$('lens-view').querySelectorAll('.layer')];
    applyParallax();
  }
  function applyParallax() {
    const pk = K.parallaxK == null ? 1 : K.parallaxK;
    layers.forEach(g => {
      const d = +g.dataset.depth * pk;
      g.style.transform = `translate(${(px * d * 9).toFixed(2)}px, ${(py * d * 6).toFixed(2)}px) scale(${(1 + d * 0.05).toFixed(3)})`;
    });
  }
  function parallaxFrame() {
    px += (tpx - px) * 0.08;
    py += (tpy - py) * 0.08;
    applyParallax();
    praf = Math.abs(tpx - px) + Math.abs(tpy - py) > 0.002 ? requestAnimationFrame(parallaxFrame) : 0;
  }
  function aim(x, y) {
    tpx = Math.max(-1, Math.min(1, x));
    tpy = Math.max(-1, Math.min(1, y));
    if (!praf) praf = requestAnimationFrame(parallaxFrame);
  }
  if (!reduceMotion) {
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      aim(-(e.clientX / innerWidth - 0.5) * 2, -(e.clientY / innerHeight - 0.5) * 2);
    }, { passive: true });
    // Telefonni og'dirganda (qo'llab-quvvatlanadigan qurilmalarda).
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      aim(-e.gamma / 30, -(e.beta - 45) / 30);
    }, { passive: true });
  }

  /* ---------- Fon rasmini yuklab olish ---------- */
  function download(width, height, m, seed, name) {
    m = m || styles[current];
    seed = seed == null ? current : seed;
    const svg = K.renderScene(m, seed, { still: true, id: 'x', width, height });
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const g2 = canvas.getContext('2d');
      g2.drawImage(img, 0, 0, width, height);
      // Ixtiyoriy mualliflik belgisi (sozlamalarda yoqiladi).
      if (K.watermark) {
        const fs2 = Math.round(Math.min(width, height) * 0.022);
        g2.font = '600 ' + fs2 + 'px Inter, system-ui, sans-serif';
        g2.textAlign = 'right';
        g2.fillStyle = 'rgba(255,255,255,.75)';
        g2.shadowColor = 'rgba(0,0,0,.35)';
        g2.shadowBlur = fs2 / 2;
        g2.fillText(K.watermark, width - fs2 * 1.4, height - fs2 * 1.4);
      }
      URL.revokeObjectURL(url);
      canvas.toBlob(blob => {
        if (!blob) { toast("Rasmni yaratib bo'lmadi"); return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `kayfiyat-${name || m.id}-${width}x${height}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast('Fon rasmi yuklab olindi');
      }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast("Rasmni yaratib bo'lmadi"); };
    img.src = url;
  }

  /* ---------- Shisha linza: prujinali sudrash ---------- */
  (function lens() {
    const el = $('lens'), scene = $('scene'), view = $('lens-view');
    let ZOOM = 1.35;
    let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0;
    let dragging = false, startX = 0, startY = 0, baseX = 0, baseY = 0, bounds = null, raf = 0;

    // Linza ostidagi manzarani kattalashtirib, aynan o'z joyiga moslaydi.
    function sync() {
      const W = scene.clientWidth, H = scene.clientHeight;
      const lx = el.offsetLeft + x, ly = el.offsetTop + y;
      const cx = lx + el.offsetWidth / 2, cy = ly + el.offsetHeight / 2;
      view.style.width = W + 'px';
      view.style.height = H + 'px';
      view.style.transform = `translate(${(cx - lx).toFixed(1)}px, ${(cy - ly).toFixed(1)}px) scale(${ZOOM}) translate(${(-cx).toFixed(1)}px, ${(-cy).toFixed(1)}px)`;
    }
    K.syncLens = sync;
    K.setLensZoom = z => { ZOOM = z; sync(); };
    new ResizeObserver(sync).observe(scene);

    function frame() {
      // Prujina: maqsadga tortiladi, tezlik so'nadi.
      const k = dragging ? 0.28 : 0.12, damp = dragging ? 0.62 : 0.78;
      vx = (vx + (tx - x) * k) * damp;
      vy = (vy + (ty - y) * k) * damp;
      x += vx; y += vy;
      // Harakat tezligiga qarab suyuqlikdek cho'ziladi.
      const speed = Math.min(Math.hypot(vx, vy) / 40, 0.22);
      const ang = Math.atan2(vy, vx) * 180 / Math.PI;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${ang.toFixed(1)}deg) scale(${(1 + speed).toFixed(3)}, ${(1 - speed * 0.6).toFixed(3)}) rotate(${(-ang).toFixed(1)}deg)`;
      sync();
      if (dragging || Math.abs(vx) + Math.abs(vy) > 0.05 || Math.abs(tx - x) + Math.abs(ty - y) > 0.3) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0;
      }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    el.addEventListener('pointerdown', e => {
      dragging = true;
      el.setPointerCapture(e.pointerId);
      startX = e.clientX; startY = e.clientY; baseX = tx; baseY = ty;
      const s = scene.getBoundingClientRect(), l = el.getBoundingClientRect();
      // Linza manzara chegarasidan chiqmasin.
      bounds = {
        minX: baseX - (l.left - s.left) + 8, maxX: baseX + (s.right - l.right) - 8,
        minY: baseY - (l.top - s.top) + 8, maxY: baseY + (s.bottom - l.bottom) - 8
      };
      kick();
    });
    el.addEventListener('pointermove', e => {
      if (!dragging) return;
      tx = Math.max(bounds.minX, Math.min(bounds.maxX, baseX + e.clientX - startX));
      ty = Math.max(bounds.minY, Math.min(bounds.maxY, baseY + e.clientY - startY));
      kick();
    });
    const end = () => { dragging = false; kick(); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    // Ikki marta bossa, joyiga qaytadi.
    el.addEventListener('dblclick', () => { tx = 0; ty = 0; kick(); });
  })();

  /* ---------- Boshlang'ich uslub ---------- */
  function indexFromHash() {
    return styles.findIndex(m => '#' + m.id === location.hash);
  }
  function initialIndex() {
    const fromHash = indexFromHash();
    if (fromHash >= 0) return fromHash;
    let startup = 'last';
    try { startup = (JSON.parse(localStorage.getItem('kayfiyat:settings')) || {}).startup || 'last'; } catch (_) { /* yo'q */ }
    if (startup === 'random') return Math.floor(Math.random() * styles.length);
    if (startup === 'time') {
      // Kechasi tungi, kunduzi yorug' uslub.
      const h = new Date().getHours(), night = h >= 19 || h < 6;
      const pool = styles.map((m, k) => [m, k]).filter(([m]) => m.dark === night);
      return pool[Math.floor(Math.random() * pool.length)][1];
    }
    if (startup === 'first') return 0;
    try {
      // Bir martalik o'tish: endi sayt jiddiyroq uslubda ochiladi.
      if (!localStorage.getItem('kayfiyat:start-v2')) {
        localStorage.setItem('kayfiyat:start-v2', '1');
        if (localStorage.getItem(STORE) === 'pastel') localStorage.removeItem(STORE);
      }
      const saved = styles.findIndex(m => m.id === localStorage.getItem(STORE));
      if (saved >= 0) return saved;
    } catch (_) { /* yo'q */ }
    return 0;
  }

  /* ---------- Hodisalar ---------- */
  $('prev').addEventListener('click', () => show(current - 1));
  $('next').addEventListener('click', () => show(current + 1));
  $('random').addEventListener('click', () => {
    let k;
    do { k = Math.floor(Math.random() * styles.length); } while (k === current);
    show(k);
  });

  $('pause').addEventListener('click', () => {
    const paused = document.body.classList.toggle('paused');
    $('pause').setAttribute('aria-pressed', String(paused));
    $('pause').setAttribute('aria-label', paused ? 'Harakatni davom ettirish' : "Harakatni to'xtatish");
    $('pause-icon').innerHTML = paused
      ? '<path d="M5 3l12 7-12 7z"/>'
      : '<path d="M5 3h4v14H5zM11 3h4v14h-4z"/>';
  });

  $('dl-phone').addEventListener('click', () => { const [w, h] = (K.dlSizes && K.dlSizes.phone) || [1080, 1920]; download(w, h); });
  $('dl-desktop').addEventListener('click', () => { const [w, h] = (K.dlSizes && K.dlSizes.desktop) || [1920, 1080]; download(w, h); });

  $('palette').addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    const c = b.dataset.color;
    try {
      await navigator.clipboard.writeText(c);
      toast(c + ' nusxalandi');
    } catch (_) {
      toast('Rang kodi: ' + c);
    }
  });

  $('cards').addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (!b) return;
    show(+b.dataset.index);
    $('top').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  $('filters').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    filter = b.dataset.filter;
    $('filters').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderCards();
  });

  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, textarea, select, dialog, .settings')) return;
    if (K.hotkeysOff && e.key !== 'Escape') return;
    if (e.key === 'ArrowRight') show(current + 1);
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'r' || e.key === 'R') $('random').click();
    else if (e.key === 'p' || e.key === 'P') $('pause').click();
    else if (e.key === 's' || e.key === 'S') $('sound').click();
    else if (e.key === 'a' || e.key === 'A') toggleAuto();
    else if (e.key === 'f' || e.key === 'F') toggleFav();
    else if (e.key === 'z' || e.key === 'Z') setZen(!document.body.classList.contains('zen'));
    else if (e.key === 'Escape' && document.body.classList.contains('zen')) setZen(false);
  });

  $('fav').addEventListener('click', toggleFav);
  $('auto').addEventListener('click', toggleAuto);
  $('zen').addEventListener('click', () => setZen(true));
  $('zen-exit').addEventListener('click', () => setZen(false));

  $('sound').addEventListener('click', () => {
    if (!K.Sound) return;
    const on = K.Sound.toggle();
    $('sound').setAttribute('aria-pressed', String(on));
    $('sound').setAttribute('aria-label', on ? "Tovush muhitini o'chirish" : 'Tovush muhitini yoqish');
    $('sound-icon').innerHTML = on
      ? '<path d="M3 7h3l5-4v14l-5-4H3z"/><path d="M14 6.5a5 5 0 0 1 0 7M16.5 4a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
      : '<path d="M3 7h3l5-4v14l-5-4H3z"/><path d="M14 7l5 6M19 7l-5 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    const m = styles[current];
    toast(on ? (m.sound && m.sound.length ? 'Tovush muhiti yoqildi' : "Bu uslub sokin — boshqa uslubda tovush bor") : "Tovush o'chirildi");
  });

  // Telefonda manzarani surib almashtirish (linzadan tashqarida).
  let touchX = null;
  $('scene').addEventListener('touchstart', e => {
    touchX = e.target.closest('#lens') ? null : e.touches[0].clientX;
  }, { passive: true });
  $('scene').addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  window.addEventListener('hashchange', () => {
    const k = indexFromHash();
    if (k >= 0 && k !== current) show(k, { updateHash: false });
  });

  // O'yingoh (playground.js) uchun tashqi amallar.
  K.actions = {
    random: () => $('random').click(),
    pause: () => $('pause').click(),
    sound: () => $('sound').click(),
    auto: toggleAuto,
    toast,
    show: (k, o) => show(k, o),
    current: () => current,
    download,
    setAutoMs: v => { autoMs = v; if (autoTimer) startAuto(); },
    clearFavs: () => { favs.clear(); try { localStorage.removeItem(FAVS); } catch (_) { /* yo'q */ } renderCards(); show(current, { animate: false }); },
    syncLens: () => K.syncLens && K.syncLens()
  };

  $('total').textContent = styles.length;
  current = initialIndex();
  renderCards();
  show(current, { updateHash: false, animate: false });
})(window.Kayfiyat);
