/*
 * Kayfiyat — sozlamalar paneli.
 * Har bir sozlama bitta ro'yxatda tasvirlanadi (SCHEMA): panel shundan avtomatik
 * quriladi, qiymatlar localStorage'da saqlanadi va darhol sahifaga qo'llanadi.
 */
(function (K) {
  'use strict';

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const KEY = 'kayfiyat:settings';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SECTIONS = [
    ['look', "Ko'rinish"], ['glass', 'Shisha'], ['text', 'Matn'], ['motion', 'Harakat'],
    ['scene', 'Manzara'], ['sound', 'Tovush'], ['auto', 'Avto'], ['art', 'Galereya'],
    ['lock', 'Qulf ekrani'], ['export', 'Yuklab olish'], ['a11y', 'Qulaylik'], ['data', "Ma'lumotlar"]
  ];

  const ACCENTS = ['#e0507f', '#ff7a45', '#f5b700', '#3fb27f', '#14b8a6', '#2f80ed', '#6c5ce7', '#b14fd8', '#111111', '#ffffff'];
  const FONTS_HEAD = [['style', 'Uslubniki'], ["'Inter', sans-serif", 'Inter'], ["'Playfair Display', serif", 'Playfair'], ["'Fraunces', serif", 'Fraunces'],
    ["'Pacifico', cursive", 'Pacifico'], ["'Caveat', cursive", 'Caveat'], ["'Syne', sans-serif", 'Syne'], ["'Orbitron', sans-serif", 'Orbitron'], ["'VT323', monospace", 'VT323']];
  const FONTS_BODY = [['style', 'Uslubniki'], ["'Inter', system-ui, sans-serif", 'Inter'], ["'Quicksand', sans-serif", 'Quicksand'], ["'Lora', serif", 'Lora'],
    ["'Josefin Sans', sans-serif", 'Josefin'], ["'Comfortaa', sans-serif", 'Comfortaa'], ["'VT323', monospace", 'VT323']];
  const FILTERS = { none: '', sepia: 'sepia(.55) saturate(1.1)', mono: 'grayscale(1) contrast(1.08)', vivid: 'saturate(1.6) contrast(1.05)',
    dream: 'brightness(1.08) saturate(1.25) blur(.6px)', cool: 'hue-rotate(-18deg) saturate(1.1) brightness(1.02)', warm: 'sepia(.25) saturate(1.3) hue-rotate(-8deg)', night: 'brightness(.72) contrast(1.1) saturate(.9)' };

  // [kalit, bo'lim, tur, nom, izoh, standart qiymat, qo'shimcha]
  const SCHEMA = [
    ['tone', 'look', 'select', 'Shisha ohangi', "Shisha qatlamlarining yorug' yoki to'q ko'rinishi", 'auto', { options: [['auto', 'Uslubga mos'], ['light', "Yorug'"], ['dark', "To'q"]] }],
    ['accent', 'look', 'swatch', "Urg'u rangi", 'Tugmalar, kalitlar va belgilar rangi', '', { options: ACCENTS }],
    ['scale', 'look', 'range', "Interfeys o'lchami", 'Panel, tugmalar va matnlar kattaligi', 100, { min: 85, max: 120, step: 5, unit: '%' }],
    ['radius', 'look', 'select', 'Burchaklar', 'Panel va manzara burchaklari', 'style', { options: [['style', 'Uslubniki'], ['sharp', "O'tkir"], ['soft', 'Yumshoq'], ['round', 'Yumaloq']] }],
    ['bgShow', 'look', 'toggle', 'Orqa fon manzarasi', "Sahifa ortidagi xira manzara", true],
    ['bgBlur', 'look', 'range', 'Orqa fon xiraligi', 'Qanchalik xira bo\'lsa, shunchalik yumshoq', 70, { min: 0, max: 140, step: 5, unit: 'px' }],
    ['bgDim', 'look', 'range', 'Orqa fon pardasi', 'Fon ustidagi uslub rangidagi parda', 50, { min: 0, max: 90, step: 5, unit: '%' }],
    ['nav', 'look', 'toggle', "Sarlavhadagi bo'lim havolalari", "O'yingoh, Uslublar, Galereya, Aloqa", true],
    ['cursorGlow', 'look', 'toggle', 'Kursor nuri', "Sichqoncha ortidan yumshoq yorug'lik", false],
    ['cursorTrail', 'look', 'toggle', 'Kursor izi', 'Sichqoncha ortidan shisha uchqunlar', false],

    ['glassBlur', 'glass', 'range', 'Shisha xiraligi', 'Shisha ortidagi narsalar qanchalik xira', 16, { min: 0, max: 40, step: 1, unit: 'px' }],
    ['glassTint', 'glass', 'range', 'Shisha oqligi', "Uslubdagidan oqroq yoki shaffofroq", 0, { min: -20, max: 40, step: 5, unit: '' }],
    ['glassSat', 'glass', 'range', "Ranglar to'yinganligi", 'Shisha ortidagi ranglar yorqinligi', 180, { min: 100, max: 260, step: 10, unit: '%' }],
    ['rim', 'glass', 'toggle', 'Yaltiroq chekka', 'Shisha qirrasidagi nur chizig\'i', true],
    ['shine', 'glass', 'toggle', 'Yuqoridan tushgan nur', 'Shisha ustidagi yumshoq yaltirash', true],
    ['shadows', 'glass', 'toggle', 'Soyalar', 'Shisha qatlamlar ostidagi soya', true],

    ['fontHead', 'text', 'select', 'Sarlavha shrifti', 'Katta sarlavhalar uchun', 'style', { options: FONTS_HEAD }],
    ['fontBody', 'text', 'select', 'Matn shrifti', 'Oddiy matnlar uchun', 'style', { options: FONTS_BODY }],
    ['contrast', 'text', 'toggle', 'Yuqori kontrast', "Xira matnlar to'liq rangda", false],
    ['spacing', 'text', 'toggle', "Keng harf oralig'i", "O'qishni yengillashtiradi", false],
    ['bold', 'text', 'toggle', 'Qalinroq matn', '', false],
    ['quote', 'text', 'toggle', "Iqtibosni ko'rsatish", 'Uslub panelidagi iqtibos', true],
    ['desc', 'text', 'toggle', "Tavsifni ko'rsatish", 'Uslub panelidagi qisqa tavsif', true],
    ['palette', 'text', 'toggle', 'Ranglar palitrasi', 'Rang kodlari tugmalari', true],

    ['motion', 'motion', 'live', 'Manzara harakati', 'Tepadagi pauza tugmasi bilan bir xil', true, { button: 'pause', inverse: true }],
    ['speed', 'motion', 'range', 'Animatsiya tezligi', 'Manzaradagi barcha harakatlar tezligi', 1, { min: 0.25, max: 2, step: 0.25, unit: '×' }],
    ['parallax', 'motion', 'range', 'Parallaks kuchi', 'Qatlamlar sichqonchaga qarab qanchalik siljiydi', 1, { min: 0, max: 2, step: 0.25, unit: '×' }],
    ['uiAnim', 'motion', 'toggle', 'Interfeys animatsiyalari', "Paydo bo'lish va almashish effektlari", true],
    ['springy', 'motion', 'toggle', 'Prujinali tugmalar', 'Bosilganda jele kabi siqiladi', true],

    ['lens', 'scene', 'toggle', 'Shisha linza', 'Manzara ustidagi kattalashtiruvchi linza', true],
    ['lensZoom', 'scene', 'select', 'Linza kattalashtirishi', '', '1.35', { options: [['1.2', '1.2×'], ['1.35', '1.35×'], ['1.8', '1.8×'], ['2.5', '2.5×']] }],
    ['particles', 'scene', 'toggle', 'Zarrachalar', "Qor, barg, yulduz, yomg'ir va boshqalar", true],
    ['grain', 'scene', 'toggle', 'Plyonka donadorligi', 'Eski fotoga xos mayda donalar', true],
    ['vignette', 'scene', 'toggle', 'Vinyetka', "Chetlardagi qorong'ilashish", true],
    ['filter', 'scene', 'select', 'Rang filtri', 'Butun manzaraga qo\'llanadi', 'none', { options: [['none', "Yo'q"], ['sepia', 'Sepiya'], ['mono', 'Oq-qora'], ['vivid', 'Yorqin'], ['dream', 'Tush'], ['cool', 'Salqin'], ['warm', 'Iliq'], ['night', 'Tungi']] }],
    ['shape', 'scene', 'select', 'Manzara shakli', '', 'square', { options: [['square', 'Kvadrat'], ['arch', 'Arka'], ['circle', 'Doira'], ['blob', 'Tomchi']] }],
    ['startup', 'scene', 'select', 'Sayt ochilganda', 'Qaysi uslubdan boshlansin', 'last', { options: [['last', 'Oxirgisi'], ['random', 'Tasodifiy'], ['time', 'Vaqtga qarab'], ['first', 'Birinchisi']] }],

    ['sound', 'sound', 'live', 'Tovush muhiti', 'Tepadagi tovush tugmasi bilan bir xil', false, { button: 'sound' }],
    ['volume', 'sound', 'range', 'Ovoz balandligi', 'Fon tovushi va effektlar', 80, { min: 0, max: 100, step: 5, unit: '%' }],
    ['fx', 'sound', 'toggle', 'Effekt tovushlari', "O'yingohdagi pop, chiq, nota ovozlari", true],

    ['auto', 'auto', 'live', 'Avtomatik almashish', 'Tepadagi avto tugmasi bilan bir xil', false, { button: 'auto' }],
    ['interval', 'auto', 'range', 'Almashish oralig\'i', 'Har bir uslub qancha turadi', 9, { min: 4, max: 60, step: 1, unit: ' s' }],
    ['order', 'auto', 'select', 'Almashish tartibi', '', 'seq', { options: [['seq', 'Ketma-ket'], ['random', 'Tasodifiy'], ['fav', 'Sevimlilar']] }],
    ['progress', 'auto', 'toggle', "Jarayon chizig'i", 'Manzara pastidagi vaqt chizig\'i', true],

    ['atmo', 'art', 'toggle', 'Mavzuga qarab fon', 'Galereyada fon mavzu atmosferasiga o\'tadi', true],
    ['atmoSpeed', 'art', 'range', "Fon o'tish davomiyligi", 'Qanchalik sekin o\'zgarsin', 2.5, { min: 0.5, max: 8, step: 0.5, unit: ' s' }],
    ['cols', 'art', 'select', 'Ustunlar soni', 'Galereya to\'ri', 'auto', { options: [['auto', 'Avto'], ['2', '2'], ['3', '3'], ['4', '4']] }],
    ['captions', 'art', 'toggle', 'Rasm nomlari', 'Har bir asar ostidagi nom va muallif', true],
    ['tilt', 'art', 'toggle', '3D egilish', 'Sichqoncha ustida rasm egiladi', true],
    ['animatedViewer', 'art', 'toggle', 'Katta ko\'rinishda jonli rasm', 'Ochilgan asar harakatlanadi', true],

    ['h24', 'lock', 'toggle', '24 soatlik format', "O'chirilsa, 12 soatlik", true],
    ['seconds', 'lock', 'toggle', "Soniyalarni ko'rsatish", '', false],
    ['lockDate', 'lock', 'toggle', "Sanani ko'rsatish", '', true],
    ['lockQuote', 'lock', 'toggle', "Iqtibosni ko'rsatish", '', true],
    ['fullscreen', 'lock', 'toggle', "To'liq ekranga o'tish", 'Qulf ekrani ochilganda', true],

    ['phoneSize', 'export', 'select', "Telefon foni o'lchami", '', '1080x1920', { options: [['1080x1920', '1080×1920'], ['1170x2532', '1170×2532'], ['1440x3200', '1440×3200']] }],
    ['deskSize', 'export', 'select', "Kompyuter foni o'lchami", '', '1920x1080', { options: [['1920x1080', 'Full HD'], ['2560x1440', '2K'], ['3840x2160', '4K']] }],
    ['watermark', 'export', 'toggle', "© belgisi qo'shish", 'Yuklangan rasm burchagiga muallif belgisi', false],

    ['hotkeys', 'a11y', 'toggle', 'Klaviatura tugmalari', '← → R P S A F Z va 1–8', true],
    ['focus', 'a11y', 'toggle', 'Kuchli fokus ramkasi', 'Klaviatura bilan yurganda aniqroq ko\'rinadi', false],
    ['underline', 'a11y', 'toggle', 'Havolalar tagiga chizish', '', false],
    ['toasts', 'a11y', 'toggle', 'Bildirishnomalar', 'Pastdagi qisqa xabarlar', true],
    ['smooth', 'a11y', 'toggle', 'Silliq aylantirish', 'Havolalar bosilganda sahifa silliq suriladi', true],

    ['clearFavs', 'data', 'action', 'Sevimlilarni tozalash', 'Barcha ♥ belgilarini olib tashlaydi', null, { label: 'Tozalash' }],
    ['resetPlay', 'data', 'action', "O'yingohni tiklash", "O'yingoh o'yinchoqlarini boshlang'ich holatga qaytaradi", null, { label: 'Tiklash' }],
    ['forgetLast', 'data', 'action', 'Oxirgi uslubni unutish', 'Keyingi safar birinchi uslubdan ochiladi', null, { label: 'Unutish' }]
  ];
  const DEF = Object.fromEntries(SCHEMA.filter(o => o[2] !== 'action' && o[2] !== 'live').map(o => [o[0], o[5]]));
  const byKey = Object.fromEntries(SCHEMA.map(o => [o[0], o]));

  const PRESETS = [
    ['standard', 'Standart', {}],
    ['minimal', 'Minimal', { grain: false, vignette: false, particles: false, parallax: 0, rim: false, shine: false, shadows: false, bgDim: 75, radius: 'soft' }],
    ['kino', 'Kino', { filter: 'warm', grain: true, vignette: true, speed: 0.5, bgDim: 65, fontHead: "'Playfair Display', serif", shape: 'arch' }],
    ['neon', 'Neon', { filter: 'vivid', tone: 'dark', glassBlur: 24, glassSat: 240, cursorTrail: true, speed: 1.5, accent: '#b14fd8' }],
    ['sokin', 'Sokin', { speed: 0.5, parallax: 0.5, springy: false, atmoSpeed: 6, bgBlur: 110, cursorGlow: true }],
    ['qulay', 'Qulay', { contrast: true, focus: true, underline: true, spacing: true, uiAnim: false, parallax: 0, speed: 0.5, cursorTrail: false }]
  ];

  /* ---------- Saqlash ---------- */
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY)) || {};
      return sanitize(raw);
    } catch (_) { return Object.assign({}, DEF); }
  }
  // Faqat ma'lum kalitlar va to'g'ri turdagi qiymatlar qabul qilinadi.
  function sanitize(raw) {
    const s = Object.assign({}, DEF);
    Object.keys(DEF).forEach(k => {
      if (!(k in raw)) return;
      const [, , type, , , def, x] = byKey[k], v = raw[k];
      if (type === 'toggle' && typeof v === 'boolean') s[k] = v;
      else if (type === 'range' && typeof v === 'number' && v >= x.min && v <= x.max) s[k] = v;
      else if (type === 'select' && x.options.some(o => o[0] === v)) s[k] = v;
      else if (type === 'swatch' && (v === '' || x.options.includes(v))) s[k] = v;
      else s[k] = def;
    });
    return s;
  }
  let S = load();
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { /* yo'q */ } }, 200);
  }

  /* ---------- Qo'llash ---------- */
  const flag = (cls, on) => root.classList.toggle(cls, !!on);
  const setVar = (k, v) => root.style.setProperty(k, v);
  const curStyle = () => K.styles[K.actions.current()];

  // Uslub almashganda app.js qayta yozadigan qiymatlar shu yerda ustidan yoziladi.
  function applyStyleOverrides() {
    const m = curStyle();
    root.dataset.tone = S.tone === 'auto' ? (m.dark ? 'dark' : 'light') : S.tone;
    setVar('--accent', S.accent || m.accent);
    setVar('--head', S.fontHead === 'style' ? m.head : S.fontHead);
    setVar('--body', S.fontBody === 'style' ? m.body : S.fontBody);
    setVar('--radius', { style: m.radius, sharp: '8px', soft: '24px', round: '56px' }[S.radius]);
    const dark = root.dataset.tone === 'dark', base = dark ? 0.07 : 0.30, t = Math.max(0, Math.min(0.9, base + S.glassTint / 100));
    if (S.glassTint) {
      setVar('--tint', `rgba(255,255,255,${t.toFixed(2)})`);
      setVar('--tint-strong', `rgba(255,255,255,${Math.min(0.95, t + 0.18).toFixed(2)})`);
    } else {
      root.style.removeProperty('--tint');
      root.style.removeProperty('--tint-strong');
    }
    requestAnimationFrame(applySpeed);
  }

  // Manzaradagi CSS animatsiyalar tezligi.
  function applySpeed() {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(a => {
      const el = a.effect && a.effect.target;
      if (el && el.closest && el.closest('#scene-art, .lens-view, .viewer-art')) a.playbackRate = S.speed;
    });
  }
  ['scene-art', 'viewer-art'].forEach(id => new MutationObserver(() => requestAnimationFrame(applySpeed)).observe($(id), { childList: true }));

  function apply() {
    applyStyleOverrides();

    setVar('--ui-scale', S.scale / 100);
    setVar('--bg-blur', S.bgBlur + 'px');
    setVar('--bg-dim', S.bgDim / 100);
    setVar('--blur', S.glassBlur + 'px');
    setVar('--sat', S.glassSat + '%');
    setVar('--atmo-ms', S.atmoSpeed * 1000 + 'ms');
    setVar('--art-cols', S.cols === 'auto' ? '' : S.cols);
    root.dataset.cols = S.cols;
    root.dataset.shape = S.shape;

    flag('no-bg', !S.bgShow); flag('no-nav', !S.nav);
    flag('no-rim', !S.rim); flag('no-shine', !S.shine); flag('no-shadow', !S.shadows);
    flag('hi-contrast', S.contrast); flag('wide-text', S.spacing); flag('bold-text', S.bold);
    flag('no-quote', !S.quote); flag('no-desc', !S.desc); flag('no-palette', !S.palette);
    flag('no-ui-anim', !S.uiAnim); flag('no-spring', !S.springy);
    flag('no-lens', !S.lens); flag('no-particles', !S.particles); flag('no-grain', !S.grain); flag('no-vig', !S.vignette);
    flag('no-progress', !S.progress); flag('no-captions', !S.captions);
    flag('no-lockdate', !S.lockDate); flag('no-lockquote', !S.lockQuote);
    flag('glow-on', S.cursorGlow);
    flag('strong-focus', S.focus); flag('underline-links', S.underline); flag('no-toast', !S.toasts); flag('smooth-scroll', S.smooth);

    const f = FILTERS[S.filter];
    flag('sfx', !!f);
    if (f) setVar('--sf', f); else root.style.removeProperty('--sf');

    K.parallaxK = S.parallax;
    if (K.setLensZoom) K.setLensZoom(+S.lensZoom);
    if (K.Sound && K.Sound.setVolume) { K.Sound.setVolume(S.volume / 100); K.Sound.setFx(S.fx); }
    K.actions.setAutoMs(S.interval * 1000);
    K.autoOrder = S.order;
    Object.assign(K.artOpts || (K.artOpts = {}), { atmo: S.atmo, tilt: S.tilt, animatedViewer: S.animatedViewer });
    if (K.refreshAtmo) K.refreshAtmo();
    K.lockOpts = { h24: S.h24, seconds: S.seconds, fullscreen: S.fullscreen };
    K.dlSizes = { phone: S.phoneSize.split('x').map(Number), desktop: S.deskSize.split('x').map(Number) };
    K.watermark = S.watermark ? `© ${new Date().getFullYear()} Kayfiyat · @x3_stone` : '';
    K.hotkeysOff = !S.hotkeys;
    requestAnimationFrame(() => K.actions.syncLens());
  }

  (K.onShow || (K.onShow = [])).push(applyStyleOverrides);

  /* ---------- Panelni qurish ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v, x) => (Number.isInteger(x.step) ? v : v.toFixed(2).replace(/0$/, '')) + x.unit;

  function control(o) {
    const [k, , type, label, , , x] = o, id = 's-' + k;
    if (type === 'toggle' || type === 'live') {
      return `<button class="lg-switch" id="${id}" type="button" role="switch" aria-checked="false" aria-label="${esc(label)}"><i></i></button>`;
    }
    if (type === 'range') {
      return `<span class="s-range"><input type="range" id="${id}" min="${x.min}" max="${x.max}" step="${x.step}" aria-label="${esc(label)}"><output for="${id}"></output></span>`;
    }
    if (type === 'select' && x.options.length <= 4) {
      return `<span class="s-seg" id="${id}" role="radiogroup" aria-label="${esc(label)}">` +
        x.options.map(([v, l]) => `<button type="button" role="radio" data-v="${esc(v)}" aria-checked="false">${esc(l)}</button>`).join('') + '</span>';
    }
    if (type === 'select') {
      return `<select class="s-select" id="${id}" aria-label="${esc(label)}">` + x.options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('') + '</select>';
    }
    if (type === 'swatch') {
      return `<span class="s-swatches" id="${id}" role="radiogroup" aria-label="${esc(label)}">` +
        `<button type="button" role="radio" data-v="" aria-checked="false" class="auto" title="Uslubniki">A</button>` +
        x.options.map(c => `<button type="button" role="radio" data-v="${c}" aria-checked="false" style="--sw:${c}" aria-label="${c}"></button>`).join('') + '</span>';
    }
    if (type === 'action') return `<button class="btn small" id="${id}" type="button">${esc(x.label)}</button>`;
    return '';
  }

  $('settings-tabs').innerHTML = SECTIONS.map(([id, name]) => `<button type="button" data-sec="${id}">${esc(name)}</button>`).join('');
  $('settings-body').innerHTML = SECTIONS.map(([sid, name]) => {
    const rows = SCHEMA.filter(o => o[1] === sid);
    return `<section class="s-sec" id="sec-${sid}" data-sec="${sid}"><h3>${esc(name)} <small>${rows.length}</small></h3>` +
      rows.map(o => {
        const [k, , type, label, hint] = o, wide = type === 'swatch' || (type === 'select' && o[6].options.length > 2) || type === 'range';
        return `<div class="s-row${wide ? ' wide' : ''}" data-key="${k}" data-search="${esc((label + ' ' + hint + ' ' + name).toLowerCase())}">` +
          `<div class="s-text"><label for="s-${k}">${esc(label)}</label>${hint ? `<small>${esc(hint)}</small>` : ''}</div>${control(o)}</div>`;
      }).join('') + '</section>';
  }).join('') + '<p class="s-empty" id="s-empty" hidden>Hech narsa topilmadi.</p>';
  $('presets').innerHTML = '<span>Tayyor to\'plamlar:</span>' + PRESETS.map(([id, name]) => `<button type="button" class="chip" data-preset="${id}">${esc(name)}</button>`).join('');
  $('settings-count').textContent = SCHEMA.length + ' ta sozlama · ' + SECTIONS.length + " ta bo'lim";

  // Panel boshqaruvlarini joriy qiymatlarga moslash.
  function liveValue(o) {
    const b = $(o[6].button), pressed = b.getAttribute('aria-pressed') === 'true';
    return o[6].inverse ? !pressed : pressed;
  }
  function syncUI() {
    SCHEMA.forEach(o => {
      const [k, , type, , , , x] = o, el = $('s-' + k);
      if (type === 'toggle') el.setAttribute('aria-checked', String(S[k]));
      else if (type === 'live') el.setAttribute('aria-checked', String(liveValue(o)));
      else if (type === 'range') {
        el.value = S[k];
        el.nextElementSibling.textContent = fmt(S[k], x);
        el.style.setProperty('--fill', (S[k] - x.min) / (x.max - x.min) * 100 + '%');
      } else if (type === 'select' && el.tagName === 'SELECT') el.value = S[k];
      else if (type === 'select' || type === 'swatch') el.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === String(S[k]))));
    });
  }
  ['pause', 'sound', 'auto'].forEach(id => new MutationObserver(syncUI).observe($(id), { attributes: true, attributeFilter: ['aria-pressed'] }));

  function set(k, v) {
    S[k] = v;
    apply();
    syncUI();
    save();
  }

  /* ---------- Hodisalar ---------- */
  const body = $('settings-body');
  body.addEventListener('click', e => {
    const row = e.target.closest('.s-row');
    if (!row) return;
    const o = byKey[row.dataset.key], [k, , type] = o;
    if (type === 'toggle' && e.target.closest('.lg-switch')) set(k, !S[k]);
    else if (type === 'live' && e.target.closest('.lg-switch')) $(o[6].button).click();
    else if ((type === 'select' || type === 'swatch') && e.target.closest('button[data-v]')) set(k, e.target.closest('button').dataset.v);
    else if (type === 'action' && e.target.closest('button')) runAction(k);
  });
  body.addEventListener('input', e => {
    const row = e.target.closest('.s-row');
    if (row && e.target.type === 'range') set(row.dataset.key, +e.target.value);
  });
  body.addEventListener('change', e => {
    const row = e.target.closest('.s-row');
    if (row && e.target.tagName === 'SELECT') set(row.dataset.key, e.target.value);
  });

  function runAction(k) {
    if (k === 'clearFavs') { K.actions.clearFavs(); K.actions.toast('Sevimlilar tozalandi'); }
    else if (k === 'resetPlay') $('play-reset').click();
    else if (k === 'forgetLast') { try { localStorage.removeItem('kayfiyat:last'); } catch (_) { /* yo'q */ } K.actions.toast('Oxirgi uslub unutildi'); }
  }

  $('presets').addEventListener('click', e => {
    const b = e.target.closest('[data-preset]');
    if (!b) return;
    const p = PRESETS.find(x => x[0] === b.dataset.preset);
    S = Object.assign({}, DEF, p[2]);
    apply(); syncUI(); save();
    K.actions.toast(p[1] + " to'plami qo'llandi");
  });

  // Bo'limlarga o'tish va joriy bo'limni belgilash.
  $('settings-tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const sec = $('sec-' + b.dataset.sec);
    body.scrollTo({ top: sec.offsetTop - body.offsetTop - 4, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  body.addEventListener('scroll', () => {
    let cur = SECTIONS[0][0];
    body.querySelectorAll('.s-sec:not([hidden])').forEach(s => { if (s.offsetTop - body.offsetTop - 30 <= body.scrollTop) cur = s.dataset.sec; });
    $('settings-tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.sec === cur)));
  }, { passive: true });

  // Qidiruv.
  $('settings-search').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase().replace(/[‘’`ʻʼ]/g, "'");
    // O'zbekcha qo'shimchalar uchun so'z o'zagi: "tezlik" → "tezl" ("tezligi"ni ham topadi).
    const stems = q.split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.slice(0, w.length - 2) : w);
    let any = false;
    body.querySelectorAll('.s-sec').forEach(sec => {
      let n = 0;
      sec.querySelectorAll('.s-row').forEach(r => { const ok = !q || stems.every(w => r.dataset.search.includes(w)); r.hidden = !ok; if (ok) n++; });
      sec.hidden = !n;
      if (n) any = true;
    });
    $('s-empty').hidden = any;
  });

  // Eksport / import / tiklash.
  $('settings-export').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    a.download = 'kayfiyat-sozlamalar.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    K.actions.toast('Sozlamalar fayli yuklab olindi');
  });
  $('settings-import').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      S = sanitize(JSON.parse(await file.text()));
      apply(); syncUI(); save();
      K.actions.toast('Sozlamalar import qilindi');
    } catch (_) { K.actions.toast("Fayl noto'g'ri: JSON emas"); }
  });
  $('settings-reset').addEventListener('click', () => {
    S = Object.assign({}, DEF);
    apply(); syncUI(); save();
    K.actions.toast('Barcha sozlamalar tiklandi');
  });

  /* ---------- Panelni ochish / yopish ---------- */
  const panel = $('settings'), scrim = $('settings-scrim');
  let lastFocus = null;
  function openPanel(on) {
    document.body.classList.toggle('settings-open', on);
    panel.inert = !on;
    scrim.hidden = !on;
    $('settings-btn').setAttribute('aria-expanded', String(on));
    if (on) { lastFocus = document.activeElement; syncUI(); setTimeout(() => $('settings-search').focus({ preventScroll: true }), 60); }
    else if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $('settings-btn').addEventListener('click', () => openPanel(true));
  $('legal-settings').addEventListener('click', () => openPanel(true));
  $('settings-close').addEventListener('click', () => openPanel(false));
  scrim.addEventListener('click', () => openPanel(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('settings-open')) { openPanel(false); return; }
    if (e.key === ',' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select') && !K.hotkeysOff) {
      openPanel(!document.body.classList.contains('settings-open'));
    }
  });

  /* ---------- Kursor nuri va izi ---------- */
  const glow = $('cursor-glow');
  let lastTrail = 0;
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (S.cursorGlow) glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    if (S.cursorTrail && !reduceMotion && e.timeStamp - lastTrail > 28) {
      lastTrail = e.timeStamp;
      const d = document.createElement('i');
      d.className = 'trail';
      d.style.left = e.clientX + 'px';
      d.style.top = e.clientY + 'px';
      d.style.setProperty('--s', (0.5 + Math.random() * 0.8).toFixed(2));
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 750);
    }
  }, { passive: true });
  apply();
  syncUI();
})(window.Kayfiyat);
