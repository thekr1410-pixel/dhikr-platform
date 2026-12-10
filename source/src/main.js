import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initGlobe } from './globe.js';
import { MAP } from './mapdata.js';
import { EMB } from './emblemdata.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const CFG = window.SITE_CONFIG;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const mm = q => window.matchMedia(q);
const RM = mm('(prefers-reduced-motion: reduce)').matches;
const MOBILE = mm('(max-width: 760px)').matches || mm('(pointer: coarse)').matches;
const fmt = (n, d = 0) => (d ? (+n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : Math.round(n).toLocaleString('en-US'));
const decOf = v => (Number.isInteger(+v) ? 0 : 2);
const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[' + name + ']', e); } };

/* ---------- البداية دائماً من أعلى الصفحة ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
ScrollTrigger.clearScrollMemory('manual');
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
window.scrollTo(0, 0);
window.addEventListener('beforeunload', () => window.scrollTo(0, 0));
window.addEventListener('pageshow', e => { if (e.persisted) window.scrollTo(0, 0); });

/* ---------- السكرول الناعم ---------- */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
window.__lenis = lenis;
const hdrH = () => $('#hdr').offsetHeight;
function goTo(sel) {
  const el = sel === '#top' ? 0 : $(sel);
  if (el === null) return;
  // كل الأقسام لها مسافة علوية أكبر من الهيدر، لذا نصل إلى بداية القسم مباشرة
  const off = (el === 0 || el.classList.contains('sec')) ? 0 : -hdrH();
  if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.4 });
  else window.scrollTo({ top: el === 0 ? 0 : el.getBoundingClientRect().top + scrollY + off, behavior: 'auto' });
}

/* ---------- الوضع الليلي/النهاري ---------- */
const THEME_KEY = 'qn-theme';
const themeListeners = [];
function getTheme() { return root.dataset.theme === 'light' ? 'light' : 'dark'; }
function setTheme(t, save) {
  root.dataset.theme = t;
  if (save) { try { localStorage.setItem(THEME_KEY, t); } catch (e) {} }
  themeListeners.forEach(f => f(t));
}
safe('theme', () => {
  $('#themeBtn').addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition && !RM) document.startViewTransition(() => setTheme(next, true));
    else setTheme(next, true);
  });
  const sys = mm('(prefers-color-scheme: light)');
  const onSys = () => {
    let saved = null; try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (!saved) setTheme(sys.matches ? 'light' : 'dark', false);
  };
  if (sys.addEventListener) sys.addEventListener('change', onSys);
});

/* ---------- الهيدر ---------- */
safe('header', () => {
  const hdr = $('#hdr');
  const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const menuBtn = $('#menuBtn');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('[data-to]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); setMenu(false); goTo(a.getAttribute('data-to'));
  }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  ['about', 'program', 'projects', 'impact', 'achievements', 'support'].forEach(id => {
    const link = $(`.nav a[data-to="#${id}"]`);
    if (!link) return;
    ScrollTrigger.create({
      trigger: '#' + id, start: 'top 50%', end: 'bottom 50%',
      onToggle: s => link.classList.toggle('is-cur', s.isActive)
    });
  });
});

/* ---------- تقسيم العنوان إلى كلمات (بدون كسر الحروف العربية) ---------- */
function splitWords(el) {
  const walk = node => {
    Array.from(node.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(' '));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; frag.appendChild(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  $$('.line', el).forEach(walk);
}

/* ---------- ملاءمة العنوان: كل سطر في سطر واحد دون قصّ ---------- */
function fitTitle() {
  const h = $('#heroTitle'); if (!h) return;
  h.style.fontSize = '';
  const avail = h.clientWidth;
  let max = 0;
  $$('.line', h).forEach(l => { l.style.display = 'inline-block'; max = Math.max(max, l.offsetWidth); l.style.display = ''; });
  if (max > avail && max > 0) {
    const fs = parseFloat(getComputedStyle(h).fontSize);
    h.style.fontSize = (fs * avail / max * 0.97).toFixed(1) + 'px';
  }
}

/* ---------- خلفية خطوط الضوء في الهيرو ---------- */
function heroLights() {
  const c = $('#heroCanvas'); const ctx = c.getContext('2d');
  if (!ctx) return;
  let w = 0, h = 0, dpr = 1, running = false, raf = 0, t0 = performance.now();
  const R = (a, b) => a + Math.random() * (b - a);
  const lines = Array.from({ length: 10 }, (_, i) => ({
    y: 0.12 + i * 0.085 + R(-0.02, 0.02), amp: R(26, 80), f: R(0.0011, 0.0024),
    sp: R(0.18, 0.42) * (i % 2 ? 1 : -1), ph: R(0, 6.28), lw: R(0.8, 2),
    tone: i % 3, cm: R(0, 1), cs: R(0.05, 0.11)
  }));
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = c.clientWidth; h = c.clientHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  }
  function yAt(L, x, t) {
    return L.y * h + Math.sin(x * L.f + t * L.sp + L.ph) * L.amp + Math.sin(x * L.f * 2.3 + t * L.sp * 0.7) * L.amp * 0.3 + (x / w - 0.5) * h * 0.18;
  }
  function draw(now) {
    const t = (now - t0) / 1000;
    const dark = getTheme() === 'dark';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    const blue = dark ? '236,226,204' : '96,100,103';
    lines.forEach(L => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      const a = dark ? 0.32 : 0.28;
      const c1 = L.tone === 0 ? `rgba(201,157,66,${a})` : `rgba(${blue},${a})`;
      const c2 = L.tone === 1 ? `rgba(201,157,66,${a})` : `rgba(${blue},${a * 0.8})`;
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, c1); g.addColorStop(0.7, c2); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = g; ctx.lineWidth = L.lw;
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 14) { const y = yAt(L, x, t); x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      // مذنّب ضوئي يجري على الخط
      const head = (((L.cm + t * L.cs) % 1.3) - 0.15) * w;
      const len = 180;
      const cg = ctx.createLinearGradient(head - len, 0, head, 0);
      cg.addColorStop(0, 'rgba(201,157,66,0)');
      cg.addColorStop(1, dark ? 'rgba(255,232,180,.95)' : 'rgba(168,124,37,.85)');
      ctx.strokeStyle = cg; ctx.lineWidth = L.lw + 1.2;
      ctx.beginPath();
      for (let x = head - len; x <= head; x += 8) { const y = yAt(L, x, t); x === head - len ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    });
  }
  function loop(now) { draw(now); if (running) raf = requestAnimationFrame(loop); }
  resize(); draw(performance.now());
  window.addEventListener('resize', () => { resize(); draw(performance.now()); });
  themeListeners.push(() => draw(performance.now()));
  if (RM) return;
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !running) { running = true; raf = requestAnimationFrame(loop); }
    else if (!en.isIntersecting) { running = false; cancelAnimationFrame(raf); }
  }).observe($('.hero'));
}

/* ---------- عدّاد بسيط ---------- */
function countTo(el, to, { dur = 1.4, from = 0, suffix = '', dec = decOf(to) } = {}) {
  const o = { v: from };
  if (RM) { el.textContent = fmt(to, dec) + suffix; return; }
  gsap.to(o, { v: to, duration: dur, ease: 'power3.out', overwrite: true, onUpdate: () => { el.textContent = fmt(o.v, dec) + suffix; } });
}

/* ---------- الهيرو ---------- */
let heroPlayed = false;
function playHero() {
  if (heroPlayed) return; heroPlayed = true;
  const panel = $('#heroPanel');
  const words = $$('#heroTitle .w');
  const big = $('.hp-big .num');
  if (RM) { gsap.set(words, { opacity: 1 }); return; }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo(words, { opacity: 0, y: '0.4em', filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.75, stagger: 0.075, clearProps: 'filter' }, 0)
    .from('.hero-in', { opacity: 0, y: 18, duration: 0.6, stagger: 0.08 }, 0.1)
    .fromTo(panel, { opacity: 0, y: 34, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.9 }, 0.25)
    .from('.hp-stat', { opacity: 0, y: 12, duration: 0.5, stagger: 0.07 }, 0.55)
    .fromTo('.hp-line', { strokeDashoffset: 420 }, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.out' }, 0.5)
    .from('.hp-area', { opacity: 0, duration: 1 }, 0.9);
  const bigTo = +big.dataset.to || 0;
  countTo(big, bigTo, { dur: 1.8 });
  // ضمان ظهور اللوحة والعنوان مهما حدث
  setTimeout(() => {
    gsap.set(panel, { opacity: 1, y: 0, scale: 1 });
    gsap.set(words, { opacity: 1, y: 0 });
    gsap.set('.hero-in', { opacity: 1, y: 0 });
    big.textContent = fmt(bigTo);
  }, 3200);
}

/* ---------- شاشة الافتتاح ---------- */
function runIntro(done) {
  const intro = $('#intro');
  let finished = false;
  const finish = () => { if (finished) return; finished = true; done(); };
  const remove = () => { if (intro && intro.parentNode) intro.remove(); if (lenis) lenis.start(); };
  if (!intro || RM || root.classList.contains('no-intro')) { remove(); finish(); return; }
  if (lenis) lenis.stop();
  const tl = gsap.timeline({ onComplete: remove });
  tl.fromTo('.intro-logo', { scale: 0.55, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.55, ease: 'back.out(1.7)' })
    .fromTo('.intro-name', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }, 0.3)
    .to(intro, { opacity: 0, duration: 0.38, ease: 'power2.inOut' }, 0.85)
    .add(finish, 0.95);
  setTimeout(() => { remove(); finish(); }, 2200);
}

/* ---------- ظهور الأقسام ---------- */
function reveals() {
  if (RM) return;
  ScrollTrigger.batch('.rv', {
    start: 'top 90%', once: true,
    onEnter: batch => {
      // ما تجاوزه الزائر بقفزة يظهر فوراً، وما في الشاشة يظهر بتتابع قصير
      const vh = window.innerHeight;
      const inView = [], passed = [];
      batch.forEach(e => { const r = e.getBoundingClientRect(); (r.bottom > 0 && r.top < vh ? inView : passed).push(e); });
      if (passed.length) gsap.set(passed, { opacity: 1, y: 0, overwrite: true });
      if (inView.length) gsap.to(inView, { opacity: 1, y: 0, duration: 0.8, stagger: Math.min(0.08, 0.6 / inView.length), ease: 'power3.out', overwrite: true });
    }
  });
  // احتياط: عند الوصول لنهاية الصفحة يظهر أي عنصر متبقٍ
  ScrollTrigger.create({
    trigger: '.ftr', start: 'top bottom',
    onEnter: () => {
      const left = $$('.rv').filter(e => getComputedStyle(e).opacity === '0' && e.getBoundingClientRect().top < innerHeight);
      if (left.length) gsap.to(left, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05 });
    }
  });
}

/* ---------- الكرة الأرضية ---------- */
function globe() {
  const g = initGlobe({
    canvas: $('#globeCanvas'), anchor: $('#globeAnchor'), emblem: EMB,
    reduced: RM, mobile: MOBILE, theme: getTheme()
  });
  if (!g) return;
  themeListeners.push(t => g.applyTheme(t));
  gsap.ticker.add(() => g.frame(performance.now()));
}

/* ---------- البرنامج: رسم الشعار + الشريط المتحرك ---------- */
function program() {
  const langs = CFG.languages;
  const track = $('#mqTrack');
  for (let g = 0; g < 2; g++) {
    const grp = document.createElement('div'); grp.className = 'mq-group';
    if (g) grp.setAttribute('aria-hidden', 'true');
    langs.concat(langs).forEach(l => { const s = document.createElement('span'); s.className = 'mq-item'; s.textContent = l; s.setAttribute('dir', 'auto'); grp.appendChild(s); });
    track.appendChild(grp);
  }
  if (RM) return;
  const paths = $$('#progLogo path, #progLogo circle, #progLogo ellipse');
  paths.forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 400; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.dataset.len = L; });
  ScrollTrigger.create({
    trigger: '#progLogo', start: 'top 85%', once: true,
    onEnter: () => gsap.to(paths, { strokeDashoffset: 0, duration: 1.6, stagger: 0.15, ease: 'power2.inOut' })
  });
}

/* ---------- المشاريع (تبويبات) ---------- */
function projects() {
  const tabs = $$('.tab'), panels = $$('.proj-panel'), ind = $('.tab-ind'), wrap = $('.tabs');
  let cur = 0;
  const place = () => {
    const t = tabs[cur];
    Object.assign(ind.style, { left: t.offsetLeft + 'px', top: t.offsetTop + 'px', width: t.offsetWidth + 'px', height: t.offsetHeight + 'px', bottom: 'auto' });
  };
  ind.style.transition = 'left .5s cubic-bezier(.22,.8,.24,1), top .5s cubic-bezier(.22,.8,.24,1), width .5s cubic-bezier(.22,.8,.24,1), height .5s cubic-bezier(.22,.8,.24,1)';
  function activate(i, focus) {
    if (i === cur) return;
    tabs[cur].classList.remove('is-active'); tabs[cur].setAttribute('aria-selected', 'false'); tabs[cur].tabIndex = -1;
    panels[cur].classList.remove('is-active'); panels[cur].hidden = true;
    cur = i;
    tabs[i].classList.add('is-active'); tabs[i].setAttribute('aria-selected', 'true'); tabs[i].tabIndex = 0;
    panels[i].hidden = false; panels[i].classList.add('is-active');
    if (focus) tabs[i].focus();
    place();
    if (!RM) {
      const copy = panels[i].querySelector('.proj-copy').children;
      gsap.fromTo(copy, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.06, ease: 'power3.out', overwrite: true });
      gsap.fromTo(panels[i].querySelector('.phone'), { opacity: 0, y: 30, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', overwrite: true });
    }
    ScrollTrigger.refresh();
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => activate(i)));
  wrap.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') activate((cur + 1) % tabs.length, true);
    if (e.key === 'ArrowRight') activate((cur + tabs.length - 1) % tabs.length, true);
  });
  place();
  window.addEventListener('resize', place);
  if (document.fonts) document.fonts.ready.then(place);
}

/* ---------- المحادثة التفاعلية ---------- */
function chat() {
  const box = $('#chatMsgs'), form = $('#chatForm'), input = $('#chatInput');
  const state = $('#chatState'), langChip = $('#chatLang'), sub = $('#chatSub');
  box.setAttribute('data-lenis-prevent', '');
  const AUTO = CFG.chatAuto;
  const SCN = CFG.chatScenarios;
  const KEYS = CFG.chatKeywords;
  const norm = s => s.toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

  let token = 0, userMode = false, running = false, inView = false;
  class Stop {}
  const sleep = (ms, tk) => new Promise((res, rej) => setTimeout(() => (tk === token ? res() : rej(new Stop())), RM ? Math.min(ms, 150) : ms));
  const scrollEnd = () => { box.scrollTop = box.scrollHeight; };

  function bubble([type, text, tr, cards]) {
    const m = document.createElement('div');
    m.className = 'msg ' + type;
    const t = document.createElement('span'); t.textContent = text; t.setAttribute('dir', 'auto'); m.appendChild(t);
    if (cards) { const c = document.createElement('div'); c.className = 'cards'; cards.forEach(x => { const s = document.createElement('span'); s.textContent = x; s.setAttribute('dir', 'auto'); c.appendChild(s); }); m.appendChild(c); }
    if (tr) { const r = document.createElement('span'); r.className = 'tr'; r.textContent = tr; m.appendChild(r); }
    return m;
  }
  async function add(msg, tk) {
    const [type] = msg;
    if (type !== 'sys') {
      const ty = document.createElement('div'); ty.className = 'typing' + (type === 'in' ? ' me' : '');
      ty.innerHTML = '<i></i><i></i><i></i>';
      box.appendChild(ty); scrollEnd();
      try { await sleep(type === 'out' ? 620 : 380, tk); } finally { ty.remove(); }
    } else await sleep(250, tk);
    const b = bubble(msg);
    box.appendChild(b); scrollEnd();
    if (!RM) gsap.from(b, { opacity: 0, y: 10, scale: 0.96, duration: 0.35, ease: 'power2.out', transformOrigin: type === 'in' ? 'left bottom' : 'right bottom' });
    await sleep(type === 'out' ? 650 : 420, tk);
  }
  function clear() { box.innerHTML = ''; }

  async function autoLoop() {
    if (running || userMode) return;
    running = true; const tk = ++token;
    let i = 0;
    try {
      while (true) {
        const conv = AUTO[i % AUTO.length];
        langChip.textContent = conv.lang;
        if (!RM && box.children.length) { await new Promise(r => gsap.to(box.children, { opacity: 0, y: -10, duration: 0.3, stagger: 0.02, onComplete: r })); }
        if (tk !== token) throw new Stop();
        clear();
        for (const m of conv.msgs) await add(m, tk);
        await sleep(1500, tk);
        i++;
      }
    } catch (e) { if (!(e instanceof Stop)) console.warn(e); }
    running = false;
  }
  function stopAuto() {
    token++; running = false;
    $$('.typing', box).forEach(t => t.remove());
    if (!userMode) {
      userMode = true; clear(); langChip.textContent = 'أنت';
      state.classList.add('user'); state.querySelector('span').textContent = 'أنت تتحكم الآن بالمحادثة';
    }
  }
  async function playScenario(i) {
    stopAuto();
    $$('.scn').forEach((b, k) => b.classList.toggle('on', k === i));
    const tk = ++token;
    try { for (const m of SCN[i]) await add(m, tk); } catch (e) {}
  }
  $$('.scn').forEach(b => b.addEventListener('click', () => playScenario(+b.dataset.s)));
  input.addEventListener('focus', stopAuto);
  input.addEventListener('input', () => { if (!userMode) stopAuto(); });
  box.addEventListener('wheel', () => { if (!userMode) stopAuto(); }, { passive: true });
  box.addEventListener('touchstart', () => { if (!userMode) stopAuto(); }, { passive: true });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) return;
    stopAuto(); input.value = '';
    $$('.scn').forEach(b => b.classList.remove('on'));
    const tk = ++token;
    const n = norm(q);
    let idx = KEYS.findIndex(list => list.some(k => n.includes(norm(k))));
    try {
      await add(['in', q], tk);
      if (idx >= 0) { for (const m of SCN[idx].slice(1)) await add(m, tk); }
      else if (/سلام/.test(n)) await add(['out', 'وعليكم السلام ورحمة الله، أهلاً بك! كيف أقدر أساعدك اليوم؟'], tk);
      else if (/(مرحب|هلا|اهلا|hi|hello|صباح|مساء)/.test(n)) await add(['out', 'أهلاً وسهلاً بك! كيف أقدر أساعدك اليوم؟'], tk);
      else if (/(شكر|thank)/.test(n)) await add(['out', 'العفو! سعيد بخدمتك في أي وقت.'], tk);
      else { await add(['out', 'سؤال جميل! سأحوّله لأحد المختصين ليجيبك بدقة.'], tk); await add(['out', 'ويمكنك أيضاً اختيار أحد الأسئلة الجاهزة بجانب الجوال.'], tk); }
    } catch (err) {}
  });
  sub.textContent = 'متصل الآن';
  new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
    if (inView && !userMode) autoLoop();
    else if (!inView && !userMode && running) { token++; running = false; }
  }, { threshold: 0.25 }).observe($('#chatPhone'));
}

/* ---------- الخريطة ---------- */
function worldMap() {
  const svg = $('#worldMap');
  const NS = 'http://www.w3.org/2000/svg';
  const W = MAP.w, H = +MAP.h;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const proj = (lat, lng) => [(lng - MAP.l) / (MAP.r - MAP.l) * W, (MAP.t - lat) / (MAP.t - MAP.b) * H];
  const el = (n, a = {}, p = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  // نقاط اليابسة: مسار واحد بخطوط صفرية الطول (أخف بكثير من آلاف الدوائر)
  const nums = MAP.d.split(',').map(Number);
  let d = '';
  for (let i = 0; i < nums.length; i += 2) d += `M${nums[i] / 10} ${nums[i + 1] / 10}h0`;
  el('path', { d, class: 'land-path' });

  const SEG = CFG.segments;
  const IND = CFG.indicators.map(([name, boys, girls, total, unit], i) => ({ i, name, boys, girls, total, unit }));
  const HQ = proj(CFG.hq.lat, CFG.hq.lng);
  const arcsG = el('g', { class: 'arcs' });
  const paths = [];
  CFG.mapPoints.forEach((c, i) => {
    const [x, y] = proj(c.lat, c.lng);
    const dx = x - HQ[0], dy = y - HQ[1], dist = Math.hypot(dx, dy);
    const mx = (x + HQ[0]) / 2, my = (y + HQ[1]) / 2;
    const cx = mx, cy = my - Math.max(dist * 0.38, 40);
    const pd = `M${HQ[0].toFixed(1)} ${HQ[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    const g = el('g', { class: 'g sel' }, arcsG);
    el('path', { d: pd, class: 'arc-bg' }, g);
    const p = el('path', { d: pd, class: 'arc', id: 'arc' + i }, g);
    paths.push(p);
    if (!RM) {
      const mv = el('circle', { r: '3.4', class: 'mover' }, g);
      const am = el('animateMotion', { dur: (2.4 + Math.random() * 1.8).toFixed(2) + 's', repeatCount: 'indefinite', begin: (Math.random() * 2).toFixed(2) + 's', rotate: 'auto' }, mv);
      const mp = el('mpath', { href: '#arc' + i }, am); mp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#arc' + i);
    }
    el('circle', { cx: x, cy: y, r: 5, class: 'cring' }, g);
    const dot = el('circle', { cx: x, cy: y, r: 6, class: 'cdot' }, g);
    el('title', {}, dot).textContent = c.name + ' — ' + c.note;
    const t = el('text', { x: x + (x > HQ[0] ? 12 : -12), y: y - 10, class: 'pt-label', 'text-anchor': x > HQ[0] ? 'start' : 'end' }, g);
    t.textContent = c.name;
  });
  el('circle', { cx: HQ[0], cy: HQ[1], r: 7, class: 'hq-ring' });
  el('circle', { cx: HQ[0], cy: HQ[1], r: 8, class: 'hq' });
  const lbl = el('text', { x: HQ[0] - 14, y: HQ[1] + 6, class: 'hq-label', 'text-anchor': 'end' });
  lbl.textContent = CFG.hq.name;

  const list = $('#cList'), det = $('#cDetail');
  list.setAttribute('data-lenis-prevent', '');
  let seg = 'all', sel = -1;
  const kEls = {}; $$('#mapKpis [data-k]').forEach(b => { kEls[b.dataset.k] = b; });
  const num = el => +el.textContent.replace(/,/g, '') || 0;
  function renderKpis(animate) {
    const r = SEG[seg];
    Object.keys(kEls).forEach(k => animate ? countTo(kEls[k], r[k], { dur: 1, from: num(kEls[k]) }) : (kEls[k].textContent = fmt(r[k], decOf(r[k]))));
  }
  // في «الإجمالي» تعرض القائمة المسارين، وفي كل مسار تعرض مؤشراته ونسبتها من الإجمالي
  function items() {
    if (seg === 'all') return ['boys', 'girls'].map((k, i) => ({ key: k, name: SEG[k].name, pct: SEG[k].ben / SEG.all.ben * 100, i }));
    return IND.map(x => ({ key: 'ind', ind: x, name: x.name, pct: x[seg] / x.total * 100, i: x.i }));
  }
  function renderList() {
    const its = items();
    list.innerHTML = '';
    its.forEach((it, n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'c-item'; b.dataset.n = n;
      b.innerHTML = `<b></b><em>${it.pct.toFixed(1)}%</em><div class="bar"><i></i></div>`;
      b.querySelector('b').textContent = it.name;
      b.addEventListener('click', () => select(n));
      list.appendChild(b);
      requestAnimationFrame(() => requestAnimationFrame(() => { b.querySelector('.bar i').style.width = Math.min(100, it.pct).toFixed(1) + '%'; }));
    });
    return its;
  }
  let current = [];
  function cell(v, label) { return `<div><b dir="ltr">${typeof v === 'number' ? fmt(v, decOf(v)) : v}</b><span>${label}</span></div>`; }
  function select(n) {
    sel = n; const it = current[n];
    $$('.c-item', list).forEach(b => b.classList.toggle('on', +b.dataset.n === n));
    let title, tag, cells, note;
    if (it.key !== 'ind') {
      const r = SEG[it.key];
      title = 'الشؤون التعليمية (' + r.name + ')'; tag = 'من ' + fmt(SEG.all.ben) + ' مستفيد';
      cells = [cell(r.halaqat, 'حلقة'), cell(r.ben, 'مستفيد'), cell(r.hifz, 'وجه حفظ'), cell(r.staff, 'معلم ومشرف')];
      note = CFG.segmentNotes[it.key] || '';
    } else {
      const x = it.ind, other = seg === 'boys' ? 'girls' : 'boys';
      title = x.name; tag = SEG[seg].name;
      cells = [cell(x[seg], SEG[seg].name), cell(x[other], SEG[other].name), cell(x.total, 'الإجمالي'), cell(it.pct.toFixed(1) + '%', 'من الإجمالي')];
      note = CFG.segmentNotes[seg] || '';
    }
    det.innerHTML = `<div class="cd-top"><h3></h3><span class="cd-reg"></span></div><div class="cd-grid">${cells.join('')}</div>
      <p style="margin-top:10px;font-size:.88rem;color:var(--muted)"></p>`;
    det.querySelector('h3').textContent = title;
    det.querySelector('.cd-reg').textContent = tag;
    det.querySelector('p').textContent = note;
    if (!RM) gsap.fromTo(det.children, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05 });
  }
  function setSeg(r, animate = true) {
    seg = r;
    $$('.mt').forEach(b => { const on = b.dataset.r === r; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    current = renderList();
    renderKpis(animate);
    select(0);
  }
  $$('.mt').forEach(b => b.addEventListener('click', () => setSeg(b.dataset.r)));
  setSeg('all', false);
  Object.keys(kEls).forEach(k => { kEls[k].textContent = '0'; });

  // رسم الخطوط وعدّ المؤشرات عند الدخول
  paths.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = RM ? 0 : L; });
  ScrollTrigger.create({ trigger: '#mapKpis', start: 'top 88%', once: true, onEnter: () => renderKpis(true) });
  ScrollTrigger.create({
    trigger: '#mapStage', start: 'top 80%', once: true,
    onEnter: () => { if (!RM) gsap.to(paths, { strokeDashoffset: 0, duration: 1.4, stagger: 0.05, ease: 'power2.out' }); }
  });

  // ميلان خفيف مع الماوس
  if (!RM && mm('(hover: hover) and (pointer: fine)').matches) {
    const card = $('#mapCard'), stage = $('#mapStage');
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    stage.addEventListener('mousemove', e => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      ry(x * 7); rx(-y * 6);
    });
    stage.addEventListener('mouseleave', () => { rx(0); ry(0); });
  }
}

/* ---------- المنجزات (عدّاد دوّار) ---------- */
function achievements() {
  $$('.odo').forEach(o => {
    const v = o.dataset.v; o.textContent = ''; o.setAttribute('aria-label', v);
    o.setAttribute('role', 'text');
    [...v].forEach(ch => {
      if (/\d/.test(ch)) {
        const dg = document.createElement('span'); dg.className = 'dg'; dg.setAttribute('aria-hidden', 'true');
        const strip = document.createElement('span');
        for (let k = 0; k < 20; k++) { const n = document.createElement('i'); n.textContent = k % 10; strip.appendChild(n); }
        dg.appendChild(strip); o.appendChild(dg);
        dg.dataset.t = 10 + +ch;
        if (RM) gsap.set(strip, { yPercent: -(dg.dataset.t / 20) * 100 });
      } else { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ch; s.setAttribute('aria-hidden', 'true'); o.appendChild(s); }
    });
  });
  const bar = $('.ach .bar i');
  if (RM) { bar.style.width = bar.dataset.w + '%'; return; }
  $$('.ach-num').forEach(n => {
    ScrollTrigger.create({
      trigger: n, start: 'top 92%', once: true,
      onEnter: () => {
        $$('.dg', n).forEach((dg, i) => gsap.fromTo(dg.firstChild, { yPercent: 0 }, { yPercent: -(dg.dataset.t / 20) * 100, duration: 1.5 + i * 0.14, ease: 'power3.out', delay: 0.1 }));
        const b = n.parentElement.querySelector('.bar i');
        if (b) setTimeout(() => { b.style.width = b.dataset.w + '%'; }, 200);
      }
    });
  });
}

/* ---------- الخط الزمني ---------- */
function timeline() {
  const items = $$('.tl-item');
  if (RM) { items.forEach(i => i.classList.add('on')); gsap.set('#tlFill', { scaleY: 1 }); return; }
  gsap.to('#tlFill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#timeline', start: 'top 65%', end: 'bottom 65%', scrub: 0.4 } });
  items.forEach((it, i) => {
    const card = $('.tl-card', it), dot = $('.tl-dot', it);
    const fromX = (window.innerWidth <= 1024) ? -30 : (i % 2 ? 40 : -40);
    gsap.set(card, { opacity: 0, x: fromX });
    gsap.set(dot, { scale: 0.6, opacity: 0 });
    ScrollTrigger.create({
      trigger: it, start: 'top 78%', once: true,
      onEnter: () => {
        it.classList.add('on');
        gsap.to(dot, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' });
        gsap.to(card, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', delay: 0.08 });
      }
    });
  });
}

/* ---------- حاسبة الدعم ---------- */
function calculator() {
  // تكاليف مبدئية (مثال) — عدّلها لاحقاً
  const COST = CFG.cost;
  const seg = $('.seg'), panes = $$('.calc-pane');
  const amt = $('#amtRange'), mon = $('#monRange');
  const out = {}; $$('[data-r]', $('.calc-res')).forEach(b => { out[b.dataset.r] = b; });
  let mode = 'amount';
  $('#monCost').textContent = fmt(COST.monthly);
  const monWord = m => m === 1 ? 'شهر' : m === 2 ? 'شهران' : m <= 10 ? 'أشهر' : 'شهراً';
  const fill = r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100).toFixed(1) + '%');
  function amount() { return mode === 'amount' ? +amt.value : +mon.value * COST.monthly; }
  function update(anim = true) {
    const a = amount();
    const R = { ben: a / COST.perBen, conv: a / COST.perConv, hours: a / COST.perHour, items: a / COST.perItem };
    Object.keys(R).forEach(k => anim ? countTo(out[k], Math.round(R[k]), { dur: 0.5, from: +out[k].textContent.replace(/,/g, '') || 0, dec: 0 }) : (out[k].textContent = fmt(R[k])));
    $('#amtVal').textContent = fmt(+amt.value);
    $('#monVal').textContent = mon.value; $('#monUnit').textContent = monWord(+mon.value);
    fill(amt); fill(mon);
    $$('#amtChips button').forEach(b => b.classList.toggle('on', +b.dataset.v === +amt.value));
    $$('#monChips button').forEach(b => b.classList.toggle('on', +b.dataset.v === +mon.value));
  }
  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.m; seg.dataset.m = mode;
    $$('.seg button').forEach(x => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    panes.forEach(p => { p.hidden = p.dataset.p !== mode; });
    update();
  }));
  amt.addEventListener('input', () => update());
  mon.addEventListener('input', () => update());
  $$('#amtChips button').forEach(b => b.addEventListener('click', () => { amt.value = b.dataset.v; update(); }));
  $$('#monChips button').forEach(b => b.addEventListener('click', () => { mon.value = b.dataset.v; update(); }));
  update(false);
  Object.values(out).forEach(o => { o.dataset.final = o.textContent; o.textContent = '0'; });
  ScrollTrigger.create({ trigger: '.calc-box', start: 'top 80%', once: true, onEnter: () => update(true) });
}

/* ---------- التشغيل ---------- */
safe('marquee', program);
safe('hero-split', () => { splitWords($('#heroTitle')); fitTitle(); window.addEventListener('resize', fitTitle); if (document.fonts) document.fonts.ready.then(fitTitle); });
safe('hero-lights', heroLights);
safe('projects', projects);
safe('chat', chat);
safe('map', worldMap);
safe('achievements', achievements);
safe('timeline', timeline);
safe('calc', calculator);
safe('reveals', reveals);
safe('globe', globe);
runIntro(() => safe('hero', playHero));
window.__ready = true;

window.addEventListener('load', () => {
  window.scrollTo(0, 0);
  if (lenis) lenis.scrollTo(0, { immediate: true });
  ScrollTrigger.refresh();
});
if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
