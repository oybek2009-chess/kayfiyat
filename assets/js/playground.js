/*
 * Kayfiyat — Liquid Glass o'yingohi.
 * Shisha tugmalar, kalitlar, slayderlar, richag, pufakchalar va suyuq tomchilar.
 * Kalitlar va richag sahifaning haqiqiy sozlamalarini boshqaradi (K.actions orqali).
 */
(function (K) {
  'use strict';

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = (kind, arg) => { if (K.Sound && K.Sound.fx) K.Sound.fx(kind, arg); };
  const act = name => { if (K.actions && K.actions[name]) K.actions[name](); };

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ---------- Jele tugmalar va yorug'lik to'lqini ---------- */
  document.querySelectorAll('.play .lg-btn, .play .lg-round').forEach(b => {
    b.addEventListener('pointerdown', e => {
      const r = b.getBoundingClientRect(), dot = document.createElement('span');
      dot.className = 'ripple';
      dot.style.left = (e.clientX - r.left) + 'px';
      dot.style.top = (e.clientY - r.top) + 'px';
      b.appendChild(dot);
      setTimeout(() => dot.remove(), 750);
    });
    b.addEventListener('click', () => {
      if (!reduceMotion) replay(b, 'squish');
      if (b.classList.contains('lg-round') && !b.closest('.stepper')) b.classList.toggle('on');
      fx('click');
    });
  });

  /* ---------- Konfetti: shisha bo'lakchalari ---------- */
  $('confetti').addEventListener('click', e => {
    fx('pop');
    if (reduceMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const cols = [getComputedStyle(root).getPropertyValue('--accent'), 'rgba(255,255,255,.7)', getComputedStyle(root).getPropertyValue('--sky0')];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('span'), a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 160;
      s.className = 'shard';
      s.style.left = cx + 'px';
      s.style.top = cy + 'px';
      s.style.background = cols[i % cols.length];
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d - 60 + 'px');
      s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      s.style.width = s.style.height = (6 + Math.random() * 10) + 'px';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1200);
    }
  });

  /* ---------- Segmentli boshqaruv: linza kattalashtirishi ---------- */
  const seg = $('zoom-seg'), segThumb = seg.querySelector('.thumb');
  seg.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const btns = [...seg.querySelectorAll('button')], i = btns.indexOf(b);
    btns.forEach(x => x.setAttribute('aria-checked', String(x === b)));
    seg.style.setProperty('--seg', i);
    if (!reduceMotion) replay(segThumb, 'stretch');
    if (K.setLensZoom) K.setLensZoom(+b.dataset.zoom);
    fx('click');
  });

  /* ---------- Kalitlar: sahifa tugmalari bilan sinxron ---------- */
  const links = [['sw-motion', 'pause', true], ['sw-sound', 'sound', false], ['sw-auto', 'auto', false]];
  links.forEach(([swId, btnId, inverse]) => {
    const sw = $(swId), btn = $(btnId);
    const sync = () => {
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      sw.setAttribute('aria-checked', String(inverse ? !pressed : pressed));
    };
    sw.addEventListener('click', () => {
      act(btnId === 'pause' ? 'pause' : btnId);
      fx('click');
    });
    new MutationObserver(sync).observe(btn, { attributes: true, attributeFilter: ['aria-pressed'] });
    sync();
  });

  /* ---------- Slayderlar: o'yingoh shishasining xiraligi va shaffofligi ---------- */
  function bindRange(id, outId, apply) {
    const input = $(id), out = $(outId);
    const update = () => {
      const v = +input.value, pct = (v - input.min) / (input.max - input.min) * 100;
      input.style.setProperty('--fill', pct + '%');
      out.textContent = apply(v);
    };
    input.addEventListener('input', update);
    update();
  }
  bindRange('blur-range', 'blur-out', v => { root.style.setProperty('--play-blur', v + 'px'); return v + 'px'; });
  bindRange('tint-range', 'tint-out', v => { root.style.setProperty('--play-tint', (v / 100).toFixed(2)); return v + '%'; });

  /* ---------- Richag: pastga tortilsa, tasodifiy uslub ---------- */
  (function lever() {
    const box = $('lever'), knob = $('lever-knob');
    let dragging = false, startY = 0, y = 0, fired = false;
    const max = () => box.clientHeight - knob.offsetHeight;
    const setY = v => { y = Math.max(0, Math.min(max(), v)); knob.style.transform = `translateY(${y}px) scale(${1 + y / max() * 0.08}, ${1 - y / max() * 0.06})`; };

    function release() {
      dragging = false;
      knob.classList.add('back');
      setY(0);
      setTimeout(() => knob.classList.remove('back'), 900);
    }
    function pull() {
      fx('ratchet');
      setTimeout(() => { fx('whoosh'); act('random'); }, 120);
    }

    knob.addEventListener('pointerdown', e => {
      dragging = true; fired = false;
      knob.classList.remove('back');
      knob.setPointerCapture(e.pointerId);
      startY = e.clientY - y;
    });
    knob.addEventListener('pointermove', e => {
      if (!dragging) return;
      setY(e.clientY - startY);
      if (!fired && y > max() * 0.85) { fired = true; pull(); }
    });
    knob.addEventListener('pointerup', release);
    knob.addEventListener('pointercancel', release);
    // Klaviatura: Enter yoki Space bosilsa, richag o'zi tortiladi.
    knob.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      knob.classList.add('back');
      setY(max());
      pull();
      setTimeout(release, 450);
    });
  })();

  /* ---------- Pufakchalar ---------- */
  const TOTAL = 20;
  let popped = 0;
  function fillBubbles() {
    popped = 0;
    $('pop-count').textContent = `0 / ${TOTAL}`;
    $('bubbles').innerHTML = Array.from({ length: TOTAL }, (_, i) => `<button type="button" aria-label="Pufakcha ${i + 1}"></button>`).join('');
  }
  $('bubbles').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.classList.contains('popped')) return;
    b.classList.add('popped', 'burst');
    b.setAttribute('aria-label', 'Yorilgan pufakcha');
    fx('pop');
    popped++;
    $('pop-count').textContent = `${popped} / ${TOTAL}`;
    if (popped === TOTAL) setTimeout(fillBubbles, 900);
  });
  fillBubbles();

  /* ---------- Suyuq tomchilar: kursor ortidan suzuvchi tomchi ---------- */
  const goo = $('goo'), cur = $('goo-cursor');
  goo.addEventListener('pointermove', e => {
    const r = goo.getBoundingClientRect();
    cur.style.left = (e.clientX - r.left) + 'px';
    cur.style.top = (e.clientY - r.top) + 'px';
  });
  goo.addEventListener('pointerdown', () => { cur.style.transform = 'scale(1.4)'; fx('pop'); });
  window.addEventListener('pointerup', () => { cur.style.transform = ''; });
  goo.addEventListener('pointerleave', () => { cur.style.left = '50%'; cur.style.top = '50%'; });
  /* ---------- Rang dastagi: manzara rangini aylantiradi ---------- */
  const knob = $('knob');
  let hue = 0;
  function setHue(d) {
    hue = ((Math.round(d) % 360) + 360) % 360;
    knob.style.setProperty('--deg', hue + 'deg');
    knob.setAttribute('aria-valuenow', hue);
    $('knob-out').textContent = hue + '°';
    root.style.setProperty('--hue', hue + 'deg');
    root.classList.toggle('hued', hue !== 0);
  }
  (function () {
    let drag = false, last = 0, acc = 0;
    const ang = e => {
      const r = knob.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    };
    knob.addEventListener('pointerdown', e => { drag = true; last = ang(e); knob.setPointerCapture(e.pointerId); });
    knob.addEventListener('pointermove', e => {
      if (!drag) return;
      const a = ang(e);
      let d = a - last;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      last = a;
      setHue(hue + d);
      acc += Math.abs(d);
      if (acc > 15) { acc = 0; fx('click'); }
    });
    const up = () => { drag = false; };
    knob.addEventListener('pointerup', up);
    knob.addEventListener('pointercancel', up);
    knob.addEventListener('keydown', e => {
      const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key];
      if (step) { e.preventDefault(); setHue(hue + step); fx('click'); }
    });
  })();

  /* ---------- Spinner: inersiya bilan aylanadi ---------- */
  const spinner = $('spinner'), spinSvg = spinner.querySelector('svg');
  let angle = 0, vel = 0, spinRaf = 0, swiped = false;
  function spinLoop() {
    angle += vel;
    vel *= 0.988;
    if (Math.abs(vel) < 0.04) vel = 0;
    spinSvg.style.transform = 'rotate(' + angle.toFixed(1) + 'deg)';
    $('spin-out').textContent = (Math.abs(vel) * 60 / 360).toFixed(1) + ' ayl/s';
    spinRaf = vel ? requestAnimationFrame(spinLoop) : 0;
  }
  function kick(v) {
    vel = Math.max(-70, Math.min(70, vel + v));
    if (!spinRaf) spinRaf = requestAnimationFrame(spinLoop);
  }
  (function () {
    let sx = 0, sy = 0, st = 0;
    spinner.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = performance.now(); swiped = false; });
    spinner.addEventListener('pointerup', e => {
      const dx = e.clientX - sx, dy = e.clientY - sy, dist = Math.hypot(dx, dy);
      if (dist < 20) return;
      swiped = true;
      const r = spinner.getBoundingClientRect();
      // Markazdan qaysi tomonga surilganiga qarab aylanish yo'nalishi.
      const side = Math.sign((sx - (r.left + r.width / 2)) * dy - (sy - (r.top + r.height / 2)) * dx) || 1;
      kick(side * Math.min(60, dist / Math.max(16, performance.now() - st) * 25));
      fx('whoosh');
    });
    spinner.addEventListener('click', () => {
      if (swiped) { swiped = false; return; }
      kick(16);
      fx('whoosh');
    });
  })();

  /* ---------- Hisoblagich: aylanuvchi raqamlar ---------- */
  const odo = $('odometer'), DIG = 3;
  odo.innerHTML = Array.from({ length: DIG }, () =>
    '<span class="digit"><span class="reel">' + '0123456789'.split('').map(n => '<span>' + n + '</span>').join('') + '</span></span>').join('');
  const reels = [...odo.querySelectorAll('.reel')];
  let count = 0;
  function setCount(n) {
    count = Math.max(0, Math.min(999, n));
    const str = String(count).padStart(DIG, '0');
    reels.forEach((r, i) => { r.style.transform = 'translateY(' + (-str[i] * 58) + 'px)'; });
    odo.setAttribute('aria-label', 'Hisob: ' + count);
  }
  function bindStep(id, d) {
    const b = $(id);
    let timer = 0, rep = 0;
    const step = () => { setCount(count + d); fx('click'); };
    const stop = () => { clearTimeout(timer); clearInterval(rep); };
    // Bosib turilsa, tez-tez takrorlanadi.
    b.addEventListener('pointerdown', () => { step(); timer = setTimeout(() => { rep = setInterval(step, 70); }, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); } });
  }
  bindStep('step-plus', 1);
  bindStep('step-minus', -1);
  setCount(0);

  /* ---------- Shisha zar ---------- */
  const cube = $('cube');
  const FACES = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
  let turns = 0;
  $('dice').addEventListener('click', () => {
    const n = 1 + Math.floor(Math.random() * 6), [ax, ay] = FACES[n];
    turns += 2;
    cube.style.transform = 'rotateX(' + (ax - 12 + 360 * turns) + 'deg) rotateY(' + (ay + 14 + 360 * turns) + 'deg)';
    $('dice-out').textContent = '…';
    fx('roll');
    setTimeout(() => { $('dice-out').textContent = n; }, reduceMotion ? 0 : 1100);
  });

  /* ---------- Shisha ksilofon ---------- */
  const NOTES = [
    ['Do', 523.25, '#ff6b6b'], ['Re', 587.33, '#ffa94d'], ['Mi', 659.25, '#ffd43b'], ['Fa', 698.46, '#69db7c'],
    ['Sol', 783.99, '#38d9a9'], ['Lya', 880, '#4dabf7'], ['Si', 987.77, '#9775fa'], ['Do', 1046.5, '#f783ac']
  ];
  const xylo = $('xylo');
  xylo.innerHTML = NOTES.map(([n, , c], i) =>
    '<button type="button" style="--k:' + c + ';height:' + (100 - i * 5) + '%" aria-label="' + n + ' notasi"><span>' + n + '</span></button>').join('');
  const keys = [...xylo.children];
  function play(i) {
    replay(keys[i], 'hit');
    fx('note', NOTES[i][1]);
  }
  keys.forEach((k, i) => k.addEventListener('pointerdown', () => play(i)));
  keys.forEach((k, i) => k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(i); } }));
  // Sichqoncha bosilgan holda tugmalar ustidan o'tsa ham chaladi (glissando).
  keys.forEach((k, i) => k.addEventListener('pointerenter', e => { if (e.buttons === 1) play(i); }));
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || K.hotkeysOff || e.target.closest('input, textarea, select, dialog, .settings')) return;
    const i = '12345678'.indexOf(e.key);
    if (i >= 0) play(i);
  });

  /* ---------- Jele: prujina fizikasi ---------- */
  const jb = $('jelly-box'), jelly = $('jelly');
  let jx = 0, jy = 0, vx = 0, vy = 0, jdrag = false, ox = 0, oy = 0, jraf = 0;
  function jloop() {
    if (!jdrag) {
      vx += -jx * 0.09; vy += -jy * 0.09;
      vx *= 0.86; vy *= 0.86;
      jx += vx; jy += vy;
    }
    const sp = Math.min(0.32, Math.hypot(vx, vy) / 36), a = Math.atan2(vy, vx) * 180 / Math.PI;
    jelly.style.transform = 'translate(' + jx.toFixed(1) + 'px,' + jy.toFixed(1) + 'px) rotate(' + a.toFixed(1) + 'deg) scale(' + (1 + sp).toFixed(3) + ',' + (1 - sp).toFixed(3) + ') rotate(' + (-a).toFixed(1) + 'deg)';
    if (jdrag || Math.abs(jx) + Math.abs(jy) + Math.abs(vx) + Math.abs(vy) > 0.15) jraf = requestAnimationFrame(jloop);
    else { jraf = 0; jx = jy = vx = vy = 0; jelly.style.transform = ''; }
  }
  const jstart = () => { if (!jraf) jraf = requestAnimationFrame(jloop); };
  jelly.addEventListener('pointerdown', e => {
    jdrag = true; ox = e.clientX - jx; oy = e.clientY - jy;
    jelly.setPointerCapture(e.pointerId);
    jstart();
  });
  jelly.addEventListener('pointermove', e => {
    if (!jdrag) return;
    const mx = jb.clientWidth / 2 - 48, my = jb.clientHeight / 2 - 48;
    const nx = Math.max(-mx, Math.min(mx, e.clientX - ox)), ny = Math.max(-my, Math.min(my, e.clientY - oy));
    vx = nx - jx; vy = ny - jy; jx = nx; jy = ny;
  });
  const jrelease = () => { if (!jdrag) return; jdrag = false; fx('pop'); jstart(); };
  jelly.addEventListener('pointerup', jrelease);
  jelly.addEventListener('pointercancel', jrelease);
  if (!reduceMotion) setInterval(() => replay(jelly, 'blink'), 3800);

  /* ---------- Qayta tiklash: o'yingohni boshlang'ich holatga qaytaradi ---------- */
  $('play-reset').addEventListener('click', () => {
    const btn = $('play-reset');
    btn.classList.add('spin');
    setTimeout(() => btn.classList.remove('spin'), 700);

    // Kalitlar: harakat yoqiq, tovush va avto o'chiq.
    if (document.body.classList.contains('paused')) act('pause');
    if (K.Sound && K.Sound.enabled) act('sound');
    if ($('auto').getAttribute('aria-pressed') === 'true') act('auto');

    // Linza kattalashtirishi.
    const def = seg.querySelector('[data-zoom="1.35"]'), btns = [...seg.querySelectorAll('button')];
    btns.forEach(x => x.setAttribute('aria-checked', String(x === def)));
    seg.style.setProperty('--seg', btns.indexOf(def));
    if (K.setLensZoom) K.setLensZoom(1.35);

    // Slayderlar.
    [['blur-range', 16], ['tint-range', 30]].forEach(([id, v]) => {
      $(id).value = v;
      $(id).dispatchEvent(new Event('input'));
    });

    document.querySelectorAll('.play .lg-round.on').forEach(b => b.classList.remove('on'));
    fillBubbles();
    setHue(0);
    setCount(0);
    vel = 0; angle = 0; spinSvg.style.transform = ''; $('spin-out').textContent = '0 ayl/s';
    turns = 0; cube.style.transform = ''; $('dice-out').textContent = '—';
    jdrag = false; jx = jy = vx = vy = 0; jelly.style.transform = '';
    cur.style.left = '50%'; cur.style.top = '50%';
    fx('whoosh');
    if (K.actions && K.actions.toast) K.actions.toast("O'yingoh qayta tiklandi");
  });
})(window.Kayfiyat);
