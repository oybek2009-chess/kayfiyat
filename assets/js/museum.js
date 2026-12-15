/*
 * Kayfiyat muzeyi — cheksiz katalog.
 * Manba: Cleveland Museum of Art Open Access API (faqat CC0, jamoat mulki).
 * Rasm yoki internet bo'lmasa, ramka ichiga antistress o'yinchoq (toys.js) osiladi.
 */
(function (K) {
  'use strict';

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const API = 'https://openaccess-api.clevelandart.org/api/artworks/';
  const FIELDS = 'id,title,creation_date,creators,technique,type,culture,url,images,department';
  const BATCH = 18;
  const TIMEOUT = 12000;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('kayfiyat:' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('kayfiyat:' + k, JSON.stringify(v)); } catch (_) { /* yo'q */ } }
  };

  /* ---------- Devor va chiroqlar ---------- */
  const WALLS = [
    ['bordo', 'Bordo', '#5b2229', 'dark'], ['zumrad', 'Zumrad', '#1e4a3c', 'dark'], ['tun', "Tungi ko'k", '#1d2a44', 'dark'],
    ['antrasit', 'Antrasit', '#26272b', 'dark'], ['qum', 'Qum', '#c9b18f', 'light'], ['oq', 'Oq galereya', '#eceae4', 'light']
  ];
  function setWall(id) {
    const w = WALLS.find(x => x[0] === id) || WALLS[0];
    root.style.setProperty('--wall', w[2]);
    root.dataset.wallTone = w[3];
    document.querySelector('meta[name="theme-color"]').setAttribute('content', w[2]);
    $('walls').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === w[0])));
    store.set('wall', w[0]);
  }
  $('walls').innerHTML = WALLS.map(([id, name, c]) => `<button type="button" data-w="${id}" style="--w:${c}" aria-label="${name} devor" title="${name}"></button>`).join('');
  $('walls').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setWall(b.dataset.w); });
  setWall(store.get('wall', 'bordo'));

  function setLights(off) {
    document.body.classList.toggle('lights-off', off);
    $('lights').setAttribute('aria-pressed', String(off));
    $('lights').querySelector('span').textContent = off ? 'Chiroqlarni yoqish' : "Chiroqlarni o'chirish";
    store.set('lights-off', off);
  }
  $('lights').addEventListener('click', () => { setLights(!document.body.classList.contains('lights-off')); if (K.Sound) K.Sound.fx('click'); });
  setLights(store.get('lights-off', false));

  /* ---------- Zallar (bo'limlar) ---------- */
  const HALLS = [
    ['', 'Barcha zallar'], ['landscape', 'Manzara'], ['sea', 'Dengiz'], ['flowers', 'Gullar'], ['portrait', 'Portret'],
    ['animal', 'Hayvonlar'], ['bird', 'Qushlar'], ['city', 'Shahar'], ['night', 'Tun'], ['mountain', "Tog'lar"],
    ['river', 'Daryo'], ['japan', 'Yaponiya'], ['myth', 'Afsonalar'], ['still life', 'Natyurmort'], ['garden', "Bog'"]
  ];
  $('chips').innerHTML = HALLS.map(([q, n]) => `<button type="button" data-q="${q}" aria-pressed="false">${n}</button>`).join('');

  /* ---------- Holat ---------- */
  let gen = 0, query = '', skip = 0, total = null, loading = false, offline = false, ids = new Set(), works = [], toyCount = 0, failStreak = 0;
  let cols = [], colCount = 0;

  /* ---------- Masonry ustunlar ---------- */
  function wantedCols() {
    const w = innerWidth;
    return w >= 1250 ? 4 : w >= 880 ? 3 : w >= 540 ? 2 : 1;
  }
  function buildCols() {
    const n = wantedCols();
    if (n === colCount) return;
    const items = [...$('hall').querySelectorAll('.exhibit')].sort((a, b) => a.dataset.order - b.dataset.order);
    $('hall').innerHTML = '';
    cols = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'hall-col'; $('hall').appendChild(c); return c; });
    colCount = n;
    items.forEach(place);
  }
  // Har bir yangi eksponat eng qisqa ustunga osiladi (Pinterest kabi).
  function place(el) {
    let best = cols[0];
    cols.forEach(c => { if (c.offsetHeight < best.offsetHeight) best = c; });
    best.appendChild(el);
  }
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(buildCols, 150); });

  /* ---------- Eksponat yasash ---------- */
  const FRAMES_PAINT = ['gilt', 'walnut', 'gilt', 'oak', 'black'];
  const FRAMES_PAPER = ['white', 'black', 'silver', 'oak', 'walnut'];
  let order = 0;
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function shell(seed, painting) {
    const list = painting ? FRAMES_PAINT : FRAMES_PAPER, kind = list[seed % list.length];
    const fig = document.createElement('figure');
    fig.className = 'exhibit f-' + kind + (painting ? ' no-mat' : '');
    fig.dataset.order = order++;
    const hanger = kind === 'gilt' || kind === 'walnut' ? '<span class="lamp" aria-hidden="true"></span>' : '<span class="wire" aria-hidden="true"></span>';
    fig.innerHTML = hanger + '<div class="frame"><span class="mould"><span class="mat"><span class="canvas"></span></span></span></div><figcaption class="plaque"></figcaption>';
    return fig;
  }

  function artistOf(a) {
    const c = (a.creators || [])[0];
    if (!c) return (a.culture || [])[0] || "Noma'lum muallif";
    return String(c.description || '').replace(/\s*\(.*$/, '') || "Noma'lum muallif";
  }

  function makeWork(a) {
    const img = a.images && a.images.web;
    const painting = /painting/i.test(a.type || '');
    const w = {
      id: a.id, title: a.title || 'Nomsiz asar', artist: artistOf(a), date: a.creation_date || '', technique: a.technique || '',
      type: a.type || '', culture: (a.culture || [])[0] || '', dept: a.department || '', url: a.url,
      src: img.url, hq: a.images.print && a.images.print.url, w: +img.width || 4, h: +img.height || 5, painting, n: works.length
    };
    works.push(w);
    const fig = shell(hash(a.id), painting);
    const frame = fig.querySelector('.frame'), canvas = fig.querySelector('.canvas');
    canvas.style.aspectRatio = w.w + ' / ' + w.h;
    canvas.classList.add('loading');
    if (painting) canvas.classList.add('weave');
    frame.classList.add('clickable');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'button');
    frame.setAttribute('aria-label', `${w.title} — ${w.artist}. Kattalashtirish`);
    frame.dataset.n = w.n;
    fig.querySelector('.plaque').innerHTML = `<b>${esc(w.title)}</b><span>${esc(w.artist)}${w.date ? ', ' + esc(w.date) : ''}</span><small>${esc(w.technique || w.type)}</small>`;
    imgObs.observe(fig);
    fig._work = w;
    return fig;
  }

  // O'yinchoq bilan ramka (internet yo'q bo'lganda).
  function makeToy(note) {
    toyCount++;
    const fig = shell(hash('toy' + toyCount + Date.now()), false);
    toyify(fig, note || "404 · internet yo'q");
    return fig;
  }
  function toyify(fig, note) {
    const canvas = fig.querySelector('.canvas'), frame = fig.querySelector('.frame');
    canvas.innerHTML = '';
    canvas.className = 'canvas toyed';
    canvas.style.aspectRatio = '1 / 1';
    canvas.appendChild(K.Toy.create(hash(fig.dataset.order + ':' + toyCount)));
    frame.classList.remove('clickable');
    frame.removeAttribute('role');
    frame.removeAttribute('tabindex');
    frame.removeAttribute('aria-label');
    const p = fig.querySelector('.plaque');
    p.classList.add('err');
    p.innerHTML = `<b>Antistress vosita №${fig.dataset.order * 1 + 1}</b><span>Muzey ustaxonasi, ${new Date().getFullYear()}</span><small>${esc(note)} · plastik, prujina, tugmalar</small>`;
  }

  // Rasmlarni faqat ko'rinishga yaqinlashganda yuklash; javob bo'lmasa — o'yinchoq.
  const imgObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      imgObs.unobserve(e.target);
      const fig = e.target, w = fig._work, canvas = fig.querySelector('.canvas');
      const img = new Image();
      img.alt = `${w.title} — ${w.artist}`;
      img.decoding = 'async';
      let done = false;
      const fail = () => { if (done) return; done = true; toyify(fig, '404 · rasm yuklanmadi'); };
      const timer = setTimeout(fail, 20000);
      img.onload = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        canvas.appendChild(img);
        setTimeout(() => { img.classList.add('ready'); canvas.classList.remove('loading'); }, 30);
      };
      img.onerror = () => { clearTimeout(timer); fail(); };
      img.src = w.src;
    });
  }, { rootMargin: '900px 0px' });

  /* ---------- Katalogdan olish ---------- */
  async function api(params) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      const r = await fetch(API + '?' + new URLSearchParams(params), { signal: ctl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  function baseParams(extra) {
    const p = { cc0: '1', has_image: '1', fields: FIELDS };
    if (query) p.q = query;
    return Object.assign(p, extra);
  }

  async function loadMore() {
    if (loading) return;
    loading = true;
    // Zal almashsa, eski so'rov natijalari yangi zalga osilmasligi uchun.
    const my = gen;
    $('loader').hidden = false;
    try {
      if (offline || !navigator.onLine) throw new Error('offline');
      // "Barcha zallar"da har safar katalogning tasodifiy joyidan boshlanadi.
      if (total === null && !query) {
        const head = await api(baseParams({ limit: '1', skip: '0' }));
        if (my !== gen) return;
        total = head.info.total;
        skip = Math.floor(Math.random() * Math.max(1, total - 400));
      }
      const j = await api(baseParams({ limit: String(BATCH), skip: String(skip) }));
      if (my !== gen) return;
      total = j.info.total;
      skip += BATCH;
      failStreak = 0;
      const fresh = (j.data || []).filter(a => a.images && a.images.web && !ids.has(a.id));
      fresh.forEach(a => { ids.add(a.id); place(makeWork(a)); });
      // Zal tugasa: "Barcha zallar" boshiga qaytadi, boshqalari keyingi zalga o'tadi.
      if (skip >= total) {
        if (!query) skip = 0;
        else {
          const i = HALLS.findIndex(h => h[0] === query), next = HALLS[(i + 1) % HALLS.length] || HALLS[1];
          if (i >= 0) { query = next[0]; skip = 0; total = null; $('hall-title').textContent = next[1] + ' (davomi)'; markChip(); }
          else { query = ''; skip = 0; total = null; }
        }
      }
      setOffline(false);
    } catch (err) {
      if (my !== gen) return;
      failStreak++;
      setOffline(true);
      for (let i = 0; i < 8; i++) place(makeToy());
    } finally {
      if (my === gen) {
        loading = false;
        updateStat();
        setTimeout(checkMore, 60);
      }
    }
  }

  function checkMore() {
    if ($('sentinel').getBoundingClientRect().top < innerHeight + 1500) loadMore();
  }
  new IntersectionObserver(es => { if (es[0].isIntersecting) loadMore(); }, { rootMargin: '1500px 0px' }).observe($('sentinel'));

  function setOffline(on) {
    offline = on;
    $('offline').hidden = !on;
  }
  $('retry').addEventListener('click', () => { setOffline(false); loadMore(); });
  addEventListener('online', () => { if (offline) { setOffline(false); loadMore(); } });

  const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  function updateStat() {
    $('stat').textContent = `${num(works.length)} ta asar osildi` + (toyCount ? ` · ${toyCount} ta o'yinchoq` : '') +
      (total ? ` · katalogda ${num(total)} ta` : '');
  }

  /* ---------- Zal almashtirish va qidiruv ---------- */
  function markChip() {
    $('chips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.q === query)));
  }
  function reset(q, title) {
    query = q.trim();
    gen++;
    loading = false;
    skip = 0; total = null; ids = new Set(); works = []; toyCount = 0; order = 0;
    colCount = 0;
    $('hall').innerHTML = '';
    buildCols();
    const hall = HALLS.find(h => h[0] === query);
    $('hall-title').textContent = title || (hall ? hall[1] : `«${query}» bo'yicha`);
    markChip();
    history.replaceState(null, '', query ? '#q=' + encodeURIComponent(query) : location.pathname + location.search);
    setOffline(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    loadMore();
  }
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $('q').value = '';
    reset(b.dataset.q);
  });
  let qt = 0;
  $('q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => reset(e.target.value), 700); });
  $('q').addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(qt); reset(e.target.value); } });

  /* ---------- Katta ko'rinish ---------- */
  const lb = $('lb');
  let cur = -1;
  function openLb(n) {
    if (!works.length) return;
    cur = (n + works.length) % works.length;
    const w = works[cur], fig = shell(hash(w.id), w.painting);
    fig.querySelector('.plaque').remove();
    const canvas = fig.querySelector('.canvas');
    if (w.painting) canvas.classList.add('weave');
    const img = new Image();
    img.alt = `${w.title} — ${w.artist}`;
    img.src = w.src;
    img.onload = () => img.classList.add('ready');
    img.onerror = () => toyify(fig, '404 · rasm yuklanmadi');
    canvas.appendChild(img);
    $('lb-frame').replaceChildren(fig);
    sizeLb();
    // Kattalashtirish: bosilsa 2.4×, sichqoncha bilan suriladi.
    img.addEventListener('click', () => canvas.classList.toggle('zoomed'));
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
    });

    const hall = HALLS.find(h => h[0] === query);
    $('lb-kick').textContent = `${hall ? hall[1] : 'Qidiruv'} · №${cur + 1}`;
    $('lb-title').textContent = w.title;
    const rows = [['Muallif', w.artist], ['Sana', w.date], ['Texnika', w.technique], ['Turi', w.type], ['Madaniyat', w.culture], ["Bo'lim", w.dept], ['Litsenziya', 'CC0 — jamoat mulki'], ['Manba', 'Cleveland Museum of Art']];
    $('lb-meta').innerHTML = rows.filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    $('lb-source').href = w.url || 'https://www.clevelandart.org/art';
    $('lb-hq').hidden = !w.hq;
    $('lb-hq').textContent = 'Yuqori sifat';
    $('lb-hq').disabled = false;
    if (!lb.open) lb.showModal();
  }
  function sizeLb() {
    if (cur < 0) return;
    const w = works[cur], canvas = $('lb-frame').querySelector('.canvas');
    if (!canvas) return;
    const narrow = innerWidth <= 820, stage = $('lb-stage');
    const maxW = (narrow ? innerWidth : stage.clientWidth || innerWidth * 0.66) - (narrow ? 90 : 200);
    const maxH = narrow ? innerHeight * 0.55 : innerHeight - 240;
    const s = Math.min(maxW / w.w, maxH / w.h);
    canvas.style.width = Math.round(w.w * s) + 'px';
    canvas.style.height = Math.round(w.h * s) + 'px';
  }
  addEventListener('resize', sizeLb);
  $('hall').addEventListener('click', e => {
    const f = e.target.closest('.frame.clickable');
    if (f) openLb(+f.dataset.n);
  });
  $('hall').addEventListener('keydown', e => {
    const f = e.target.closest('.frame.clickable');
    if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLb(+f.dataset.n); }
  });
  $('lb-prev').addEventListener('click', () => openLb(cur - 1));
  $('lb-next').addEventListener('click', () => openLb(cur + 1));
  $('lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') openLb(cur + 1);
    else if (e.key === 'ArrowLeft') openLb(cur - 1);
  });
  lb.addEventListener('close', () => { $('lb-frame').innerHTML = ''; cur = -1; });
  $('lb-hq').addEventListener('click', () => {
    const w = works[cur], img = $('lb-frame').querySelector('img');
    if (!w || !w.hq || !img) return;
    const b = $('lb-hq');
    b.textContent = 'Yuklanmoqda…';
    b.disabled = true;
    const big = new Image();
    big.onload = () => { img.src = w.hq; b.textContent = 'Yuqori sifatda'; };
    big.onerror = () => { b.textContent = "Yuqori sifat yo'q"; };
    big.src = w.hq;
  });

  /* ---------- Boshlash ---------- */
  $('year').textContent = new Date().getFullYear();
  buildCols();
  const fromHash = decodeURIComponent((location.hash.match(/q=([^&]*)/) || [])[1] || '');
  if (fromHash) $('q').value = HALLS.some(h => h[0] === fromHash) ? '' : fromHash;
  reset(fromHash);
})(window.Kayfiyat = window.Kayfiyat || {});
