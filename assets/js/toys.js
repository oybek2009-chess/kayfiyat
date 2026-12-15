/*
 * Kayfiyat — antistress multi-tool o'yinchoq.
 * Rasm yuklanmasa (internet yo'q yoki 404), ramka ichida shu o'yinchoq chiqadi.
 * Har bir o'yinchoq 8 ta moduldan 4 tasini tasodifiy tanlaydi:
 * tugmalar, kalit, g'ildirak, pop-it, spinner, joystik, slayder, dastak.
 */
(function (K) {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = (k, a) => { if (K.Sound && K.Sound.fx) K.Sound.fx(k, a); };
  // Brauzer faqat foydalanuvchi sahifaga tekkandan keyin tebranishga ruxsat beradi.
  const vibrate = ms => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(ms); } catch (_) { /* yo'q */ } };

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Plastik ranglar to'plamlari: [korpus, modul, urg'u 1, urg'u 2].
  const PALETTES = [
    ['#f6d7e3', '#fbe9f0', '#ff6f91', '#7bd3c9'],
    ['#cfe6ff', '#e8f3ff', '#3d7bfd', '#ffb648'],
    ['#d9f2df', '#eefaf1', '#2fbf71', '#ff7a59'],
    ['#ece0ff', '#f6f0ff', '#8b5cf6', '#facc15'],
    ['#ffe7c2', '#fff4e2', '#ff8a3d', '#3aa6a0'],
    ['#2b2d36', '#3a3d4a', '#ff4d8d', '#4de1ff'],
    ['#e8e4dc', '#f5f2ec', '#1f6f5c', '#d9553f']
  ];

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }

  // Sudrash yordamchisi: pointer qo'lga olinadi, sahifa surilmaydi.
  function drag(target, onMove, onEnd) {
    target.addEventListener('pointerdown', e => {
      e.preventDefault();
      target.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY;
      const move = ev => onMove(ev.clientX - sx, ev.clientY - sy, ev);
      const up = () => {
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', up);
        target.removeEventListener('pointercancel', up);
        if (onEnd) onEnd();
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
      onMove(0, 0, e);
    });
  }

  const MODULES = {
    // Uchta bosiluvchi tugma.
    keys() {
      const m = el('div', 'tk tk-keys');
      for (let i = 0; i < 3; i++) {
        const b = el('button', 'tk-key');
        b.type = 'button';
        b.setAttribute('aria-label', 'Tugma ' + (i + 1));
        b.addEventListener('pointerdown', () => { b.classList.add('down'); fx('click'); vibrate(8); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('down')));
        m.appendChild(b);
      }
      return m;
    },

    // Shiqillatib yoqiladigan kalit.
    toggle() {
      const m = el('div', 'tk tk-toggle');
      const b = el('button', 'tk-switch', '<i></i>');
      b.type = 'button';
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', 'false');
      b.setAttribute('aria-label', 'Kalit');
      b.addEventListener('click', () => {
        b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true'));
        fx('click'); vibrate(12);
      });
      m.appendChild(b);
      return m;
    },

    // Qirrali g'ildirak: surilganda chiqillaydi.
    roller() {
      const m = el('div', 'tk tk-roller');
      const w = el('div', 'tk-wheel');
      w.setAttribute('aria-label', "G'ildirak: suring");
      let base = 0, off = 0, last = 0;
      drag(w, dx => {
        off = base + dx;
        w.style.setProperty('--off', off + 'px');
        if (Math.abs(off - last) > 9) { last = off; fx('click'); vibrate(4); }
      }, () => { base = off; });
      m.appendChild(w);
      return m;
    },

    // Pop-it: pufakchalar ichiga va tashqariga bosiladi.
    popit() {
      const m = el('div', 'tk tk-popit');
      for (let i = 0; i < 9; i++) {
        const b = el('button', 'tk-pop');
        b.type = 'button';
        b.setAttribute('aria-label', 'Pufakcha ' + (i + 1));
        b.addEventListener('click', () => { b.classList.toggle('in'); fx('pop'); vibrate(10); });
        m.appendChild(b);
      }
      return m;
    },

    // Spinner: bosilsa yoki surilsa aylanadi.
    spinner() {
      const m = el('div', 'tk tk-spinwrap');
      const s = el('button', 'tk-spin', '<i></i><i></i><i></i><b></b>');
      s.type = 'button';
      s.setAttribute('aria-label', 'Spinner');
      let a = 0, v = 0, raf = 0;
      const loop = () => {
        a += v; v *= 0.985;
        s.style.transform = `rotate(${a.toFixed(1)}deg)`;
        if (Math.abs(v) > 0.05) raf = requestAnimationFrame(loop); else { raf = 0; v = 0; }
      };
      s.addEventListener('click', () => {
        v = Math.min(50, v + (reduceMotion ? 6 : 18));
        fx('whoosh');
        if (!raf) raf = requestAnimationFrame(loop);
      });
      m.appendChild(s);
      return m;
    },

    // Joystik: qo'yib yuborilsa markazga qaytadi.
    joystick() {
      const m = el('div', 'tk tk-joy');
      const k = el('div', 'tk-stick');
      k.setAttribute('aria-label', 'Joystik: suring');
      drag(k, (dx, dy) => {
        const r = m.clientWidth * 0.22, d = Math.hypot(dx, dy), q = d > r ? r / d : 1;
        k.style.transition = 'none';
        k.style.transform = `translate(${dx * q}px, ${dy * q}px)`;
      }, () => {
        k.style.transition = '';
        k.style.transform = '';
        fx('click'); vibrate(10);
      });
      m.appendChild(k);
      return m;
    },

    // Slayder: har bir bo'linmada chiqillaydi.
    slider() {
      const m = el('div', 'tk tk-slider', '<span class="tk-track"></span>');
      const t = el('div', 'tk-thumb');
      t.setAttribute('aria-label', 'Slayder: suring');
      let base = 0, pos = 0, step = -1;
      drag(t, dx => {
        const max = m.clientWidth * 0.62;
        pos = Math.max(0, Math.min(max, base + dx));
        t.style.setProperty('--x', pos + 'px');
        const s = Math.round(pos / max * 6);
        if (s !== step) { if (step >= 0) { fx('click'); vibrate(5); } step = s; }
      }, () => { base = pos; });
      m.appendChild(t);
      return m;
    },

    // Aylanma dastak.
    dial() {
      const m = el('div', 'tk tk-dialwrap');
      const d = el('div', 'tk-dial', '<i></i>');
      d.setAttribute('aria-label', 'Dastak: aylantiring');
      let ang = 0, last = 0, prev = null;
      drag(d, (dx, dy, e) => {
        const r = d.getBoundingClientRect();
        const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
        if (prev !== null) {
          let delta = a - prev;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          ang += delta;
        }
        prev = a;
        d.style.setProperty('--a', ang + 'deg');
        if (Math.abs(ang - last) > 24) { last = ang; fx('click'); vibrate(4); }
      }, () => { prev = null; });
      m.appendChild(d);
      return m;
    }
  };
  const NAMES = Object.keys(MODULES);

  /**
   * Yangi o'yinchoq yaratadi.
   * @param {number} seed  modullar va ranglar tanlovi uchun
   * @returns {HTMLElement}
   */
  function create(seed) {
    const R = rng(seed * 7919 + 17);
    const pal = PALETTES[Math.floor(R() * PALETTES.length)];
    const pool = NAMES.slice();
    const chosen = [];
    while (chosen.length < 4) chosen.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);

    const toy = el('div', 'toy');
    toy.style.setProperty('--body', pal[0]);
    toy.style.setProperty('--mod', pal[1]);
    toy.style.setProperty('--a1', pal[2]);
    toy.style.setProperty('--a2', pal[3]);
    if (pal[0] === '#2b2d36') toy.classList.add('dark');
    toy.setAttribute('role', 'group');
    toy.setAttribute('aria-label', 'Antistress o\'yinchoq: ' + chosen.length + ' ta modul');
    chosen.forEach(n => toy.appendChild(MODULES[n]()));
    // O'yinchoq bosilganda ramka ochilib ketmasligi uchun.
    toy.addEventListener('click', e => e.stopPropagation());
    return toy;
  }

  K.Toy = { create };
})(window.Kayfiyat = window.Kayfiyat || {});
