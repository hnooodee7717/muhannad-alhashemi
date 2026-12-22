/* شريط الجملة بمكتبة Three.js: لقطات فيديو مبعثرة تتجمع مع التمرير وتصير شريط فيلم فوق الجملة وتحتها.
   كل المقاسات بالبكسل: وحدة وحدة في المشهد تساوي بكسل على الشاشة. */
import {WebGLRenderer, Scene, PerspectiveCamera, InstancedMesh, ExtrudeGeometry, ShapeGeometry, Shape,
  MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PointLight, Object3D} from './vendor/three.min.js';

const NAVY = 0x1B2A4B, ORANGE = 0xE8741F, CREAM = 0xFBF3E6, CELL = 8, WIDE = 26, FLAT = 7;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const smooth = t => t * t * (3 - 2 * t);

export function film(band) {
  const text = band.querySelector('p'), wrap = band.querySelector('.wrap');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'film';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = new WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'low-power'});
  band.prepend(canvas);

  const scene = new Scene(), camera = new PerspectiveCamera(WIDE, 1, 10, 9000), dummy = new Object3D();
  scene.add(new HemisphereLight(0xffffff, 0xffffff, 2.6));
  const sun = new DirectionalLight(0xffffff, 1.4);
  sun.position.set(-.5, .8, 1);
  const glow = new PointLight(ORANGE, 0, 0, 0);
  scene.add(sun, glow);
  /* وجه اللقطة كحلي وحدها برتقالي، والمثلث كريمي */
  const face = new MeshStandardMaterial({color: NAVY, roughness: .85, metalness: 0});
  const edge = new MeshStandardMaterial({color: ORANGE, roughness: .7, metalness: 0});
  const mark = new MeshBasicMaterial({color: CREAM});

  let W = 0, H = 0, cards = [], body, play;

  function layout() {
    W = band.clientWidth; H = band.clientHeight;
    const css = getComputedStyle(band), pad = parseFloat(css.paddingTop), font = parseFloat(getComputedStyle(text).fontSize);
    const inner = wrap.clientWidth;
    const h = Math.max(3, Math.round(pad / 2 / CELL)) * CELL, w = Math.round(h * 4 / 3 / CELL) * CELL;
    const n = Math.floor((inner + CELL * 1.25) / (w + CELL * 1.25)), step = (inner - w) / (n - 1);
    /* مركز الصف في نص المسافة بين حافة الشريط وأول حبر الجملة */
    const row = H / 2 - Math.round((pad + font * .1) / 2);

    gl.setPixelRatio(Math.min(2, devicePixelRatio));
    gl.setSize(W, H, false);
    camera.aspect = W / H;

    if (body) { scene.remove(body, play); body.geometry.dispose(); play.geometry.dispose(); body.dispose(); play.dispose(); }
    body = new InstancedMesh(frame(w, h), [face, edge], n * 2);
    play = new InstancedMesh(triangle(h * .36), mark, n * 4);
    body.frustumCulled = play.frustumCulled = false;
    scene.add(body, play);

    cards = [];
    for (const side of [1, -1]) for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2, far = Math.abs(k) / ((n - 1) / 2), dir = Math.sign(k) || side;
      const r = seed(Math.abs(k) * 2 + 1);                       /* نفس البعثرة يمين ويسار عشان الوزن */
      cards.push({
        x: k * step, y: side * row, side, dir,
        fromX: dir * (20 + r(1) * W * .22), fromY: side * (H * .12 + 40 + r(2) * 90), fromZ: (r(3) - .35) * H * 1.6,
        rx: side * (1.5 + r(4) * 3), ry: dir * (2 + r(5) * 3), rz: dir * (r(6) * 1.6),
        begin: .06 + far * .3 + r(7) * .14, tilt: 0, lean: 0
      });
    }
    ask();
  }

  function frame(w, h) {
    const r = h * .2, s = new Shape(), x = w / 2 - 1, y = h / 2 - 1;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    const g = new ExtrudeGeometry(s, {depth: h * .12, bevelThickness: 1, bevelSize: 1, bevelSegments: 2, curveSegments: 6});
    g.center();
    return g;
  }
  function triangle(a) {
    const s = new Shape(), t = a / 2;
    s.moveTo(-t * .8, t); s.lineTo(-t * .8, -t); s.lineTo(t, 0); s.closePath();
    return new ShapeGeometry(s);
  }

  /* نفس حساب إضاءة كلمات الجملة في main.js، فاللقطات تتجمع مع الكلمات */
  const target = () => {
    const r = text.getBoundingClientRect(), h = innerHeight;
    return clamp((h * .85 - r.top) / (r.height + h * .35));
  };

  let p = 0, raf = 0, idle = 0, last = 0, visible = false, finger = null, wave = null, nextWave = 0;

  function draw(now) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const goal = target();
    p += (goal - p) * (1 - Math.exp(-dt * 6));
    if (Math.abs(goal - p) < .0005) p = goal;
    const settled = p === goal;

    /* موجة هادية تلف اللقطات من الوسط للطرفين كل 9 ثواني، وتوقف مع تقليل الحركة. لمسة الزائر تشغلها دايماً */
    if (p > .97 && !wave && !calm.matches) {
      if (!nextWave) nextWave = now + 2500;
      if (now > nextWave) { wave = {t: now, x: 0}; nextWave = now + 9000; }
    }
    if (wave && now - wave.t > 4200) wave = null;

    /* العدسة واسعة والعمق واضح وقت البعثرة، وتتسطح لما الشريط يكتمل، فتصير كل لقطة على خطها وحدها متساوي */
    camera.fov = WIDE + (FLAT - WIDE) * smooth(p);
    camera.position.z = H / 2 / Math.tan(camera.fov / 2 * Math.PI / 180);
    camera.updateProjectionMatrix();

    let moving = !settled || !!wave || !!finger;
    const half = play.count / 2, lift = body.geometry.boundingBox.max.z;
    cards.forEach((c, i) => {
      const t = ease(clamp((p - c.begin) / .5)), away = 1 - t;
      let tilt = 0, lean = 0;
      if (finger) {
        const dx = c.x - finger.x, dy = c.y - finger.y, near = Math.exp(-(dx * dx + dy * dy) / (H * H * .12));
        tilt = clamp(dx / 60, -1, 1) * near * .8; lean = clamp(-dy / 60, -1, 1) * near * .5;
      }
      c.tilt += (tilt - c.tilt) * (1 - Math.exp(-dt * 8)); c.lean += (lean - c.lean) * (1 - Math.exp(-dt * 8));
      if (Math.abs(c.tilt - tilt) + Math.abs(c.lean - lean) > .002) moving = true;
      let spin = 0;
      if (wave) {
        const off = c.x - wave.x;
        spin = smooth(clamp((now - wave.t - Math.abs(off) / W * 3200) / 1700)) * Math.PI * 2 * (off < 0 ? -1 : 1) * t;
      }
      dummy.position.set(c.x + c.fromX * away, c.y + c.fromY * away, c.fromZ * away);
      dummy.rotation.set(c.rx * away + c.lean, c.ry * away + c.tilt + spin, c.rz * away);
      dummy.updateMatrix();
      body.setMatrixAt(i, dummy.matrix);
      dummy.translateZ(lift + .3); dummy.updateMatrix(); play.setMatrixAt(i, dummy.matrix);
      dummy.translateZ(-2 * (lift + .3)); dummy.rotateY(Math.PI); dummy.updateMatrix(); play.setMatrixAt(half + i, dummy.matrix);
    });
    body.instanceMatrix.needsUpdate = play.instanceMatrix.needsUpdate = true;

    /* لمعة برتقالية تمشي مع الموجة أو مع الإصبع */
    const gx = finger ? finger.x : 0, gy = finger ? finger.y : 0;
    glow.position.set(gx, gy, H * .6);
    glow.intensity = finger ? 1.6 : 0;

    gl.render(scene, camera);
    canvas.classList.add('on');
    /* ما فيه رسم وقت الهدوء: يصحى بس عند التمرير أو اللمس أو موعد الموجة، عشان البطارية */
    clearTimeout(idle);
    if (moving) ask();
    else if (p > .97 && !calm.matches) idle = setTimeout(ask, Math.max(16, nextWave - now + 16));
  }
  function ask() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw); }

  /* لمس الزائر: اللقطات تميل ناحية الإصبع، والضغطة تلفها من مكانها */
  const at = e => { const r = band.getBoundingClientRect(); return {x: e.clientX - r.left - W / 2, y: H / 2 - (e.clientY - r.top)}; };
  band.addEventListener('pointermove', e => { finger = at(e); ask(); }, {passive: true});
  band.addEventListener('pointerdown', e => { finger = at(e); if (p > .6) wave = {t: performance.now(), x: finger.x}; ask(); }, {passive: true});
  ['pointerleave', 'pointercancel', 'pointerup'].forEach(t => band.addEventListener(t, e => { if (t !== 'pointerup' || e.pointerType !== 'mouse') { finger = null; ask(); } }));

  addEventListener('scroll', ask, {passive: true});
  document.addEventListener('visibilitychange', ask);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.classList.remove('on'); });
  canvas.addEventListener('webglcontextrestored', layout);
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; ask(); }, {rootMargin: '80px'}).observe(band);
  new ResizeObserver(() => { if (band.clientWidth !== W || band.clientHeight !== H) layout(); }).observe(band);
  layout();
}

/* أرقام عشوائية ثابتة لكل لقطة، عشان المشهد يطلع نفسه كل مرة */
function seed(n) {
  return i => { const v = Math.sin(n * 127.1 + i * 311.7) * 43758.5453; return v - Math.floor(v); };
}
