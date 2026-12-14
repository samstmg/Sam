// Ciel : dégradé, soleil (ou lune), nuages qui défilent, étoiles la nuit. Un seul shader, aucune image.
import * as THREE from 'three';

const VS = `varying vec3 vDir;
void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`;
const FS = `uniform vec3 top; uniform vec3 hor; uniform vec3 low; uniform vec3 sunDir; uniform vec3 sunCol;
uniform float clouds; uniform float stars; uniform float time; uniform float sunSize;
varying vec3 vDir;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n(p); p *= 2.03; a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(hor, low, clamp(-y * 3.0, 0.0, 1.0));
  float s = max(dot(d, normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 8.0) * 0.25 + pow(s, 64.0) * 0.4);
  c = mix(c, sunCol * 1.6 + 0.2, smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.6, s));
  if (stars > 0.0 && y > 0.0) {
    vec2 q = d.xz / (y + 0.25) * 90.0; vec2 cell = floor(q); float r = h(cell);
    float tw = 0.6 + 0.4 * sin(time * 2.0 + r * 40.0);
    c += stars * step(0.985, r) * smoothstep(0.35, 0.0, length(fract(q) - 0.5)) * tw * smoothstep(0.0, 0.25, y);
  }
  if (clouds > 0.0 && y > 0.0) {
    vec2 uv = d.xz / (y + 0.12) * 1.6 + vec2(time * 0.012, time * 0.004);
    float f = fbm(uv * 1.3);
    float m = smoothstep(0.5, 0.8, f) * smoothstep(0.0, 0.18, y) * clouds;
    vec3 cc = mix(hor * 1.08 + 0.12, vec3(1.0), 0.45) + sunCol * pow(s, 4.0) * 0.35;
    c = mix(c, cc, m * 0.85);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Sky {
  constructor(scene) {
    this.u = {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3) }, sunCol: { value: new THREE.Color(1, 0.95, 0.8) },
      clouds: { value: 0.6 }, stars: { value: 0 }, time: { value: 0 }, sunSize: { value: 0.0016 }
    };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false, fog: false }));
    this.mesh.renderOrder = -10; this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  // env : { top, hor, low, sun:[x,y,z], sunCol, clouds, stars, moon }
  set(env, cloudsOn) {
    const u = this.u;
    u.top.value.setHex(env.top); u.hor.value.setHex(env.hor); u.low.value.setHex(env.low != null ? env.low : env.hor);
    u.sunDir.value.set(...env.sun).normalize(); u.sunCol.value.setHex(env.sunCol);
    u.clouds.value = cloudsOn ? env.clouds : 0; u.stars.value = env.stars || 0; u.sunSize.value = env.moon ? 0.0009 : 0.0016;
  }
  update(cam, t) { this.mesh.position.copy(cam.position); this.u.time.value = t; }
}
