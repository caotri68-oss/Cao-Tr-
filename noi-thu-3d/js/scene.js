// Phần hiển thị 3D: khu rừng, bàn chơi, ô thú, hiệu ứng, Vườn Thú.
// Chỉ nhận lệnh từ main.js; không giữ luật chơi.
import * as THREE from './three.module.min.js';

const S = 1;                  // khoảng cách ô
const TILE_W = 0.9, TILE_D = 0.28, BEVEL = 0.05;
const TILE_TOP = TILE_D + BEVEL * 2;
const LIFT = 0.22;

const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeInOut = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const easeBack = k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function slab(w, h, r, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r), {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6,
  });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
  return g;
}
function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Vân gỗ vẽ bằng canvas (không cần file ảnh)
function woodTexture(base, dark, light) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const y0 = r() * 256, amp = 2 + r() * 6, f = 0.01 + r() * 0.03, ph = r() * 6;
    x.strokeStyle = r() < 0.55 ? dark : light; x.globalAlpha = 0.12 + r() * 0.22; x.lineWidth = 0.8 + r() * 2.2;
    x.beginPath();
    for (let px = 0; px <= 256; px += 8) { const py = y0 + Math.sin(px * f + ph) * amp; px ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Mặt băng: vân tinh thể trắng
function frostTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.45, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,.35)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2; x.lineCap = 'round';
  x.beginPath(); x.moveTo(18, 30); x.lineTo(46, 52); x.lineTo(40, 78); x.moveTo(46, 52); x.lineTo(76, 46); x.stroke();
  x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.95)';
  x.beginPath(); x.moveTo(14, 14); x.lineTo(34, 14); x.moveTo(14, 14); x.lineTo(14, 34); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Gộp nhiều hình đơn giản thành 1 (dùng cho bông hoa)
function mergeGeos(list) {
  const parts = list.map(g => g.index ? g.toNonIndexed() : g);
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
function flowerGeos() {
  const petals = [];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.SphereGeometry(0.1, 7, 4); p.scale(1, 0.35, 0.62); p.translate(0.11, 0, 0); p.rotateY(i / 5 * Math.PI * 2);
    petals.push(p);
  }
  const center = new THREE.SphereGeometry(0.065, 7, 5); center.scale(1, 0.6, 1); center.translate(0, 0.025, 0);
  return { petals: mergeGeos(petals), center };
}

// Hình vẽ tay (ChatGPT) cho ô đặc biệt
const texLoader = new THREE.TextureLoader();
function uiTex(name) { const t = texLoader.load('assets/ui/' + name + '.webp'); t.colorSpace = THREE.SRGBColorSpace; return t; }

// Hạt hiệu ứng: 0 = đốm mềm (khói, gió), 1 = ngôi sao 5 cánh bóng, 2 = tia lấp lánh 4 cánh
const PARTICLE_VS = `
attribute float aAlpha; attribute float aSize; attribute vec3 aColor; attribute float aSeed;
uniform float uScale; uniform float uShape; uniform float uTime;
varying float vA; varying vec3 vC; varying float vSeed;
void main(){ vA=aAlpha; vC=aColor; vSeed=aSeed; vec4 mv=modelViewMatrix*vec4(position,1.0);
float s=aSize;
if(uShape>0.5 && uShape<1.5) s*=mix(0.35,1.0,aAlpha);
if(uShape>1.5) s*=0.75+0.35*sin(uTime*16.0+aSeed*40.0);
gl_PointSize=s*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`;
const PARTICLE_FS = `
uniform float uShape; uniform float uTime;
varying float vA; varying vec3 vC; varying float vSeed;
float sdStar5(vec2 p, float r, float rf){
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-0.809016994375, -0.587785252292);
  p.x = abs(p.x);
  p -= 2.0*max(dot(k1,p),0.0)*k1;
  p -= 2.0*max(dot(k2,p),0.0)*k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf*vec2(-k1.y,k1.x) - vec2(0.0,1.0);
  float h = clamp(dot(p,ba)/dot(ba,ba), 0.0, r);
  return length(p-ba*h) * sign(p.y*ba.x-p.x*ba.y);
}
void main(){
  vec2 p=gl_PointCoord-0.5; p.y=-p.y;
  if(uShape<0.5){ float d=length(p); if(d>0.5) discard; gl_FragColor=vec4(vC, smoothstep(0.5,0.12,d)*vA); return; }
  float ang=vSeed*6.2831+uTime*(vSeed-0.5)*7.0; float cs=cos(ang), sn=sin(ang);
  if(uShape<1.5){
    vec2 q=mat2(cs,-sn,sn,cs)*p;
    float d=sdStar5(q,0.36,0.5)-0.05;
    float a=1.0-smoothstep(-0.015,0.015,d); if(a<0.01) discard;
    vec3 col=vC*mix(0.78,1.0,smoothstep(0.0,-0.09,d));
    col=mix(col,vec3(1.0),smoothstep(0.16,0.0,length(q-vec2(-0.06,0.08)))*0.75);
    gl_FragColor=vec4(col,a*min(1.0,vA*1.6)); return;
  }
  vec2 q=mat2(cs*0.3+0.7,-sn*0.3,sn*0.3,cs*0.3+0.7)*p;
  float r=length(p);
  float rays=max(0.0,1.0-abs(q.x)*16.0)*max(0.0,1.0-abs(q.y)*2.1)+max(0.0,1.0-abs(q.y)*16.0)*max(0.0,1.0-abs(q.x)*2.1);
  float core=smoothstep(0.17,0.0,r), halo=smoothstep(0.5,0.0,r)*0.18;
  float a=clamp(rays+core+halo,0.0,1.0)*vA; if(a<0.004) discard;
  gl_FragColor=vec4(mix(vC,vec3(1.0),core*0.8+rays*0.25),a);
}`;

class Points {
  constructor(n, additive, shape = 0) {
    this.n = n; this.next = 0; this.time = 0; this.seed = new Float32Array(n);
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3); this.alpha = new Float32Array(n);
    this.size = new Float32Array(n); this.life = new Float32Array(n); this.max = new Float32Array(n);
    this.grav = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSeed', new THREE.BufferAttribute(this.seed, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 300 }, uShape: { value: shape }, uTime: { value: 0 } }, vertexShader: PARTICLE_VS, fragmentShader: PARTICLE_FS,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.geo = g;
  }
  emit(p, v, color, size, life, grav = 9) {
    const i = this.next; this.next = (this.next + 1) % this.n;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    this.col.set([color.r, color.g, color.b], i * 3);
    this.seed[i] = Math.random();
    this.size[i] = size; this.life[i] = life; this.max[i] = life; this.alpha[i] = 1; this.grav[i] = grav;
  }
  update(dt) {
    this.time += dt; this.mat.uniforms.uTime.value = this.time;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.vel[i * 3] *= 0.985; this.vel[i * 3 + 2] *= 0.985;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.alpha[i] = Math.max(0, this.life[i] / this.max[i]);
    }
    for (const k of ['position', 'aColor', 'aAlpha', 'aSize', 'aSeed']) this.geo.attributes[k].needsUpdate = true;
  }
}

// Pháo giấy: miếng giấy chữ nhật lật xoay, rơi chậm, đung đưa. Nằm trong không gian camera
// (cách 6 đơn vị) nên luôn rơi từ trên xuống theo màn hình, ở mọi góc máy.
class Confetti {
  constructor(camera, n) {
    this.cam = camera; this.n = n; this.next = 0; this.Z = -6;
    const g = new THREE.PlaneGeometry(0.075, 0.13);
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, transparent: true, depthTest: false }), n);
    this.mesh.renderOrder = 20; this.mesh.frustumCulled = false; this.mesh.count = n;
    this.p = []; this.dummy = new THREE.Object3D(); this.tmp = new THREE.Color();
    this.palette = ['#ff5d8f', '#ffd23f', '#3ec1ff', '#6ee27a', '#b26bff', '#ff8a3d', '#ffffff'].map(c => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      this.p.push({ life: 0, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, rz: 0, sx: 0, sy: 0, sz: 0, ph: 0, c: this.palette[0] });
      this.mesh.setColorAt(i, this.tmp.setRGB(0, 0, 0));
      this.dummy.scale.setScalar(0); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    camera.add(this.mesh);
  }
  half() { const hh = -this.Z * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)); return [hh * this.cam.aspect, hh]; }
  spawn(x, y, vx, vy) {
    const q = this.p[this.next]; this.next = (this.next + 1) % this.n;
    Object.assign(q, { life: 4.5 + Math.random() * 1.5, x, y, vx, vy, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
      sx: (Math.random() - 0.5) * 14, sy: (Math.random() - 0.5) * 10, sz: (Math.random() - 0.5) * 6, ph: Math.random() * 6,
      c: this.palette[Math.random() * this.palette.length | 0] });
  }
  burst(count) { // hai ống pháo ở hai góc dưới bắn chéo lên
    const [hw, hh] = this.half();
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1, sp = hh * (2.2 + Math.random() * 1.4), ang = THREE.MathUtils.degToRad(62 + Math.random() * 22);
      this.spawn(side * hw * 0.95, -hh * 0.95, -side * Math.cos(ang) * sp * Math.min(1.4, hw / hh + 0.4), Math.sin(ang) * sp);
    }
  }
  rain(count) {
    const [hw, hh] = this.half();
    for (let i = 0; i < count; i++) this.spawn((Math.random() * 2 - 1) * hw, hh * (1.05 + Math.random() * 0.8), (Math.random() - 0.5) * 0.3, -Math.random() * 0.3);
  }
  update(dt) {
    let any = false; const [, hh] = this.half();
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i];
      if (q.life <= 0) continue;
      any = true; q.life -= dt; q.ph += dt * 3;
      q.vy -= hh * 1.1 * dt;                    // trọng lực
      const drag = Math.pow(0.12, dt);          // cản gió → rơi chậm
      q.vx *= drag; q.vy = Math.max(q.vy * (q.vy > 0 ? 0.985 : drag), -hh * 0.32);
      q.x += (q.vx + Math.sin(q.ph) * hh * 0.08) * dt; q.y += q.vy * dt;
      q.rx += q.sx * dt; q.ry += q.sy * dt; q.rz += q.sz * dt;
      const fade = Math.min(1, q.life / 0.6);
      this.dummy.position.set(q.x, q.y, this.Z); this.dummy.rotation.set(q.rx, q.ry, q.rz);
      this.dummy.scale.setScalar(q.life > 0 ? fade : 0); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix);
      const shine = 0.55 + 0.45 * Math.abs(Math.cos(q.rx) * Math.cos(q.ry)); // mặt giấy lật → sáng tối
      this.mesh.setColorAt(i, this.tmp.copy(q.c).multiplyScalar(shine));
    }
    if (any || this.wasActive) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
    this.wasActive = any;
  }
}

export class Scene3D {
  constructor(canvas, atlasImage, config, quality) {
    this.cfg = config;
    this.quality = quality;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.enabled = quality === 'high';

    this.scene = new THREE.Scene();
    this.fogBase = new THREE.Color('#bfe6ff');
    this.scene.fog = new THREE.Fog(this.fogBase.clone(), 22, 52);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();
    this.tweens = [];
    this.colorables = [];
    this.instColorables = [];
    this.color = 0; this.colorTarget = 0; this.appliedColor = -1;
    this.mode = 'menu';
    this.insets = { top: 0, bottom: 0 };
    this.views = new Map();
    this.hinted = [];
    this.selected = null;
    this.onFrame = null;

    const tex = new THREE.Texture(atlasImage);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
    this.atlas = tex;
    this.faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.08, toneMapped: false });
    this.faceGeos = config.animals.map((_, i) => this.makeFaceGeo(i, 0.86));
    this.tileGeo = slab(TILE_W, TILE_W, 0.14, TILE_D, BEVEL);
    this.iceGeo = new THREE.BoxGeometry(TILE_W + 0.08, TILE_TOP + 0.12, TILE_W + 0.08);
    this.iceMat = new THREE.MeshStandardMaterial({ color: '#8fdcff', transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.1, emissive: '#4cc3ff', emissiveIntensity: 0.4, depthWrite: false });
    this.iceEdgeGeo = new THREE.EdgesGeometry(this.iceGeo);
    this.iceEdgeMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 });
    this.frostGeo = new THREE.PlaneGeometry(TILE_W + 0.06, TILE_W + 0.06); this.frostGeo.rotateX(-Math.PI / 2);
    this.frostMat = new THREE.MeshBasicMaterial({ map: frostTexture(), transparent: true, depthWrite: false, toneMapped: false });
    this.barGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6);
    this.ringGeo = new THREE.TorusGeometry(0.44, 0.04, 6, 20);
    this.cageMat = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.6, metalness: 0.2 });
    this.rockGeo = new THREE.DodecahedronGeometry(0.42, 0);
    this.rockMat = new THREE.MeshStandardMaterial({ color: '#a59d92', flatShading: true, roughness: 0.95 });
    this.fogGeo = new THREE.SphereGeometry(0.28, 8, 6);
    this.fogMat = new THREE.MeshBasicMaterial({ color: '#7f8a94', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
    this.fogPlane = slab(TILE_W + 0.02, TILE_W + 0.02, 0.14, 0.02, 0.01);
    this.swirlMat = new THREE.SpriteMaterial({ map: uiTex('cloud'), transparent: true, toneMapped: false });
    this.woodTop = woodTexture('#e8b676', '#b97a3e', '#ffd9a0');
    this.woodFrame = woodTexture('#9b5a2c', '#5e3214', '#c07a43');
    this.clockMat = new THREE.SpriteMaterial({ map: uiTex('clock'), depthTest: true, toneMapped: false });
    this.rockSprite = new THREE.SpriteMaterial({ map: uiTex('rock'), toneMapped: false });
    this.dropMat = new THREE.SpriteMaterial({ map: uiTex('drop'), toneMapped: false, transparent: true });
    this.bonusMats = {};
    this.dotTex = softDot();

    this.fx = new Points(900, false, 1);   // sao 5 cánh
    this.glow = new Points(900, true, 2);  // tia lấp lánh
    this.puff = new Points(300, false, 0); // khói/bụi mềm
    this.scene.add(this.fx.mesh, this.glow.mesh, this.puff.mesh);
    this.confetti = new Confetti(this.camera, 320);
    this.scene.add(this.camera);

    this.buildLights();
    // Rừng 3D gom vào 1 nhóm: chỉ hiện ở Vườn Thú; màn chào/bản đồ/chơi dùng tranh nền vẽ tay
    const n0 = this.scene.children.length;
    this.buildWorld();
    this.buildAmbient();
    this.world = new THREE.Group();
    for (const o of this.scene.children.slice(n0)) this.world.add(o);
    this.scene.add(this.world);
    this.zoo = new THREE.Group(); this.scene.add(this.zoo); this.zooAnimals = [];
    this.buildZooYard();
    this.boardGroup = null;

    this.resize();
    addEventListener('resize', () => this.resize());
    this.running = true;
    this.frames = 0; this.fpsT = 0;
    const loop = () => { if (!this.running) return; requestAnimationFrame(loop); this.tick(); };
    requestAnimationFrame(loop);
  }

  // ---------- vật liệu có thể khử màu ----------
  mat(color, opts = {}) {
    const m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...opts });
    this.colorables.push({ m, base: new THREE.Color(color) });
    return m;
  }
  greyOf(c, out) {
    const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    return out.setRGB(l * 0.82 + 0.06, l * 0.84 + 0.07, l * 0.88 + 0.09);
  }
  applyColor(t) {
    const g = new THREE.Color();
    for (const { m, base } of this.colorables) { this.greyOf(base, g); m.color.copy(g).lerp(base, t); }
    for (const ic of this.instColorables) {
      const c = new THREE.Color();
      for (let i = 0; i < ic.base.length; i++) {
        this.greyOf(ic.base[i], g); c.copy(g).lerp(ic.base[i], t);
        ic.mesh.setColorAt(i, c);
        if (ic.bloom) {
          const s = smooth(ic.bloom[i], ic.bloom[i] + 0.12, t);
          ic.dummy.position.copy(ic.pos[i]); ic.dummy.scale.setScalar(0.001 + s * ic.scale[i]);
          ic.dummy.rotation.set(0, ic.rot[i], 0); ic.dummy.updateMatrix(); ic.mesh.setMatrixAt(i, ic.dummy.matrix);
        }
      }
      ic.mesh.instanceColor.needsUpdate = true;
      if (ic.bloom) ic.mesh.instanceMatrix.needsUpdate = true;
    }
    this.greyOf(this.fogBase, g); this.scene.fog.color.copy(g).lerp(this.fogBase, t);
    this.appliedColor = t;
    if (this.onColor) this.onColor(t);
  }
  setColorTarget(t, instant) { this.colorTarget = t; if (instant) { this.color = t; this.applyColor(t); } }

  // ---------- ánh sáng & thế giới ----------
  buildLights() {
    this.hemi = new THREE.HemisphereLight('#e8f6ff', '#5d7d45', 1.25);
    this.sun = new THREE.DirectionalLight('#fff1d6', 2.3);
    this.sun.position.set(-7, 16, 8);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 10; sc.bottom = -10; sc.near = 1; sc.far = 40;
    this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.hemi, this.sun, this.sun.target);
  }

  instanced(geo, material, items, { bloom } = {}) {
    const mesh = new THREE.InstancedMesh(geo, material, items.length);
    const dummy = new THREE.Object3D();
    const rec = { mesh, base: [], dummy, pos: [], scale: [], rot: [], bloom: bloom ? [] : null };
    items.forEach((it, i) => {
      dummy.position.copy(it.p); dummy.scale.set(it.sx ?? it.s, it.sy ?? it.s, it.sz ?? it.s); dummy.rotation.set(0, it.r || 0, 0);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      const col = new THREE.Color(it.c); mesh.setColorAt(i, col); rec.base.push(col);
      rec.pos.push(it.p.clone()); rec.scale.push(it.s); rec.rot.push(it.r || 0);
      if (bloom) rec.bloom.push(it.th);
    });
    mesh.castShadow = !bloom; mesh.receiveShadow = true;
    this.instColorables.push(rec);
    this.scene.add(mesh);
    return mesh;
  }

  buildWorld() {
    const rnd = (() => { let s = 1234567; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), this.mat('#86c95a', { flatShading: false }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.62; ground.receiveShadow = true;
    this.scene.add(ground);
    const clearing = new THREE.Mesh(new THREE.CircleGeometry(9.5, 40), this.mat('#a4d96c', { flatShading: false }));
    clearing.rotation.x = -Math.PI / 2; clearing.position.y = -0.6; clearing.scale.set(0.85, 1.05, 1); clearing.receiveShadow = true;
    this.scene.add(clearing);

    const low = this.quality === 'low';
    const spots = [];
    const free = (x, z, rad) => !(Math.abs(x) < 6.2 + rad && Math.abs(z) < 8.2 + rad) && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + rad);
    const place = (count, rmin, rmax, rad) => {
      const out = []; let guard = 0;
      while (out.length < count && guard++ < count * 60) {
        const a = rnd() * Math.PI * 2, d = rmin + rnd() * (rmax - rmin);
        const x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 1.2 - 2;
        if (free(x, z, rad)) { spots.push([x, z, rad]); out.push([x, z]); }
      }
      return out;
    };
    // Cây cao không đứng giữa máy quay Vườn Thú (dọc: máy ở phía +x, ngang: phía +z) và hàng rào
    const clearView = ([x, z]) => !(x > 3 && Math.abs(z + 1) < 10) && !(z > 3 && Math.abs(x) < 11);
    const pines = place(low ? 18 : 30, 7.5, 26, 0.9).filter(clearView);
    const rounds = place(low ? 12 : 22, 7.5, 24, 1.1).filter(clearView);
    const bushes = place(low ? 14 : 30, 6.8, 18, 0.5);
    const rocks = place(10, 6.8, 18, 0.5);
    const flowers = [];
    for (let i = 0; i < (low ? 80 : 180); i++) {
      const a = rnd() * Math.PI * 2, d = 6.6 + rnd() * 12;
      const x = Math.cos(a) * d, z = Math.sin(a) * d * 1.15 - 1;
      if (Math.abs(x) < 6.2 && Math.abs(z) < 8.2) continue;
      flowers.push([x, z]);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.22, 1, 6);
    const coneGeo = new THREE.ConeGeometry(1, 1.6, 7);
    const blobGeo = new THREE.IcosahedronGeometry(1, 2); // tán cây tròn mềm
    const greens = ['#3f9e4a', '#4fb35a', '#2f8a45', '#63bf5a', '#3c9b6b'];
    const trunks = [], cones = [], blobs = [];
    pines.forEach(([x, z]) => {
      const h = 1.2 + rnd() * 1.4, s = 0.9 + rnd() * 0.6;
      trunks.push({ p: new THREE.Vector3(x, -0.6 + h / 2, z), s: 1, sx: 1, sy: h, sz: 1, c: '#7a4e2d' });
      for (let k = 0; k < 3; k++) cones.push({ p: new THREE.Vector3(x, -0.6 + h + k * 0.9 * s, z), s: s * (1 - k * 0.24), c: greens[(k + (rnd() * 5 | 0)) % 5], r: rnd() * 3 });
    });
    rounds.forEach(([x, z]) => {
      const h = 1 + rnd() * 1.2, s = 1 + rnd() * 0.7;
      trunks.push({ p: new THREE.Vector3(x, -0.6 + h / 2, z), s: 1, sx: 1.1, sy: h, sz: 1.1, c: '#80522f' });
      blobs.push({ p: new THREE.Vector3(x, -0.6 + h + s * 0.7, z), s, c: ['#5cbf4f', '#7ccf4e', '#47a84f', '#f2a7c3', '#ffb347'][rnd() * 5 | 0], r: rnd() * 3 });
    });
    bushes.forEach(([x, z]) => blobs.push({ p: new THREE.Vector3(x, -0.45, z), s: 0.45 + rnd() * 0.35, c: greens[rnd() * 5 | 0], r: rnd() * 3 }));
    this.instanced(trunkGeo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), trunks);
    this.instanced(coneGeo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.8 }), cones);
    this.instanced(blobGeo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), blobs);
    this.instanced(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.95 }),
      rocks.map(([x, z]) => ({ p: new THREE.Vector3(x, -0.5, z), s: 0.3 + rnd() * 0.4, c: '#a7a39a', r: rnd() * 3 })));
    const petals = ['#ff6fa8', '#ffd23f', '#ffffff', '#b26bff', '#ff8a3d', '#5ec8ff'];
    // Bông hoa thật: 5 cánh + nhuỵ vàng, nở dần khi khu rừng hồi màu
    const fg = flowerGeos();
    const fItems = flowers.map(([x, z]) => ({ p: new THREE.Vector3(x, -0.5, z), s: 1 + rnd() * 0.8, c: petals[rnd() * petals.length | 0], r: rnd() * 3, th: rnd() * 0.85 }));
    this.instanced(fg.petals, new THREE.MeshStandardMaterial({ roughness: 0.55 }), fItems, { bloom: true });
    this.instanced(fg.center, new THREE.MeshStandardMaterial({ roughness: 0.5 }), fItems.map(it => ({ ...it, c: it.c === '#ffd23f' ? '#ff8a3d' : '#ffd23f' })), { bloom: true });

    const pond = new THREE.Mesh(new THREE.CircleGeometry(2.2, 28), this.mat('#4fb6e8', { flatShading: false, roughness: 0.15, metalness: 0.1 }));
    pond.rotation.x = -Math.PI / 2; pond.position.set(-9.5, -0.59, -6); pond.scale.set(1.4, 1, 1);
    this.scene.add(pond);
    const hillMat = this.mat('#6fb552', { flatShading: false, roughness: 0.95 });
    for (let i = 0; i < 7; i++) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
      const a = -Math.PI * 0.95 + i * 0.32;
      h.position.set(Math.cos(a) * 34, -2, Math.sin(a) * 30 - 6); h.scale.set(9 + i % 3 * 3, 5 + (i * 7) % 4, 7);
      this.scene.add(h);
    }
  }

  buildAmbient() {
    // Gió Xám: những vệt xám trôi; Đom đóm: hiện khi màu quay lại.
    const make = (n, color, additive) => {
      const p = new Points(n, additive);
      for (let i = 0; i < n; i++) {
        p.pos.set([(Math.random() - 0.5) * 30, Math.random() * 6, (Math.random() - 0.5) * 30], i * 3);
        p.col.set([color.r, color.g, color.b], i * 3);
        p.size[i] = additive ? 0.25 + Math.random() * 0.2 : 2 + Math.random() * 3; p.alpha[i] = 0;
        p.vel.set([0.3 + Math.random() * 0.5, 0, Math.random() * 0.2], i * 3);
      }
      this.scene.add(p.mesh); return p;
    };
    this.greyWind = make(70, new THREE.Color('#c9ced3'), false);
    this.fireflies = make(60, new THREE.Color('#ffe58a'), true);
  }

  updateAmbient(dt, time) {
    const t = this.color;
    for (const [p, isWind] of [[this.greyWind, true], [this.fireflies, false]]) {
      for (let i = 0; i < p.n; i++) {
        const k = i * 3;
        if (isWind) {
          p.pos[k] += p.vel[k] * dt; if (p.pos[k] > 15) p.pos[k] = -15;
          p.pos[k + 1] = 0.6 + (i % 7) * 0.7 + Math.sin(time * 0.5 + i) * 0.3;
          p.alpha[i] = (1 - t) * 0.35;
        } else {
          p.pos[k + 1] = 0.3 + (i % 9) * 0.5 + Math.sin(time * 1.3 + i * 1.7) * 0.4;
          p.pos[k] += Math.sin(time * 0.7 + i) * dt * 0.3;
          p.alpha[i] = smooth(0.45, 1, t) * (0.55 + 0.45 * Math.sin(time * 3 + i * 2.1));
        }
      }
      for (const a of ['position', 'aAlpha']) p.geo.attributes[a].needsUpdate = true;
    }
  }

  // ---------- Vườn Thú ----------
  buildZooYard() {
    const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.9, 6);
    const postMat = this.mat('#b07a45');
    const N = 34, rx = 6.6, rz = 5.2;
    for (let i = 0; i < N; i++) {
      if (i === 25 || i === 26) continue; // cổng
      const a = i / N * Math.PI * 2;
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(Math.cos(a) * rx, -0.15, Math.sin(a) * rz); p.castShadow = true;
      this.zoo.add(p);
    }
    const railGeo = new THREE.TorusGeometry(1, 0.05, 4, 64);
    for (const y of [-0.05, 0.2]) {
      const rail = new THREE.Mesh(railGeo, postMat); rail.rotation.x = Math.PI / 2; rail.scale.set(rx, rz, 1); rail.position.y = y;
      this.zoo.add(rail);
    }
    const house = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.3), this.mat('#f6d7a7'));
    wall.position.y = -0.05; wall.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.9, 4), this.mat('#e0533d'));
    roof.position.y = 0.95; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.05), this.mat('#8a5a33'));
    door.position.set(0, -0.25, 0.66);
    house.add(wall, roof, door); house.position.set(-3.4, -0.1, -2.6); house.rotation.y = 0.4;
    this.zoo.add(house);
    const trough = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 0.3, 10), this.mat('#8fc9ef'));
    trough.position.set(3.3, -0.45, -2.4); this.zoo.add(trough);
    this.shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });
    this.shadowGeo = new THREE.CircleGeometry(0.38, 16);
    this.zoo.visible = false;
  }

  setZooAnimals(indices) {
    for (const a of this.zooAnimals) { this.zoo.remove(a.sprite, a.shadow); a.sprite.material.map.dispose(); a.sprite.material.dispose(); }
    this.zooAnimals = [];
    indices.forEach((idx, i) => {
      const map = this.atlas.clone(); map.needsUpdate = true;
      map.repeat.set(1 / 6, 1 / 4); map.offset.set((idx % 6) / 6, 1 - (Math.floor(idx / 6) + 1) / 4);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, alphaTest: 0.08, toneMapped: false }));
      sp.scale.setScalar(1.25);
      const a = (i / Math.max(1, indices.length)) * Math.PI * 2;
      const pos = new THREE.Vector3(Math.cos(a) * 3, 0, Math.sin(a) * 2.4);
      const sh = new THREE.Mesh(this.shadowGeo, this.shadowMat); sh.rotation.x = -Math.PI / 2;
      this.zoo.add(sp, sh);
      this.zooAnimals.push({ idx, sprite: sp, shadow: sh, pos, target: pos.clone(), wait: Math.random() * 2, hop: Math.random() * 6, jump: 0 });
    });
  }

  updateZoo(dt) {
    for (const a of this.zooAnimals) {
      const d = a.target.clone().sub(a.pos); const dist = d.length();
      let moving = false;
      if (a.wait > 0) a.wait -= dt;
      else if (dist < 0.05) { a.wait = 1 + Math.random() * 3; const ang = Math.random() * Math.PI * 2, r = Math.random() * 4.6; a.target.set(Math.cos(ang) * r * 1.2, 0, Math.sin(ang) * r * 0.9); }
      else { a.pos.addScaledVector(d.normalize(), Math.min(dist, dt * 1.3)); moving = true; }
      if (moving) a.hop += dt * 9;
      const hopY = moving ? Math.abs(Math.sin(a.hop)) * 0.35 : 0;
      if (a.jump > 0) a.jump = Math.max(0, a.jump - dt * 1.6);
      const jy = Math.sin(a.jump * Math.PI) * 1.6;
      const squash = 1 + (moving ? Math.sin(a.hop * 2) * 0.04 : Math.sin(performance.now() / 400 + a.idx) * 0.03);
      a.sprite.position.set(a.pos.x, 0.12 + hopY + jy, a.pos.z);
      a.sprite.scale.set(1.5 / squash, 1.5 * squash, 1);
      a.shadow.position.set(a.pos.x, -0.57, a.pos.z);
      a.shadow.scale.setScalar(1 - (hopY + jy) * 0.25);
    }
  }

  pickZoo(x, y) {
    this.setRayFromScreen(x, y);
    const hits = this.raycaster.intersectObjects(this.zooAnimals.map(a => a.sprite));
    if (!hits.length) return null;
    const a = this.zooAnimals.find(z => z.sprite === hits[0].object);
    a.jump = 1; a.wait = 1.5;
    const col = new THREE.Color(this.cfg.animals[a.idx].color);
    for (let i = 0; i < 14; i++) this.glow.emit(a.sprite.position, new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3), col, 0.35, 0.9, 4);
    return a.idx;
  }

  // ---------- chế độ / camera ----------
  setMode(mode) {
    this.mode = mode;
    if (this.boardGroup) this.boardGroup.visible = mode === 'game';
    const painted = mode !== 'zoo';
    this.zoo.visible = !painted; this.world.visible = !painted;
    if (this.onMode) this.onMode(painted);
    this.fitCamera();
  }
  setInsets(top, bottom) { this.insets = { top, bottom }; this.fitCamera(); }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const prMax = this.quality === 'low' ? 1 : this.quality === 'high' ? 2 : 1.5;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, prMax));
    this.renderer.setSize(w, h, false);
    this.w = w; this.h = h;
    this.pxScale = h * this.renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    for (const p of [this.fx, this.glow, this.puff, this.greyWind, this.fireflies]) p.mat.uniforms.uScale.value = this.pxScale;
    this.fitCamera();
  }

  setQuality(q) {
    this.quality = q;
    this.renderer.shadowMap.enabled = q === 'high';
    this.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    this.resize();
  }

  fitCamera() {
    const cam = this.camera, w = this.w || 1, h = this.h || 1;
    cam.aspect = w / h;
    cam.clearViewOffset();
    if (this.mode === 'game' && this.boardGroup) {
      cam.fov = 26; // góc hẹp: bớt méo phối cảnh, hàng trên và hàng dưới gần bằng nhau
      const bw = (this.C + 0.55 + (this.pad || 0) * 1.15) * S, bh = (this.R + 0.55 + (this.pad || 0) * 1.1) * S;
      // Bàn lớn: nhìn gần như thẳng từ trên xuống cho rõ; bàn nhỏ giữ chút nghiêng để có chiều sâu 3D
      const big = this.R + (this.pad || 0) >= 10 || this.C + (this.pad || 0) >= 8;
      const tilt = big ? 0.14 : 0.28;
      const usable = Math.max(0.35, (h - this.insets.top - this.insets.bottom) / h);
      const vf = THREE.MathUtils.degToRad(cam.fov);
      const hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
      const needV = (bh * Math.cos(tilt) + TILE_TOP * 2) / 2 / Math.tan(vf / 2) / usable;
      const needH = (bw + 0.3) / 2 / Math.tan(hf / 2);
      const d = Math.max(needV, needH) * 1.015; this.gameDist = d;
      cam.position.set(0, d * Math.cos(tilt), d * Math.sin(tilt));
      cam.lookAt(0, 0, 0);
      cam.setViewOffset(w, h, 0, (this.insets.bottom - this.insets.top) / 2, w, h);
    } else if (this.mode === 'zoo') {
      // Khung cần thấy: hàng rào elip 6.6 (trục x) × 5.2 (trục z) + lề, chừa thanh tiêu đề và dòng gợi ý.
      // Màn hình dọc: xoay máy quay nhìn dọc theo trục dài của vườn và mở góc nhìn rộng hơn.
      const portrait = cam.aspect < 0.95;
      cam.fov = portrait ? 50 : 40;
      // Máy quay nghiêng ~25° so với mặt đất (tilt tính từ phương thẳng đứng) cho cảm giác 3D có chiều sâu
      const halfW = portrait ? 6.0 : 7.5, halfD = portrait ? 7.4 : 6.1, tilt = portrait ? 1.13 : 1.12;
      const usable = Math.max(0.45, (h - this.insets.top - this.insets.bottom) / h);
      const vf = THREE.MathUtils.degToRad(cam.fov);
      const hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
      const needH = halfW / Math.tan(hf / 2) + halfD * Math.sin(tilt) * 0.3;
      const needV = (halfD * Math.cos(tilt) + 1.6) / Math.tan(vf / 2) / usable * 1.02;
      const d = Math.max(needH, needV) * 0.9;
      if (portrait) cam.position.set(d * Math.sin(tilt), d * Math.cos(tilt), 0);
      else cam.position.set(0, d * Math.cos(tilt), d * Math.sin(tilt));
      cam.lookAt(portrait ? 0.3 : 0, 0, portrait ? 0 : 0.3);
      cam.setViewOffset(w, h, 0, (this.insets.bottom - this.insets.top) / 2, w, h);
      this.scene.fog.near = d * 1.1; this.scene.fog.far = d * 3.2;
    }
    if (this.mode !== 'zoo') { cam.fov = this.mode === 'game' ? 26 : this.mode === 'menu' && cam.aspect < 0.95 ? 48 : 36; const gd = this.mode === 'game' && this.gameDist ? this.gameDist : 0; this.scene.fog.near = Math.max(22, gd + 6); this.scene.fog.far = Math.max(52, gd + 36); }
    this.pxScale = h * this.renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    for (const p of [this.fx, this.glow, this.puff, this.greyWind, this.fireflies]) if (p) p.mat.uniforms.uScale.value = this.pxScale;
    cam.updateProjectionMatrix();
  }

  // ---------- bàn chơi ----------
  makeFaceGeo(i, size) {
    const g = new THREE.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2);
    const cx = i % 6, cy = Math.floor(i / 6), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (cx + uv.getX(k)) / 6, (3 - cy + uv.getY(k)) / 4);
    return g;
  }
  cellPos(r, c, out = new THREE.Vector3()) { return out.set((c - (this.C + 1) / 2) * S, 0, (r - (this.R + 1) / 2) * S); }

  buildBoard(board) {
    if (this.boardGroup) this.disposeBoard();
    this.R = board.R; this.C = board.C; this.gravity = board.gravity;
    const g = new THREE.Group(); this.boardGroup = g; this.scene.add(g);
    this.tiltBase = new THREE.Euler(
      board.gravity === 'down' ? 0.035 : board.gravity === 'up' ? -0.035 : 0, 0,
      board.gravity === 'left' ? 0.035 : board.gravity === 'right' ? -0.035 : 0);
    g.rotation.copy(this.tiltBase);
    this.pad = board.terrain ? 2 : 0;
    const W = (this.C + this.pad) * S + 0.55, H = (this.R + this.pad) * S + 0.55;
    // Bàn gỗ luôn giữ màu ấm (không bị Gió Xám khử màu) để ô thú nổi bật
    const topTex = this.woodTop.clone(); topTex.needsUpdate = true; topTex.repeat.set(W / 4, H / 4);
    const frTex = this.woodFrame.clone(); frTex.needsUpdate = true; frTex.repeat.set((W + 0.5) / 3, (H + 0.5) / 3);
    this.boardMats = [new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: frTex, roughness: 0.6 })];
    const top = new THREE.Mesh(slab(W, H, 0.4, 0.22, 0.06), this.boardMats[0]);
    top.position.y = -0.34; top.receiveShadow = true;
    const frame = new THREE.Mesh(slab(W + 0.5, H + 0.5, 0.6, 0.3, 0.08), this.boardMats[1]);
    frame.position.y = -0.62; frame.receiveShadow = true; frame.castShadow = true;
    g.add(top, frame);
    if (board.gravity !== 'none') this.addGravityArrows(board.gravity, W, H);
    this.views.clear();
    this.curBoard = board;
    for (const t of board.tiles()) this.createView(t);
    this.groundObjs = new Map(); this.ghostObjs = new Map();
    if (board.terrain) this.syncGround(board, true);
    this.selected = null; this.hinted = [];
    this.setMode('game');
  }

  addGravityArrows(dir, W, H) {
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
    const shape = new THREE.Shape(); shape.moveTo(0, 0.22); shape.lineTo(0.2, -0.05); shape.lineTo(0.08, -0.05); shape.lineTo(0, 0.07); shape.lineTo(-0.08, -0.05); shape.lineTo(-0.2, -0.05); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
    const rotY = { down: Math.PI, up: 0, left: Math.PI / 2, right: -Math.PI / 2 }[dir];
    const along = dir === 'down' || dir === 'up';
    const n = along ? Math.min(4, this.C) : Math.min(4, this.R);
    for (let i = 0; i < n; i++) {
      for (const side of [-1, 1]) {
        const a = new THREE.Mesh(geo, m); a.rotation.y = rotY;
        const off = (i - (n - 1) / 2) * 1.6;
        if (along) a.position.set(side * (W / 2 + 0.12), -0.07, off);
        else a.position.set(off, -0.07, side * (H / 2 + 0.12));
        a.scale.setScalar(0.9);
        this.boardGroup.add(a);
      }
    }
  }

  createView(t) {
    const grp = new THREE.Group();
    this.cellPos(t.r, t.c, grp.position);
    const v = { tile: t, group: grp, lift: 0, liftTarget: 0, hint: false };
    if (t.stone) {
      const rock = new THREE.Sprite(this.rockSprite);
      rock.scale.setScalar(1.0); rock.position.y = 0.42;
      grp.add(rock); v.rock = rock;
    } else {
      const capM = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.4 });
      const sideM = new THREE.MeshStandardMaterial({ color: '#e7bf86', roughness: 0.5 });
      const body = new THREE.Mesh(this.tileGeo, [capM, sideM]);
      body.castShadow = true; body.receiveShadow = true;
      const face = new THREE.Mesh(this.faceGeos[t.type], this.faceMat);
      face.position.y = TILE_TOP + 0.004; face.renderOrder = 1;
      grp.add(body, face);
      Object.assign(v, { body, face, mats: [capM, sideM] });
      if (t.ice) this.addIce(v);
      if (t.cage) this.addCage(v, t.rocky);
      if (t.grey) this.addFog(v, true);
      if (t.bonus) this.addBonus(v, t.bonus);
      if (t.clock) {
        const sp = new THREE.Sprite(this.clockMat); sp.scale.setScalar(0.34); sp.position.set(0.3, TILE_TOP + 0.22, -0.3);
        grp.add(sp); v.clock = sp;
      }
    }
    this.boardGroup.add(grp);
    this.views.set(t.id, v);
    // Bàn địa hình: ô giấu pha lê/hạt giống có dấu le lói ở góc
    const b = this.curBoard, under = b && b.terrain ? b.groundAt(t.r, t.c) : null;
    if (under === 'gem' || under === 'seed' || under === 'key') {
      if (!this.markMats) this.markMats = {
        gem: new THREE.SpriteMaterial({ map: uiTex('bc-pha-le'), toneMapped: false, transparent: true }),
        seed: new THREE.SpriteMaterial({ map: uiTex('dh-hat'), toneMapped: false, transparent: true }),
        key: new THREE.SpriteMaterial({ map: uiTex('dh-chia-khoa'), toneMapped: false, transparent: true }),
      };
      let mk;
      if (under === 'gem' || under === 'key') { mk = new THREE.Sprite(this.markMats[under]); mk.scale.setScalar(0.32); }
      else { mk = new THREE.Sprite(this.markMats.seed); mk.scale.setScalar(0.3); }
      mk.position.set(0.3, TILE_TOP + 0.1, 0.3); mk.renderOrder = 6;
      grp.add(mk); v.mark = mk; v.markKind = under;
    }
    return v;
  }
  addIce(v) {
    const ice = new THREE.Mesh(this.iceGeo, this.iceMat); ice.position.y = TILE_TOP / 2 + 0.03; ice.renderOrder = 2;
    ice.add(new THREE.LineSegments(this.iceEdgeGeo, this.iceEdgeMat));
    const frost = new THREE.Mesh(this.frostGeo, this.frostMat); frost.position.y = (TILE_TOP + 0.12) / 2 + 0.003; frost.renderOrder = 3; ice.add(frost);
    v.group.add(ice); v.ice = ice;
  }
  addCage(v, rocky) {
    const cage = new THREE.Group();
    if (rocky) {
      const rock = new THREE.Sprite(this.rockSprite); rock.scale.setScalar(0.72); rock.position.set(0.16, TILE_TOP + 0.34, 0.18); rock.renderOrder = 4;
      cage.add(rock); v.group.add(cage); v.cage = cage; return cage;
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2; const b = new THREE.Mesh(this.barGeo, this.cageMat);
      b.position.set(Math.cos(a) * 0.42, TILE_TOP + 0.28, Math.sin(a) * 0.42); b.castShadow = true; cage.add(b);
    }
    const ring = new THREE.Mesh(this.ringGeo, this.cageMat); ring.rotation.x = Math.PI / 2; ring.position.y = TILE_TOP + 0.6; cage.add(ring);
    const ring2 = ring.clone(); ring2.position.y = TILE_TOP + 0.02; cage.add(ring2);
    v.group.add(cage); v.cage = cage;
    return cage;
  }
  // Biến cố: đá lở rơi xuống chặn ô / băng phủ ô / vật thưởng nằm trên ô
  setCage(t, rocky) {
    const v = this.views.get(t.id); if (!v || v.cage) return;
    const c = this.addCage(v, rocky);
    if (rocky) { const y0 = c.position.y; this.tween(380, k => { c.position.y = y0 + (1 - easeOut(k)) * 3; }, () => { c.position.y = y0; this.bounce(v); }); }
    else { c.scale.setScalar(0.01); this.tween(380, k => c.scale.setScalar(0.01 + easeBack(k) * 0.99)); }
  }
  setIce(t) {
    const v = this.views.get(t.id); if (!v || v.ice || !v.body) return;
    this.addIce(v); const ice = v.ice; ice.scale.setScalar(0.01);
    this.tween(360, k => ice.scale.setScalar(0.01 + easeBack(k) * 0.99));
  }
  addBonus(v, name) {
    if (!this.bonusMats[name]) this.bonusMats[name] = new THREE.SpriteMaterial({ map: uiTex({ butterfly: 'bc-buom', crystal: 'bc-pha-le', campfire: 'bc-lua-trai', starfish: 'bc-sao-bien', balloon: 'bc-khinh-khi-cau' }[name] || name), toneMapped: false, transparent: true });
    const sp = new THREE.Sprite(this.bonusMats[name]); sp.scale.setScalar(0.72); sp.position.set(-0.22, TILE_TOP + 0.4, -0.24); sp.renderOrder = 6;
    v.group.add(sp); v.bonus = sp; return sp;
  }
  setBonus(t, name) {
    const v = this.views.get(t.id); if (!v || v.bonus) return;
    const sp = this.addBonus(v, name); sp.scale.setScalar(0.01);
    this.tween(420, k => sp.scale.setScalar(0.01 + easeBack(k) * 0.71));
  }
  clearBonus(t) {
    const v = this.views.get(t.id); if (!v || !v.bonus) return;
    const sp = v.bonus; v.bonus = null;
    this.tween(260, k => sp.scale.setScalar(0.72 * (1 - k) + 0.001), () => v.group.remove(sp));
  }
  addFog(v, instant) {
    // Lớp phủ xám mờ (vẫn thấy con thú) + đám mây xoáy nhỏ ở góc
    const fog = new THREE.Group();
    const veil = new THREE.Mesh(this.fogPlane, this.fogMat); veil.renderOrder = 2; fog.add(veil);
    const sw = new THREE.Sprite(this.swirlMat); sw.scale.setScalar(0.52); sw.position.set(0.24, 0.3, -0.26); sw.renderOrder = 4; fog.add(sw);
    fog.userData.swirl = sw;
    fog.position.y = TILE_TOP + 0.01;
    v.group.add(fog); v.fog = fog;
    if (!instant) { fog.scale.setScalar(0.01); this.tween(450, k => fog.scale.setScalar(0.01 + easeBack(k) * 0.99)); }
  }

  // ---------- Bàn địa hình: hạt giống, hoa, pha lê, bụi gai, Gió Xám bé ----------
  makeGround(kind) {
    if (/^(portal|mirror|arrow|gate)/.test(kind)) return this.makeDevice(kind);
    // Hình vẽ bộ F1 (ChatGPT): đứng trên mặt đất, chân hình chạm đất
    const art = { seed: 'dh-hat', flower: 'dh-hoa', thorn: 'dh-gai', gem: 'bc-pha-le', key: 'dh-chia-khoa' }[kind];
    if (!this.groundMats) this.groundMats = {};
    if (!this.groundMats[art]) this.groundMats[art] = new THREE.SpriteMaterial({ map: uiTex(art), toneMapped: false, transparent: true });
    const g = new THREE.Group(), sp = new THREE.Sprite(this.groundMats[art]);
    sp.center.set(0.5, 0.1); sp.renderOrder = 3;
    sp.scale.setScalar({ seed: 0.8, flower: 0.9, thorn: 0.95, gem: 0.85, key: 0.75 }[kind] || 0.8);
    sp.position.y = kind === 'gem' || kind === 'key' ? 0.12 : 0.02;
    g.add(sp); if (kind === 'gem' || kind === 'key') g.userData.bob = sp;
    return g;
  }
  // Khối 3D cho cổng dịch chuyển, gương, mũi tên, cổng gỗ (chờ hình vẽ F2 thì thay)
  portalTex() {
    if (this._ptex) return this._ptex;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#cfe8ff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 6; x.beginPath();
    for (let a = 0; a < 12; a += 0.1) { const r = a * 4.6; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.stroke();
    this._ptex = new THREE.CanvasTexture(cv); this._ptex.colorSpace = THREE.SRGBColorSpace; return this._ptex;
  }
  makeDevice(kind) {
    const g = new THREE.Group();
    if (!this.devMats) this.devMats = new Map();
    const M = (color, o = {}) => { const k = color + JSON.stringify(o); if (!this.devMats.has(k)) this.devMats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o })); return this.devMats.get(k); };
    if (kind.startsWith('portal')) {
      const col = { portalA: '#3fa9ff', portalB: '#ff9a2e', portalC: '#3fdc7c', portalD: '#ff5fb3' }[kind];
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 10, 28), M(col, { emissive: col, emissiveIntensity: 0.7 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
      const disk = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ map: this.portalTex(), color: col, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
      disk.rotation.x = -Math.PI / 2; disk.position.y = 0.07;
      g.add(ring, disk); g.userData.spin = disk;
    } else if (kind.startsWith('mirror')) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.16), M('#a8743f'));
      base.position.y = 0.04;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.05), M('#dff4ff', { metalness: 0.9, roughness: 0.08, emissive: '#7fc8ff', emissiveIntensity: 0.25 }));
      glass.position.y = 0.3;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.03), M('#c98d4b')); frame.position.set(0, 0.3, -0.03);
      const holder = new THREE.Group(); holder.add(base, frame, glass);
      // '/' : nối góc dưới-trái ↔ trên-phải trên màn hình (r tăng = xuống dưới)
      holder.rotation.y = kind === 'mirror/' ? Math.PI / 4 : -Math.PI / 4;
      g.add(holder); holder.scale.setScalar(1.45);
    } else if (kind.startsWith('arrow')) {
      const mat = M('#3fbf4a', { emissive: '#1f8f2a', emissiveIntensity: 0.35 });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.05, 20), M('#f3e2bf')); plate.position.y = 0.025;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.3), mat); shaft.position.set(0, 0.08, 0.06);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.26, 3), mat); head.rotation.x = -Math.PI / 2; head.position.set(0, 0.08, -0.16); head.scale.y = 1;
      const arr = new THREE.Group(); arr.add(shaft, head);
      arr.rotation.y = { arrowU: 0, arrowD: Math.PI, arrowL: Math.PI / 2, arrowR: -Math.PI / 2 }[kind];
      g.add(plate, arr); g.userData.arrow = arr;
    } else if (kind === 'gate' || kind === 'gateOpen') {
      const wood = M('#9a6233');
      for (let i = -1; i <= 1; i++) { const pk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.08), wood); pk.position.set(i * 0.19, 0.3, 0); g.add(pk); }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.1), M('#7b4a22')); bar.position.y = 0.38; g.add(bar);
      if (kind === 'gate') { const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.12), M('#ffc83d', { metalness: 0.6, roughness: 0.3, emissive: '#a07000', emissiveIntensity: 0.3 })); lock.position.set(0, 0.3, 0.08); g.add(lock); }
      if (kind === 'gateOpen') g.children.forEach(o => { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.45; });
      const outer = new THREE.Group(); outer.add(g); g.scale.set(1.45, kind === 'gateOpen' ? 0.3 : 1.45, 1.45); return outer;
    }
    return g;
  }

  syncGround(board, instant) {
    const grp = this.boardGroup; if (!grp) return;
    for (const [k, o] of this.groundObjs) {
      const kind = board.ground.get(k);
      if (kind === o.kind) continue;
      this.groundObjs.delete(k);
      const obj = o.obj, p0 = obj.position.y;
      if (o.kind === 'gate') { this.tween(500, q => { obj.scale.y = 1 - q * 0.9; obj.rotation.y = q * 1.2; }, () => grp.remove(obj)); continue; }
      if (o.kind === 'gem' || o.kind === 'key') this.tween(420, q => { obj.position.y = p0 + q * 1.2; obj.scale.setScalar(1 + q * 0.5); }, () => grp.remove(obj));
      else { const b0 = obj.scale.x; this.tween(200, q => obj.scale.setScalar(b0 * (1 - q) + 0.001), () => grp.remove(obj)); }
    }
    for (const [k, kind] of board.ground) {
      if (this.groundObjs.has(k)) continue;
      const r = Math.floor(k / (board.C + 2)), c = k % (board.C + 2);
      const obj = this.makeGround(kind); this.cellPos(r, c, obj.position); obj.position.y = 0;
      const base = 1;
      grp.add(obj); this.groundObjs.set(k, { kind, obj }); obj.scale.setScalar(base);
      if (!instant) { obj.scale.setScalar(0.01); this.tween(kind === 'flower' ? 520 : 300, q => obj.scale.setScalar(0.01 + easeBack(q) * (base - 0.01))); }
    }
    const live = new Set(board.ghosts.map(x => x.id));
    for (const [id, sp] of this.ghostObjs) if (!live.has(id)) {
      this.ghostObjs.delete(id);
      const s0 = sp.scale.x, y0 = sp.position.y;
      sp.material.map = uiTex('dh-gio-thua'); sp.material.needsUpdate = true; sp.userData.target = null;
      this.tween(900, q => { sp.scale.setScalar(s0 * (1 + 0.25 * Math.sin(q * Math.PI))); sp.position.y = y0 + q * 0.8; sp.material.opacity = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4; }, () => grp.remove(sp));
    }
    for (const gh of board.ghosts) {
      let sp = this.ghostObjs.get(gh.id);
      if (!sp) {
        sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: uiTex('dh-gio'), transparent: true, toneMapped: false }));
        sp.scale.setScalar(0.95); sp.renderOrder = 6; this.cellPos(gh.r, gh.c, sp.position); sp.position.y = 0.55;
        grp.add(sp); this.ghostObjs.set(gh.id, sp);
      }
      sp.userData.target = this.cellPos(gh.r, gh.c);
    }
  }
  updateGround(dt, time) {
    if (!this.groundObjs) return;
    for (const v of this.views.values()) if (v.mark) {
      const k = 0.5 + 0.5 * Math.sin(time * 3.2 + v.tile.id);
      v.mark.scale.setScalar(0.28 + k * 0.08);
    }
    for (const { obj } of this.groundObjs.values()) { if (obj.userData.spin) obj.userData.spin.rotation.z = time * 2.5; if (obj.userData.arrow) obj.userData.arrow.position.y = Math.sin(time * 4) * 0.03; }
    for (const { kind, obj } of this.groundObjs.values()) if ((kind === 'gem' || kind === 'key') && obj.userData.bob) obj.userData.bob.position.y = 0.12 + Math.sin(time * 3 + obj.position.x) * 0.05;
    for (const sp of this.ghostObjs.values()) {
      const tg = sp.userData.target; if (!tg) continue;
      sp.position.x += (tg.x - sp.position.x) * Math.min(1, dt * 5); sp.position.z += (tg.z - sp.position.z) * Math.min(1, dt * 5);
      sp.position.y = 0.55 + Math.sin(time * 4 + sp.id) * 0.06; sp.material.rotation = Math.sin(time * 2) * 0.2;
    }
  }

  disposeBoard() {
    this.clearPreview();
    for (const v of this.views.values()) if (v.mats) v.mats.forEach(m => m.dispose());
    this.colorables = this.colorables.filter(c => !this.boardMats || !this.boardMats.includes(c.m));
    this.scene.remove(this.boardGroup);
    this.boardGroup.traverse(o => { if (o.geometry && ![this.tileGeo, this.iceGeo, this.iceEdgeGeo, this.frostGeo, this.fogPlane, this.barGeo, this.ringGeo, this.rockGeo, this.fogGeo, ...this.faceGeos].includes(o.geometry)) o.geometry.dispose(); });
    if (this.boardMats) this.boardMats.forEach(m => { m.map && m.map.dispose(); m.dispose(); });
    this.boardGroup = null; this.views.clear();
  }

  // ---------- chọn ô ----------
  setRayFromScreen(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(v, this.camera);
  }
  pickCell(x, y) {
    if (!this.boardGroup) return null;
    this.setRayFromScreen(x, y);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TILE_TOP);
    const p = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(plane, p)) return null;
    const c = Math.round(p.x / S + (this.C + 1) / 2), r = Math.round(p.z / S + (this.R + 1) / 2);
    if (r < 1 || r > this.R || c < 1 || c > this.C) return null;
    return { r, c };
  }
  project(r, c, y = TILE_TOP + 0.3) {
    const p = this.cellPos(r, c); p.y = y;
    if (this.boardGroup) p.applyEuler(this.boardGroup.rotation);
    p.project(this.camera);
    return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h };
  }

  setSelected(t, on) {
    const v = t && this.views.get(t.id); if (!v) return;
    v.liftTarget = on ? LIFT : 0;
    for (const m of v.mats) { m.emissive.set(on ? '#ffb300' : '#000000'); m.emissiveIntensity = on ? 0.35 : 0; }
    this.selected = on ? v : (this.selected === v ? null : this.selected);
  }
  setHint(tiles) {
    for (const v of this.hinted) { v.hint = false; if (v !== this.selected) for (const m of v.mats) { m.emissive.set('#000'); m.emissiveIntensity = 0; } }
    this.hinted = tiles.map(t => this.views.get(t.id)).filter(Boolean);
    for (const v of this.hinted) v.hint = true;
  }
  shake(t) {
    const v = this.views.get(t.id); if (!v) return;
    const x0 = v.group.position.x;
    this.tween(280, k => { v.group.position.x = x0 + Math.sin(k * Math.PI * 6) * 0.08 * (1 - k); }, () => { v.group.position.x = x0; });
  }

  // ---------- hiệu ứng nối ----------
  // Đường cong cho đường nối; đoạn qua cổng dịch chuyển vẽ thành vòng cung nhảy
  pathCurve(path, y) {
    const pts = path.map(([r, c]) => { const p = this.cellPos(r, c); p.y = y; return p; });
    const curve = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) {
      if (path[i + 1][2] === 'j') { const m = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5); m.y += 1.6 + pts[i].distanceTo(pts[i + 1]) * 0.15; curve.add(new THREE.QuadraticBezierCurve3(pts[i], m, pts[i + 1])); }
      else curve.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    }
    return { curve, pts };
  }
  showPath(path) {
    const { curve, pts } = this.pathCurve(path, TILE_TOP + LIFT + 0.1);
    const segs = Math.max(8, pts.length * 10);
    const inner = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.06, 6, false),
      new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true, depthWrite: false, toneMapped: false }));
    const outer = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.16, 8, false),
      new THREE.MeshBasicMaterial({ color: '#ffc83d', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    inner.renderOrder = outer.renderOrder = 5;
    this.boardGroup.add(outer, inner);
    const len = curve.getLength(), spark = new THREE.Color('#fff3b0');
    this.tween(380, k => {
      inner.material.opacity = 1 - easeInOut(k); outer.material.opacity = 0.45 * (1 - k);
      if (k < 0.6) {
        const p = curve.getPointAt(Math.min(1, k / 0.6)).clone().applyEuler(this.boardGroup.rotation);
        this.glow.emit(p, new THREE.Vector3((Math.random() - 0.5), Math.random() * 1.5, (Math.random() - 0.5)), spark, 0.28, 0.4, 1);
      }
    }, () => { this.boardGroup && this.boardGroup.remove(inner, outer); inner.geometry.dispose(); outer.geometry.dispose(); inner.material.dispose(); outer.material.dispose(); });
    return len;
  }

  // Xem trước đường nối (Bàn địa hình): ống mờ từ ô đang chọn tới các ô cùng loại
  showPreview(paths) {
    this.clearPreview(); if (!this.boardGroup) return;
    this.previewObjs = [];
    for (const { path, rich } of paths) {
      const { curve, pts } = this.pathCurve(path, TILE_TOP + 0.12);
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 10), rich ? 0.07 : 0.045, 6, false),
        new THREE.MeshBasicMaterial({ color: rich ? '#ffd24a' : '#ffffff', transparent: true, opacity: rich ? 0.75 : 0.4, depthWrite: false, toneMapped: false }));
      m.renderOrder = 5; this.boardGroup.add(m); this.previewObjs.push(m);
    }
  }
  clearPreview() {
    if (!this.previewObjs) return;
    for (const m of this.previewObjs) { this.boardGroup && this.boardGroup.remove(m); m.geometry.dispose(); m.material.dispose(); }
    this.previewObjs = null;
  }

  burst(pos, color, n = 12, power = 1) {
    // Nổ "ting": vòng sao 5 cánh bung đều + vài tia lấp lánh + chớp sáng ngắn
    const c = new THREE.Color(color);
    const hsl = {}; c.getHSL(hsl);
    if (hsl.l < 0.45) c.setHSL(hsl.h, Math.max(hsl.s, 0.35), 0.62); // thú lông tối (gấu trúc, cánh cụt) → sao sáng, không đen
    const light = c.clone().lerp(new THREE.Color('#ffffff'), 0.5), gold = new THREE.Color('#ffe27a');
    const n2 = this.quality === 'low' ? Math.ceil(n * 0.6) : n;
    for (let i = 0; i < n2; i++) {
      const a = i / n2 * Math.PI * 2 + Math.random() * 0.35, s = (2.4 + Math.random() * 1.4) * power;
      this.fx.emit(pos, new THREE.Vector3(Math.cos(a) * s, 2.6 + Math.random() * 1.8, Math.sin(a) * s), i % 3 ? c : (i % 2 ? gold : light), 0.44 + Math.random() * 0.18, 0.6 + Math.random() * 0.25, 7);
    }
    for (let i = 0; i < 5; i++) this.glow.emit(pos, new THREE.Vector3((Math.random() - 0.5) * 2.4, 1 + Math.random() * 2, (Math.random() - 0.5) * 2.4), i % 2 ? gold : light, 0.4, 0.5, 0);
    this.glow.emit(pos, new THREE.Vector3(), new THREE.Color('#ffffff'), 1.5, 0.2, 0);
  }

  ringWave(pos, color) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.52, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.6), transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(pos); ring.position.y = 0.02;
    this.boardGroup.add(ring);
    this.tween(420, k => { ring.scale.setScalar(1 + easeOut(k) * 2.2); ring.material.opacity = 0.7 * (1 - k); },
      () => { this.boardGroup && this.boardGroup.remove(ring); ring.geometry.dispose(); ring.material.dispose(); });
  }

  removeTiles(tiles) {
    for (const t of tiles) {
      const v = this.views.get(t.id); if (!v) continue;
      this.views.delete(t.id);
      if (this.selected === v) this.selected = null;
      const g = v.group, y0 = g.position.y, color = this.cfg.animals[t.type].color;
      this.tween(300, k => {
        g.position.y = y0 + LIFT + easeOut(k) * 0.9;
        g.rotation.y = easeInOut(k) * Math.PI;
        g.scale.setScalar(k < 0.5 ? 1 + k * 0.3 : 1.15 * (1 - easeInOut((k - 0.5) * 2)) + 0.001);
      }, () => {
        const wp = g.position.clone().applyEuler(this.boardGroup.rotation);
        this.burst(wp, color);
        this.ringWave(g.position, color);
        this.boardGroup && this.boardGroup.remove(g);
        v.mats && v.mats.forEach(m => m.dispose());
      });
    }
  }
  crack(t) {
    const v = this.views.get(t.id); if (!v || !v.ice) return;
    const ice = v.ice; v.ice = null;
    const wp = v.group.position.clone().applyEuler(this.boardGroup.rotation); wp.y += 0.3;
    const cyan = new THREE.Color('#d8f6ff');
    for (let i = 0; i < 22; i++) this.fx.emit(wp, new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5), cyan, 0.18, 0.6);
    this.tween(260, k => { ice.scale.setScalar(1 + k * 0.4); ice.visible = k < 0.9; }, () => v.group.remove(ice));
  }
  freeCage(t) {
    const v = this.views.get(t.id); if (!v || !v.cage) return;
    const cage = v.cage; v.cage = null;
    const bars = [...cage.children];
    const gold = new THREE.Color('#ffd36b');
    const wp = v.group.position.clone().applyEuler(this.boardGroup.rotation); wp.y += 0.6;
    for (let i = 0; i < 20; i++) this.glow.emit(wp, new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 2, (Math.random() - 0.5) * 4), gold, 0.4, 0.8, 3);
    this.tween(500, k => {
      bars.forEach((b, i) => { const a = i / bars.length * Math.PI * 2; b.position.x += Math.cos(a) * 0.04; b.position.z += Math.sin(a) * 0.04; b.position.y += 0.03; b.rotation.z += 0.08; });
      cage.scale.setScalar(1 - k * 0.6);
    }, () => v.group.remove(cage));
    this.bounce(v);
  }
  setGrey(t) { const v = this.views.get(t.id); if (v && !v.fog) this.addFog(v, false); }
  cleanse(t) {
    const v = this.views.get(t.id); if (!v || !v.fog) return;
    const fog = v.fog; v.fog = null;
    const wp = v.group.position.clone().applyEuler(this.boardGroup.rotation); wp.y += 0.5;
    const grey = new THREE.Color('#e7ebee');
    for (let i = 0; i < 16; i++) this.puff.emit(wp, new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), grey, 0.5, 0.7, -1);
    this.tween(380, k => { fog.scale.setScalar(1 + k); fog.visible = k < 0.85; }, () => v.group.remove(fog));
    this.bounce(v);
  }
  breakStone(t) {
    const v = this.views.get(t.id); if (!v || !v.rock) return;
    this.views.delete(t.id);
    const wp = v.group.position.clone().applyEuler(this.boardGroup.rotation); wp.y += 0.3;
    const grey = new THREE.Color('#9b968c'), water = new THREE.Color('#7fd3ff');
    for (let i = 0; i < 26; i++) this.fx.emit(wp, new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5), i % 2 ? grey : water, 0.22, 0.8);
    this.tween(240, k => v.group.scale.setScalar(1 - k), () => this.boardGroup && this.boardGroup.remove(v.group));
  }
  splash(t) {
    const v = this.views.get(t.id); if (!v) return;
    const wp = v.group.position.clone().applyEuler(this.boardGroup.rotation); wp.y += 1.2;
    const water = new THREE.Color('#7fd3ff');
    const drop = new THREE.Sprite(this.dropMat); drop.scale.setScalar(0.6); drop.renderOrder = 9; this.scene.add(drop);
    this.tween(260, k => { drop.position.set(wp.x, wp.y + 1.8 * (1 - k * k) - 0.6, wp.z); drop.material.opacity = 1; }, () => this.scene.remove(drop));
    for (let i = 0; i < 30; i++) this.glow.emit(wp, new THREE.Vector3((Math.random() - 0.5) * 2, -1 - Math.random() * 3, (Math.random() - 0.5) * 2), water, 0.35, 0.6, 6);
  }
  removeClock(t) { const v = this.views.get(t.id); if (v && v.clock) { v.group.remove(v.clock); v.clock = null; } }
  bounce(v) {
    const g = v.group;
    this.tween(420, k => { const s = 1 + Math.sin(k * Math.PI) * 0.18 * (1 - k * 0.5); g.scale.set(s, 1 + Math.sin(k * Math.PI) * 0.3, s); }, () => g.scale.setScalar(1));
  }

  moveTiles(moved) {
    if (!moved.length) return;
    for (const m of moved) {
      const v = this.views.get(m.tile.id); if (!v) continue;
      const from = v.group.position.clone(), to = this.cellPos(m.to[0], m.to[1]);
      this.tween(260, k => { v.group.position.x = from.x + (to.x - from.x) * easeOut(k); v.group.position.z = from.z + (to.z - from.z) * easeOut(k); });
    }
    const g = this.boardGroup, base = this.tiltBase, extra = 0.07;
    const dx = this.gravity === 'down' ? extra : this.gravity === 'up' ? -extra : 0;
    const dz = this.gravity === 'left' ? extra : this.gravity === 'right' ? -extra : 0;
    this.tween(520, k => { const s = Math.sin(k * Math.PI); g.rotation.x = base.x + dx * s; g.rotation.z = base.z + dz * s; });
  }
  resetTypes(board, only) {
    // sau khi xáo: đổi hình trên mặt ô, có hiệu ứng lật
    for (const t of only || board.tiles()) {
      const v = this.views.get(t.id); if (!v || !v.face) continue;
      const g = v.group;
      this.tween(420, k => {
        g.scale.x = Math.max(0.03, Math.abs(Math.cos(k * Math.PI)));
        if (k >= 0.5 && v.face.geometry !== this.faceGeos[t.type]) v.face.geometry = this.faceGeos[t.type];
      }, () => { g.scale.x = 1; v.face.geometry = this.faceGeos[t.type]; });
    }
  }
  syncFlags(board) {
    for (const t of board.tiles()) {
      const v = this.views.get(t.id); if (!v) continue;
      if (!t.cage && v.cage) this.freeCage(t);
      if (!t.grey && v.fog) this.cleanse(t);
      if (!t.bonus && v.bonus) this.clearBonus(t);
    }
  }

  // ---------- hiệu ứng thắng màn ----------
  // Trình tự: sóng màu lan ra (0s) → thú được cứu nhảy ra khỏi bàn (0.15s) → 3 chùm pháo hoa
  // (0.3s, 0.65s, 1.0s) → pháo giấy bắn từ hai góc dưới và rơi lả tả (0.5s → 5s).
  celebrate(rescueIdx, onBurst) {
    const low = this.quality === 'low';
    this.colorWave();
    if (rescueIdx !== undefined && rescueIdx !== null) setTimeout(() => this.animalLeap(rescueIdx), 150);
    [300, 650, 1000].forEach((ms, k) => setTimeout(() => { this.firework(k, low); onBurst && onBurst(k); }, ms));
    setTimeout(() => this.confetti.burst(low ? 90 : 190), 450);
    setTimeout(() => this.confetti.rain(low ? 40 : 90), 1100);
  }

  colorWave() {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), new THREE.MeshBasicMaterial({
      color: '#fff3b0', transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.3; this.scene.add(ring);
    const cols = ['#ffd23f', '#ff6fa8', '#76d13d', '#5ec8ff'].map(c => new THREE.Color(c));
    let lastR = 0;
    this.tween(1700, k => {
      const r = 0.5 + easeOut(k) * 26;
      ring.scale.setScalar(r); ring.material.opacity = 0.9 * (1 - k);
      if (r - lastR > 0.9) { // tia lấp lánh rải theo vòng sóng
        lastR = r;
        const n = this.quality === 'low' ? 6 : 14;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          (i % 2 ? this.fx : this.glow).emit(new THREE.Vector3(Math.cos(a) * r, -0.2, Math.sin(a) * r), new THREE.Vector3(0, 1.5 + Math.random() * 2, 0), cols[i % 4], i % 2 ? 0.34 : 0.5, 0.9, 1);
        }
      }
    }, () => { this.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); });
  }

  firework(k, low) {
    const spots = [[-0.28, 0.2], [0.3, -0.05], [0, 0.32]];
    const [fx, fz] = spots[k % 3];
    const c = new THREE.Vector3(fx * this.C * S, 2.2 + k * 0.4, (fz - 0.25) * this.R * S);
    const palette = [['#ffd23f', '#fff6c9'], ['#ff6fa8', '#ffd1e3'], ['#5ec8ff', '#d9f4ff']][k % 3].map(x => new THREE.Color(x));
    const n = low ? 40 : 90;
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const sp = 3.2 + Math.random() * 1.2;
      const v = new THREE.Vector3(r * Math.cos(th) * sp, u * sp + 0.8, r * Math.sin(th) * sp);
      this.glow.emit(c, v, palette[i % 2], 0.42 + Math.random() * 0.22, 1.0 + Math.random() * 0.6, 2.2);
      if (i % 3 === 0) this.fx.emit(c, v.clone().multiplyScalar(0.7), palette[0], 0.3, 0.9, 3);
    }
    this.glow.emit(c, new THREE.Vector3(), new THREE.Color('#ffffff'), 2.2, 0.25, 0);
  }

  animalLeap(idx) {
    const map = this.atlas.clone(); map.needsUpdate = true;
    map.repeat.set(1 / 6, 1 / 4); map.offset.set((idx % 6) / 6, 1 - (Math.floor(idx / 6) + 1) / 4);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false }));
    sp.renderOrder = 10; this.scene.add(sp);
    const start = new THREE.Vector3(0, TILE_TOP, 0);
    const end = start.clone().lerp(this.camera.position, 0.55);
    const col = new THREE.Color(this.cfg.animals[idx].color), gold = new THREE.Color('#ffe27a');
    this.tween(1250, k => {
      const a = easeOut(Math.min(1, k / 0.75));
      const p = start.clone().lerp(end, a); p.y += Math.sin(Math.min(1, k / 0.75) * Math.PI) * 2.2;
      sp.position.copy(p);
      const pop = k < 0.15 ? easeBack(k / 0.15) : 1;
      sp.scale.setScalar((0.4 + a * 1.6) * pop);
      sp.material.rotation = Math.sin(k * Math.PI * 3) * 0.18 * (1 - k);
      sp.material.opacity = k > 0.82 ? 1 - (k - 0.82) / 0.18 : 1;
      if (k < 0.8 && Math.random() < 0.7) this.glow.emit(p, new THREE.Vector3((Math.random() - 0.5) * 1.5, -0.5, (Math.random() - 0.5) * 1.5), Math.random() < 0.5 ? col : gold, 0.35, 0.6, 0);
    }, () => { this.scene.remove(sp); map.dispose(); sp.material.dispose(); });
  }

  // ---------- vòng lặp ----------
  tween(dur, fn, done) { this.tweens.push({ t0: performance.now(), dur, fn, done }); }

  tick() {
    const dt = Math.min(0.05, this.clock.getDelta()), now = performance.now(), time = now / 1000;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i], k = Math.min(1, (now - tw.t0) / tw.dur);
      tw.fn(k);
      if (k >= 1) { this.tweens.splice(i, 1); tw.done && tw.done(); }
    }
    if (Math.abs(this.color - this.colorTarget) > 0.001) this.color += (this.colorTarget - this.color) * Math.min(1, dt * 2.2);
    if (Math.abs(this.color - this.appliedColor) > 0.004) this.applyColor(this.color);
    for (const v of this.views.values()) {
      if (!v.body) continue;
      v.lift += (v.liftTarget - v.lift) * Math.min(1, dt * 14);
      const bob = v === this.selected ? Math.sin(time * 6) * 0.03 : 0;
      v.group.position.y = v.lift + bob;
      if (v.bonus) v.bonus.position.y = TILE_TOP + 0.42 + Math.sin(time * 3 + v.tile.id) * 0.07;
      if (v.hint) { const k = 0.25 + 0.25 * Math.sin(time * 7); for (const m of v.mats) { m.emissive.set('#3ddc97'); m.emissiveIntensity = k; } }
    }
    if (this.boardGroup) this.updateGround(dt, time);
    this.fx.update(dt); this.glow.update(dt); this.puff.update(dt); this.confetti.update(dt);
    this.swirlMat.rotation = Math.sin(time * 2.2) * 0.12;
    this.updateAmbient(dt, time);
    if (this.zoo.visible) this.updateZoo(dt);
    if (this.mode === 'menu') {
      const a = time * 0.06, d = this.camera.aspect < 1 ? 22 : 19;
      this.camera.position.set(Math.sin(a) * d * 0.5, d * 0.72, Math.cos(a) * d * 0.62);
      this.camera.lookAt(0, 0, 0);
    }
    this.renderer.render(this.scene, this.camera);
    this.frames++; this.fpsT += dt;
    if (this.fpsT >= 2) { this.onFps && this.onFps(this.frames / this.fpsT); this.frames = 0; this.fpsT = 0; }
    this.onFrame && this.onFrame(dt);
  }

  pause(p) { this.running = !p; if (!p) { this.clock.getDelta(); const loop = () => { if (!this.running) return; requestAnimationFrame(loop); this.tick(); }; requestAnimationFrame(loop); } }
}
