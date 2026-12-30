import { normalizeLang } from './i18n.js';
// Journey pack 21/12/2026: nen hi-res, nhac suite, SFX bien the, prop 3D +
// PBR procedural nguyen ban LEMOO (scripts/generate_journey_pack.py, ledger
// ASSET_LEDGER.md). Moi asset duoc nap/xoay vong that theo man/chuong/ngay;
// trang thai xoay vong + cai dat luu khoa rieng (save ben sau reload).
export const JOURNEY = {"game": "reptile-world", "bg": 0, "music": 0, "props": ["gecko", "terrarium", "leaf", "rock", "lamp", "egg", "branch", "mushroom", "gem", "crown", "orb", "star"], "base": "", "colors": ["#22c55e", "#84cc16", "#facc15", "#2dd4bf"]};
const pad = n => String(n).padStart(2, '0');
export const journeyBg = i => `${JOURNEY.base||''}assets-full/journey/bg-${pad((Math.abs(i) % JOURNEY.bg) + 1)}.webp`;
export const journeyMusic = i => `${JOURNEY.base||''}assets-full/music/journey${pad((Math.abs(i) % JOURNEY.music) + 1)}_loop.ogg`;
export const journeySfx = (name, i = 0) =>
  `${JOURNEY.base||''}assets-full/sfx/journey-${name}-${pad((Math.abs(i) % 3) + 1)}.ogg`;
export const journeyProp = i => JOURNEY.props[Math.abs(i) % JOURNEY.props.length];
export const journeyPropGlb = i => `${JOURNEY.base||''}assets-full/models3d/${journeyProp(i)}.glb`;
export const journeyPbr = (i, map) => `${JOURNEY.base||''}assets-full/textures-pbr/${journeyProp(i)}-${map}.webp`;
// Tham chieu duong dan day du de build/gate38 thay file duoc dung that:
export const JOURNEY_PATHS = [
  ...JOURNEY.props.map((_, i) => journeyPropGlb(i)),
  ...JOURNEY.props.flatMap((_, i) => ['diffuse','normal','roughness','ao'].map(m => journeyPbr(i, m))),
  'assets-full/journey/manifest.json',
];

const STATE_KEY = `lemoo-${JOURNEY.game}-journey-v1`;
const SETTINGS_KEY = `lemoo-${JOURNEY.game}-settings-v2`;
export function loadJourneyState(storage = globalThis.localStorage) {
  const s = { bg: 0, music: 0, sfx: 0, prop: 0, plays: 0 };
  try {
    const raw = storage?.getItem(STATE_KEY);
    if (!raw || raw.length > 10000) return s;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return s;
    for (const k of Object.keys(s)) {
      const v = saved[k];
      s[k] = Number.isFinite(v) ? Math.max(0, Math.min(1000000, Math.floor(v))) : 0;
    }
  } catch { /* fresh */ }
  return s;
}
export function saveJourneyState(s, storage = globalThis.localStorage) {
  try { storage?.setItem(STATE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}
export function saveSettingsMirror(settings, storage = globalThis.localStorage) {
  try { storage?.setItem(SETTINGS_KEY, JSON.stringify(settings || {})); return true; } catch { return false; }
}

// Nen journey theo man: gan vao body + bien CSS de shell/canvas dung chung.
export function applyJourneyBackground(level = 1, storage) {
  const s = loadJourneyState(storage);
  s.bg = Math.abs(level - 1) % JOURNEY.bg; s.plays = (s.plays || 0) + 1;
  saveJourneyState(s, storage);
  if (typeof document !== 'undefined') {
    const url = journeyBg(s.bg);
    document.documentElement.style.setProperty('--journey-bg', `url("${url}")`);
    document.body.style.backgroundImage =
      `linear-gradient(rgba(8,10,48,.05),rgba(8,10,48,.14)),url("${url}")`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
    document.body.dataset.journeyBg = String(s.bg + 1);
  }
  return s;
}

const sfxCache = {};
export function playJourneySfx(name, vol = 0.55, storage) {
  const s = loadJourneyState(storage); s.sfx = (s.sfx || 0) + 1;
  saveJourneyState(s, storage);
  const src = journeySfx(name, s.sfx);
  try {
    sfxCache[src] ??= new Audio(src);
    const a = sfxCache[src].cloneNode(); a.volume = vol; a.play().catch(() => {});
  } catch { /* audio trang tri */ }
  return src;
}

// Sparkle idle + burst khi cham: chuyen dong ambient nhe, tat khi
// prefers-reduced-motion / tab an; cap hat de khong lag (cong 11).
export function startJourneySparkles() {
  if (typeof document === 'undefined' || document.getElementById('journey-sparkles')) return null;
  if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  const cv = document.createElement('canvas');
  cv.id = 'journey-sparkles'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0;
  const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const cols = JOURNEY.colors;
  const motes = Array.from({ length: 16 }, (_, i) => ({
    x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.4,
    vx: (Math.random() - .5) * .045, vy: -.025 - Math.random() * .04,
    ph: Math.random() * 6.28, c: cols[i % cols.length],
  }));
  let bursts = [];
  addEventListener('pointerdown', e => {
    for (let i = 0; i < 56 && bursts.length < 260; i++) {
      const a = Math.random() * 6.28, v = 90 + Math.random() * 340;
      bursts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 70, life: .95, t: 0, c: cols[i % cols.length],
        r: 4 + Math.random() * 7 });
    }
  }, { passive: true });
  let last = performance.now(), raf = 0;
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.x += m.vx * dt; m.y += m.vy * dt; m.ph += dt * 2.4;
      if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -.02) m.x = 1.02; if (m.x > 1.02) m.x = -.02;
      const tw = .45 + .55 * Math.abs(Math.sin(m.ph));
      ctx.globalAlpha = .42 * tw; ctx.fillStyle = m.c;
      ctx.beginPath(); ctx.arc(m.x * W, m.y * H, m.r * tw + .6, 0, 6.29); ctx.fill();
    }
    bursts = bursts.filter(b => (b.t += dt) < b.life);
    for (const b of bursts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt;
      ctx.globalAlpha = .9 * (1 - b.t / b.life); ctx.fillStyle = b.c;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  raf = requestAnimationFrame(frame);
  return { stop: () => cancelAnimationFrame(raf), canvas: cv };
}

// ---- Collection 3D: render GLB prop that bang WebGL (diffuse PBR) ----
async function loadGlb(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not glb');
  const jsonLen = dv.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const binOff = 20 + jsonLen + 8;
  const acc = i => {
    const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
    return new T(buf, binOff + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * n);
  };
  return gltf.meshes[0].primitives.map(p => ({
    pos: acc(p.attributes.POSITION), nor: acc(p.attributes.NORMAL),
    uv: acc(p.attributes.TEXCOORD_0), idx: acc(p.indices),
    color: gltf.materials[p.material].pbrMetallicRoughness.baseColorFactor,
  }));
}

export async function renderProp(canvas, propIdx, t = 0) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return false;
  const prims = await loadGlb(journeyPropGlb(propIdx));
  const texImg = new Image();
  await new Promise(res => { texImg.onload = res; texImg.onerror = res; texImg.src = journeyPbr(propIdx, 'diffuse'); });
  const vs = `attribute vec3 p;attribute vec3 n;attribute vec2 uv;
    uniform mat4 m;varying vec3 vn;varying vec2 vu;
    void main(){gl_Position=m*vec4(p,1.);vn=mat3(m)*n;vu=uv;}`;
  const fs = `precision mediump float;uniform vec4 col;uniform sampler2D tx;
    varying vec3 vn;varying vec2 vu;
    void main(){vec3 N=normalize(vn);vec3 L=normalize(vec3(.5,.8,.6));
    float d=max(dot(N,L),0.);float rim=pow(1.-abs(N.z),2.)*.35;
    vec4 tex=texture2D(tx,vu);
    gl_FragColor=vec4(col.rgb*(.38+.72*d)*(.72+.5*tex.rgb)+rim*vec3(.7,.85,1.),1.);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src);
    gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  if (texImg.width) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texImg);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
  gl.enable(gl.DEPTH_TEST);
  const draw = now => {
    if (!canvas.isConnected) return;
    const a = now / 1400 + t, ca = Math.cos(a), sa = Math.sin(a);
    const m = new Float32Array([ca*.72,0,-sa*.72,0, 0,.72,0,-.08, sa*.72,0,ca*.72,0, 0,0,0,1]);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'm'), false, m);
    for (const pr of prims) {
      const bind = (name, data, size) => {
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      bind('p', pr.pos, 3); bind('n', pr.nor, 3); bind('uv', pr.uv, 2);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pr.idx, gl.STATIC_DRAW);
      gl.uniform4fv(gl.getUniformLocation(prog, 'col'), pr.color);
      gl.drawElements(gl.TRIANGLES, pr.idx.length, gl.UNSIGNED_INT, 0);
    }
    canvas._journeyRaf = requestAnimationFrame(draw);
  };
  cancelAnimationFrame(canvas._journeyRaf || 0);
  canvas._journeyRaf = requestAnimationFrame(draw);
  return true;
}

export function openCollection(langInput = 'vi', storage) {
  const lang = normalizeLang(langInput);
  document.getElementById('journey-collection')?.remove();
  const s = loadJourneyState(storage);
  const wrap = document.createElement('div');
  wrap.id = 'journey-collection'; wrap.setAttribute('role', 'dialog');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(8,12,32,.78);display:flex;align-items:center;justify-content:center;padding:18px';
  wrap.innerHTML = `<div style="background:linear-gradient(160deg,#fff8ec,#ffe9f2);border-radius:28px;padding:20px;width:min(420px,100%);text-align:center;color:#33241a;box-shadow:0 24px 60px rgba(0,0,0,.5)">
    <h2 style="margin:4px 0 2px">${lang === 'vi' ? 'Bộ sưu tập 3D' : '3D Collection'}</h2>
    <p style="margin:2px 0 8px;font-size:14px">${lang === 'vi' ? 'Đồ trang trí chuồng, bấm ◀ ▶ để ngắm từng món' : 'Terrarium decor, tap ◀ ▶ to view each piece'}</p>
    <canvas width="360" height="360" style="width:min(320px,80vw);height:auto;border-radius:20px;background:var(--journey-bg) center/cover"></canvas>
    <div style="font-weight:800;font-size:18px;margin:8px 0" data-name></div>
    <div style="display:flex;gap:10px;justify-content:center">
      <button data-prev style="min-height:52px;min-width:64px;border-radius:16px;font-size:20px">◀</button>
      <button data-close style="min-height:52px;padding:0 26px;border-radius:16px;font-weight:800">${lang === 'vi' ? 'Đóng' : 'Close'}</button>
      <button data-next style="min-height:52px;min-width:64px;border-radius:16px;font-size:20px">▶</button>
    </div></div>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), nameEl = wrap.querySelector('[data-name]');
  const show = () => {
    const NAMES={gecko:['Tắc kè','Gecko'],terrarium:['Chuồng kính','Terrarium'],leaf:['Lá xanh','Leaf'],rock:['Đá sưởi','Basking rock'],lamp:['Đèn sưởi','Heat lamp'],egg:['Trứng','Egg'],branch:['Cành cây','Branch'],mushroom:['Nấm nhỏ','Mushroom'],gem:['Đá quý','Gem'],crown:['Vương miện','Crown'],orb:['Quả cầu sáng','Glow orb'],star:['Ngôi sao','Star']};
    nameEl.textContent = `${(NAMES[journeyProp(s.prop)]||[journeyProp(s.prop),journeyProp(s.prop)])[lang==='vi'?0:1]} · ${(s.prop % JOURNEY.props.length) + 1}/${JOURNEY.props.length}`;
    saveJourneyState(s, storage);
    renderProp(cv, s.prop).catch(() => { nameEl.textContent += ' (3D unavailable)'; });
  };
  wrap.querySelector('[data-prev]').onclick = () => { s.prop = (s.prop + JOURNEY.props.length - 1) % JOURNEY.props.length; show(); };
  wrap.querySelector('[data-next]').onclick = () => { s.prop = (s.prop + 1) % JOURNEY.props.length; show(); };
  wrap.querySelector('[data-close]').onclick = () => { cancelAnimationFrame(cv._journeyRaf || 0); wrap.remove(); };
  wrap.addEventListener('click', e => { if (e.target === wrap) wrap.querySelector('[data-close]').click(); });
  show();
  return wrap;
}
