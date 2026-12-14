// Effets : particules (étincelles, fumée, poussière, éclats), balles traçantes, explosions.
// Toutes les particules d'un type sont dessinées en un seul appel (THREE.Points).
import * as THREE from 'three';

const VS = `attribute float size; attribute vec4 col; uniform float scale; varying vec4 vCol;
void main(){ vCol = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FS = `uniform sampler2D map; varying vec4 vCol;
void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vCol.rgb * t.rgb, vCol.a * t.a); if (gl_FragColor.a < 0.01) discard;
  #include <colorspace_fragment>
}`;

function softTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  if (kind === 'smoke') {
    for (let i = 0; i < 7; i++) {
      const px = 20 + Math.random() * 24, py = 20 + Math.random() * 24, r = 14 + Math.random() * 12;
      const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    }
  } else if (kind === 'chip') {
    x.fillStyle = '#fff'; x.fillRect(16, 16, 32, 32);
  } else {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

class Pool {
  constructor(scene, max, kind, blending) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.ttl = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.a0 = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max);
    this.rgb = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3); this.aCol = new THREE.BufferAttribute(this.col, 4); this.aSize = new THREE.BufferAttribute(this.size, 1);
    for (const a of [this.aPos, this.aCol, this.aSize]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('col', this.aCol); g.setAttribute('size', this.aSize);
    this.uni = { map: { value: softTex(kind) }, scale: { value: 500 } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 5;
    scene.add(this.pts);
  }
  // o : { p, v, life, s0, s1, a, color (THREE.Color), grav, drag }
  add(p, v, life, s0, s1, a, color, grav = 0, drag = 0) {
    let i = this.n;
    if (i >= this.max) { i = Math.floor(Math.random() * this.max); } else this.n++;
    this.pos.set(p, i * 3); this.vel[i * 3] = v[0]; this.vel[i * 3 + 1] = v[1]; this.vel[i * 3 + 2] = v[2];
    this.life[i] = 0; this.ttl[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a; this.grav[i] = grav; this.drag[i] = drag;
    this.rgb[i * 3] = color.r; this.rgb[i * 3 + 1] = color.g; this.rgb[i * 3 + 2] = color.b;
  }
  update(dt) {
    let i = 0;
    while (i < this.n) {
      this.life[i] += dt;
      if (this.life[i] >= this.ttl[i]) { this.kill(i); continue; }
      const k = this.life[i] / this.ttl[i], f = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      for (let a = 0; a < 3; a++) { this.vel[i * 3 + a] *= f; this.pos[i * 3 + a] += this.vel[i * 3 + a] * dt; }
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(k);
      this.col[i * 4] = this.rgb[i * 3]; this.col[i * 4 + 1] = this.rgb[i * 3 + 1]; this.col[i * 4 + 2] = this.rgb[i * 3 + 2];
      this.col[i * 4 + 3] = this.a0[i] * (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9);
      i++;
    }
    this.pts.geometry.setDrawRange(0, this.n);
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = true;
  }
  kill(i) {
    const j = --this.n; if (i === j) return;
    for (const [arr, w] of [[this.pos, 3], [this.vel, 3], [this.rgb, 3], [this.col, 4]]) for (let a = 0; a < w; a++) arr[i * w + a] = arr[j * w + a];
    for (const arr of [this.life, this.ttl, this.s0, this.s1, this.a0, this.grav, this.drag, this.size]) arr[i] = arr[j];
  }
  clear() { this.n = 0; this.pts.geometry.setDrawRange(0, 0); }
}

const C = new THREE.Color(), rand = (a, b) => a + Math.random() * (b - a);
const sph = (s) => { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u); return [r * Math.cos(a) * s, u * s, r * Math.sin(a) * s]; };

export class FX {
  constructor(scene) {
    this.scene = scene; this.q = 1;
    this.glow = new Pool(scene, 700, 'glow', THREE.AdditiveBlending);
    this.smoke = new Pool(scene, 500, 'smoke', THREE.NormalBlending);
    this.chips = new Pool(scene, 500, 'chip', THREE.NormalBlending);
    // Balles traçantes : un trait lumineux qui file vers sa cible
    this.trGeo = new THREE.BoxGeometry(0.025, 0.025, 1); this.trGeo.translate(0, 0, 0.5);
    this.trMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.tracers = [];
    // Lumière des explosions
    this.light = new THREE.PointLight(0xff9a40, 0, 22, 1.6); scene.add(this.light); this.lightT = 0;
    this.rings = [];
  }
  setQuality(q) { this.q = q; }
  n(k) { return Math.max(1, Math.round(k * this.q)); }
  // Impact sur un mur : étincelles, poussière de la couleur du mur, éclats.
  impact(p, nrm, color = 0xcfcac0) {
    const n = nrm || [0, 1, 0];
    C.setHex(0xffd27a);
    for (let i = 0; i < this.n(5); i++) { const r = sph(4); this.glow.add(p, [n[0] * 5 + r[0], n[1] * 5 + r[1] + 1, n[2] * 5 + r[2]], rand(0.08, 0.2), 0.06, 0.02, 1, C, 14, 2); }
    C.setHex(color).lerp(new THREE.Color(0xbbbbbb), 0.4);
    for (let i = 0; i < this.n(2); i++) { const r = sph(0.5); this.smoke.add([p[0] + n[0] * 0.05, p[1] + n[1] * 0.05, p[2] + n[2] * 0.05], [n[0] * 1.2 + r[0], n[1] * 1.2 + r[1] + 0.3, n[2] * 1.2 + r[2]], rand(0.5, 0.9), 0.15, 0.7, 0.45, C, -0.3, 3); }
    C.setHex(color).multiplyScalar(0.8);
    for (let i = 0; i < this.n(4); i++) { const r = sph(2.5); this.chips.add(p, [n[0] * 3 + r[0], n[1] * 3 + r[1] + 1.5, n[2] * 3 + r[2]], rand(0.35, 0.6), 0.04, 0.03, 1, C, 12, 0.5); }
  }
  // Personnage touché : éclats de sa couleur.
  hit(p, color, big = false) {
    C.setHex(color);
    for (let i = 0; i < this.n(big ? 14 : 6); i++) { const r = sph(big ? 4 : 2.5); this.chips.add(p, [r[0], r[1] + 1.5, r[2]], rand(0.3, 0.6), big ? 0.08 : 0.06, 0.04, 1, C, 10, 1); }
    C.setHex(0xffffff);
    for (let i = 0; i < this.n(big ? 6 : 3); i++) { const r = sph(3); this.glow.add(p, r, rand(0.08, 0.15), 0.1, 0.03, 0.9, C, 0, 4); }
  }
  // Petite fumée au bout du canon (tirs des autres joueurs, vus de loin)
  muzzleSmoke(p) { C.setHex(0xd8d8d8); for (let i = 0; i < this.n(2); i++) { const r = sph(0.4); this.smoke.add(p, [r[0], r[1] + 0.5, r[2]], rand(0.4, 0.8), 0.1, 0.5, 0.3, C, -0.4, 2); } }
  // Poussière (atterrissage, glissade)
  dust(p, n = 6, color = 0xb8b0a0) {
    C.setHex(color);
    for (let i = 0; i < this.n(n); i++) { const a = Math.random() * 6.283, s = rand(0.8, 2); this.smoke.add([p[0] + Math.cos(a) * 0.2, p[1] + 0.05, p[2] + Math.sin(a) * 0.2], [Math.cos(a) * s, rand(0.2, 0.8), Math.sin(a) * s], rand(0.4, 0.8), 0.2, 0.8, 0.35, C, -0.2, 3); }
  }
  explosion(p, groundY) {
    const c = [p[0], p[1] + 0.3, p[2]];
    C.setHex(0xffb347);
    for (let i = 0; i < this.n(26); i++) { const r = sph(rand(2, 7)); this.glow.add(c, [r[0], r[1] * 0.7 + 2, r[2]], rand(0.25, 0.55), rand(0.8, 1.6), rand(1.8, 3), 1, C.setHSL(rand(0.03, 0.1), 1, rand(0.5, 0.65)), -2, 3); }
    C.setHex(0xfff0c0);
    for (let i = 0; i < this.n(30); i++) { const r = sph(rand(8, 18)); this.glow.add(c, r, rand(0.3, 0.8), 0.12, 0.04, 1, C, 12, 1.2); }
    for (let i = 0; i < this.n(22); i++) { const r = sph(rand(1, 3.5)); const g = rand(0.05, 0.13); this.smoke.add([c[0] + r[0] * 0.3, c[1] + r[1] * 0.3, c[2] + r[2] * 0.3], [r[0], Math.abs(r[1]) + rand(1, 3), r[2]], rand(1.4, 2.6), rand(1, 1.8), rand(3.5, 5.5), 0.75, C.setRGB(g, g, g), -0.6, 1.2); }
    C.setHex(0x3a332a);
    for (let i = 0; i < this.n(18); i++) { const r = sph(rand(5, 10)); this.chips.add(c, [r[0], Math.abs(r[1]) + 3, r[2]], rand(0.6, 1.1), 0.09, 0.06, 1, C, 18, 0.3); }
    this.light.position.set(c[0], c[1] + 0.8, c[2]); this.light.intensity = 260; this.lightT = 0.35;
    // Onde de choc au sol
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(p[0], (groundY != null ? groundY : p[1]) + 0.06, p[2]); this.scene.add(ring); this.rings.push({ m: ring, t: 0 });
  }
  // Balle traçante de a vers b
  tracer(a, b, color) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 0.5) return;
    let o = this.tracers.find(t => !t.m.visible);
    if (!o) { if (this.tracers.length >= 40) o = this.tracers.shift(); else o = { m: new THREE.Mesh(this.trGeo, this.trMat) }; this.scene.add(o.m); this.tracers.push(o); }
    o.a = new THREE.Vector3(...a); o.d = d.divideScalar(L); o.L = L; o.x = 0; o.m.visible = true;
    o.m.lookAt(o.a.clone().sub(o.d)); // la boîte pointe vers -Z : on la tourne vers la cible
    o.m.position.copy(o.a);
  }
  update(dt, cam) {
    const h = cam.userData.h || 720;
    const sc = h / (2 * Math.tan(cam.fov * Math.PI / 360));
    for (const P of [this.glow, this.smoke, this.chips]) { P.uni.scale.value = sc; P.update(dt); }
    for (const o of this.tracers) {
      if (!o.m.visible) continue;
      o.x += dt * 260; const len = Math.min(4, o.L * 0.4, o.L - o.x + 4);
      if (o.x - len > o.L || len <= 0) { o.m.visible = false; continue; }
      const head = Math.min(o.x, o.L);
      o.m.position.copy(o.a).addScaledVector(o.d, head); o.m.scale.set(1, 1, Math.max(0.05, Math.min(len, head)));
    }
    if (this.lightT > 0) { this.lightT -= dt; this.light.intensity = Math.max(0, this.lightT / 0.35) * 260; }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt; const k = r.t / 0.45;
      r.m.scale.setScalar(1 + k * 9); r.m.material.opacity = 0.7 * (1 - k);
      if (k >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
  }
  clear() {
    for (const P of [this.glow, this.smoke, this.chips]) P.clear();
    for (const o of this.tracers) o.m.visible = false;
    for (const r of this.rings) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); } this.rings = [];
    this.light.intensity = 0; this.lightT = 0;
  }
}
