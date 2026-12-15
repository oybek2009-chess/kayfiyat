/*
 * Kayfiyat — manzara chizuvchi.
 *
 * Har bir uslub uchun 400×400 o'lchamdagi ko'p qatlamli SVG manzara yaratadi.
 * Qatlamlar tartibi (orqadan oldinga):
 *   osmon → ufq nuri → yulduzlar → shu'la → nurlar → quyosh/oy → osmon bulutlari
 *   → uzoq rekvizitlar → yer (orqa qatlam) → o'rta rekvizitlar → yer (old qatlam)
 *   → yaqin rekvizitlar → zarrachalar → plyonka donachasi → vinyetka
 */
window.Kayfiyat = window.Kayfiyat || {};

(function (K) {
  'use strict';

  /* ================= Yordamchilar ================= */

  // Barqaror tasodifiy sonlar: bir uslub har doim bir xil chiziladi.
  function rng(seed) {
    let s = seed | 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const f = n => (+n).toFixed(1);
  const pick = (c, R) => Array.isArray(c) ? c[Math.floor(R() * c.length)] : c;

  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  const darken = (c, t) => mix(c, '#000000', t);
  const lighten = (c, t) => mix(c, '#ffffff', t);

  // Harakat atributlari. Harakatsiz rejimda (eksport, kichik rasmlar) bo'sh qaytadi.
  function A(ctx, cls, dur, delay, extra) {
    if (ctx.still) return '';
    return ` class="${cls}" style="animation-duration:${f(dur)}s;animation-delay:-${f(delay || 0)}s;${extra || ''}"`;
  }
  const origin = (x, y) => `transform-box:view-box;transform-origin:${f(x)}px ${f(y)}px`;

  // Gradientlar <defs> ga yig'iladi.
  function vgrad(ctx, name, stops) {
    const id = ctx.id + name;
    ctx.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, op]) =>
      `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('')}</linearGradient>`);
    return `url(#${id})`;
  }
  function rgrad(ctx, name, stops, attrs) {
    const id = ctx.id + name;
    ctx.defs.push(`<radialGradient id="${id}" ${attrs || ''}>${stops.map(([o, c, op]) =>
      `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('')}</radialGradient>`);
    return `url(#${id})`;
  }

  // Sinus asosidagi yumshoq tepalik: y(x) funksiyasi va uning yo'li.
  function wave(base, amp, freq, phase) {
    return x => base + amp * Math.sin(x * freq + phase) + amp * 0.35 * Math.sin(x * freq * 2.7 + phase * 1.9);
  }
  function areaPath(fn, x0, x1) {
    let d = `M${x0} 400 L${x0} ${f(fn(x0))}`;
    for (let x = x0 + 8; x <= x1; x += 8) d += ` L${x} ${f(fn(x))}`;
    return d + ` L${x1} 400Z`;
  }

  /* ================= Rekvizitlar (detallar) ================= */

  const props = {
    // Mayda o't poyalari old tepalik chetida.
    grass(ctx, m) {
      const fn = ctx.front; if (!fn) return '';
      const c = darken(m.groundColors[1], 0.25), R = ctx.R;
      let d = '';
      for (let x = 0; x < 400; x += 2.5 + R() * 2) {
        const y = fn(x) + 1, h = 3 + R() * 6, lean = (R() - 0.5) * 4;
        d += `M${f(x)} ${f(y)} q${f(lean * 0.3)} ${f(-h * 0.6)} ${f(lean)} ${f(-h)} `;
      }
      return `<path d="${d}" stroke="${c}" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".7"/>`;
    },

    // Old tepalikdagi mayda gullar.
    flowers(ctx, m) {
      const fn = ctx.front; if (!fn) return '';
      const R = ctx.R, cols = m.flowerColors || ['#ffffff', '#ffd1e0', '#fff3a6'];
      let o = '';
      for (let i = 0; i < 55; i++) {
        const x = R() * 400, y = fn(x) + 6 + R() * (400 - fn(x) - 10), s = 1.2 + R() * 1.6 * (y / 400), c = pick(cols, R);
        o += `<g fill="${c}">`;
        for (let k = 0; k < 5; k++) {
          const a = k * 1.2566;
          o += `<circle cx="${f(x + Math.cos(a) * s)}" cy="${f(y + Math.sin(a) * s)}" r="${f(s * 0.75)}"/>`;
        }
        o += `</g><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.55)}" fill="#f6c343"/>`;
      }
      return o;
    },

    // Yog'och devor (qishloq uslubi).
    fence(ctx, m) {
      const fn = ctx.front; if (!fn) return '';
      const c = lighten(m.groundColors[1], 0.55);
      let o = '', rail1 = '', rail2 = '';
      for (let x = 12; x <= 170; x += 13) {
        const y = fn(x) + 14;
        o += `<path d="M${f(x - 2)} ${f(y)} V${f(y - 15)} l2 -3 l2 3 V${f(y)}Z" fill="${c}"/>`;
        rail1 += `${x === 12 ? 'M' : 'L'}${f(x)} ${f(y - 11)} `;
        rail2 += `${x === 12 ? 'M' : 'L'}${f(x)} ${f(y - 5)} `;
      }
      return o + `<path d="${rail1}" stroke="${c}" stroke-width="1.6" fill="none"/><path d="${rail2}" stroke="${c}" stroke-width="1.6" fill="none"/>`;
    },

    // Mo'risidan tutun chiqayotgan uy.
    house(ctx, m, o) {
      const x = o.x, s = o.s || 1, y = ctx.surface(x) + 6;
      const w = 40 * s, h = 26 * s;
      const wall = o.wall || '#fbe9d0', roof = o.roof || '#b5523b';
      let g = `<rect x="${f(x + w * 0.58)}" y="${f(y - h - 20 * s)}" width="${f(6 * s)}" height="${f(14 * s)}" fill="${darken(roof, 0.2)}"/>`;
      g += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${wall}"/>`;
      g += `<rect x="${f(x + w * 0.6)}" y="${f(y - h)}" width="${f(w * 0.4)}" height="${f(h)}" fill="${darken(wall, 0.15)}" opacity=".5"/>`;
      g += `<polygon points="${f(x - 5 * s)},${f(y - h)} ${f(x + w / 2)},${f(y - h - 18 * s)} ${f(x + w + 5 * s)},${f(y - h)}" fill="${roof}"/>`;
      if (o.snow) g += `<polygon points="${f(x - 6 * s)},${f(y - h)} ${f(x + w / 2)},${f(y - h - 19 * s)} ${f(x + w + 6 * s)},${f(y - h)} ${f(x + w / 2)},${f(y - h - 13 * s)}" fill="#ffffff"/>`;
      const lit = o.light || '#ffd27a';
      g += `<circle cx="${f(x + w * 0.28)}" cy="${f(y - h * 0.55)}" r="${f(9 * s)}" fill="${lit}" opacity=".25"/>`;
      g += `<rect x="${f(x + w * 0.18)}" y="${f(y - h * 0.7)}" width="${f(8 * s)}" height="${f(8 * s)}" fill="${lit}" stroke="${darken(wall, 0.45)}" stroke-width=".8"/>`;
      g += `<path d="M${f(x + w * 0.22 + 2 * s)} ${f(y - h * 0.7)} v${f(8 * s)} M${f(x + w * 0.18)} ${f(y - h * 0.7 + 4 * s)} h${f(8 * s)}" stroke="${darken(wall, 0.45)}" stroke-width=".6"/>`;
      g += `<rect x="${f(x + w * 0.62)}" y="${f(y - 13 * s)}" width="${f(8 * s)}" height="${f(13 * s)}" fill="${darken(roof, 0.35)}"/>`;
      g += smoke(ctx, x + w * 0.58 + 3 * s, y - h - 21 * s, s);
      return g;
    },

    // Yog'och kulba (kuz va qish).
    cabin(ctx, m, o) {
      return props.house(ctx, m, Object.assign({ wall: '#7a4a2a', roof: '#4a2a18', light: '#ffc35c' }, o));
    },

    // Havo shari.
    balloon(ctx, m, o) {
      const { x, y } = o, s = o.s || 1, [c1, c2] = o.colors;
      let g = `<g${A(ctx, 'bob', 6 + ctx.R() * 3, ctx.R() * 4)}>`;
      g += `<path d="M${f(x)} ${f(y + 26 * s)} C${f(x - 24 * s)} ${f(y + 8 * s)} ${f(x - 22 * s)} ${f(y - 24 * s)} ${f(x)} ${f(y - 24 * s)} C${f(x + 22 * s)} ${f(y - 24 * s)} ${f(x + 24 * s)} ${f(y + 8 * s)} ${f(x)} ${f(y + 26 * s)}Z" fill="${c1}"/>`;
      g += `<path d="M${f(x)} ${f(y + 26 * s)} C${f(x - 12 * s)} ${f(y + 8 * s)} ${f(x - 11 * s)} ${f(y - 24 * s)} ${f(x)} ${f(y - 24 * s)} C${f(x + 11 * s)} ${f(y - 24 * s)} ${f(x + 12 * s)} ${f(y + 8 * s)} ${f(x)} ${f(y + 26 * s)}Z" fill="${c2}"/>`;
      g += `<path d="M${f(x)} ${f(y + 26 * s)} C${f(x - 4 * s)} ${f(y + 8 * s)} ${f(x - 4 * s)} ${f(y - 24 * s)} ${f(x)} ${f(y - 24 * s)} C${f(x + 4 * s)} ${f(y - 24 * s)} ${f(x + 4 * s)} ${f(y + 8 * s)} ${f(x)} ${f(y + 26 * s)}Z" fill="${c1}"/>`;
      g += `<ellipse cx="${f(x - 9 * s)}" cy="${f(y - 10 * s)}" rx="${f(4 * s)}" ry="${f(9 * s)}" fill="#ffffff" opacity=".35"/>`;
      g += `<path d="M${f(x - 6 * s)} ${f(y + 22 * s)} L${f(x - 4 * s)} ${f(y + 34 * s)} M${f(x + 6 * s)} ${f(y + 22 * s)} L${f(x + 4 * s)} ${f(y + 34 * s)}" stroke="#6b4a33" stroke-width=".7"/>`;
      g += `<rect x="${f(x - 5 * s)}" y="${f(y + 34 * s)}" width="${f(10 * s)}" height="${f(7 * s)}" rx="1" fill="#8a5a3a"/>`;
      return g + '</g>';
    },

    // Palma silueti.
    palm(ctx, m, o) {
      const { x, y } = o, h = o.h || 120, c = o.color, lean = o.lean || 14;
      const tx = x + lean, ty = y - h;
      let g = `<path d="M${f(x)} ${f(y)} Q${f(x + lean * 0.2)} ${f(y - h * 0.5)} ${f(tx)} ${f(ty)}" stroke="${c}" stroke-width="${f(h / 22)}" fill="none" stroke-linecap="round"/>`;
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI + i * (Math.PI / 7) + (ctx.R() - 0.5) * 0.2, L = h * (0.38 + ctx.R() * 0.12);
        const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + L * 0.35;
        const cx = tx + Math.cos(a) * L * 0.5, cy = ty + Math.sin(a) * L * 0.6 - 6;
        g += `<path d="M${f(tx)} ${f(ty)} Q${f(cx)} ${f(cy - 8)} ${f(ex)} ${f(ey)} Q${f(cx)} ${f(cy + 2)} ${f(tx)} ${f(ty)}Z" fill="${c}"/>`;
      }
      return g;
    },

    // Neon simli simli tog'lar (vaporwave).
    wireMountains(ctx, m) {
      const c = m.groundColors[1];
      const pts = [[0, 250], [40, 205], [80, 232], [120, 180], [165, 230], [200, 250]];
      const pts2 = [[200, 250], [240, 222], [275, 190], [310, 226], [350, 196], [400, 250]];
      const line = p => p.map(q => q.join(',')).join(' ');
      let o = `<polygon points="${line(pts)}" fill="${darken(m.bg, 0.2)}" stroke="${c}" stroke-width="1.2"/>`;
      o += `<polygon points="${line(pts2)}" fill="${darken(m.bg, 0.2)}" stroke="${c}" stroke-width="1.2"/>`;
      [pts, pts2].forEach(p => p.slice(1, -1).forEach(([x, y]) => {
        o += `<line x1="${x}" y1="${y}" x2="${x}" y2="250" stroke="${c}" stroke-width=".6" opacity=".6"/>`;
      }));
      return o;
    },

    // Soat minorasi (dark academia).
    clocktower(ctx, m, o) {
      const x = o.x, base = 400, c = '#120c09', face = '#f3d9a0';
      let g = `<rect x="${x - 22}" y="${base - 260}" width="44" height="260" fill="${c}"/>`;
      g += `<rect x="${x - 27}" y="${base - 268}" width="54" height="12" fill="${c}"/>`;
      g += `<polygon points="${x - 24},${base - 268} ${x},${base - 330} ${x + 24},${base - 268}" fill="${c}"/>`;
      g += `<line x1="${x}" y1="${base - 330}" x2="${x}" y2="${base - 345}" stroke="${c}" stroke-width="2"/>`;
      g += `<circle cx="${x}" cy="${base - 228}" r="24" fill="${face}" opacity=".18"/>`;
      g += `<circle cx="${x}" cy="${base - 228}" r="15" fill="${face}"/>`;
      g += `<circle cx="${x}" cy="${base - 228}" r="15" fill="none" stroke="${c}" stroke-width="1.5"/>`;
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        g += `<line x1="${f(x + Math.cos(a) * 12)}" y1="${f(base - 228 + Math.sin(a) * 12)}" x2="${f(x + Math.cos(a) * 14)}" y2="${f(base - 228 + Math.sin(a) * 14)}" stroke="${c}" stroke-width="1"/>`;
      }
      g += `<path d="M${x} ${base - 228} L${x} ${base - 238} M${x} ${base - 228} L${x + 7} ${base - 224}" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
      for (let wy = base - 190; wy < base - 20; wy += 34) {
        g += `<path d="M${x - 6} ${wy + 16} V${wy + 4} a6 6 0 0 1 12 0 V${wy + 16}Z" fill="${face}" opacity="${f(0.45 + ctx.R() * 0.5)}"/>`;
      }
      return g;
    },

    // Ko'rshapalaklar.
    bats(ctx, m) {
      let o = '';
      for (let i = 0; i < 4; i++) {
        const y = 60 + ctx.R() * 90, s = 0.6 + ctx.R() * 0.5, x = ctx.still ? 60 + ctx.R() * 280 : 0;
        o += `<g${A(ctx, 'drift', 16 + ctx.R() * 8, ctx.R() * 20)}><path d="M${f(x)} ${f(y)} q${f(4 * s)} ${f(-5 * s)} ${f(8 * s)} ${f(-1 * s)} q${f(2 * s)} ${f(-2 * s)} ${f(3 * s)} 0 q${f(1 * s)} ${f(-2 * s)} ${f(3 * s)} 0 q${f(4 * s)} ${f(-4 * s)} ${f(8 * s)} ${f(1 * s)} q${f(-6 * s)} 0 ${f(-11 * s)} ${f(4 * s)} q${f(-5 * s)} ${f(-4 * s)} ${f(-11 * s)} ${f(-4 * s)}Z" fill="#0d0907"/></g>`;
      }
      return o;
    },

    // Neon yozuvlar va ho'l ko'cha (cyberpunk).
    neon(ctx, m) {
      const R = ctx.R, cols = ['#ff2a6d', '#05d9e8', '#fcee0a', '#b967ff'];
      const fid = ctx.id + 'glow';
      ctx.defs.push(`<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
      let o = `<g filter="url(#${fid})">`;
      for (let i = 0; i < 7; i++) {
        const x = 15 + R() * 360, y = 220 + R() * 110, c = pick(cols, R), vertical = R() < 0.5;
        const w = vertical ? 8 : 24 + R() * 20, h = vertical ? 26 + R() * 24 : 9;
        o += `<rect${R() < 0.4 ? A(ctx, 'flick', 2 + R() * 3, R() * 3) : ''} x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="2" fill="none" stroke="${c}" stroke-width="1.6"/>`;
        if (!vertical) o += `<line x1="${f(x + 4)}" y1="${f(y + 4.5)}" x2="${f(x + w - 4)}" y2="${f(y + 4.5)}" stroke="${c}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
      }
      o += '</g>';
      // Ho'l asfalt va undagi aks.
      o += `<rect y="372" width="400" height="28" fill="${vgrad(ctx, 'street', [[0, '#120a20'], [1, '#05030a']])}"/>`;
      for (let i = 0; i < 26; i++) {
        const x = R() * 400, c = pick(cols, R);
        o += `<rect x="${f(x)}" y="${f(374 + R() * 4)}" width="${f(1 + R() * 2.5)}" height="${f(8 + R() * 16)}" fill="${c}" opacity="${f(0.15 + R() * 0.3)}"/>`;
      }
      // Uchib o'tayotgan mashina chiroqlari.
      for (let i = 0; i < 4; i++) {
        const y = 150 + R() * 80, x = ctx.still ? R() * 380 : 0;
        o += `<g${A(ctx, 'drift', 5 + R() * 4, R() * 8)}><rect x="${f(x)}" y="${f(y)}" width="10" height="2" rx="1" fill="#fcee0a"/><rect x="${f(x - 14)}" y="${f(y + 0.5)}" width="14" height="1" fill="#ff2a6d" opacity=".6"/></g>`;
      }
      return o;
    },

    // Mayoq va chiroq nuri.
    lighthouse(ctx, m, o) {
      const x = o.x, y = o.y, rock = darken(m.groundColors[1], 0.45);
      let g = `<path d="M${x - 34} ${y + 30} Q${x - 26} ${y - 2} ${x - 6} ${y + 2} Q${x + 14} ${y - 6} ${x + 30} ${y + 8} Q${x + 44} ${y + 16} ${x + 46} ${y + 30}Z" fill="${rock}"/>`;
      if (!ctx.still) {
        g += `<polygon${A(ctx, 'beam', 6, 0, origin(x, y - 76))} points="${x},${y - 76} ${x - 190},${y - 110} ${x - 190},${y - 50}" fill="${vgrad(ctx, 'beam', [[0, '#fff6c8', 0.55], [1, '#fff6c8', 0]])}"/>`;
      }
      const tw = (t) => [x - 12 + t * 4, x + 12 - t * 4];
      const [l0, r0] = tw(0), [l1, r1] = tw(1);
      g += `<polygon points="${l0},${y + 4} ${r0},${y + 4} ${r1},${y - 66} ${l1},${y - 66}" fill="#ffffff"/>`;
      g += `<polygon points="${f(l0 + 0.6)},${y - 16} ${f(r0 - 0.6)},${y - 16} ${f(r0 - 1.7)},${y - 34} ${f(l0 + 1.7)},${y - 34}" fill="#d64545"/>`;
      g += `<polygon points="${f(l0 + 2.3)},${y - 50} ${f(r0 - 2.3)},${y - 50} ${f(r0 - 3.2)},${y - 64} ${f(l0 + 3.2)},${y - 64}" fill="#d64545"/>`;
      g += `<rect x="${x - 10}" y="${y - 70}" width="20" height="4" fill="#2d3a40"/>`;
      g += `<rect x="${x - 6}" y="${y - 82}" width="12" height="12" fill="#fff1a8"/>`;
      g += `<circle cx="${x}" cy="${y - 76}" r="12" fill="#fff1a8" opacity=".35"/>`;
      g += `<path d="M${x - 8} ${y - 82} L${x} ${y - 90} L${x + 8} ${y - 82}Z" fill="#2d3a40"/>`;
      return g;
    },

    // Yelkanli qayiq.
    boat(ctx, m, o) {
      const { x, y } = o, s = o.s || 1;
      return `<g${A(ctx, 'bob', 4.5, ctx.R() * 4)}>` +
        `<path d="M${f(x - 16 * s)} ${f(y)} L${f(x + 16 * s)} ${f(y)} L${f(x + 11 * s)} ${f(y + 6 * s)} L${f(x - 11 * s)} ${f(y + 6 * s)}Z" fill="#7a3b2a"/>` +
        `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x)}" y2="${f(y - 30 * s)}" stroke="#5a3a2a" stroke-width="1.2"/>` +
        `<path d="M${f(x + 1.5)} ${f(y - 29 * s)} L${f(x + 1.5)} ${f(y - 3 * s)} L${f(x + 15 * s)} ${f(y - 3 * s)}Z" fill="#ffffff"/>` +
        `<path d="M${f(x - 1.5)} ${f(y - 24 * s)} L${f(x - 1.5)} ${f(y - 3 * s)} L${f(x - 11 * s)} ${f(y - 3 * s)}Z" fill="#ffe7d6"/></g>`;
    },

    // Quyosh aksining suvdagi yo'lakchasi.
    sunPath(ctx, m) {
      const o = m.orb, R = ctx.R;
      let g = '';
      for (let i = 0; i < 16; i++) {
        const y = 298 + i * 6 + R() * 3, w = (14 + i * 2.6) * (0.5 + R() * 0.7);
        g += `<rect${A(ctx, 'tw', 1 + R() * 2, R() * 2)} x="${f(o.x - w / 2 + (R() - 0.5) * 10)}" y="${f(y)}" width="${f(w)}" height="1.6" rx=".8" fill="${lighten(o.color, 0.3)}" opacity=".8"/>`;
      }
      // Suv yuzasidagi yaltiroq uchqunlar.
      for (let i = 0; i < 18; i++) {
        const x = o.x + (R() - 0.5) * 160, y = 300 + R() * 90, s = 1.5 + R() * 2.5;
        g += `<path${A(ctx, 'tw', 0.6 + R() * 1.2, R() * 2)} d="M${f(x)} ${f(y - s)} L${f(x + 0.4)} ${f(y - 0.4)} L${f(x + s)} ${f(y)} L${f(x + 0.4)} ${f(y + 0.4)} L${f(x)} ${f(y + s)} L${f(x - 0.4)} ${f(y + 0.4)} L${f(x - s)} ${f(y)} L${f(x - 0.4)} ${f(y - 0.4)}Z" fill="#ffffff"/>`;
      }
      return g;
    },

    // Fudziyama uslubidagi uzoq tog'.
    fuji(ctx, m) {
      const c = mix(m.groundColors[1], m.sky[1], 0.45);
      return `<path d="M60 285 L170 168 Q200 150 230 168 L340 285Z" fill="${c}"/>` +
        `<path d="M170 168 Q200 150 230 168 L248 188 L234 184 L222 194 L208 182 L196 194 L184 182 L168 190 L152 188Z" fill="#ffffff"/>`;
    },

    // Torii darvozasi.
    torii(ctx, m, o) {
      const x = o.x, y = ctx.surface(x) + 8, r = '#c8323c', d = darken(r, 0.3);
      return `<rect x="${x - 26}" y="${y - 58}" width="6" height="58" fill="${r}"/><rect x="${x + 20}" y="${y - 58}" width="6" height="58" fill="${r}"/>` +
        `<rect x="${x - 26}" y="${y - 58}" width="2" height="58" fill="${d}"/><rect x="${x + 20}" y="${y - 58}" width="2" height="58" fill="${d}"/>` +
        `<rect x="${x - 32}" y="${y - 50}" width="64" height="5" fill="${r}"/>` +
        `<rect x="${x - 2}" y="${y - 58}" width="4" height="8" fill="${r}"/>` +
        `<path d="M${x - 40} ${y - 64} Q${x} ${y - 58} ${x + 40} ${y - 64} L${x + 36} ${y - 57} Q${x} ${y - 53} ${x - 36} ${y - 57}Z" fill="${r}"/>` +
        `<path d="M${x - 42} ${y - 66} Q${x} ${y - 60} ${x + 42} ${y - 66} L${x + 41} ${y - 63} Q${x} ${y - 57} ${x - 41} ${y - 63}Z" fill="#2b1a1e"/>`;
    },

    // Gullagan sakura daraxti.
    cherry(ctx, m, o) {
      const x = o.x, y = ctx.front(x) + 10, R = ctx.R, trunk = '#5a3442';
      let g = `<path d="M${x} ${y} C${x + 4} ${y - 30} ${x - 8} ${y - 50} ${x - 2} ${y - 80} M${x - 2} ${y - 62} Q${x - 30} ${y - 78} ${x - 50} ${y - 96} M${x} ${y - 70} Q${x + 30} ${y - 84} ${x + 44} ${y - 104} M${x - 2} ${y - 80} Q${x + 4} ${y - 100} ${x} ${y - 118}" stroke="${trunk}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      const cols = ['#ffb7c8', '#ff9db5', '#ffd3de', '#f48fab', '#ffffff'];
      for (let i = 0; i < 95; i++) {
        const a = R() * Math.PI * 2, d = Math.sqrt(R()), cx = x - 2 + Math.cos(a) * 62 * d, cy = y - 100 + Math.sin(a) * 34 * d;
        g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(4 + R() * 6)}" fill="${pick(cols, R)}" opacity="${f(0.75 + R() * 0.25)}"/>`;
      }
      return g;
    },

    // Shamol tegirmoni, parraklari aylanadi.
    windmill(ctx, m, o) {
      const x = o.x, y = ctx.surface(x) + 6, c = o.color || darken(m.groundColors[1], 0.35);
      const hx = x, hy = y - 62;
      let g = `<polygon points="${x - 12},${y} ${x + 12},${y} ${x + 7},${y - 58} ${x - 7},${y - 58}" fill="${c}"/>`;
      g += `<path d="M${x - 9} ${y - 58} Q${x} ${y - 72} ${x + 9} ${y - 58}Z" fill="${c}"/>`;
      g += `<rect x="${x - 3}" y="${y - 12}" width="6" height="12" fill="${lighten(c, 0.5)}"/>`;
      g += `<g${A(ctx, 'spin', 12, 0, origin(hx, hy))}>`;
      for (let k = 0; k < 4; k++) {
        g += `<g transform="rotate(${k * 90 + 20} ${hx} ${hy})"><line x1="${hx}" y1="${hy}" x2="${hx}" y2="${hy - 40}" stroke="${c}" stroke-width="1.5"/>` +
             `<rect x="${hx}" y="${hy - 40}" width="8" height="30" fill="${c}" opacity=".85"/>` +
             `<path d="M${hx} ${hy - 40} h8 M${hx} ${hy - 30} h8 M${hx} ${hy - 20} h8" stroke="${lighten(c, 0.5)}" stroke-width=".6"/></g>`;
      }
      return g + `</g><circle cx="${hx}" cy="${hy}" r="2.5" fill="${lighten(c, 0.5)}"/>`;
    },

    // Yolg'iz katta daraxt silueti.
    tree(ctx, m, o) {
      const x = o.x, y = ctx.front(x) + 6, c = o.color || darken(m.groundColors[1], 0.35), R = ctx.R;
      let g = `<path d="M${x - 5} ${y} C${x - 3} ${y - 40} ${x - 10} ${y - 60} ${x - 30} ${y - 80} M${x + 4} ${y} C${x + 2} ${y - 40} ${x + 12} ${y - 70} ${x + 34} ${y - 86} M${x} ${y - 40} Q${x + 2} ${y - 70} ${x} ${y - 100}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      for (let i = 0; i < 26; i++) {
        const cx = x + (R() - 0.5) * 120, cy = y - 92 + (R() - 0.5) * 50;
        g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(10 + R() * 14)}" fill="${c}"/>`;
      }
      return g;
    },

    // Tungi deraza tokchasi: mushuk, choy va gul (lofi).
    sill(ctx, m) {
      const c = '#0b0d1f', warm = m.accent;
      let g = `<rect y="372" width="400" height="28" fill="${c}"/><rect y="368" width="400" height="6" fill="#151935"/>`;
      // Mushuk.
      g += `<path d="M262 368 C258 350 262 336 274 330 L272 318 L280 326 L288 326 L296 318 L294 332 C304 338 306 352 300 368Z" fill="${c}"/>`;
      g += `<path d="M300 366 Q322 366 320 350 Q318 340 326 338" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      g += `<circle cx="279" cy="336" r="1.4" fill="${warm}"/><circle cx="289" cy="336" r="1.4" fill="${warm}"/>`;
      // Choy krujkasi va bug'i.
      g += `<rect x="110" y="352" width="18" height="16" rx="3" fill="${warm}"/><path d="M128 356 q7 0 7 5 q0 5 -7 5" stroke="${warm}" stroke-width="2.4" fill="none"/>`;
      g += smoke(ctx, 119, 348, 0.7, '#ffffff');
      // Gul tuvagi.
      g += `<path d="M52 368 L48 350 H72 L68 368Z" fill="#c66b4a"/>`;
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI / 2 + (k - 3) * 0.32;
        g += `<path d="M60 350 Q${f(60 + Math.cos(a) * 14)} ${f(350 + Math.sin(a) * 20)} ${f(60 + Math.cos(a) * 24)} ${f(350 + Math.sin(a) * 30)}" stroke="#2f6b4a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      }
      // Kitoblar taxlami.
      g += `<rect x="170" y="358" width="44" height="5" fill="#6a5acd"/><rect x="174" y="353" width="38" height="5" fill="#e07a5f"/><rect x="168" y="363" width="48" height="5" fill="#3d5a80"/>`;
      return g;
    },

    // Osilgan yorug'lik girlyandasi (lofi).
    fairyLights(ctx, m) {
      const R = ctx.R;
      let d = 'M-10 30 Q100 90 200 40 Q300 0 410 50';
      let g = `<path d="${d}" stroke="#0b0d1f" stroke-width="1" fill="none" opacity=".8"/>`;
      const qp = (t, p0, p1, p2) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
      for (let i = 0; i < 18; i++) {
        const seg = i < 9, t = ((i % 9) + 0.5) / 9;
        const x = seg ? qp(t, -10, 100, 200) : qp(t, 200, 300, 410);
        const y = seg ? qp(t, 30, 90, 40) : qp(t, 40, 0, 50);
        const c = pick(['#ffd27a', '#ffb86b', '#ff9fc6', '#a3e7ff'], R);
        g += `<circle${A(ctx, 'tw', 1.5 + R() * 2, R() * 2)} cx="${f(x)}" cy="${f(y + 5)}" r="5" fill="${c}" opacity=".25"/><circle cx="${f(x)}" cy="${f(y + 5)}" r="2.2" fill="${c}"/>`;
      }
      return g;
    },

    // Uchar yulduzlar (koinot).
    comets(ctx) {
      if (ctx.still) {
        return `<line x1="70" y1="60" x2="120" y2="85" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
      }
      let g = '';
      for (let i = 0; i < 3; i++) {
        const x = 40 + ctx.R() * 200, y = 20 + ctx.R() * 90;
        g += `<line${A(ctx, 'shoot', 5 + ctx.R() * 4, ctx.R() * 9)} x1="${f(x)}" y1="${f(y)}" x2="${f(x + 46)}" y2="${f(y + 22)}" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>`;
      }
      return g;
    },

    // Uzoq kichik sayyora va yo'ldosh.
    planets(ctx) {
      const p = rgrad(ctx, 'pp', [[0, '#bfe6ff'], [1, '#4a6bd6']], 'cx=".35" cy=".35" r=".8"');
      return `<circle cx="78" cy="96" r="16" fill="${p}"/><circle cx="352" cy="230" r="5" fill="#d9d2ff" opacity=".9"/>` +
        `<g${A(ctx, 'spin', 40, 0, origin(78, 96))}><circle cx="108" cy="96" r="3" fill="#ffffff" opacity=".85"/></g>`;
    },

    // Oy yuzasidagi bayroq va toshlar.
    flag(ctx, m) {
      const g = m.groundColors[1];
      return `<line x1="300" y1="336" x2="300" y2="300" stroke="#d9dcf0" stroke-width="1.6"/>` +
        `<path${A(ctx, 'wavex', 2.5, 0, origin(300, 302))} d="M300 300 h20 v12 h-20Z" fill="${m.accent}"/>` +
        `<ellipse cx="300" cy="337" rx="8" ry="2" fill="${darken(g, 0.3)}"/>` +
        `<path d="M60 352 q8 -10 18 0Z M140 340 q5 -7 12 0Z M220 358 q10 -12 22 0Z" fill="${lighten(g, 0.15)}"/>`;
    },

    // Yassi tepali uzoq qoyalar (sahro).
    mesas(ctx, m) {
      const c = mix(m.groundColors[2] || m.groundColors[1], m.sky[1], 0.4), d = darken(c, 0.12);
      return `<path d="M210 270 L226 218 L300 218 L318 270Z" fill="${c}"/><path d="M226 218 L300 218 L296 226 L230 226Z" fill="${d}"/>` +
        `<path d="M320 270 L332 236 L372 236 L386 270Z" fill="${c}"/><path d="M332 236 L372 236 L370 242 L334 242Z" fill="${d}"/>` +
        `<path d="M30 270 L40 244 L66 244 L74 270Z" fill="${c}"/>`;
    },

    // Kaktuslar.
    cacti(ctx, m) {
      const c = '#3f5a2a';
      const one = (x, y, h) => {
        const w = h / 9;
        return `<path d="M${x} ${y} V${y - h}" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="round"/>` +
          `<path d="M${x} ${f(y - h * 0.45)} H${f(x - h * 0.22)} V${f(y - h * 0.75)}" stroke="${c}" stroke-width="${f(w * 0.75)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M${x} ${f(y - h * 0.3)} H${f(x + h * 0.2)} V${f(y - h * 0.62)}" stroke="${c}" stroke-width="${f(w * 0.75)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      };
      return one(70, ctx.front(70) + 14, 70) + one(330, ctx.front(330) + 10, 46) + one(250, ctx.surface(250) + 4, 24);
    },

    // Qarag'ay daraxtlari (qorli yoki oddiy).
    pines(ctx, m, o) {
      const R = ctx.R, c = o.color, snow = o.snow;
      let g = '';
      const xs = o.xs || [8, 34, 360, 384];
      xs.forEach(x => {
        const y = o.y || 400, h = 90 + R() * 60, w = h * 0.26;
        for (let k = 0; k < 4; k++) {
          const ty = y - h + k * h * 0.2, bw = w * (0.45 + k * 0.22), by = ty + h * 0.32;
          g += `<polygon points="${f(x)},${f(ty)} ${f(x + bw)},${f(by)} ${f(x - bw)},${f(by)}" fill="${c}"/>`;
          if (snow) g += `<polygon points="${f(x)},${f(ty)} ${f(x + bw * 0.6)},${f(ty + h * 0.2)} ${f(x + bw * 0.2)},${f(ty + h * 0.16)} ${f(x - bw * 0.15)},${f(ty + h * 0.2)} ${f(x - bw * 0.6)},${f(ty + h * 0.19)}" fill="#ffffff" opacity=".9"/>`;
        }
        g += `<rect x="${f(x - 2.5)}" y="${f(y - h * 0.1)}" width="5" height="${f(h * 0.1)}" fill="${darken(c, 0.3)}"/>`;
      });
      return g;
    },

    // Iridestsent pufakchalar (Y2K).
    bubbles(ctx) {
      const R = ctx.R;
      const g = rgrad(ctx, 'bub', [[0, '#ffffff', 0.9], [0.45, '#c9f1ff', 0.25], [0.8, '#ff9ff3', 0.35], [1, '#9b8cff', 0.7]], 'cx=".35" cy=".3" r=".75"');
      let o = '';
      for (let i = 0; i < 7; i++) {
        const x = 30 + R() * 340, y = 40 + R() * 180, r = 8 + R() * 20;
        o += `<g${A(ctx, 'bob', 5 + R() * 4, R() * 5)}><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${g}"/><ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.4)}" rx="${f(r * 0.28)}" ry="${f(r * 0.16)}" fill="#ffffff" opacity=".9" transform="rotate(-30 ${f(x - r * 0.35)} ${f(y - r * 0.4)})"/></g>`;
      }
      // Xrom yulduzlar.
      const chrome = vgrad(ctx, 'chr', [[0, '#ffffff'], [0.5, '#b9c3d6'], [0.55, '#7f8aa3'], [1, '#e6ecf7']]);
      [[70, 210, 14], [330, 80, 10], [300, 230, 7]].forEach(([x, y, s]) => {
        o += `<path d="M${x} ${y - s * 2} Q${x} ${y} ${x + s * 2} ${y} Q${x} ${y} ${x} ${y + s * 2} Q${x} ${y} ${x - s * 2} ${y} Q${x} ${y} ${x} ${y - s * 2}Z" fill="${chrome}" stroke="#ffffff" stroke-width=".8"/>`;
      });
      return o;
    },

    // Yarimton nuqtalar (brutalizm).
    halftone(ctx, m) {
      const pid = ctx.id + 'ht';
      ctx.defs.push(`<pattern id="${pid}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="#000000"/></pattern>`);
      return `<circle cx="${m.orb.x}" cy="${m.orb.y}" r="${m.orb.r}" fill="url(#${pid})" opacity=".35"/>` +
        `<rect x="250" y="40" width="120" height="14" fill="#000000"/><rect x="250" y="60" width="80" height="14" fill="#000000"/>` +
        `<rect x="20" y="20" width="40" height="40" fill="url(#${pid})"/>`;
    },

    // Minimal: orbning yumshoq soyasi.
    shadow(ctx, m) {
      return `<ellipse cx="${m.orb.x}" cy="304" rx="${m.orb.r * 0.9}" ry="5" fill="#000000" opacity=".12"/>`;
    },

    // Plyonka chiziqlari (eski kino).
    scratches(ctx) {
      if (ctx.still) return '';
      let g = '';
      for (let i = 0; i < 3; i++) {
        g += `<line${A(ctx, 'flick', 0.4 + ctx.R() * 0.6, ctx.R())} x1="${f(40 + ctx.R() * 320)}" y1="0" x2="${f(40 + ctx.R() * 320)}" y2="400" stroke="#3a2a1c" stroke-width=".6" opacity=".35"/>`;
      }
      return g;
    }
  };

  /* ---------- Qo'shimcha detallar (2-to'plam) ---------- */
  Object.assign(props, {
    // Xira kamalak.
    rainbow(ctx, m, o) {
      const cx = o.x || 200, cy = o.y || 330, r0 = o.r || 170, op = o.opacity || 0.32;
      const cols = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'];
      return `<g opacity="${op}" fill="none" stroke-width="6">` + cols.map((c, i) => {
        const r = r0 - i * 6;
        return `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}" stroke="${c}"/>`;
      }).join('') + '</g>';
    },

    // Iliq nurli ko'cha chiroqlari.
    lamps(ctx, m, o) {
      const c = o.color || '#ffd58a', post = o.post || darken(m.groundColors[1], 0.5);
      return (o.xs || [60, 330]).map(x => {
        const y = (o.y || (ctx.front ? ctx.front(x) : 360)) + 6, h = o.h || 52;
        return `<circle${A(ctx, 'tw', 3 + ctx.R() * 2, ctx.R() * 2)} cx="${x + 8}" cy="${y - h + 6}" r="22" fill="${rgrad(ctx, 'lg' + x, [[0, c, 0.6], [1, c, 0]])}"/>` +
          `<rect x="${x - 1.5}" y="${y - h}" width="3" height="${h}" fill="${post}"/>` +
          `<rect x="${x - 4}" y="${y - 4}" width="8" height="4" fill="${post}"/>` +
          `<path d="M${x} ${y - h} q0 -6 8 -6" stroke="${post}" stroke-width="2.4" fill="none"/>` +
          `<path d="M${x + 4} ${y - h - 2} h8 l-2 8 h-4z" fill="${post}"/>` +
          `<rect x="${x + 5.5}" y="${y - h + 2}" width="5" height="4" fill="${c}"/>`;
      }).join('');
    },

    // Yaylovdagi qo'ylar.
    sheep(ctx, m, o) {
      return (o.xs || [150, 205]).map((x, i) => {
        const y = ctx.front(x) + 18 + i * 6, s = o.s || 1, dir = i % 2 ? -1 : 1;
        let g = `<g transform="translate(${x} ${f(y)}) scale(${s * dir} ${s})">`;
        g += `<path d="M-6 0 v7 M-2 0 v7 M4 0 v7 M8 0 v7" stroke="#3a3330" stroke-width="1.8" stroke-linecap="round"/>`;
        [[-6, -4, 6], [0, -6, 7], [6, -4, 6], [-3, -9, 5.5], [4, -9, 5.5], [1, -1, 6]].forEach(([cx, cy, r]) => {
          g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fffaf2"/>`;
        });
        g += `<ellipse cx="13" cy="-6" rx="4.5" ry="3.4" fill="#3a3330"/><ellipse cx="11" cy="-9" rx="2" ry="1" fill="#3a3330" transform="rotate(-30 11 -9)"/>`;
        return g + '</g>';
      }).join('');
    },

    // Qo'ziqorinlar.
    mushrooms(ctx, m, o) {
      return (o.xs || [36, 118, 352]).map(x => {
        const y = ctx.front(x) + 22 + ctx.R() * 10, s = 0.8 + ctx.R() * 0.6;
        return `<g transform="translate(${x} ${f(y)}) scale(${f(s)})"><path d="M-2.5 0 q-1 -6 0 -9 h5 q1 3 0 9z" fill="#f6ead8"/>` +
          `<path d="M-9 -8 q9 -12 18 0z" fill="#d6402f"/><circle cx="-3" cy="-11" r="1.4" fill="#fff"/><circle cx="3" cy="-12" r="1.1" fill="#fff"/><circle cx="5" cy="-9.5" r=".9" fill="#fff"/></g>`;
      }).join('');
    },

    // Telefon ustunlari, simlar va simdagi qushlar.
    poles(ctx, m, o) {
      const c = o.color || darken(m.groundColors[1], 0.55), xs = o.xs || [40, 180, 330];
      const ys = xs.map(x => ctx.surface(x) + 8);
      let g = '';
      xs.forEach((x, i) => {
        g += `<rect x="${x - 1.6}" y="${ys[i] - 92}" width="3.2" height="92" fill="${c}"/><rect x="${x - 12}" y="${ys[i] - 86}" width="24" height="2.4" fill="${c}"/>`;
      });
      for (let i = 0; i < xs.length - 1; i++) {
        [-10, 10].forEach(dx => {
          const x1 = xs[i] + dx, y1 = ys[i] - 85, x2 = xs[i + 1] + dx, y2 = ys[i + 1] - 85;
          g += `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 14} ${x2} ${y2}" stroke="${c}" stroke-width=".8" fill="none"/>`;
        });
        // Simda o'tirgan qushchalar.
        for (let k = 0; k < 3; k++) {
          const t = 0.3 + k * 0.15, x1 = xs[i] + 10, x2 = xs[i + 1] + 10, y1 = ys[i] - 85, y2 = ys[i + 1] - 85;
          const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
          const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 14) + t * t * y2;
          if (ctx.R() < 0.7) g += `<ellipse cx="${f(bx)}" cy="${f(by - 2.6)}" rx="2.6" ry="2.2" fill="${c}"/><circle cx="${f(bx + 2)}" cy="${f(by - 4.6)}" r="1.3" fill="${c}"/>`;
        }
      }
      return g;
    },

    // Golografik reklama paneli (cyberpunk).
    holo(ctx, m) {
      const c = '#05d9e8', x = 38, y = 150, w = 96, h = 58;
      let g = `<g opacity=".9"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" opacity=".12" stroke="${c}" stroke-width="1.2"/>`;
      for (let k = 2; k < h; k += 3) g += `<line x1="${x}" y1="${y + k}" x2="${x + w}" y2="${y + k}" stroke="${c}" stroke-width=".4" opacity=".35"/>`;
      g += `<rect x="${x + 8}" y="${y + 10}" width="44" height="7" fill="#ff2a6d"/><rect x="${x + 8}" y="${y + 22}" width="70" height="3" fill="${c}"/><rect x="${x + 8}" y="${y + 29}" width="56" height="3" fill="${c}" opacity=".7"/>`;
      g += `<circle cx="${x + 78}" cy="${y + 16}" r="8" fill="none" stroke="#fcee0a" stroke-width="1.4"/><path d="M${x + 74} ${y + 16} l3 3 l5 -6" stroke="#fcee0a" stroke-width="1.4" fill="none"/>`;
      g += `<rect${A(ctx, 'scan', 3, 0)} x="${x}" y="${y}" width="${w}" height="6" fill="${c}" opacity=".35"/>`;
      g += `<path d="M${x + 20} ${y + h} L${x + 12} ${y + h + 40} M${x + w - 20} ${y + h} L${x + w - 12} ${y + h + 40}" stroke="#08050f" stroke-width="2"/></g>`;
      return g;
    },

    // Suvdan chiqqan kit dumi va sachrashlar.
    whale(ctx, m, o) {
      const x = o.x || 250, y = o.y || 330, c = darken(m.groundColors[1], 0.35);
      return `<g${A(ctx, 'bob', 3.5, 1)}><path d="M${x} ${y} C${x - 2} ${y - 12} ${x - 4} ${y - 18} ${x - 18} ${y - 26} C${x - 8} ${y - 26} ${x - 2} ${y - 22} ${x + 1} ${y - 16} C${x + 4} ${y - 22} ${x + 10} ${y - 26} ${x + 20} ${y - 26} C${x + 6} ${y - 18} ${x + 4} ${y - 12} ${x + 3} ${y}Z" fill="${c}"/>` +
        `<path d="M${x - 18} ${y - 26} q6 3 12 1" stroke="${lighten(c, 0.3)}" stroke-width="1" fill="none"/></g>` +
        `<path d="M${x - 12} ${y + 1} q12 -5 26 0" stroke="#ffffff" stroke-width="1.6" fill="none" opacity=".8"/>` +
        [[-14, -8], [-8, -14], [12, -10], [18, -5]].map(([dx, dy]) => `<circle${A(ctx, 'tw', 0.8, ctx.R())} cx="${x + dx}" cy="${y + dy}" r="1.3" fill="#ffffff"/>`).join('');
    },

    // Osilgan qog'oz fonarlar (sakura).
    lanterns(ctx, m) {
      let g = `<path d="M-10 46 Q120 92 250 58 T410 70" stroke="#5a3442" stroke-width="1" fill="none"/>`;
      const qp = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.6) / 7.2, x = qp(t, -10, 120, 250), y = qp(t, 46, 92, 58);
        const xx = i < 5 ? x : 250 + (i - 4) * 50, yy = i < 5 ? y : 58 + (i - 4) * 4;
        g += `<g${A(ctx, 'sway', 3 + ctx.R() * 2, ctx.R() * 3, origin(xx, yy))}><line x1="${f(xx)}" y1="${f(yy)}" x2="${f(xx)}" y2="${f(yy + 6)}" stroke="#5a3442" stroke-width=".8"/>` +
          `<circle cx="${f(xx)}" cy="${f(yy + 15)}" r="14" fill="#ff7a59" opacity=".18"/>` +
          `<rect x="${f(xx - 7)}" y="${f(yy + 6)}" width="14" height="18" rx="6" fill="#e2453c"/>` +
          `<path d="M${f(xx - 7)} ${f(yy + 12)} h14 M${f(xx - 7)} ${f(yy + 18)} h14" stroke="#b8302a" stroke-width=".7"/>` +
          `<rect x="${f(xx - 4)}" y="${f(yy + 5)}" width="8" height="2" fill="#3a2028"/><rect x="${f(xx - 4)}" y="${f(yy + 23)}" width="8" height="2" fill="#3a2028"/>` +
          `<line x1="${f(xx)}" y1="${f(yy + 25)}" x2="${f(xx)}" y2="${f(yy + 31)}" stroke="#f6c343" stroke-width="1"/></g>`;
      }
      return g;
    },

    // Uchayotgan samolyot chiroqlari.
    plane(ctx) {
      const y = 70, x = ctx.still ? 180 : 0;
      return `<g${A(ctx, 'drift', 26, 8)}><path d="M${x} ${y} h14 l4 -2 h-3 l-6 -4 h-3 l3 4 h-6 l-2 -2 h-2 l1 4z" fill="#0b0d1f" opacity=".9"/>` +
        `<circle${A(ctx, 'blink', 1.2, 0)} cx="${x + 18}" cy="${y - 1}" r="1.3" fill="#ff4d4d"/><circle${A(ctx, 'blink', 1.2, 0.6)} cx="${x}" cy="${y}" r="1.1" fill="#ffffff"/></g>`;
    },

    // Suzib yurgan kosmonavt.
    astronaut(ctx, m, o) {
      const x = o.x || 110, y = o.y || 220;
      const visor = vgrad(ctx, 'visor', [[0, '#4a6bd6'], [0.6, '#1a1d4a'], [1, '#ff9a6b']]);
      return `<g${A(ctx, 'floaty', 9, 0, origin(x, y))}>` +
        `<path d="M${x + 10} ${y + 12} Q${x + 60} ${y + 60} ${x + 190} ${y + 80}" stroke="#d9dcf0" stroke-width="1" fill="none" stroke-dasharray="3 3" opacity=".6"/>` +
        `<rect x="${x - 15}" y="${y - 2}" width="12" height="22" rx="4" fill="#c9cde6"/>` +
        `<rect x="${x - 8}" y="${y}" width="20" height="24" rx="8" fill="#f4f5fb"/>` +
        `<path d="M${x - 6} ${y + 6} q-12 4 -14 14 M${x + 10} ${y + 6} q12 -2 16 -12" stroke="#f4f5fb" stroke-width="6" stroke-linecap="round" fill="none"/>` +
        `<path d="M${x - 2} ${y + 22} l-4 14 M${x + 7} ${y + 22} l5 13" stroke="#f4f5fb" stroke-width="7" stroke-linecap="round"/>` +
        `<rect x="${x - 3}" y="${y + 8}" width="10" height="7" rx="1.5" fill="#a08cff"/><circle cx="${x}" cy="${y + 11.5}" r="1" fill="#ffd23f"/><circle cx="${x + 4}" cy="${y + 11.5}" r="1" fill="#ff2a6d"/>` +
        `<circle cx="${x + 2}" cy="${y - 10}" r="12" fill="#f4f5fb"/><ellipse cx="${x + 4}" cy="${y - 10}" rx="8.5" ry="7" fill="${visor}"/>` +
        `<ellipse cx="${x + 1}" cy="${y - 13}" rx="3" ry="1.6" fill="#ffffff" opacity=".7" transform="rotate(-25 ${x + 1} ${y - 13})"/></g>`;
    },

    // Tuyalar karvoni silueti.
    camels(ctx, m, o) {
      const c = o.color || darken(m.groundColors[0], 0.55);
      return (o.xs || [250, 280, 312]).map((x, i) => {
        const y = ctx.surface(x) + 1, s = 0.55 - i * 0.04;
        return `<g transform="translate(${x} ${f(y)}) scale(${f(s)})" fill="${c}" stroke="${c}">` +
          `<path d="M-14 -16 q4 -14 12 -6 q6 -10 12 0 q4 2 4 8 h-28z" stroke="none"/>` +
          `<path d="M12 -12 q8 -6 8 -18 l6 -2 l2 4 l-5 2 q-1 12 -9 18z" stroke="none"/>` +
          `<path d="M-12 -10 v12 M-6 -10 v12 M6 -10 v12 M11 -10 v12" stroke-width="2.4" fill="none"/>` +
          (i === 0 ? `<path d="M-2 -24 q2 -8 6 0z M0 -30 a3 3 0 1 0 .1 0" stroke="none"/>` : '') + '</g>';
      }).join('');
    },

    // Bug'u silueti.
    deer(ctx, m, o) {
      const x = o.x || 300, y = ctx.front(x) + 18, c = o.color || darken(m.groundColors[1], 0.5);
      return `<g fill="${c}" stroke="${c}"><ellipse cx="${x}" cy="${y - 20}" rx="16" ry="8" stroke="none"/>` +
        `<path d="M${x + 10} ${y - 24} l8 -16 l6 2 l-6 16z" stroke="none"/><ellipse cx="${x + 22}" cy="${y - 41}" rx="6" ry="3.6" stroke="none"/>` +
        `<path d="M${x - 12} ${y - 14} v14 M${x - 6} ${y - 14} v14 M${x + 7} ${y - 14} v14 M${x + 12} ${y - 14} v14" stroke-width="2.2" fill="none"/>` +
        `<path d="M${x + 19} ${y - 44} l-4 -10 m2 5 l-5 -2 M${x + 22} ${y - 44} l2 -11 m-1 5 l5 -3" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
        `<path d="M${x - 16} ${y - 22} l-4 -3" stroke-width="2" fill="none"/></g>`;
    },

    // Qorbobo (qor odam).
    snowman(ctx, m, o) {
      const x = o.x || 170, y = (o.y || ctx.front(x)) + 24;
      return `<ellipse cx="${x}" cy="${y + 2}" rx="20" ry="4" fill="#5f85ad" opacity=".25"/>` +
        `<circle cx="${x}" cy="${y - 13}" r="15" fill="#ffffff"/><circle cx="${x}" cy="${y - 36}" r="11" fill="#ffffff"/><circle cx="${x}" cy="${y - 53}" r="8" fill="#ffffff"/>` +
        `<path d="M${x - 15} ${y - 13} a15 15 0 0 0 30 0" fill="#dfe9f3"/>` +
        `<rect x="${x - 9}" y="${y - 47}" width="18" height="4" rx="2" fill="#d6402f"/><rect x="${x + 3}" y="${y - 45}" width="4" height="12" rx="2" fill="#d6402f"/>` +
        `<path d="M${x - 8} ${y - 60} h16 M${x - 5} ${y - 60} v-9 h10 v9" fill="#1d3557" stroke="#1d3557" stroke-width="2"/>` +
        `<circle cx="${x - 3}" cy="${y - 55}" r="1.2" fill="#1d3557"/><circle cx="${x + 3}" cy="${y - 55}" r="1.2" fill="#1d3557"/>` +
        `<path d="M${x} ${y - 52} l8 2 l-8 1z" fill="#ff8a3d"/>` +
        `<circle cx="${x}" cy="${y - 36}" r="1.3" fill="#1d3557"/><circle cx="${x}" cy="${y - 30}" r="1.3" fill="#1d3557"/>` +
        `<path d="M${x - 10} ${y - 38} l-14 -8 m6 3 l-2 -6 M${x + 10} ${y - 38} l14 -10 m-5 3 l4 -5" stroke="#6b4a33" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    },

    // Ichi yoritilgan chodir va gulxan (shimol shu'lasi).
    camp(ctx, m) {
      const x = 286, y = 378;
      let g = `<path d="M150 400 Q230 356 320 362 T430 352 V400Z" fill="#03090d"/>`;
      g += `<circle cx="${x - 40}" cy="${y - 4}" r="40" fill="${rgrad(ctx, 'fire', [[0, '#ffb347', 0.45], [1, '#ff7a1a', 0]])}"${A(ctx, 'tw', 0.6, 0)}/>`;
      g += `<path d="M${x} ${y} L${x + 26} ${y - 38} L${x + 52} ${y}Z" fill="#ffb347"/><path d="M${x + 22} ${y} L${x + 26} ${y - 22} L${x + 30} ${y}Z" fill="#fff1c9"/>`;
      g += `<path d="M${x} ${y} L${x + 26} ${y - 38} L${x + 30} ${y - 30}" stroke="#3a2010" stroke-width="1.6" fill="none"/>`;
      const fx = x - 40, fy = y;
      g += `<path d="M${fx - 9} ${fy} l18 -4 M${fx - 9} ${fy - 4} l18 4" stroke="#4a2a18" stroke-width="3" stroke-linecap="round"/>`;
      g += `<path${A(ctx, 'flame', 0.5, 0, origin(fx, fy))} d="M${fx} ${fy - 3} c-7 -4 -6 -12 0 -20 c1 6 7 8 6 14 c-1 4 -3 6 -6 6z" fill="#ff8a1a"/>`;
      g += `<path${A(ctx, 'flame', 0.4, 0.2, origin(fx, fy))} d="M${fx} ${fy - 3} c-4 -3 -3 -8 0 -12 c1 4 4 5 3 9 c0 2 -1 3 -3 3z" fill="#ffe27a"/>`;
      for (let i = 0; i < 8; i++) {
        g += `<circle${A(ctx, 'ember', 2 + ctx.R() * 2, ctx.R() * 3)} cx="${f(fx + (ctx.R() - 0.5) * 8)}" cy="${fy - 14}" r="${f(0.6 + ctx.R())}" fill="#ffb347"/>`;
      }
      return g;
    }
  });

  // Kapalaklar (zarracha sifatida).
  function butterflies(m, ctx) {
    const R = ctx.R, cols = m.butterflyColors || ['#ff8fb1', '#ffd166', '#9b8cff', '#ffffff'];
    let o = '';
    for (let i = 0; i < 6; i++) {
      const x = 30 + R() * 340, y = 180 + R() * 150, c = pick(cols, R);
      o += `<g${A(ctx, 'bfly', 6 + R() * 6, R() * 6)}><g${A(ctx, 'flapx', 0.25 + R() * 0.15, R(), origin(x, y))}>` +
        `<ellipse cx="${f(x - 3)}" cy="${f(y - 2)}" rx="3.4" ry="2.6" fill="${c}"/><ellipse cx="${f(x + 3)}" cy="${f(y - 2)}" rx="3.4" ry="2.6" fill="${c}"/>` +
        `<ellipse cx="${f(x - 2.4)}" cy="${f(y + 2)}" rx="2.2" ry="1.8" fill="${c}"/><ellipse cx="${f(x + 2.4)}" cy="${f(y + 2)}" rx="2.2" ry="1.8" fill="${c}"/></g>` +
        `<rect x="${f(x - 0.5)}" y="${f(y - 4)}" width="1" height="8" rx=".5" fill="#3a2a2a"/></g>`;
    }
    return o;
  }

  // Mo'ri yoki krujkadan ko'tariluvchi tutun.
  function smoke(ctx, x, y, s, color) {
    const c = color || '#ffffff';
    if (ctx.still) {
      return `<circle cx="${f(x + 2)}" cy="${f(y - 6 * s)}" r="${f(3 * s)}" fill="${c}" opacity=".35"/><circle cx="${f(x + 5)}" cy="${f(y - 14 * s)}" r="${f(4 * s)}" fill="${c}" opacity=".22"/>`;
    }
    let g = '';
    for (let i = 0; i < 4; i++) {
      g += `<circle${A(ctx, 'smoke', 4, i)} cx="${f(x)}" cy="${f(y)}" r="${f(3 * s)}" fill="${c}"/>`;
    }
    return g;
  }

  /* ================= Yer turlari ================= */
  // Har bir funksiya `mid` (o'rta rekvizitlar) ni orqa va old qatlam orasiga qo'yadi.

  const grounds = {
    hills(m, ctx, mid) {
      const [a, b] = m.groundColors;
      const far = wave(250, 10, 0.017, 1.2), back = wave(286, 14, 0.013, 0.4), front = wave(336, 13, 0.019, 2.1);
      ctx.surface = back; ctx.front = front;
      const R = ctx.R, farC = mix(a, m.sky[1], 0.55);
      // Tepalik qirrasidagi yorug' chiziq.
      const crest = (fn, col) => {
        let d = '';
        for (let x = 0; x <= 400; x += 8) d += `${x ? 'L' : 'M'}${x} ${f(fn(x) + 0.8)} `;
        return `<path d="${d}" stroke="${lighten(col, 0.4)}" stroke-width="1.4" fill="none" opacity=".6"/>`;
      };
      // Uzoq tepalikdagi mayda daraxtlar va orqa tepalikdagi butalar.
      let trees = '';
      for (let x = 6; x < 400; x += 14 + R() * 26) {
        const y = far(x) + 2, h = 5 + R() * 6;
        trees += `<path d="M${f(x)} ${f(y)} v${f(-h * 0.4)}" stroke="${darken(farC, 0.15)}" stroke-width="1"/><ellipse cx="${f(x)}" cy="${f(y - h * 0.6)}" rx="${f(h * 0.35)}" ry="${f(h * 0.5)}" fill="${darken(farC, 0.1)}"/>`;
      }
      let bushes = '';
      for (let i = 0; i < 9; i++) {
        const x = R() * 400, y = back(x) + 6 + R() * 12, s = 3 + R() * 4;
        bushes += `<g fill="${darken(a, 0.12 + R() * 0.1)}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}"/><circle cx="${f(x + s * 0.9)}" cy="${f(y + 1)}" r="${f(s * 0.75)}"/><circle cx="${f(x - s * 0.8)}" cy="${f(y + 1.2)}" r="${f(s * 0.65)}"/></g>`;
      }
      return `<path d="${areaPath(far, 0, 400)}" fill="${farC}"/>` + trees +
        `<path d="${areaPath(back, 0, 400)}" fill="${vgrad(ctx, 'h1', [[0, lighten(a, 0.12)], [1, darken(a, 0.15)]])}"/>` +
        crest(back, a) + bushes +
        mid +
        `<path d="${areaPath(front, 0, 400)}" fill="${vgrad(ctx, 'h2', [[0, lighten(b, 0.06)], [1, darken(b, 0.22)]])}"/>` +
        crest(front, b);
    },

    dunes(m, ctx, mid) {
      const [a, b, c] = m.groundColors;
      const back = wave(282, 12, 0.012, 0.8), midL = wave(318, 16, 0.016, 2.4), front = wave(362, 10, 0.02, 0.2);
      ctx.surface = back; ctx.front = midL;
      // Qum tepaliklarining soyali tomoni.
      const ridge = (fn, col) => {
        let d = '';
        for (let x = 0; x <= 400; x += 8) d += `${x ? 'L' : 'M'}${x} ${f(fn(x))} `;
        return `<path d="${d}" stroke="${lighten(col, 0.35)}" stroke-width="1.2" fill="none" opacity=".7"/>`;
      };
      return `<path d="${areaPath(back, 0, 400)}" fill="${vgrad(ctx, 'd1', [[0, lighten(a, 0.1)], [1, darken(a, 0.08)]])}"/>` + ridge(back, a) +
        mid +
        `<path d="${areaPath(midL, 0, 400)}" fill="${vgrad(ctx, 'd2', [[0, b], [1, darken(b, 0.15)]])}"/>` + ridge(midL, b) +
        `<path d="${areaPath(front, 0, 400)}" fill="${vgrad(ctx, 'd3', [[0, c || b], [1, darken(c || b, 0.2)]])}"/>`;
    },

    waves(m, ctx, mid) {
      const [a, b] = m.groundColors;
      ctx.surface = () => 300; ctx.front = () => 300;
      const sea = `<rect y="292" width="400" height="108" fill="${vgrad(ctx, 'sea', [[0, lighten(a, 0.25)], [1, darken(b, 0.25)]])}"/>`;
      const layers = [[300, a, 0.55, 11], [322, b, 0.7, 8], [348, a, 0.85, 6], [374, darken(b, 0.1), 1, 4]].map(([y, c, op, d], k) => {
        let p = `M-400 ${y}`;
        for (let x = -400; x < 800; x += 100) p += ` q25 ${k % 2 ? 7 : -7} 50 0 t50 0`;
        let foam = '';
        for (let x = -400; x < 800; x += 100) foam += `M${x + 18} ${y - 4.6} q7 -2.2 14 0 `;
        return `<g${A(ctx, 'wave', d, 0)}><path d="${p} V400 H-400Z" fill="${c}" opacity="${op}"/><path d="${foam}" stroke="#ffffff" stroke-width="1.2" fill="none" opacity=".55" stroke-linecap="round"/></g>`;
      });
      return sea + layers[0] + mid + layers.slice(1).join('');
    },

    grid(m, ctx, mid) {
      const [a, b] = m.groundColors;
      let o = `<rect y="250" width="400" height="150" fill="${vgrad(ctx, 'gr', [[0, darken(a, 0.25)], [1, a]])}"/>`;
      o += `<rect y="246" width="400" height="8" fill="${b}" opacity=".35"/>`;
      for (let k = 1; k < 14; k++) {
        const y = 250 + 150 * (k / 13) ** 2;
        o += `<line x1="0" x2="400" y1="${f(y)}" y2="${f(y)}" stroke="${b}" stroke-width="${f(0.6 + k * 0.12)}"/>`;
      }
      for (let x = -800; x <= 1200; x += 60) {
        o += `<line x1="200" y1="250" x2="${x}" y2="400" stroke="${b}" stroke-width="1.2"/>`;
      }
      ctx.surface = () => 250; ctx.front = () => 300;
      return mid + o;
    },

    city(m, ctx, mid) {
      const [a, b] = m.groundColors, R = ctx.R;
      // Orqa qator: xira, uzoq binolar.
      let back = '', x = -5;
      while (x < 400) {
        const w = 18 + R() * 26, h = 110 + R() * 150;
        back += `<rect x="${f(x)}" y="${f(400 - h)}" width="${f(w)}" height="${f(h)}" fill="${mix(a, m.sky[1], 0.35)}"/>`;
        if (R() < 0.3) back += `<line x1="${f(x + w / 2)}" y1="${f(400 - h)}" x2="${f(x + w / 2)}" y2="${f(400 - h - 14)}" stroke="${mix(a, m.sky[1], 0.35)}" stroke-width="1.2"/><circle${A(ctx, 'tw', 1.2, R())} cx="${f(x + w / 2)}" cy="${f(400 - h - 14)}" r="1.3" fill="#ff4d4d"/>`;
        x += w + 1;
      }
      // Old qator: derazali binolar.
      let front = '';
      x = -5;
      while (x < 400) {
        const w = 30 + R() * 40, h = 70 + R() * 150, y = 400 - h;
        front += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${a}"/>`;
        // Binoning yoritilgan cheti.
        front += `<rect x="${f(x)}" y="${f(y)}" width="1.2" height="${f(h)}" fill="${lighten(a, 0.18)}"/>`;
        // Tom detallari: suv minorasi, antenna yoki ventilyatsiya qutisi.
        const roof = R();
        if (roof < 0.22) {
          const rx = x + w * 0.55;
          front += `<path d="M${f(rx)} ${f(y)} l2 -10 M${f(rx + 12)} ${f(y)} l-2 -10" stroke="${a}" stroke-width="1.2"/>` +
                   `<rect x="${f(rx - 1)}" y="${f(y - 22)}" width="14" height="13" rx="2" fill="${a}"/>` +
                   `<path d="M${f(rx - 2)} ${f(y - 22)} L${f(rx + 6)} ${f(y - 30)} L${f(rx + 14)} ${f(y - 22)}Z" fill="${a}"/>`;
        } else if (roof < 0.45) {
          const ax = x + w * (0.3 + R() * 0.4);
          front += `<line x1="${f(ax)}" y1="${f(y)}" x2="${f(ax)}" y2="${f(y - 18 - R() * 16)}" stroke="${a}" stroke-width="1.2"/>` +
                   `<line x1="${f(ax - 5)}" y1="${f(y - 10)}" x2="${f(ax + 5)}" y2="${f(y - 10)}" stroke="${a}" stroke-width="1"/>`;
        } else if (roof < 0.7) {
          front += `<rect x="${f(x + w * 0.2)}" y="${f(y - 8)}" width="${f(w * 0.3)}" height="8" fill="${a}"/>`;
        }
        // Derazalar: iliq va sovuq chiroqlar, ba'zilarida parda.
        const cold = mix(b, '#ffffff', 0.55);
        for (let wy = y + 12; wy < 385; wy += 16) {
          for (let wx = x + 6; wx < x + w - 8; wx += 10) {
            if (R() < 0.42) {
              const col = R() < 0.8 ? b : cold;
              front += `<rect${R() < 0.12 ? A(ctx, 'flick', 1.6 + R() * 3, R() * 3) : ''} x="${f(wx)}" y="${f(wy)}" width="4.5" height="7" fill="${col}" opacity="${f(0.35 + R() * 0.65)}"/>`;
              if (R() < 0.18) front += `<rect x="${f(wx)}" y="${f(wy)}" width="4.5" height="3" fill="${a}" opacity=".55"/>`;
            }
          }
        }
        x += w + 2;
      }
      ctx.surface = () => 300; ctx.front = () => 360;
      return back + mid + front;
    },

    blocks(m, ctx, mid) {
      const [a, b] = m.groundColors;
      ctx.surface = () => 300; ctx.front = () => 300;
      return mid + `<rect x="30" y="230" width="170" height="170" fill="${a}"/>` +
        `<polygon points="210,400 330,200 400,400" fill="${a}"/>` +
        `<rect x="60" y="60" width="90" height="90" fill="none" stroke="${a}" stroke-width="14"/>` +
        `<rect x="230" y="330" width="120" height="30" fill="${b}"/>` +
        `<rect x="0" y="380" width="400" height="20" fill="${a}"/>`;
    },

    line(m, ctx, mid) {
      const [a] = m.groundColors;
      ctx.surface = () => 300; ctx.front = () => 300;
      return mid + `<line x1="40" x2="360" y1="300" y2="300" stroke="${a}" stroke-width="4"/>` +
        `<rect x="70" y="250" width="18" height="50" fill="${a}"/>` +
        `<line x1="330" x2="360" y1="290" y2="290" stroke="${a}" stroke-width="1.5"/>`;
    },

    clouds(m, ctx, mid) {
      const [a, b] = m.groundColors, R = ctx.R;
      ctx.surface = () => 280; ctx.front = () => 320;
      let o = '';
      for (let i = 0; i < 9; i++) {
        const cx = R() * 440 - 20, cy = 250 + i * 18, s = 26 + R() * 30, col = i % 2 ? a : b;
        o += `<g${A(ctx, 'cloudmove', 10 + R() * 8, R() * 10)} fill="${col}">` +
             `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(s * 2)}" ry="${f(s * 0.8)}"/>` +
             `<ellipse cx="${f(cx - s * 0.6)}" cy="${f(cy - s * 0.5)}" rx="${f(s)}" ry="${f(s * 0.8)}"/>` +
             `<ellipse cx="${f(cx + s * 0.5)}" cy="${f(cy - s * 0.7)}" rx="${f(s * 1.1)}" ry="${f(s)}"/>` +
             `<ellipse cx="${f(cx + s * 0.2)}" cy="${f(cy + s * 0.25)}" rx="${f(s * 1.8)}" ry="${f(s * 0.35)}" fill="${darken(col, 0.06)}" opacity=".6"/></g>`;
        if (i === 3) o += mid;
      }
      return o;
    },

    // Tishli tog' tizmalari, cho'qqilarida qor.
    mountains(m, ctx, mid) {
      const [a, b] = m.groundColors, cap = m.capColor || '#ffffff', R = ctx.R;
      function ridge(base, amp, step, fill, caps, name) {
        const pts = [];
        for (let x = -20, k = 0; x <= 440; x += step * (0.7 + R() * 0.6), k++) {
          pts.push([x, k % 2 ? base - amp * (0.55 + R() * 0.45) : base - amp * (0.05 + R() * 0.15)]);
        }
        let o = `<polygon points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')} 460,400 -20,400" fill="${vgrad(ctx, name, [[0, lighten(fill, 0.08)], [1, darken(fill, 0.2)]])}"/>`;
        // Soyali yonbag'irlar.
        for (let i = 1; i < pts.length - 1; i += 2) {
          const [px, py] = pts[i], [rx, ry] = pts[i + 1];
          o += `<polygon points="${f(px)},${f(py)} ${f(rx)},${f(ry)} ${f(px + (rx - px) * 0.35)},${f(base + 10)}" fill="#000000" opacity=".1"/>`;
        }
        if (caps) {
          for (let i = 1; i < pts.length - 1; i += 2) {
            const [px, py] = pts[i], [lx, ly] = pts[i - 1], [rx, ry] = pts[i + 1], t = 0.28;
            const L = [px + (lx - px) * t, py + (ly - py) * t], Rr = [px + (rx - px) * t, py + (ry - py) * t];
            const midP = [(L[0] + Rr[0]) / 2, Math.max(L[1], Rr[1]) - 4];
            o += `<polygon points="${f(px)},${f(py)} ${f(Rr[0])},${f(Rr[1])} ${f(midP[0] + 6)},${f(midP[1] - 3)} ${f(midP[0])},${f(midP[1] + 2)} ${f(midP[0] - 6)},${f(midP[1] - 3)} ${f(L[0])},${f(L[1])}" fill="${cap}"/>`;
          }
        }
        return o;
      }
      ctx.surface = () => 335; ctx.front = () => 370;
      const far = `<polygon points="-20,300 40,240 90,270 150,215 210,262 260,228 320,268 380,222 440,300 440,400 -20,400" fill="${mix(a, m.sky[1], 0.5)}"/>`;
      if (m.lake) return far + ridge(m.lake - 10, 120, 60, a, true, 'm1');
      return far + ridge(310, 150, 60, a, true, 'm1') + mid + ridge(368, 90, 45, b, false, 'm2');
    },

    forest(m, ctx, mid) {
      const [a, b] = m.groundColors, R = ctx.R;
      const tree = (x, y, h, fill) => {
        const w = h * 0.32;
        return `<polygon points="${f(x)},${f(y - h)} ${f(x + w * 0.7)},${f(y - h * 0.55)} ${f(x + w * 0.45)},${f(y - h * 0.55)} ${f(x + w)},${f(y - h * 0.25)} ${f(x + w * 0.6)},${f(y - h * 0.25)} ${f(x + w * 1.25)},${f(y)} ${f(x - w * 1.25)},${f(y)} ${f(x - w * 0.6)},${f(y - h * 0.25)} ${f(x - w)},${f(y - h * 0.25)} ${f(x - w * 0.45)},${f(y - h * 0.55)} ${f(x - w * 0.7)},${f(y - h * 0.55)}" fill="${fill}"/>`;
      };
      const far = wave(286, 8, 0.02, 0.5), back = wave(318, 10, 0.016, 1.7), front = wave(368, 6, 0.02, 0.3);
      ctx.surface = back; ctx.front = front;
      const farC = mix(a, m.sky[1], 0.55), backC = mix(a, m.sky[1], 0.2);
      let o = `<path d="${areaPath(far, 0, 400)}" fill="${farC}"/>`;
      for (let x = -10; x < 420; x += 9 + R() * 8) o += tree(x, far(x) + 4, 22 + R() * 16, farC);
      o += `<path d="${areaPath(back, 0, 400)}" fill="${backC}"/>`;
      for (let x = -10; x < 420; x += 14 + R() * 12) o += tree(x, back(x) + 4, 34 + R() * 26, backC);
      o += mid;
      o += `<path d="${areaPath(front, 0, 400)}" fill="${vgrad(ctx, 'ff', [[0, b], [1, darken(b, 0.3)]])}"/>`;
      for (let x = -20; x < 430; x += 40 + R() * 40) {
        if (x > 150 && x < 250) continue; // markazda yo'lakcha uchun joy
        o += tree(x, front(x) + 6, 80 + R() * 60, b);
      }
      // Yo'lakcha.
      o += `<path d="M186 400 Q196 380 200 ${f(front(200) + 2)} Q206 380 226 400Z" fill="${lighten(b, 0.25)}" opacity=".55"/>`;
      return o;
    },

    // Oy yuzasi: katta egri ufq va kraterlar.
    moon(m, ctx, mid) {
      const [a, b] = m.groundColors, R = ctx.R;
      ctx.surface = () => 320; ctx.front = () => 340;
      let o = mid + `<circle cx="200" cy="760" r="460" fill="${vgrad(ctx, 'mn', [[0, lighten(a, 0.2)], [0.25, a], [1, darken(a, 0.3)]])}"/>`;
      o += `<path d="M-60 300 Q200 290 460 300" stroke="${lighten(a, 0.45)}" stroke-width="2" fill="none" opacity=".5"/>`;
      for (let i = 0; i < 12; i++) {
        const x = 10 + R() * 380, y = 322 + R() * 70, r = 4 + R() * 16 * (y / 400);
        o += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 0.32)}" fill="${b}"/>` +
             `<path d="M${f(x - r)} ${f(y)} A${f(r)} ${f(r * 0.32)} 0 0 0 ${f(x + r)} ${f(y)}" stroke="${lighten(a, 0.3)}" stroke-width="1" fill="none" opacity=".6"/>`;
      }
      return o;
    }
  };

  /* ================= Zarrachalar ================= */
  const particles = {
    stars(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 90; i++) {
        o += `<circle${A(ctx, 'tw', 1.5 + R() * 3, R() * 3)} cx="${f(R() * 400)}" cy="${f(R() * 250)}" r="${f(0.4 + R() * 1.3)}" fill="${pick(m.particleColor, R)}" opacity="${f(0.4 + R() * 0.6)}"/>`;
      }
      // Bir nechta yorqin, xochsimon yulduz.
      for (let i = 0; i < 4; i++) {
        const x = R() * 400, y = R() * 180, s = 3 + R() * 3;
        o += `<path${A(ctx, 'tw', 2 + R() * 2, R() * 2)} d="M${f(x)} ${f(y - s)} L${f(x + 0.6)} ${f(y - 0.6)} L${f(x + s)} ${f(y)} L${f(x + 0.6)} ${f(y + 0.6)} L${f(x)} ${f(y + s)} L${f(x - 0.6)} ${f(y + 0.6)} L${f(x - s)} ${f(y)} L${f(x - 0.6)} ${f(y - 0.6)}Z" fill="#ffffff"/>`;
      }
      return o;
    },
    sparkles(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 22; i++) {
        const x = R() * 400, y = R() * 270, s = 2.5 + R() * 6;
        const q = (px, py) => `Q${f(x)} ${f(y)} ${f(px)} ${f(py)}`;
        o += `<path${A(ctx, 'tw', 1.2 + R() * 2, R() * 2)} d="M${f(x)} ${f(y - s)} ${q(x + s, y)} ${q(x, y + s)} ${q(x - s, y)} ${q(x, y - s)}Z" fill="${pick(m.particleColor, R)}"/>`;
      }
      return o;
    },
    petals(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 34; i++) {
        const y = ctx.still ? R() * 400 : -10, x = R() * 420 - 40, rx = 3 + R() * 2.5;
        o += `<path${A(ctx, 'fall', 7 + R() * 7, R() * 14)} d="M${f(x - rx)} ${f(y)} Q${f(x)} ${f(y - rx * 0.9)} ${f(x + rx)} ${f(y)} Q${f(x + rx * 0.3)} ${f(y + 0.3)} ${f(x + rx * 0.6)} ${f(y + rx * 0.45)} Q${f(x)} ${f(y + rx * 0.8)} ${f(x - rx)} ${f(y)}Z" fill="${pick(m.particleColor, R)}" opacity="${f(0.75 + R() * 0.25)}"/>`;
      }
      return o;
    },
    leaves(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 26; i++) {
        const x = R() * 420 - 40, y = ctx.still ? R() * 400 : -10, s = 4.5 + R() * 4, c = pick(m.particleColor, R);
        o += `<g${A(ctx, 'fall', 8 + R() * 7, R() * 15)}><path d="M${f(x)} ${f(y - s)} Q${f(x + s)} ${f(y - s * 0.2)} ${f(x)} ${f(y + s)} Q${f(x - s)} ${f(y - s * 0.2)} ${f(x)} ${f(y - s)}Z" fill="${c}"/><path d="M${f(x)} ${f(y - s)} L${f(x)} ${f(y + s * 1.3)}" stroke="${darken(c, 0.35)}" stroke-width=".6"/></g>`;
      }
      return o;
    },
    snow(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 110; i++) {
        const y = ctx.still ? R() * 400 : -10, near = R() < 0.25;
        o += `<circle${A(ctx, 'snow', (near ? 6 : 10) + R() * 8, R() * 16)} cx="${f(R() * 440 - 20)}" cy="${f(y)}" r="${f(near ? 2 + R() * 1.6 : 0.8 + R() * 1.2)}" fill="${pick(m.particleColor, R)}" opacity="${f(near ? 0.95 : 0.6)}"/>`;
      }
      return o;
    },
    rain(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 90; i++) {
        const x = R() * 440, y = ctx.still ? R() * 400 : 0, l = 10 + R() * 14;
        o += `<line${A(ctx, 'rain', 0.45 + R() * 0.5, R())} x1="${f(x)}" y1="${f(y)}" x2="${f(x - l * 0.3)}" y2="${f(y + l)}" stroke="${m.particleColor}" stroke-width="${f(0.6 + R() * 0.6)}" opacity="${f(0.25 + R() * 0.35)}"/>`;
      }
      return o;
    },
    birds(m, ctx) {
      const R = ctx.R;
      let o = '';
      for (let i = 0; i < 6; i++) {
        const y = 60 + R() * 120, s = 0.6 + R() * 0.7, x = ctx.still ? 40 + R() * 320 : 0;
        o += `<g${A(ctx, 'drift', 14 + R() * 10, R() * 20)}><path${A(ctx, 'flap', 0.5 + R() * 0.3, R(), origin(x + 12 * s, y))} d="M${f(x)} ${f(y)} q${f(6 * s)} ${f(-6 * s)} ${f(12 * s)} 0 q${f(6 * s)} ${f(-6 * s)} ${f(12 * s)} 0" fill="none" stroke="${m.particleColor}" stroke-width="1.8" stroke-linecap="round"/></g>`;
      }
      return o;
    }
  };

  /* ================= Osmon qismlari ================= */

  function orb(m, ctx) {
    const o = m.orb, id = ctx.id;
    if (o.stripes) {
      const og = vgrad(ctx, 'og', [[0, o.color], [1, '#ff3c8e']]);
      let s = `<circle cx="${o.x}" cy="${o.y}" r="${o.r * 1.6}" fill="${rgrad(ctx, 'ogl', [[0, '#ff6ec7', 0.6], [1, '#ff6ec7', 0]])}"/>`;
      s += `<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${og}"/>`;
      for (let k = 0; k < 7; k++) {
        s += `<rect x="${o.x - o.r - 2}" y="${o.y + 6 + k * 12}" width="${o.r * 2 + 4}" height="${f(1.5 + k * 1.3)}" fill="url(#${id}sk)"/>`;
      }
      return s;
    }
    if (o.ring) {
      const rx = o.r * 1.9, ry = o.r * 0.42;
      const pl = rgrad(ctx, 'pl', [[0, '#ffe2b8'], [0.55, o.color], [1, '#7a3d5c']], 'cx=".32" cy=".3" r=".8"');
      let bands = '';
      for (let k = -3; k <= 3; k++) {
        const y = o.y + k * o.r * 0.24;
        bands += `<path d="M${o.x - o.r} ${f(y)} Q${o.x} ${f(y + o.r * 0.12)} ${o.x + o.r} ${f(y)}" stroke="#7a3d5c" stroke-width="${f(2 + Math.abs(k))}" fill="none" opacity=".18"/>`;
      }
      ctx.defs.push(`<clipPath id="${id}plc"><circle cx="${o.x}" cy="${o.y}" r="${o.r}"/></clipPath>`);
      return `<circle cx="${o.x}" cy="${o.y}" r="${o.r * 2.3}" fill="${rgrad(ctx, 'plg', [[0, o.color, 0.25], [1, o.color, 0]])}"/>` +
        `<g transform="rotate(-18 ${o.x} ${o.y})">` +
        `<ellipse cx="${o.x}" cy="${o.y}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#f6d7b0" stroke-width="6" opacity=".45"/>` +
        `<ellipse cx="${o.x}" cy="${o.y}" rx="${f(rx * 0.86)}" ry="${f(ry * 0.86)}" fill="none" stroke="#e8b88a" stroke-width="2" opacity=".4"/>` +
        `<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${pl}"/><g clip-path="url(#${id}plc)">${bands}</g>` +
        `<path d="M${f(o.x - rx)} ${o.y} A${f(rx)} ${f(ry)} 0 0 0 ${f(o.x + rx)} ${o.y}" fill="none" stroke="#f6d7b0" stroke-width="6"/>` +
        `<path d="M${f(o.x - rx * 0.86)} ${o.y} A${f(rx * 0.86)} ${f(ry * 0.86)} 0 0 0 ${f(o.x + rx * 0.86)} ${o.y}" fill="none" stroke="#e8b88a" stroke-width="2"/></g>`;
    }
    const glow = rgrad(ctx, 'glow', [[0, o.color, 0.55], [0.45, o.color, 0.18], [1, o.color, 0]]);
    let s = `<circle cx="${o.x}" cy="${o.y}" r="${f(o.r * 3)}" fill="${glow}"/>`;
    s += `<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${rgrad(ctx, 'core', [[0, lighten(o.color, 0.5)], [0.7, o.color], [1, darken(o.color, 0.05)]], 'cx=".45" cy=".42" r=".6"')}"/>`;
    if (o.craters) {
      const R = ctx.R;
      for (let i = 0; i < 6; i++) {
        const a = R() * 6.28, d = R() * o.r * 0.6;
        s += `<circle cx="${f(o.x + Math.cos(a) * d)}" cy="${f(o.y + Math.sin(a) * d)}" r="${f(o.r * (0.08 + R() * 0.12))}" fill="#000000" opacity=".07"/>`;
      }
    }
    return s;
  }

  function rays(m, ctx) {
    if (!m.rays) return '';
    const o = m.orb;
    let g = `<g${A(ctx, 'spin', 90, 0, origin(o.x, o.y))} opacity=".16">`;
    for (let k = 0; k < 14; k++) {
      g += `<polygon points="${o.x},${o.y} ${o.x - 9},${o.y - 330} ${o.x + 9},${o.y - 330}" fill="${lighten(o.color, 0.4)}" transform="rotate(${f(k * 360 / 14)} ${o.x} ${o.y})"/>`;
    }
    return g + '</g>';
  }

  function skyClouds(m, ctx) {
    if (!m.skyClouds) return '';
    const R = ctx.R;
    let o = '';
    for (let i = 0; i < m.skyClouds; i++) {
      const x = R() * 360, y = 40 + R() * 150, s = 10 + R() * 14;
      o += `<g${A(ctx, 'cloudmove', 14 + R() * 10, R() * 14)} fill="#ffffff" opacity="${f(0.45 + R() * 0.35)}">` +
           `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 2.4)}" ry="${f(s * 0.55)}"/>` +
           `<ellipse cx="${f(x - s * 0.5)}" cy="${f(y - s * 0.35)}" rx="${f(s * 0.9)}" ry="${f(s * 0.6)}"/>` +
           `<ellipse cx="${f(x + s * 0.5)}" cy="${f(y - s * 0.45)}" rx="${f(s * 1.1)}" ry="${f(s * 0.75)}"/></g>`;
    }
    return o;
  }

  function aurora(m, ctx) {
    if (!m.aurora) return '';
    const R = ctx.R, id = ctx.id;
    ctx.defs.push(`<filter id="${id}au" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>`);
    let o = `<g filter="url(#${id}au)">`;
    m.aurora.forEach((c, k) => {
      const y = 60 + k * 42 + R() * 18;
      o += `<path${A(ctx, 'tw', 3 + R() * 3, R() * 3)} d="M-40 ${f(y)} C90 ${f(y - 70)} 190 ${f(y + 50)} 300 ${f(y - 30)} S420 ${f(y + 10)} 460 ${f(y - 20)}" fill="none" stroke="${c}" stroke-width="${f(24 + R() * 18)}" opacity=".7"/>`;
    });
    // Nurli vertikal tolalar.
    for (let i = 0; i < 26; i++) {
      const x = R() * 400, y = 50 + R() * 80;
      o += `<rect${A(ctx, 'tw', 2 + R() * 3, R() * 3)} x="${f(x)}" y="${f(y)}" width="${f(2 + R() * 4)}" height="${f(40 + R() * 70)}" fill="${pick(m.aurora, R)}" opacity=".35"/>`;
    }
    return o + '</g>';
  }

  /* ================= Atmosfera effektlari ================= */

  // Somon yo'li: diagonal bo'ylab zich mayda yulduzlar va xira nur.
  function milkyWay(m, ctx) {
    if (!m.milky) return '';
    const R = ctx.R, id = ctx.id;
    ctx.defs.push(`<filter id="${id}mw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>`);
    let g = `<g transform="rotate(-28 200 140)">` +
      `<ellipse cx="200" cy="140" rx="300" ry="34" fill="${m.milky}" opacity=".22" filter="url(#${id}mw)"/>` +
      `<ellipse cx="200" cy="140" rx="260" ry="14" fill="#ffffff" opacity=".12" filter="url(#${id}mw)"/>`;
    for (let i = 0; i < 260; i++) {
      // Markazga yaqin zichroq (taxminiy normal taqsimot).
      const dy = (R() + R() + R() - 1.5) * 30;
      g += `<circle cx="${f(-60 + R() * 520)}" cy="${f(140 + dy)}" r="${f(0.25 + R() * 0.6)}" fill="#ffffff" opacity="${f(0.3 + R() * 0.6)}"/>`;
    }
    // Chang bulutlari (qorong'i yo'laklar).
    g += `<path d="M-40 142 Q60 132 140 146 T320 138 T460 144" stroke="#000000" stroke-width="5" opacity=".18" fill="none" filter="url(#${id}mw)"/>`;
    return g + '</g>';
  }

  // Ufq bo'ylab suzuvchi tuman qatlamlari.
  function mist(m, ctx) {
    if (!m.mist) return '';
    const R = ctx.R, id = ctx.id, c = m.mist === true ? '#ffffff' : m.mist;
    ctx.defs.push(`<filter id="${id}ms" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>`);
    let g = `<g filter="url(#${id}ms)">`;
    for (let i = 0; i < 4; i++) {
      const y = (ctx.surface ? ctx.surface(200) : 290) + 4 + i * 12;
      g += `<ellipse${A(ctx, 'cloudmove', 12 + R() * 10, R() * 10)} cx="${f(R() * 400)}" cy="${f(y)}" rx="${f(160 + R() * 120)}" ry="${f(8 + R() * 8)}" fill="${c}" opacity="${f(0.35 + R() * 0.25)}"/>`;
    }
    return g + '</g>';
  }

  // Ob'ektiv chaqnashi: quyoshdan markaz tomon cho'zilgan yorug' doiralar.
  function flare(m, ctx) {
    if (!m.flare) return '';
    const o = m.orb, cx = 200, cy = 200, dx = cx - o.x, dy = cy - o.y;
    const c = lighten(o.color, 0.4);
    let g = `<g opacity=".55" style="mix-blend-mode:screen">`;
    g += `<circle cx="${o.x}" cy="${o.y}" r="${f(o.r * 0.5)}" fill="#ffffff" opacity=".5"/>`;
    g += `<line x1="${f(o.x - 120)}" y1="${o.y}" x2="${f(o.x + 120)}" y2="${o.y}" stroke="#ffffff" stroke-width="1" opacity=".35"/>`;
    [[0.5, 8, 0.18], [0.85, 4, 0.3], [1.2, 16, 0.12], [1.55, 6, 0.25], [1.9, 26, 0.08]].forEach(([t, r, op]) => {
      g += `<circle cx="${f(o.x + dx * t)}" cy="${f(o.y + dy * t)}" r="${r}" fill="${c}" opacity="${op}"/>`;
    });
    const hx = o.x + dx * 1.35, hy = o.y + dy * 1.35;
    g += `<polygon points="${[0, 1, 2, 3, 4, 5].map(k => f(hx + Math.cos(k * 1.047) * 11) + ',' + f(hy + Math.sin(k * 1.047) * 11)).join(' ')}" fill="${c}" opacity=".15"/>`;
    return g + '</g>';
  }

  // Qo'shimcha zarrachalar: svetlyachoklar va nurdagi changlar.
  particles.fireflies = function (m, ctx) {
    const R = ctx.R, c = m.fireflyColor || '#ffe27a';
    let o = '';
    for (let i = 0; i < 22; i++) {
      const x = R() * 400, y = 200 + R() * 190;
      o += `<g${A(ctx, 'float', 5 + R() * 6, R() * 6)}><circle${A(ctx, 'tw', 0.8 + R() * 1.6, R() * 2)} cx="${f(x)}" cy="${f(y)}" r="5" fill="${c}" opacity=".25"/><circle cx="${f(x)}" cy="${f(y)}" r="1.3" fill="#fffbe0"/></g>`;
    }
    return o;
  };
  particles.dust = function (m, ctx) {
    const R = ctx.R;
    let o = '';
    for (let i = 0; i < 40; i++) {
      o += `<circle${A(ctx, 'float', 8 + R() * 10, R() * 10)} cx="${f(R() * 400)}" cy="${f(R() * 380)}" r="${f(0.5 + R() * 1.1)}" fill="#fff6dc" opacity="${f(0.3 + R() * 0.5)}"/>`;
    }
    return o;
  };

  /* ================= Asosiy funksiya ================= */

  /**
   * Manzara SVG'sini qaytaradi.
   * @param {object} m     uslub obyekti (themes.js)
   * @param {number} seed  tasodifiylik urug'i
   * @param {object} opts  { still, id, width, height }
   */
  particles.butterflies = butterflies;

  // Asosiy ro'yxat + qo'shimcha detallar (m.more).
  const both = (m, k) => (m[k] || []).concat((m.more && m.more[k]) || []);

  K.renderScene = function (m, seed, opts) {
    const ctx = Object.assign({ still: false, id: 's' }, opts || {});
    ctx.R = rng(seed * 97 + 13);
    ctx.defs = [];
    const id = ctx.id;

    const skyFill = vgrad(ctx, 'sk', [[0, m.sky[0]], [1, m.sky[1]]]);
    const horizon = `<ellipse cx="${m.orb.x}" cy="${Math.max(m.orb.y, 230)}" rx="320" ry="170" fill="${rgrad(ctx, 'hz', [[0, lighten(m.orb.color, 0.2), 0.35], [1, m.orb.color, 0]])}"/>`;

    const run = list => (list || []).map(p => {
      const [name, o] = Array.isArray(p) ? p : [p, {}];
      return props[name] ? props[name](ctx, m, o || {}) : '';
    }).join('');

    const starsFirst = m.particles === 'stars';
    const parts = m.particles ? particles[m.particles](m, ctx) : '';
    const extras = (m.extras || []).map(p => particles[p] ? particles[p](m, ctx) : '').join('');

    // Parallaks qatlami: chuqurlik qancha katta bo'lsa, sichqoncha bilan shuncha ko'p siljiydi.
    const L = (depth, inner) => `<g class="layer" data-depth="${depth}">${inner}</g>`;

    // Osmon qatlamlari (ko'l aksi uchun alohida guruh).
    const farProps = L(0.3, run(both(m, 'far')));
    let sky = L(0.05, `<rect x="-20" y="-20" width="440" height="440" fill="${skyFill}"/>` + horizon + milkyWay(m, ctx) +
      (starsFirst ? parts : '') + aurora(m, ctx) + rays(m, ctx) + orb(m, ctx)) + L(0.15, skyClouds(m, ctx));

    let groundSvg = '';
    if (grounds[m.ground]) {
      // O'rta rekvizitlar yer sathini (ctx.surface) bilishi kerak:
      // avval yer chiziladi, keyin belgi o'rniga rekvizitlar qo'yiladi.
      const midHolder = '\u0000MID\u0000';
      groundSvg = grounds[m.ground](m, ctx, midHolder);
      groundSvg = groundSvg.replace(midHolder, run(both(m, 'mid')) + mist(m, ctx));
      groundSvg = L(0.55, groundSvg);
    }

    let body;
    if (m.lake) {
      const L = m.lake;
      ctx.defs.push(`<clipPath id="${id}lk"><rect y="${L}" width="400" height="${400 - L}"/></clipPath>`);
      const scn = `<g id="${id}scn">${sky}${farProps}${groundSvg}</g>`;
      body = scn +
        `<g clip-path="url(#${id}lk)"><rect y="${L}" width="400" height="${400 - L}" fill="${darken(m.sky[0], 0.2)}"/>` +
        `<use href="#${id}scn" transform="translate(0 ${2 * L}) scale(1 -1)" opacity=".55"/>` +
        `<rect y="${L}" width="400" height="${400 - L}" fill="${vgrad(ctx, 'lkt', [[0, m.sky[1], 0.15], [1, m.sky[0], 0.85]])}"/></g>` +
        lakeShimmer(ctx, L);
    } else {
      body = sky + farProps + groundSvg;
    }

    const near = L(0.9, run(both(m, 'near')));
    const front = L(1.15, (starsFirst ? '' : parts) + extras) + flare(m, ctx);
    const grain = m.grain
      ? `<filter id="${id}gr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0"/></filter><rect class="grain" width="400" height="400" filter="url(#${id}gr)" opacity="${typeof m.grain === 'number' ? m.grain : 0.5}"/>`
      : '';
    const vignette = m.vignette === false ? '' :
      `<rect class="vig" width="400" height="400" fill="${rgrad(ctx, 'vg', [[0.55, '#000000', 0], [1, '#000000', m.dark ? 0.45 : 0.22]], 'cx=".5" cy=".5" r=".75"')}"/>`;

    const size = ctx.width ? ` width="${ctx.width}" height="${ctx.height}"` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"${size} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">` +
      `<defs>${ctx.defs.join('')}</defs>` +
      body + near + front + grain + vignette +
      '</svg>';
  };

  function lakeShimmer(ctx, L) {
    const R = ctx.R;
    let g = '';
    for (let i = 0; i < 20; i++) {
      const y = L + 4 + R() * (400 - L - 6), w = 10 + R() * 40;
      g += `<rect${A(ctx, 'tw', 2 + R() * 2, R() * 2)} x="${f(R() * 400)}" y="${f(y)}" width="${f(w)}" height="1" fill="#ffffff" opacity=".25"/>`;
    }
    return g + `<line x1="0" y1="${L}" x2="400" y2="${L}" stroke="#ffffff" stroke-width=".8" opacity=".25"/>`;
  }
})(window.Kayfiyat);
