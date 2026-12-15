/*
 * Kayfiyat — mavzuli galereya, sekin o'zgaradigan fon atmosferasi,
 * katta ko'rinish oynasi va aloqa bo'limi.
 * Barcha rasmlar K.renderScene bilan chiziladi: tashqi rasm yo'q.
 */
(function (K) {
  'use strict';

  const $ = id => document.getElementById(id);
  const byId = Object.fromEntries(K.styles.map((m, k) => [m.id, [m, k]]));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AUTHOR = '@x3_stone';

  // Galereya sozlamalari (settings.js o'zgartiradi).
  K.artOpts = Object.assign({ atmo: true, tilt: true, animatedViewer: true }, K.artOpts || {});

  /* ---------- Mavzular ---------- */
  const TOPICS = [
    {
      id: 'nur', name: 'Oltin nur', lead: 'Iliq tonglar, quyosh botishi va asal rangli havo.', cover: 'golden',
      works: [['golden', 'Asal soati'], ['pastel', 'Pushti tong'], ['desert', 'Qumdagi oqshom'], ['cottage', 'Bog\'dagi yoz'], ['film', 'Eski kadr'], ['clouds', 'Bulutlar ustida']]
    },
    {
      id: 'tun', name: 'Tungi sukunat', lead: 'Yulduzlar, shimol shu\'lasi va derazadagi iliq chiroq.', cover: 'aurora',
      works: [['aurora', 'Osmon raqsi'], ['lofi', 'Yarim tun choyi'], ['cosmos', 'Oydagi bayroq'], ['academia', 'Kutubxonadagi kecha'], ['aurora', 'Gulxan yonida'], ['lofi', 'Yomg\'irli deraza']]
    },
    {
      id: 'tabiat', name: 'Tabiat nafasi', lead: 'Sakura gullari, kuzgi o\'rmon, qorli tog\'lar va okean.', cover: 'sakura',
      works: [['sakura', 'Gulbarglar yomg\'iri'], ['autumn', 'O\'rmondagi kulba'], ['winter', 'Qishki sukunat'], ['ocean', 'Mayoq va kit'], ['sakura', 'Fonarlar ostida'], ['autumn', 'Bug\'u izi']]
    },
    {
      id: 'shahar', name: 'Shahar va neon', lead: 'Neon yomg\'ir, retro to\'r va tunda uyg\'oq ko\'chalar.', cover: 'cyber',
      works: [['cyber', 'Neon yomg\'ir'], ['vaporwave', 'Retro quyosh'], ['y2k', 'Xrom pufakchalar'], ['brutal', 'Beton she\'r'], ['cyber', 'Golografik tun'], ['vaporwave', 'Palmalar orasida']]
    },
    {
      id: 'orzu', name: 'Orzular va minimal', lead: 'Sokin shakllar, bulutlar va koinotdagi xayollar.', cover: 'clouds',
      works: [['clouds', 'Havo shari'], ['minimal', 'Bir chiziq'], ['cosmos', 'Suzib yurgan kosmonavt'], ['pastel', 'Kamalak orzusi'], ['minimal', 'Sokin quyosh'], ['y2k', 'Ming yillik orzu']]
    }
  ];
  // Har bir asar boshqa urug' (seed) bilan chiziladi, shuning uchun bir uslubdan ham har xil rasmlar chiqadi.
  const ASPECTS = ['4 / 5', '1 / 1', '3 / 4', '4 / 3', '2 / 3', '5 / 4'];
  const works = [];
  TOPICS.forEach((t, ti) => {
    t.works = t.works.map(([sid, title], wi) => {
      const [m, k] = byId[sid];
      const w = { topic: t, m, k, title, seed: 100 + ti * 37 + wi * 11, aspect: ASPECTS[(wi + ti) % ASPECTS.length], n: works.length };
      works.push(w);
      return w;
    });
    // Mavzuning atmosfera ranglari: muqova uslubidan.
    const [cm] = byId[t.cover];
    t.m = cm;
  });

  /* ---------- Bo'limni chizish ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('topic-nav').innerHTML = TOPICS.map(t =>
    `<button type="button" data-topic="${t.id}" aria-current="false"><i style="background:${t.m.accent}"></i>${esc(t.name)}</button>`).join('');
  $('topics').innerHTML = TOPICS.map((t, ti) => `
    <div class="topic" id="topic-${t.id}" data-topic="${t.id}">
      <header class="topic-head">
        <span class="topic-num">0${ti + 1}</span>
        <div><h3>${esc(t.name)}</h3><p>${esc(t.lead)}</p></div>
        <span class="topic-dots" aria-hidden="true">${[t.m.sky[0], t.m.sky[1], t.m.accent, t.m.bg].map(c => `<i style="background:${c}"></i>`).join('')}</span>
      </header>
      <ul class="works">${t.works.map(w => `
        <li><button type="button" class="work" data-n="${w.n}" style="aspect-ratio:${w.aspect}" aria-label="${esc(w.title)} — ${esc(w.m.name)} uslubi, kattalashtirish">
          <span class="work-art"></span>
          <span class="work-cap glass" data-tone="${w.m.dark ? 'dark' : 'light'}"><b>${esc(w.title)}</b><small>${esc(w.m.name)} · © ${AUTHOR}</small></span>
        </button></li>`).join('')}
      </ul>
    </div>`).join('');

  // Rasmlarni ko'rinishga yaqinlashganda chizish (sahifa tez ochilishi uchun).
  const lazy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const b = e.target, w = works[+b.dataset.n];
      b.querySelector('.work-art').innerHTML = K.renderScene(w.m, w.seed, { still: true, id: 'g' + w.n });
      b.classList.add('ready');
      lazy.unobserve(b);
    });
  }, { rootMargin: '600px 0px' });
  document.querySelectorAll('.work').forEach(b => lazy.observe(b));

  /* ---------- 3D egilish (hover) ---------- */
  document.querySelectorAll('.work').forEach(b => {
    b.addEventListener('pointermove', e => {
      if (!K.artOpts.tilt || reduceMotion || e.pointerType === 'touch') return;
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      b.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateY(-4px)`;
      b.style.setProperty('--gx', (x + 0.5) * 100 + '%');
      b.style.setProperty('--gy', (y + 0.5) * 100 + '%');
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  /* ---------- Fon atmosferasi: mavzuga qarab sekin o'zgaradi ---------- */
  const atmo = $('atmo'), layersEl = [...atmo.children], section = $('art');
  let front = 0, activeTopic = null, auid = 0;

  function setTopic(t) {
    if (!t || t === activeTopic) return;
    activeTopic = t;
    // Bo'lim interfeysi mavzu ranglariga moslashadi.
    const s = section.style;
    s.setProperty('--ink', t.m.ink);
    s.setProperty('--bg', t.m.bg);
    s.setProperty('--accent', t.m.accent);
    s.setProperty('--head', t.m.head);
    s.setProperty('--head-style', t.m.headItalic ? 'italic' : 'normal');
    s.setProperty('--case', t.m.upper ? 'uppercase' : 'none');
    section.dataset.tone = t.m.dark ? 'dark' : 'light';
    $('topic-nav').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.topic === t.id)));

    // Ikki qatlam navbatma-navbat: yangisi ustida sekin paydo bo'ladi.
    const next = layersEl[1 - front];
    next.style.setProperty('--atmo-bg', t.m.bg);
    next.innerHTML = K.renderScene(t.m, 7, { still: true, id: 'a' + (++auid) }) +
      `<span class="atmo-glow" style="--c1:${t.m.accent};--c2:${t.m.sky[0]};--c3:${t.m.sky[1]}"></span>`;
    next.classList.add('on');
    layersEl[front].classList.remove('on');
    front = 1 - front;
  }

  const topicObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) setTopic(TOPICS.find(t => t.id === e.target.dataset.topic));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('.topic').forEach(el => topicObs.observe(el));

  // Galereya ko'rinib turganda atmosfera qatlami yoqiladi.
  const secObs = new IntersectionObserver(entries => {
    entries.forEach(e => document.body.classList.toggle('in-art', e.isIntersecting && K.artOpts.atmo));
  }, { rootMargin: '-35% 0px -35% 0px' });
  secObs.observe(section);
  K.refreshAtmo = () => {
    const r = section.getBoundingClientRect(), on = r.top < innerHeight * 0.65 && r.bottom > innerHeight * 0.35;
    document.body.classList.toggle('in-art', on && K.artOpts.atmo);
  };

  $('topic-nav').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $('topic-' + b.dataset.topic).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- Katta ko'rinish oynasi ---------- */
  const viewer = $('viewer');
  let vi = 0, vuid = 0;
  function openWork(n) {
    vi = (n + works.length) % works.length;
    const w = works[vi];
    viewer.style.setProperty('--v-bg', w.m.bg);
    // Oyna interfeysi asar uslubining ranglarini oladi.
    [['--ink', w.m.ink], ['--bg', w.m.bg], ['--accent', w.m.accent], ['--head', w.m.head], ['--body', w.m.body]].forEach(([k, v]) => viewer.style.setProperty(k, v));
    viewer.style.setProperty('--head-style', w.m.headItalic ? 'italic' : 'normal');
    viewer.style.fontFamily = w.m.body;
    viewer.dataset.tone = w.m.dark ? 'dark' : 'light';
    $('viewer-art').innerHTML = K.renderScene(w.m, w.seed, { still: !K.artOpts.animatedViewer || reduceMotion, id: 'v' + (++vuid) });
    $('viewer-topic').textContent = w.topic.name;
    $('viewer-title').textContent = w.title;
    $('viewer-meta').textContent = `${w.m.name} uslubi · © ${new Date().getFullYear()} ${AUTHOR}`;
    $('viewer-count').textContent = (vi + 1) + ' / ' + works.length;
    if (!viewer.open) viewer.showModal();
  }
  $('topics').addEventListener('click', e => {
    const b = e.target.closest('.work');
    if (b) openWork(+b.dataset.n);
  });
  $('viewer-prev').addEventListener('click', () => openWork(vi - 1));
  $('viewer-next').addEventListener('click', () => openWork(vi + 1));
  $('viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') openWork(vi + 1);
    else if (e.key === 'ArrowLeft') openWork(vi - 1);
  });
  viewer.addEventListener('close', () => { $('viewer-art').innerHTML = ''; });
  $('viewer-apply').addEventListener('click', () => {
    const w = works[vi];
    viewer.close();
    K.actions.show(w.k);
    $('top').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  $('viewer-dl').addEventListener('click', () => {
    const w = works[vi], [pw, ph] = (K.dlSizes && K.dlSizes.phone) || [1080, 1920];
    K.actions.download(pw, ph, w.m, w.seed, 'galereya-' + (w.n + 1));
  });

  /* ---------- Aloqa ---------- */
  // Email botlardan biroz yashirish uchun qismlardan yig'iladi.
  const mail = ['pb8074485', 'gmail.com'].join('@');
  $('mail-value').textContent = mail;
  $('mail-link').href = 'mailto:' + mail;
  $('mail-copy').dataset.copy = mail;

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); K.actions.toast(text + ' nusxalandi'); }
    catch (_) { K.actions.toast(text); }
  }
  document.querySelectorAll('.c-copy').forEach(b => b.addEventListener('click', () => copy(b.dataset.copy)));

  const form = $('c-form');
  let via = 'mail';
  form.querySelectorAll('[type=submit]').forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements, name = f.namedItem('name').value.trim(), msg = f.msg.value.trim(), topic = f.topic.value;
    const err = $('c-error');
    if (!name || !msg) {
      err.textContent = !name ? 'Ismingizni yozing.' : 'Xabar matnini yozing.';
      (!name ? f.namedItem('name') : f.msg).focus();
      return;
    }
    err.textContent = '';
    const body = `${msg}\n\n— ${name}`;
    if (via === 'mail') {
      location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(topic + ' — Kayfiyat') + '&body=' + encodeURIComponent(body);
    } else {
      // Telegram tayyor matnni qabul qilmaydi: matn nusxalanadi, keyin chat ochiladi.
      copy(`${topic}: ${body}`);
      window.open('https://t.me/x3_stone', '_blank', 'noopener');
    }
  });

  $('year').textContent = new Date().getFullYear();
})(window.Kayfiyat);
