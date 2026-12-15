/*
 * Kayfiyat muzeyi — cheksiz katalog.
 * Manbalar:
 *   - Wikimedia Commons: erkin litsenziyali fotolar (vayb zallari), muallif va litsenziya ko'rsatiladi;
 *   - Cleveland Museum of Art Open Access: jamoat mulkidagi (CC0) klassik san'at.
 * Rasm yoki internet bo'lmasa, ramka ichiga antistress o'yinchoq (toys.js) osiladi.
 */
(function (K) {
  'use strict';

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const API = 'https://openaccess-api.clevelandart.org/api/artworks/';
  const COMMONS = 'https://commons.wikimedia.org/w/api.php';
  const FIELDS = 'id,title,creation_date,creators,technique,type,culture,url,images,department';
  const BATCH = 18;
  const TIMEOUT = 12000;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('kayfiyat:' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('kayfiyat:' + k, JSON.stringify(v)); } catch (_) { /* yo'q */ } }
  };

  /* ---------- Devor va chiroqlar ---------- */
  const WALLS = [
    ['antrasit', 'Antrasit', '#2a2b30', 'dark'], ['grafit', 'Grafit', '#3a3c42', 'dark'], ['tun', "Tungi ko'k", '#1d2a44', 'dark'],
    ['zumrad', 'Zumrad', '#1e4a3c', 'dark'], ['bordo', 'Bordo', '#5b2229', 'dark'], ['qum', 'Qum', '#c9b18f', 'light'], ['oq', 'Oq galereya', '#eceae4', 'light']
  ];
  function setWall(id) {
    const w = WALLS.find(x => x[0] === id) || WALLS[0];
    root.style.setProperty('--wall', w[2]);
    root.dataset.wallTone = w[3];
    document.querySelector('meta[name="theme-color"]').setAttribute('content', w[2]);
    $('walls').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === w[0])));
    store.set('wall2', w[0]);
  }
  $('walls').innerHTML = WALLS.map(([id, name, c]) => `<button type="button" data-w="${id}" style="--w:${c}" aria-label="${name} devor" title="${name}"></button>`).join('');
  $('walls').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setWall(b.dataset.w); });
  setWall(store.get('wall2', 'antrasit'));

  function setLights(off) {
    document.body.classList.toggle('lights-off', off);
    $('lights').setAttribute('aria-pressed', String(off));
    $('lights').querySelector('span').textContent = off ? 'Chiroqlarni yoqish' : "Chiroqlarni o'chirish";
    store.set('lights-off', off);
  }
  $('lights').addEventListener('click', () => { setLights(!document.body.classList.contains('lights-off')); if (K.Sound) K.Sound.fx('click'); });
  setLights(store.get('lights-off', false));

  /* ---------- Zallar ---------- */
  // Har bir zal bir nechta qidiruvdan iborat: c: — Wikimedia Commons, m: — Cleveland muzeyi.
  // QI = Commons'dagi "Quality images" (sifati tekshirilgan fotolar).
  const QI = ' incategory:Quality_images';
  // FP = Commons'ning eng yaxshi tanlangan suratlari (Featured pictures).
  const FP = ' incategory:Featured_pictures_on_Wikimedia_Commons';
  const HALLS = [
    { id: 'vayb', name: 'Siz uchun', group: 'Asosiy' },
    { id: 'saved', name: 'Saqlanganlar', group: 'Asosiy' },
    // Pinterest lentangizdagi didga qarab: brutalizm, zinapoyalar, Rim va Parij, kod va texnika, tashlandiq joylar, minimalizm.
    { id: 'brutal', name: 'Brutalizm', group: 'Didingiz', feeds: ['c:brutalism' + QI, 'c:Barbican Estate' + QI, 'c:Habitat 67', 'c:concrete staircase', 'c:concrete' + FP] },
    { id: 'zina', name: 'Zinapoyalar', group: 'Didingiz', feeds: ['c:spiral staircase' + FP, 'c:staircase' + QI, 'c:spiral staircase' + QI] },
    { id: 'rim', name: 'Rim va Parij', group: 'Didingiz', feeds: ['c:Rome' + FP, 'c:Pantheon Rome' + QI, 'c:Colosseum' + QI, 'c:Paris night' + QI, 'c:Paris street' + QI] },
    { id: 'kod', name: 'Kod va texnika', group: 'Didingiz', feeds: ['c:server room', 'c:printed circuit board macro', 'c:circuit board' + QI, 'c:old computers museum', 'c:CRT monitor'] },
    { id: 'tashlandiq', name: 'Tashlab ketilgan', group: 'Didingiz', feeds: ['c:abandoned' + FP, 'c:abandoned building' + QI, 'c:abandoned computer', 'c:abandoned snow'] },
    { id: 'minimal', name: 'Minimal', group: 'Didingiz', feeds: ['c:minimalist architecture' + QI, 'c:concrete wall shadow' + QI, 'c:white wall shadow'] },
    { id: 'sssr', name: 'SSSR uylari', group: 'Vayb', feeds: ['c:Khrushchyovka', 'c:Soviet bus stop', 'c:Soviet mosaic', 'c:brutalist architecture' + QI, 'c:Plattenbau' + QI, 'c:панельный дом', 'c:Soviet modernism architecture', 'c:Soviet apartment block'] },
    { id: 'atmo', name: 'Atmosferali joylar', group: 'Vayb', feeds: ['c:fog' + FP, 'c:mist forest' + FP, 'c:fog' + QI + ' forest', 'c:rain night street', 'c:misty mountains' + FP] },
    { id: 'manzara', name: 'Vaybli manzaralar', group: 'Vayb', feeds: ['c:night city' + FP, 'c:sunset' + FP, 'c:blue hour' + FP, 'c:skyline night' + QI, 'c:golden hour' + FP] },
    { id: 'neon', name: 'Neon tun', group: 'Vayb', feeds: ['c:neon' + FP, 'c:neon signs' + QI, 'c:Shinjuku night', 'c:Hong Kong neon', 'c:Dotonbori night'] },
    { id: 'y2k', name: 'Y2K', group: 'Vayb', feeds: ['c:iMac G3', 'c:Nokia 3310', 'c:Tamagotchi', 'c:Discman', 'c:Game Boy Color', 'c:PlayStation 1 console', 'c:flip phone', 'c:Motorola Razr'] },
    { id: '80s', name: '80-lar', group: 'Vayb', feeds: ['c:Sony Walkman', 'c:compact cassette', 'c:VHS cassette', 'c:arcade cabinet', 'c:boombox', 'c:Commodore 64', 'c:Casio digital watch'] },
    { id: 'liminal', name: 'Liminal joylar', group: 'Vayb', feeds: ['c:empty corridor', 'c:empty swimming pool', 'c:abandoned shopping mall', 'c:empty hallway', 'c:abandoned' + FP] },
    { id: 'metro', name: 'Metro', group: 'Vayb', feeds: ['c:Moscow Metro' + FP, 'c:Moscow Metro station' + QI, 'c:Tashkent metro station', 'c:Saint Petersburg Metro station', 'c:Kyiv Metro station'] },
    { id: 'toshkent', name: 'Toshkent', group: 'Vayb', feeds: ['c:Tashkent' + QI, 'c:Tashkent metro', 'c:Hotel Uzbekistan Tashkent', 'c:Chorsu Bazaar', 'c:Tashkent Soviet modernism'] },
    { id: 'mashina', name: 'Retro mashinalar', group: 'Vayb', feeds: ['c:VAZ-2106', 'c:Lada 2107', 'c:GAZ-24 Volga', 'c:Moskvitch 412', 'c:GAZ-21 Volga', 'c:classic car' + FP] },
    { id: 'qish', name: 'Qishki tun', group: 'Vayb', feeds: ['c:snow night' + FP, 'c:winter' + FP, 'c:snow street lamp', 'c:snowy forest' + QI] },
    { id: 'yaponiya', name: "Yaponiya ko'chalari", group: 'Vayb', feeds: ['c:Tokyo night' + FP, 'c:Kyoto' + FP, 'c:Tokyo alley night', 'c:Osaka street night', 'c:Japanese street' + QI] },
    { id: 'kutubxona', name: 'Kutubxonalar', group: 'Vayb', feeds: ['c:library' + FP, 'c:library interior' + QI, 'c:reading room' + FP] },
    { id: 'haykal', name: 'Haykallar', group: 'Vayb', feeds: ['c:statue' + FP, 'c:marble sculpture' + FP, 'c:marble statue' + QI, 'c:bust sculpture' + QI] },
    { id: 'osmon', name: 'Osmon va bulutlar', group: 'Vayb', feeds: ['c:clouds' + FP, 'c:cumulus' + QI, 'c:sky sunset clouds' + FP, 'c:storm' + FP] },
    { id: 'mushuk', name: 'Mushuklar', group: 'Vayb', feeds: ['c:cat' + FP, 'c:kitten' + QI, 'c:cat portrait' + QI] },
    { id: 'meva', name: 'Mevalar', group: 'Vayb', feeds: ['c:lemons' + QI, 'c:fruit' + FP, 'c:pomegranate' + QI, 'c:cherries' + QI] },
    { id: 'kozlar', name: "Ko'zlar", group: 'Vayb', feeds: ['c:human eye macro', 'c:eye' + FP, 'c:iris eye macro'] },
    { id: 'klassika', name: "Barcha asarlar", group: 'Klassika', feeds: ['m:'] },
    { id: 'k-manzara', name: 'Manzara', group: 'Klassika', feeds: ['m:landscape'] },
    { id: 'k-dengiz', name: 'Dengiz', group: 'Klassika', feeds: ['m:sea'] },
    { id: 'k-shahar', name: 'Shahar', group: 'Klassika', feeds: ['m:city'] },
    { id: 'k-tun', name: 'Tun', group: 'Klassika', feeds: ['m:night'] },
    { id: 'k-portret', name: 'Portret', group: 'Klassika', feeds: ['m:portrait'] },
    { id: 'k-yaponiya', name: 'Yapon grafikasi', group: 'Klassika', feeds: ['m:japan'] }
  ];
  // "Hammasi" — barcha vayb zallari aralash.
  // "Siz uchun" — hamma vayb zallari va klassik rasmlar aralash.
  HALLS[0].feeds = HALLS.filter(h => (h.group === 'Vayb' || h.group === 'Didingiz') && h.feeds).flatMap(h => h.feeds).concat(['m:', 'm:portrait', 'm:landscape', 'm:still life']);
  const hallById = id => HALLS.find(h => h.id === id);
  let lastGroup = '';
  $('chips').innerHTML = HALLS.map(h => {
    const sep = h.group !== lastGroup ? `<span class="chip-sep">${h.group}</span>` : '';
    lastGroup = h.group;
    return sep + `<button type="button" data-h="${h.id}" aria-pressed="false">${h.name}</button>`;
  }).join('');

  /* ---------- Holat ---------- */
  let gen = 0, hallId = 'vayb', search = '', feeds = [], fi = 0, loading = false, offline = false, ids = new Set(), works = [], toyCount = 0, mTotal = 0;
  let cols = [], colCount = 0;

  /* ---------- Ko'rinish: pin yoki muzey ---------- */
  const isPin = () => document.body.classList.contains('pin');
  function setView(pin) {
    document.body.classList.toggle('pin', pin);
    store.set('view', pin ? 'pin' : 'museum');
    $('view-btn').hidden = pin;
    colCount = 0;
    buildCols();
  }
  $('view-btn').addEventListener('click', () => { setView(true); if (K.Sound) K.Sound.fx('click'); });

  /* ---------- Saqlanganlar ---------- */
  const PIN_FIELDS = ['id', 'src', 'big', 'hq', 'w', 'h', 'title', 'artist', 'date', 'technique', 'painting', 'photo', 'url', 'source', 'license', 'rows'];
  const pins = () => store.get('pins', []);
  const isSaved = id => pins().some(x => x.id === id);
  function paintSave(b, on) {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Saqlanganlardan olib tashlash' : 'Saqlash');
    b.innerHTML = (on ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 14.2 3.8 10l-1.4 1.4L8 17 18 7l-1.4-1.4z"/></svg><span>Saqlandi</span>' : '<span>Saqlash</span>');
  }
  function toggleSave(w) {
    let list = pins();
    const on = !list.some(x => x.id === w.id);
    if (on) list.unshift(Object.fromEntries(PIN_FIELDS.map(k => [k, w[k]])));
    else list = list.filter(x => x.id !== w.id);
    store.set('pins', list.slice(0, 400));
    if (K.Sound) K.Sound.fx(on ? 'pop' : 'click');
    document.querySelectorAll('.pin-save').forEach(b => { const x = works[+b.dataset.n]; if (x && x.id === w.id) paintSave(b, on); });
    return on;
  }

  /* ---------- Chap menyu ---------- */
  function markRail() {
    document.querySelectorAll('.rail [data-go]').forEach(b => {
      const g = b.dataset.go;
      b.setAttribute('aria-current', String(!search && g === hallId || (g === 'search' && !!search)));
    });
  }
  document.querySelector('.rail').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const g = b.dataset.go;
    if (g === 'view') { setView(false); return; }
    if (g === 'search') { window.scrollTo({ top: 0, behavior: 'smooth' }); $('q').focus(); return; }
    $('q').value = '';
    reset(g);
  });

  /* ---------- Masonry ustunlar ---------- */
  function wantedCols() {
    const w = innerWidth;
    if (isPin()) {
      const free = w - (w > 700 ? 72 : 0) - 32;
      return Math.max(2, Math.floor((free + 16) / (204 + 16)));
    }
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

  function shell(seed, painting, photo) {
    const list = painting ? FRAMES_PAINT : photo ? FRAMES_PHOTO : FRAMES_PAPER, kind = list[seed % list.length];
    const fig = document.createElement('figure');
    fig.className = 'exhibit f-' + kind + (painting ? ' no-mat' : '');
    fig.dataset.order = order++;
    const hanger = kind === 'gilt' || kind === 'walnut' ? '<span class="lamp" aria-hidden="true"></span>' : '<span class="wire" aria-hidden="true"></span>';
    fig.innerHTML = hanger + '<div class="frame"><span class="mould"><span class="mat"><span class="canvas"></span></span></span></div><figcaption class="plaque"></figcaption>';
    return fig;
  }

  const FRAMES_PHOTO = ['black', 'white', 'silver', 'black', 'oak', 'walnut'];
  const clip = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const strip = html => { const d = document.createElement('div'); d.innerHTML = String(html || ''); return d.textContent || ''; };

  // Cleveland muzeyi yozuvi -> umumiy asar.
  function fromMuseum(a) {
    const img = a.images.web, c = (a.creators || [])[0];
    return {
      id: 'm' + a.id, src: img.url, hq: a.images.print && a.images.print.url, w: +img.width || 4, h: +img.height || 5,
      title: a.title || 'Nomsiz asar', date: a.creation_date || '', technique: a.technique || a.type || '',
      artist: c ? String(c.description || '').replace(/\s*\(.*$/, '') || "Noma'lum muallif" : (a.culture || [])[0] || "Noma'lum muallif",
      painting: /painting/i.test(a.type || ''), url: a.url, source: 'Cleveland Museum of Art', license: 'CC0 — jamoat mulki',
      rows: [['Turi', a.type], ['Madaniyat', (a.culture || [])[0]], ["Bo'lim", a.department]]
    };
  }
  // Commons fayli -> umumiy asar (muallif va litsenziya majburiy ko'rsatiladi).
  const BAD = /\b(map|karte|diagram|plan|scheme|schema|logo|flag|coat of arms|chart|graph|drawing|sketch|stamp|banknote|coin|poster|screenshot|svg|text|document)\b|схема|карта/i;
  // Estetik bo'lmagan rasmiy binolar va hujjatli suratlar.
  const DULL = /\b(institute|academy|ministry|administration|headquarters|university|school|hospital|clinic|office|bank|court|police|factory|plant|warehouse|parking lot|gas station|construction|demolition|renovation|repair|damage|accident|protest|election|conference|meeting|signage|address|plaque)\b|академи|институт|министерств|управлени|школ|больниц|университет|завод|ремонт|адрес|ул\.|улица .* \d/i;
  // Bitta seriyadagi deyarli bir xil suratlarning faqat bittasi chiqadi.
  const seriesKey = t => t.toLowerCase().replace(/[^a-zа-яё\u00c0-\u024f]+/gi, ' ').replace(/\b(jpg|jpeg|img|dsc|file)\b/g, '').trim().split(' ').slice(0, 4).join(' ');
  function fromCommons(pg) {
    const ii = pg.imageinfo && pg.imageinfo[0];
    if (!ii || !ii.thumburl || !/jpe?g|webp|tiff/i.test(ii.mime || '')) return null;
    if (ii.width < 900 || ii.height < 560) return null;
    const r = ii.width / ii.height;
    if (r > 2.3 || r < 0.5 || BAD.test(pg.title) || DULL.test(pg.title)) return null;
    const m = ii.extmetadata || {}, v = k => (m[k] && m[k].value) || '';
    const title = pg.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' ')
      .replace(/^\d{4}-\d{2}-\d{2}\s*|\(\d{6,}\)|\s\d{7,}\b|\(cropped\)|\b(IMG|DSC|DSCF|P)[_ -]?\d+\b|\s\d{1,4}$/gi, '').replace(/\s*[-–,]\s*$/, '');
    const year = (strip(v('DateTimeOriginal')).match(/\b(1[89]\d\d|20\d\d)\b/) || [])[0] || '';
    return {
      id: 'c' + pg.pageid, src: ii.thumburl, big: ii.thumburl.replace(/\/\d+px-/, '/1280px-'), hq: ii.thumburl.replace(/\/\d+px-/, '/2000px-'), w: ii.thumbwidth || ii.width, h: ii.thumbheight || ii.height,
      title: clip(title, 70) || 'Nomsiz surat', artist: clip(strip(v('Artist')), 48) || 'Commons muallifi', date: year,
      technique: v('LicenseShortName') || 'Erkin litsenziya', painting: false, photo: true,
      url: ii.descriptionurl, source: 'Wikimedia Commons', license: v('LicenseShortName') || 'Erkin litsenziya', rows: []
    };
  }

  function makeWork(w) {
    w.n = works.length;
    works.push(w);
    const fig = shell(hash(w.id), w.painting, w.photo);
    const frame = fig.querySelector('.frame'), canvas = fig.querySelector('.canvas');
    canvas.style.aspectRatio = w.w + ' / ' + w.h;
    canvas.classList.add('loading');
    if (w.painting) canvas.classList.add('weave');
    frame.classList.add('clickable');
    frame.tabIndex = 0;
    frame.setAttribute('role', 'button');
    frame.setAttribute('aria-label', `${w.title} — ${w.artist}. Kattalashtirish`);
    frame.dataset.n = w.n;
    fig.querySelector('.plaque').innerHTML = `<b>${esc(w.title)}</b><span>${esc(w.artist)}${w.date ? ', ' + esc(w.date) : ''}</span><small>${esc(w.technique)}</small>`;
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'pin-save';
    save.dataset.n = w.n;
    paintSave(save, isSaved(w.id));
    fig.appendChild(save);
    if (w.url) {
      const open = document.createElement('a');
      open.className = 'pin-open';
      open.href = w.url;
      open.target = '_blank';
      open.rel = 'noopener';
      open.setAttribute('aria-label', 'Manba sahifasini ochish');
      open.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11 3h6v6h-2V6.4l-6.3 6.3-1.4-1.4L13.6 5H11zM4 5h5v2H6v7h7v-3h2v5H4z"/></svg>';
      fig.appendChild(open);
    }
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
  async function getJSON(url) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const mParams = (q, extra) => new URLSearchParams(Object.assign({ cc0: '1', has_image: '1', fields: FIELDS }, q ? { q } : {}, extra));

  // Bitta qidiruvdan keyingi sahifani olib keladi.
  async function pull(f) {
    if (f.src === 'm') {
      if (f.off === null) {
        // Bosh zalda katalogning tasodifiy joyidan boshlanadi.
        const head = await getJSON(API + '?' + mParams(f.q, { limit: '1' }));
        f.total = head.info.total;
        f.off = f.q ? 0 : Math.floor(Math.random() * Math.max(1, f.total - 400));
      }
      const j = await getJSON(API + '?' + mParams(f.q, { limit: String(BATCH), skip: String(f.off) }));
      f.total = j.info.total;
      f.off += BATCH;
      if (f.off >= f.total) f.done = true;
      return (j.data || []).filter(a => a.images && a.images.web).map(fromMuseum);
    }
    const j = await getJSON(COMMONS + '?' + new URLSearchParams({
      action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: 'filetype:bitmap ' + f.q, gsrnamespace: '6',
      gsrlimit: '24', gsroffset: String(f.off || 0), prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '600',
      iiextmetadatafilter: 'Artist|LicenseShortName|DateTimeOriginal'
    }));
    if (j.continue && j.continue.gsroffset) f.off = j.continue.gsroffset; else f.done = true;
    const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index);
    return pages.map(fromCommons).filter(Boolean);
  }

  function makeFeeds(list) {
    const fs = list.map(x => ({ src: x[0], q: x.slice(2), off: x[0] === 'm' ? null : 0, done: false, total: 0, buf: [] }));
    // Aralash zallarda tartib har safar boshqacha bo'ladi.
    for (let i = fs.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [fs[i], fs[k]] = [fs[k], fs[i]]; }
    return fs;
  }

  async function loadMore() {
    if (loading) return;
    loading = true;
    // Zal almashsa, eski so'rov natijalari yangi zalga osilmasligi uchun.
    const my = gen;
    $('loader').hidden = false;
    try {
      if (offline || !navigator.onLine) throw new Error('offline');
      let got = 0, tries = 0;
      // Har qidiruvdan bir martada bir nechta surat olinadi, shunda mavzular aralashib turadi.
      const take = feeds.length > 1 ? (feeds.length > 10 ? 2 : 5) : BATCH;
      const want = isPin() ? Math.max(14, colCount * 4) : 14;
      while (got < want && tries < 8) {
        const open = feeds.filter(f => !f.done || f.buf.length);
        if (!open.length) break;
        const f = open[fi++ % open.length];
        if (!f.buf.length) {
          tries++;
          f.buf = await pull(f);
          if (my !== gen) return;
          if (f.src === 'm') mTotal = f.total;
        }
        f.buf.splice(0, take).forEach(w => {
          const key = w.photo ? 's:' + seriesKey(w.title) : '';
          if (ids.has(w.id) || (key && ids.has(key))) return;
          ids.add(w.id);
          if (key) ids.add(key);
          place(makeWork(w));
          got++;
        });
      }
      // Zal tugasa: shu guruhdagi keyingi zal davom etadi.
      if (hallId !== 'saved' && !feeds.some(f => !f.done || f.buf.length)) {
        const h = hallById(hallId);
        const same = HALLS.filter(x => h && x.group === h.group && x.feeds && x.id !== 'saved');
        const next = same[(same.indexOf(h) + 1) % same.length] || HALLS[0];
        hallId = next.id;
        feeds = makeFeeds(next.feeds);
        $('hall-title').textContent = next.name + ' (davomi)';
        markChip();
      }
      setOffline(false);
    } catch (err) {
      if (my !== gen) return;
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
    const h = hallById(hallId);
    $('stat').textContent = `${num(works.length)} ta asar osildi` + (toyCount ? ` · ${toyCount} ta o'yinchoq` : '') +
      (h && h.group === 'Klassika' && mTotal ? ` · katalogda ${num(mTotal)} ta` : '');
  }

  /* ---------- Zal almashtirish va qidiruv ---------- */
  function markChip() {
    $('chips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!search && b.dataset.h === hallId)));
    const on = $('chips').querySelector('[aria-pressed="true"]');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  // Zalni yoki qidiruvni boshidan ochadi.
  function reset(h, q) {
    search = (q || '').trim();
    const hall = hallById(h) || HALLS[0];
    hallId = search ? '' : hall.id;
    feeds = makeFeeds(search ? ['c:' + search, 'm:' + search] : hall.feeds || []);
    gen++;
    loading = false;
    fi = 0; mTotal = 0; ids = new Set(); works = []; toyCount = 0; order = 0;
    colCount = 0;
    $('hall').innerHTML = '';
    buildCols();
    $('hall-title').textContent = search ? `«${search}» bo'yicha` : (hall.group === 'Klassika' ? 'Klassika: ' + hall.name : hall.name);
    markRail();
    if (hall.id === 'saved' && !search) {
      history.replaceState(null, '', '#h=saved');
      setOffline(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
      const list = pins();
      list.forEach(w => { ids.add(w.id); place(makeWork(Object.assign({}, w))); });
      $('stat').textContent = list.length ? `${list.length} ta saqlangan surat` : "Hali hech narsa saqlanmagan. Kartaga sichqonchani olib boring va «Saqlash»ni bosing.";
      return;
    }
    markChip();
    history.replaceState(null, '', search ? '#q=' + encodeURIComponent(search) : '#h=' + hall.id);
    setOffline(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    loadMore();
  }
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $('q').value = '';
    reset(b.dataset.h);
  });
  let qt = 0;
  const doSearch = v => v.trim() ? reset('', v) : reset(hallId || 'vayb');
  $('q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => doSearch(e.target.value), 700); });
  $('q').addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(qt); doSearch(e.target.value); } });

  /* ---------- Katta ko'rinish ---------- */
  const lb = $('lb');
  let cur = -1;
  function openLb(n) {
    if (!works.length) return;
    cur = (n + works.length) % works.length;
    const w = works[cur], fig = shell(hash(w.id), w.painting, w.photo);
    fig.querySelector('.plaque').remove();
    const canvas = fig.querySelector('.canvas');
    if (w.painting) canvas.classList.add('weave');
    const img = new Image();
    img.alt = `${w.title} — ${w.artist}`;
    img.src = w.src;
    img.onload = () => {
      img.classList.add('ready');
      // Avval kichik nusxa ko'rinadi, keyin kattasi jimgina almashadi.
      if (w.big && !img.dataset.big) { img.dataset.big = '1'; const b = new Image(); b.onload = () => { if (img.isConnected) img.src = w.big; }; b.src = w.big; }
    };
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

    const hall = hallById(hallId);
    $('lb-kick').textContent = `${hall ? hall.name : 'Qidiruv'} · №${cur + 1}`;
    $('lb-title').textContent = w.title;
    const rows = [['Muallif', w.artist], ['Sana', w.date], ...(w.photo ? [] : [['Texnika', w.technique]]), ...w.rows, ['Litsenziya', w.license], ['Manba', w.source]];
    $('lb-meta').innerHTML = rows.filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    $('lb-source').href = w.url || 'https://commons.wikimedia.org/';
    $('lb-source').textContent = w.photo ? 'Commons sahifasi' : 'Muzey sahifasi';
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
    const sb = e.target.closest('.pin-save');
    if (sb) { const w = works[+sb.dataset.n]; if (w) toggleSave(w); return; }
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
  const hq = decodeURIComponent((location.hash.match(/q=([^&]*)/) || [])[1] || '');
  $('view-btn').hidden = isPin();
  const hh = (location.hash.match(/h=([\w-]+)/) || [])[1] || 'vayb';
  if (hq) $('q').value = hq;
  reset(hh, hq);
})(window.Kayfiyat = window.Kayfiyat || {});
