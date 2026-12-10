// شعار الجمعية من جزيئات (Three.js): تطير من أطراف الشاشة وتتجمع على هيئة الشعار
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute,
  ShaderMaterial, Points, AdditiveBlending, NormalBlending, Color
} from 'three';

const THEMES = {
  dark:  { ink: '#ECE4D2', gold: '#D2A548', add: false },
  light: { ink: '#444645', gold: '#B88D31', add: false }
};

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

export function initGlobe({ canvas, anchor, emblem, reduced, mobile, theme }) {
  if (!hasWebGL()) { document.documentElement.classList.add('no-webgl'); return null; }
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { document.documentElement.classList.add('no-webgl'); return null; }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const FOV = 40, CAMZ = 10;
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAMZ);
  const tanHalf = Math.tan((FOV * Math.PI / 180) / 2);

  // ---- بناء الجزيئات: شعار الجمعية (الجزء الذهبي والجزء الفحمي) ----
  const cells = emblem.p.split(',').map(Number)
    .filter(v => { if (!mobile) return true; const c = v >> 1, x = c % emblem.w, y = (c / emblem.w) | 0; return ((x + y) & 1) === 0; });
  const total = cells.length;
  const sp = 3.2 / emblem.h;                     // ارتفاع الشعار = 3.2 وحدة
  const local = new Float32Array(total * 3);   // الموضع المحلي في الشكل النهائي
  const start = new Float32Array(total * 3);   // موضع البداية (NDC + عمق)
  const kind = new Float32Array(total);        // 0 الجزء الفحمي، 1 الجزء الذهبي
  const seed = new Float32Array(total);
  const size = new Float32Array(total);
  const rnd = Math.random;
  cells.forEach((v, k) => {
    const c = v >> 1, gx = c % emblem.w, gy = (c / emblem.w) | 0;
    local[k * 3] = (gx - emblem.w / 2 + 0.5 + (rnd() - 0.5) * 0.35) * sp;
    local[k * 3 + 1] = (emblem.h / 2 - gy - 0.5 + (rnd() - 0.5) * 0.35) * sp;
    local[k * 3 + 2] = (rnd() - 0.5) * 0.06;
    kind[k] = v & 1;
    size[k] = (0.92 + rnd() * 0.16) * (mobile ? 1.4 : 1);
  });
  // البداية: موزعة على كامل الشاشة مع ميل للأطراف
  for (let i = 0; i < total; i++) {
    let sx = rnd() * 2 - 1, sy = rnd() * 2 - 1;
    if (rnd() < 0.6) { // دفع نحو الأطراف
      if (rnd() < 0.5) sx = Math.sign(sx || 1) * (0.75 + rnd() * 0.4);
      else sy = Math.sign(sy || 1) * (0.75 + rnd() * 0.4);
    }
    start[i * 3] = sx * 1.05; start[i * 3 + 1] = sy * 1.05; start[i * 3 + 2] = -4 + rnd() * 6;
    seed[i] = rnd();
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(local, 3));
  geo.setAttribute('aStart', new BufferAttribute(start, 3));
  geo.setAttribute('aKind', new BufferAttribute(kind, 1));
  geo.setAttribute('aSeed', new BufferAttribute(seed, 1));
  geo.setAttribute('aSize', new BufferAttribute(size, 1));

  const uniforms = {
    uTime: { value: 0 }, uProg: { value: 0 }, uFade: { value: 0 },
    uCenter: { value: [0, 0] }, uScale: { value: 1 }, uRot: { value: 0 },
    uAspect: { value: 1 }, uTan: { value: tanHalf }, uCamZ: { value: CAMZ },
    uPx: { value: 1 },
    uC0: { value: new Color() }, uC1: { value: new Color() }, uC2: { value: new Color() }, uC3: { value: new Color() },
    uDark: { value: 1 }
  };

  const mat = new ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec3 aStart; attribute float aKind; attribute float aSeed; attribute float aSize;
      uniform float uTime, uProg, uScale, uRot, uAspect, uTan, uCamZ, uPx;
      uniform vec2 uCenter;
      uniform vec3 uC0, uC1, uC2, uC3;
      varying vec3 vColor; varying float vAlpha;
      mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
      void main(){
        // تمايل هادئ للشعار بعد اكتماله
        vec3 p = rotY(sin(uTime * 0.45) * 0.30) * (rotX(sin(uTime * 0.33) * 0.09) * position);
        vec3 target = vec3(uCenter, 0.0) + p * uScale;
        float hh = uTan * (uCamZ - aStart.z);
        vec3 from = vec3(aStart.x * hh * uAspect, aStart.y * hh, aStart.z);
        float t = clamp((uProg - aSeed * 0.42) / 0.58, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - t, 3.0);
        vec3 swirl = vec3(sin(aSeed * 40.0 + uTime * 0.6), cos(aSeed * 31.0 + uTime * 0.5), 0.0) * sin(e * 3.14159) * 0.9 * uScale;
        vec3 pos = mix(from, target, e) + swirl;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        vAlpha = 1.0;
        if (aKind < 0.5) vColor = uC0; else vColor = uC1;
        gl_PointSize = aSize * uPx * (1.0 + (1.0 - e) * 0.6) * (34.0 / -mv.z) * clamp(uScale, 0.6, 1.6);
      }`,
    fragmentShader: /* glsl */`
      uniform float uFade; uniform float uDark;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.18, d) * vAlpha * uFade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a);
      }`
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  function applyTheme(t) {
    const c = THEMES[t] || THEMES.dark;
    uniforms.uC0.value.set(c.ink); uniforms.uC1.value.set(c.gold);
    uniforms.uDark.value = c.add ? 1 : 0;
    mat.blending = c.add ? AdditiveBlending : NormalBlending;
    mat.needsUpdate = true;
  }
  applyTheme(theme);

  let W = 0, H = 0;
  function resize() {
    W = window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    uniforms.uAspect.value = W / H;
    uniforms.uPx.value = dpr * (mobile ? 1.15 : 1);
  }
  resize();
  window.addEventListener('resize', resize);

  // حالة التمرير
  let progT = reduced ? 1 : 0, prog = progT, fadeT = 0, fade = 0, visible = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => v * v * (3 - 2 * v);
  function measure() {
    const r = anchor.getBoundingClientRect();
    const vh = window.innerHeight;
    const cy = r.top + r.height / 2;
    const enter = clamp((vh * 1.2 - cy) / (vh * 0.7), 0, 1);
    const exit = clamp((cy + r.height * 0.45) / (vh * 0.55), 0, 1);
    progT = reduced ? 1 : Math.min(enter, exit);
    fadeT = Math.min(smooth(clamp(enter / 0.4, 0, 1)), smooth(clamp(exit / 0.75, 0, 1)));
    // المركز والحجم بإحداثيات العالم عند z=0
    const halfH = tanHalf * CAMZ, wpp = (2 * halfH) / vh;
    const cx = r.left + r.width / 2;
    uniforms.uCenter.value = [(cx - W / 2) * wpp, -(cy - vh / 2) * wpp];
    uniforms.uScale.value = (r.width / 2 * wpp) / 1.74;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    measure();
    prog += (progT - prog) * Math.min(1, dt * 6);
    fade += (fadeT - fade) * Math.min(1, dt * 7);
    const show = fade > 0.004;
    if (show !== visible) { visible = show; canvas.style.visibility = show ? 'visible' : 'hidden'; canvas.style.opacity = show ? '1' : '0'; }
    if (!show) return;
    if (!reduced) { uniforms.uTime.value += dt; uniforms.uRot.value += dt * 0.16; }
    uniforms.uProg.value = prog; uniforms.uFade.value = fade;
    renderer.render(scene, camera);
  }

  return { frame, applyTheme, resize };
}
