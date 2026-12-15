/*
 * Kayfiyat — tovush muhiti.
 * Barcha tovushlar Web Audio API yordamida brauzerda sintez qilinadi:
 * hech qanday audio fayl yuklanmaydi.
 *
 * Qatlamlar: wind, rain, waves, birds, crickets, vinyl, pad, space.
 */
window.Kayfiyat = window.Kayfiyat || {};

(function (K) {
  'use strict';

  let ac = null, master = null, noiseBuf = null;
  let active = [];
  let enabled = false;
  let volume = 1, fxOn = true; // sozlamalar paneli boshqaradi
  let wanted = [];

  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0;
    // Yumshoq kompressor: qatlamlar qo'shilganda ovoz keskin oshmasin.
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master.connect(comp).connect(ac.destination);

    // Pushti shovqin (Paul Kellet usuli), 4 soniya, aylanma.
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;   b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;   b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return true;
  }

  /* ---------- Yordamchilar ---------- */
  const now = () => ac.currentTime;
  function noise() {
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    s.loopStart = Math.random() * 3;
    s.start(now(), Math.random() * 3);
    return s;
  }
  function filter(type, freq, q) {
    const f = ac.createBiquadFilter();
    f.type = type; f.frequency.value = freq; if (q != null) f.Q.value = q;
    return f;
  }
  function gain(v) { const g = ac.createGain(); g.gain.value = v; return g; }
  function lfo(rate, depth, target) {
    const o = ac.createOscillator(), g = gain(depth);
    o.frequency.value = rate;
    o.connect(g).connect(target);
    o.start();
    return o;
  }
  // Qatlam: chiqish kuchi, to'xtatish uchun manbalar va taymerlar.
  function layer(level) {
    const out = gain(0);
    out.connect(master);
    out.gain.setTargetAtTime(level, now(), 1.2);
    const L = { out, nodes: [], timers: [] };
    L.stop = () => {
      out.gain.setTargetAtTime(0, now(), 0.6);
      L.timers.forEach(clearTimeout);
      L.timers.length = 0;
      L.dead = true;
      setTimeout(() => { L.nodes.forEach(n => { try { n.stop(); } catch (_) {} }); out.disconnect(); }, 4000);
    };
    return L;
  }
  // Tasodifiy oraliqda qayta-qayta ishlovchi taymer.
  function every(L, min, max, fn) {
    const tick = () => {
      if (L.dead) return;
      fn();
      L.timers.push(setTimeout(tick, (min + Math.random() * (max - min)) * 1000));
    };
    L.timers.push(setTimeout(tick, Math.random() * max * 1000));
  }

  /* ---------- Qatlamlar ---------- */
  const layers = {
    wind() {
      const L = layer(0.5), n = noise(), bp = filter('bandpass', 450, 0.8), g = gain(0.35);
      n.connect(bp).connect(g).connect(L.out);
      L.nodes.push(n, lfo(0.07, 260, bp.frequency), lfo(0.11, 0.18, g.gain));
      return L;
    },

    rain() {
      const L = layer(0.45), n = noise(), hp = filter('highpass', 900), lp = filter('lowpass', 7000);
      n.connect(hp).connect(lp).connect(L.out);
      L.nodes.push(n);
      // Alohida tomchilar.
      every(L, 0.03, 0.18, () => {
        const s = noise(), bp = filter('bandpass', 2500 + Math.random() * 3000, 6), g = gain(0);
        s.connect(bp).connect(g).connect(L.out);
        const t = now();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.25, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        s.stop(t + 0.08);
      });
      return L;
    },

    waves() {
      const L = layer(0.7), n = noise(), lp = filter('lowpass', 520), g = gain(0.22);
      n.connect(lp).connect(g).connect(L.out);
      L.nodes.push(n, lfo(0.085, 0.2, g.gain), lfo(0.085, 260, lp.frequency));
      return L;
    },

    birds() {
      const L = layer(0.35);
      every(L, 1.4, 4.5, () => {
        const notes = 2 + Math.floor(Math.random() * 4), base = 2200 + Math.random() * 1800;
        for (let i = 0; i < notes; i++) {
          const o = ac.createOscillator(), g = gain(0), t = now() + i * (0.09 + Math.random() * 0.05);
          o.type = 'sine';
          o.frequency.setValueAtTime(base, t);
          o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.5), t + 0.06);
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.06, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
          o.connect(g).connect(L.out);
          o.start(t); o.stop(t + 0.1);
        }
      });
      return L;
    },

    crickets() {
      const L = layer(0.25);
      every(L, 0.7, 1.6, () => {
        const f0 = 4200 + Math.random() * 500;
        for (let i = 0; i < 3; i++) {
          const o = ac.createOscillator(), g = gain(0), t = now() + i * 0.07;
          o.frequency.value = f0;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.03, t + 0.01);
          g.gain.linearRampToValueAtTime(0, t + 0.045);
          o.connect(g).connect(L.out);
          o.start(t); o.stop(t + 0.06);
        }
      });
      return L;
    },

    vinyl() {
      const L = layer(0.5), n = noise(), hp = filter('highpass', 2500), g = gain(0.04);
      n.connect(hp).connect(g).connect(L.out);
      L.nodes.push(n);
      every(L, 0.05, 0.4, () => {
        const s = noise(), hp2 = filter('highpass', 1500), g2 = gain(0), t = now();
        s.connect(hp2).connect(g2).connect(L.out);
        g2.gain.setValueAtTime(0.2 + Math.random() * 0.3, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
        s.stop(t + 0.02);
      });
      return L;
    },

    // Yumshoq sintezator akkordlari: Cmaj7 → Am7 → Fmaj7 → G6.
    pad() {
      const L = layer(0.3), lp = filter('lowpass', 1100, 0.5);
      lp.connect(L.out);
      const chords = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 329.6]];
      const voices = chords[0].map(fr => {
        const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = gain(0.045);
        o1.type = 'triangle'; o2.type = 'sine';
        o1.frequency.value = fr; o2.frequency.value = fr; o2.detune.value = 7;
        o1.connect(g); o2.connect(g); g.connect(lp);
        o1.start(); o2.start();
        L.nodes.push(o1, o2);
        return [o1, o2];
      });
      L.nodes.push(lfo(0.05, 400, lp.frequency));
      let k = 0;
      const next = () => {
        if (L.dead) return;
        k = (k + 1) % chords.length;
        voices.forEach(([o1, o2], i) => {
          o1.frequency.setTargetAtTime(chords[k][i], now(), 0.8);
          o2.frequency.setTargetAtTime(chords[k][i], now(), 0.8);
        });
        L.timers.push(setTimeout(next, 8000));
      };
      L.timers.push(setTimeout(next, 8000));
      return L;
    },

    // Koinot: chuqur gumburlash va vaqti-vaqti bilan yaltiroq tovush.
    space() {
      const L = layer(0.45), lp = filter('lowpass', 600), g = gain(0.12);
      lp.connect(g).connect(L.out);
      [55, 82.4, 110.2].forEach((fr, i) => {
        const o = ac.createOscillator();
        o.type = i ? 'sine' : 'triangle';
        o.frequency.value = fr;
        o.connect(lp);
        o.start();
        L.nodes.push(o);
      });
      L.nodes.push(lfo(0.06, 0.05, g.gain));
      every(L, 3, 7, () => {
        const o = ac.createOscillator(), gg = gain(0), t = now();
        o.frequency.value = [880, 1174.7, 1318.5, 1760][Math.floor(Math.random() * 4)];
        gg.gain.setValueAtTime(0, t);
        gg.gain.linearRampToValueAtTime(0.025, t + 0.3);
        gg.gain.exponentialRampToValueAtTime(0.0005, t + 4);
        o.connect(gg).connect(L.out);
        o.start(t); o.stop(t + 4.2);
      });
      return L;
    }
  };

  /* ---------- Tashqi API ---------- */
  function apply() {
    active.forEach(l => l.stop());
    active = [];
    if (!enabled) return;
    active = wanted.filter(n => layers[n]).map(n => layers[n]());
  }

  K.Sound = {
    get enabled() { return enabled; },
    setVolume(v) {
      volume = v;
      if (master && enabled) master.gain.setTargetAtTime(0.9 * v, now(), 0.2);
    },
    setFx(on) { fxOn = on; },
    // Uslub tovushlarini o'rnatadi (yoqilgan bo'lsa darhol o'tadi).
    set(list) {
      const next = (list || []).join(',');
      if (next === wanted.join(',')) return;
      wanted = list || [];
      if (enabled) apply();
    },
    // Qisqa effekt tovushlari (o'yingoh uchun): pop, click, ratchet, whoosh.
    // Fon tovushidan qat'iy nazar eshitiladi; faqat bosish ichida chaqiriladi.
    fx(kind, arg) {
      if (!fxOn || !volume || !init()) return;
      if (ac.state === 'suspended') ac.resume();
      const t = now(), out = gain(0.5 * volume);
      out.connect(ac.destination);
      if (kind === 'pop') {
        const o = ac.createOscillator(), g = gain(0);
        o.frequency.setValueAtTime(700 + Math.random() * 500, t);
        o.frequency.exponentialRampToValueAtTime(120, t + 0.09);
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        o.connect(g).connect(out);
        o.start(t); o.stop(t + 0.12);
        const s = noise(), hp = filter('highpass', 1800), g2 = gain(0);
        g2.gain.setValueAtTime(0.35, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        s.connect(hp).connect(g2).connect(out);
        s.stop(t + 0.05);
      } else if (kind === 'click') {
        const o = ac.createOscillator(), g = gain(0);
        o.type = 'triangle';
        o.frequency.setValueAtTime(1400, t);
        o.frequency.exponentialRampToValueAtTime(600, t + 0.03);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.connect(g).connect(out);
        o.start(t); o.stop(t + 0.06);
      } else if (kind === 'ratchet') {
        for (let i = 0; i < 6; i++) {
          const s = noise(), bp = filter('bandpass', 2200, 4), g = gain(0), ti = t + i * 0.045;
          g.gain.setValueAtTime(0.5, ti);
          g.gain.exponentialRampToValueAtTime(0.001, ti + 0.025);
          s.connect(bp).connect(g).connect(out);
          s.stop(ti + 0.04);
        }
      } else if (kind === 'whoosh') {
        const s = noise(), bp = filter('bandpass', 400, 1.2), g = gain(0);
        bp.frequency.setValueAtTime(300, t);
        bp.frequency.exponentialRampToValueAtTime(3000, t + 0.35);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.5, t + 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        s.connect(bp).connect(g).connect(out);
        s.stop(t + 0.5);
      } else if (kind === 'note') {
        // Shisha qo'ng'iroq: asosiy ton + yuqori garmonika.
        [[1, 0.35, 1.6], [2.76, 0.12, 0.6], [5.4, 0.05, 0.3]].forEach(([h, v, d]) => {
          const o = ac.createOscillator(), g = gain(0);
          o.type = 'sine';
          o.frequency.value = (arg || 523.25) * h;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(v, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.001, t + d);
          o.connect(g).connect(out);
          o.start(t); o.stop(t + d + 0.05);
        });
      } else if (kind === 'roll') {
        for (let i = 0; i < 9; i++) {
          const s = noise(), bp = filter('bandpass', 900 + Math.random() * 1600, 6), g = gain(0), ti = t + i * (0.06 + i * 0.012);
          g.gain.setValueAtTime(0.45, ti);
          g.gain.exponentialRampToValueAtTime(0.001, ti + 0.04);
          s.connect(bp).connect(g).connect(out);
          s.stop(ti + 0.06);
        }
      }
      setTimeout(() => out.disconnect(), 2500);
    },
    // Faqat foydalanuvchi bosganda chaqiriladi (brauzer talabi).
    toggle() {
      if (!init()) return false;
      enabled = !enabled;
      if (ac.state === 'suspended') ac.resume();
      master.gain.setTargetAtTime(enabled ? 0.9 * volume : 0, now(), 0.5);
      apply();
      return enabled;
    }
  };
})(window.Kayfiyat);
