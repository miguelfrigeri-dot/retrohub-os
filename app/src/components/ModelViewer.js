import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Um único renderizador WebGL é reaproveitado por todos os cartões.
let renderer, scene, camera, loader, raf = 0, active = null, token = 0;
const cache = new Map();
const pointer = { x: 0, y: 0 };
const BASE_Y = -0.55, BASE_X = 0.42;

const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.08 });
function part(g, geo, color, [x, y, z], rot) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  g.add(m);
}
const box = (g, size, color, pos, rot) => part(g, new THREE.BoxGeometry(...size), color, pos, rot);
const cyl = (g, r, h, color, pos, rot) => part(g, new THREE.CylinderGeometry(r, r, h, 24), color, pos, rot);
const FRONT = [Math.PI / 2, 0, 0];

// Modelos de demonstração feitos com formas básicas.
const builders = {
  nes(g) {
    box(g, [3, .45, 2.2], '#8d8d94', [0, -.25, 0]); box(g, [3, .5, 2.2], '#d6d6da', [0, .22, 0]);
    box(g, [.55, .02, 2.2], '#26262b', [.8, .48, 0]);
    for (let i = 0; i < 9; i++) box(g, [.55, .04, .06], '#9a9aa0', [.8, .5, -.8 + i * .13]);
    box(g, [1.5, .03, .9], '#c4c4c9', [-.45, .49, .35]);
    box(g, [.3, .12, .05], '#c2303a', [-1, -.2, 1.12]); box(g, [.3, .12, .05], '#c2303a', [-.6, -.2, 1.12]);
  },
  snes(g) {
    box(g, [3, .55, 2.3], '#c9c8d2', [0, -.1, 0]); box(g, [2.4, .3, 1.2], '#d8d7e0', [0, .3, -.45]);
    box(g, [1.5, .08, .3], '#55545f', [0, .48, -.45]);
    for (const x of [-.6, .6]) { box(g, [.6, .12, .3], '#6a4fc4', [x, .22, .55]); box(g, [.55, .2, .08], '#3a3942', [x, -.15, 1.16]); }
  },
  n64(g) {
    box(g, [2.9, .6, 1.9], '#34343c', [0, 0, -.1]); box(g, [1.9, .3, 1.4], '#3d3d46', [0, .42, -.2]);
    box(g, [1.2, .08, .22], '#8f8f99', [0, .6, -.35]);
    for (const x of [-1.25, 1.25]) box(g, [.55, .5, .8], '#2b2b32', [x, -.05, .95], [0, x * .15, 0]);
    for (const x of [-.75, -.3, .3, .75]) cyl(g, .12, .1, '#b9b9c2', [x, -.05, .88], FRONT);
  },
  gamecube(g) {
    box(g, [2.1, 1.7, 2.1], '#6a50b8', [0, 0, 0]); cyl(g, .68, .08, '#27272e', [0, .88, -.1]);
    box(g, [1.7, .7, .06], '#d5d5de', [0, -.05, 1.07]);
    for (const x of [-.6, -.2, .2, .6]) cyl(g, .13, .06, '#222228', [x, .08, 1.11], FRONT);
  },
  wii(g) {
    box(g, [.6, 2.7, 2], '#eef0f4', [0, .15, 0]); box(g, [1.2, .3, 2.2], '#b9bec8', [0, -1.35, 0]);
    box(g, [.07, 2, .04], '#47b8ff', [0, .15, 1.02]);
  },
  ps2(g) {
    box(g, [.55, 2.8, 1.9], '#15151b', [-.3, 0, 0]); box(g, [.5, 2.3, 1.75], '#1f1f28', [.25, -.25, 0]);
    for (let i = 0; i < 8; i++) box(g, [1.12, .03, .03], '#343442', [-.02, -1.1 + i * .18, .96]);
    box(g, [.3, .1, .04], '#2f6bff', [-.3, .7, .97]);
  },
  gba(g) {
    box(g, [2.3, 1.7, .45], '#7d74b8', [0, 0, 0]);
    for (const x of [-1.15, 1.15]) cyl(g, .85, .45, '#7d74b8', [x, 0, 0], FRONT);
    box(g, [1.7, 1.25, .05], '#2a2a33', [0, .05, .25]); box(g, [1.45, 1.0, .05], '#8fa66b', [0, .05, .27]);
    box(g, [.55, .18, .1], '#23232b', [-1.45, .05, .28]); box(g, [.18, .55, .1], '#23232b', [-1.45, .05, .28]);
    cyl(g, .17, .1, '#d9d9e4', [1.35, -.08, .28], FRONT); cyl(g, .17, .1, '#d9d9e4', [1.75, .15, .28], FRONT);
  },
  gamepad(g) {
    box(g, [2.4, 1.1, .5], '#4a5578', [0, .1, 0]);
    for (const x of [-1.1, 1.1]) cyl(g, .65, .5, '#4a5578', [x, -.2, 0], FRONT);
    box(g, [.6, .18, .1], '#e8ecff', [-.75, .15, .3]); box(g, [.18, .6, .1], '#e8ecff', [-.75, .15, .3]);
    cyl(g, .15, .1, '#ff5d73', [.65, .05, .3], FRONT); cyl(g, .15, .1, '#4cc3ff', [1.0, .35, .3], FRONT);
  }
};

function setup() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.className = 'model-canvas';
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(0, 0, 8);
  scene.add(new THREE.HemisphereLight('#ffffff', '#303050', 2.2));
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  loader = new GLTFLoader();
}

function fit(object, scale) {
  const b = new THREE.Box3().setFromObject(object);
  const size = b.getSize(new THREE.Vector3());
  const s = (3.1 / Math.max(size.x, size.y, size.z, .001)) * scale;
  const holder = new THREE.Group();
  object.position.sub(b.getCenter(new THREE.Vector3()));
  holder.add(object);
  holder.scale.setScalar(s);
  return holder;
}

function load(c) {
  const key = c.urls.model || `shape:${c.shape}`;
  if (!cache.has(key)) {
    const promise = c.urls.model
      ? loader.loadAsync(c.urls.model).then(gltf => {
          const o = gltf.scene;
          o.rotation.set(...(c.model.rotation || [0, 0, 0]).map(THREE.MathUtils.degToRad));
          return fit(o, c.model.scale || 1);
        })
      : Promise.resolve().then(() => { const g = new THREE.Group(); (builders[c.shape] || builders.gamepad)(g); return fit(g, 1); });
    cache.set(key, promise.catch(e => { cache.delete(key); throw e; }));
  }
  return cache.get(key);
}

export function hideModel() {
  token++;
  if (!active) return;
  active.leaving = true;
  active.host.classList.remove('show3d');
  pointer.x = pointer.y = 0;
}

function destroyActive() {
  if (!active) return;
  cancelAnimationFrame(raf);
  scene.remove(active.pivot);
  renderer.domElement.remove();
  active.host.classList.remove('show3d');
  active = null;
}

export async function showModel(card, c, settings) {
  if (card.querySelector('.stage canvas') && active && !active.leaving) return;
  const mine = ++token;
  try {
    setup();
    const model = await load(c);
    if (mine !== token || !card.isConnected) return;
    destroyActive();
    const stage = card.querySelector('.stage');
    const pivot = new THREE.Group();
    pivot.add(model);
    pivot.rotation.set(BASE_X, BASE_Y, 0);
    scene.add(pivot);
    stage.append(renderer.domElement);
    const size = stage.clientWidth || 180, height = stage.clientHeight || 130;
    renderer.setSize(size, height, false);
    camera.aspect = size / height;
    camera.updateProjectionMatrix();
    active = { host: card, pivot, leaving: false, since: performance.now() };
    card.classList.add('show3d');
    const still = !settings.rotation || settings.reduceMotion;
    let last = performance.now();
    const tick = now => {
      if (!active) return;
      if (!card.isConnected || document.hidden) return destroyActive();
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const k = still ? 0 : settings.rotationIntensity;
      // Rotação limitada: o modelo nunca dá a volta nem fica de cabeça para baixo.
      const ty = BASE_Y + THREE.MathUtils.clamp(pointer.x * .9 * k, -1.1, 1.1);
      const tx = BASE_X + THREE.MathUtils.clamp(pointer.y * .45 * k, -.55, .55);
      const a = 1 - Math.exp(-dt * 8 * settings.rotationSpeed);
      pivot.rotation.y += (ty - pivot.rotation.y) * a;
      pivot.rotation.x += (tx - pivot.rotation.x) * a;
      renderer.render(scene, camera);
      if (active.leaving && Math.abs(ty - pivot.rotation.y) < .03) return destroyActive();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  } catch (e) {
    console.warn('Modelo 3D indisponível:', e.message); // o ícone continua visível
    card.classList.add('nomodel');
  }
}

/** x e y vão de -1 a 1, relativos ao cartão. */
export function aimModel(x, y) { pointer.x = Math.max(-1, Math.min(1, x)); pointer.y = Math.max(-1, Math.min(1, y)); }

export function clearModelCache() {
  destroyActive();
  for (const p of cache.values()) p.then(o => o.traverse(n => {
    n.geometry?.dispose();
    for (const m of [].concat(n.material || [])) { m.map?.dispose(); m.dispose(); }
  })).catch(() => {});
  cache.clear();
}

export function disposeAll() { clearModelCache(); renderer?.dispose(); }
