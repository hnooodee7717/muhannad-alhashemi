/* حركة الموقع بمكتبة Anime.js: دخول الواجهة، ظهور الأقسام، رسم الأيقونات، وارتداد الأزرار */
import {animate, createTimeline, stagger, createDrawable} from './vendor/anime.min.js';

const d = document, root = d.documentElement;
const all = (sel, from = d) => [...from.querySelectorAll(sel)];

root.classList.add('moving');
if (root.classList.contains('js')) { hero(); reveals(); }
buttons();
hoverLift();
film();

/* 1. الواجهة: الشعار، ثم النصوص سطر بعد سطر، ثم الأرقام تعد */
function hero() {
  createTimeline({defaults: {ease: 'out(4)', duration: 1000}})
    .add('#stage', {opacity: [0, 1], duration: 1300}, 0)
    .add('.hero__txt>*', {opacity: [0, 1], y: [30, 0], delay: stagger(120)}, 150);
  for (const el of all('.count')) {
    const n = {v: 0}, to = +el.dataset.to;
    el.textContent = '0';
    animate(n, {v: to, duration: 1500, delay: 700, ease: 'out(3)', onUpdate: () => { el.textContent = Math.round(n.v); }});
  }
}

/* 2. الأقسام: كل صف يظهر مع بعض من اليمين لليسار، والأيقونة ترسم نفسها مرة وحدة */
function reveals() {
  const lines = new Map();
  for (const card of all('.svc,.link')) lines.set(card, createDrawable(all('.svc__ic svg *,.link__ic svg *', card)));

  const show = els => {
    animate(els, {opacity: [0, 1], y: [30, 0], duration: 1100, ease: 'out(4)', delay: stagger(110)});
    els.forEach((el, i) => {
      const icon = lines.get(el);
      if (icon) animate(icon, {draw: ['0 0', '0 1'], duration: 1300, ease: 'inOut(3)', delay: 250 + i * 110, onComplete: () => clean(el)});
    });
  };
  const clean = card => all('svg *', card).forEach(p => {
    ['pathLength', 'stroke-dasharray', 'stroke-dashoffset', 'draw'].forEach(a => p.removeAttribute(a));
    p.style.strokeLinecap = '';
  });

  /* بطاقات التطبيقات صف واحد يتسحب بالجوال، فتظهر كلها مع بعض */
  const list = d.getElementById('appList'), cards = all('.app', list);
  const watch = new IntersectionObserver(entries => {
    const now = entries.filter(e => e.isIntersecting).map(e => e.target);
    now.forEach(el => watch.unobserve(el));
    const els = now.flatMap(el => el === list ? cards : [el]);
    if (els.length) show(els);
  }, {rootMargin: '0px 0px -10% 0px', threshold: .08});
  all('.rv').filter(el => !cards.includes(el)).forEach(el => watch.observe(el));
  watch.observe(list);
}

/* 3. الأزرار: تنضغط مع الإصبع وترتد مثل كرة، كل ارتداد أخف من اللي قبله */
function buttons() {
  const soft = [.97, 1.015, .99, 1.005, 1], full = [.92, 1.05, .97, 1.02, 1];
  const squash = (el, s) => animate(el, {scale: s[0], duration: 130, ease: 'out(2)'});
  const bounce = (el, s) => animate(el, {scale: s.slice(1).map(to => ({to, duration: 160, ease: 'inOut(2)'}))});

  for (const el of all('.btn,.svc,.link,.plat,.snap,.discover,.menu-btn')) {
    const s = el.matches('.svc') ? soft : full;
    let down = false;
    const release = () => { if (down) { down = false; bounce(el, s); } };
    el.addEventListener('pointerdown', e => { if (e.button === 0) { down = true; squash(el, s); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, release));
  }

  /* الروابط الخارجية وصفحة الحسابات تفتح بعد الارتداد مثل صفحة الحسابات، ولوحة المفاتيح تفتح فوراً */
  for (const a of all('.link,.plat,.snap,.btn[href^="/"]')) {
    let going = false;
    a.addEventListener('click', e => {
      if (!e.detail || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (going) return;
      going = true;
      setTimeout(() => { going = false; location.assign(a.href); }, 650);
    });
  }
}

/* 4. الماوس: رفعة خفيفة للكمبيوتر بس */
function hoverLift() {
  if (!matchMedia('(hover:hover)').matches) return;
  for (const [sel, y] of [['.btn', -2], ['.link,.plat', -3], ['.svc,.app', -4]]) {
    for (const el of all(sel)) {
      const go = to => animate(el, {y: to, duration: 450, ease: 'out(4)'});
      el.addEventListener('pointerenter', () => go(y));
      el.addEventListener('pointerleave', () => go(0));
    }
  }
}

/* 5. شريط الجملة: Three.js يتحمّل بعد ما تكمل الصفحة ويقرب الزائر من الشريط، والمحتوى ما ينتظره */
function film() {
  const band = d.querySelector('.statement');
  if (navigator.connection && navigator.connection.saveData) return;
  const near = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    near.disconnect();
    import('./film.js').then(m => m.film(band)).catch(() => {});
  }, {rootMargin: '300px'});
  const start = () => setTimeout(() => near.observe(band), 1200);
  if (d.readyState === 'complete') start(); else addEventListener('load', start, {once: true});
}
