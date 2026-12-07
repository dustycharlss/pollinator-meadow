/** Instanced Beans Open Meadow models (pollinator-ow). One draw per mesh.
 *  Shared colormap via models.js hooks — pack Textures/ copies were not installed.
 *  LOD1 tufts beyond 15 m (High); trees and rest stumps LOD1 beyond 25 m; Low uses LOD1 always.
 *  Cues fade opacity 0→1 over ≥1.5 s; no flash, zoom, pulse or scale-pop.
 */
import * as THREE from 'three';
import { loadGLB, lambertFrom } from './models.js';
import { hexComfort } from './openworld-comfort.js';
import { LOOK, makePathRibbon, makeCreek } from './openworld-look.js';
import { WORLD_R, ZONES, POND } from './data.js';

/** ow-p7: `?flora=N` multiplies Open Meadow flora scatter density (flower tufts + grass tufts).
 *  Default 30 on this build; `?flora=1` is exactly the ow-p6 density. Extra instances are appended
 *  from a separate RNG after the ow-p6 placements, and live under the openworld root, so campaign
 *  and Trials (and the ow-p6 layout itself) are unchanged. */
export const FLORA_DEFAULT = 30;
export function floraMultiplier() {
  try {
    const raw = new URLSearchParams(location.search).get('flora');
    if (raw == null || raw === '') return FLORA_DEFAULT;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return FLORA_DEFAULT;
    return Math.min(n, 60);
  } catch (e) { return FLORA_DEFAULT; }
}

/** Same zone tint as world.js grass tufts (kept local so world.js is untouched). */
function grassZoneTint(x, z, out) {
  let tot = 0.18; out.set(0.22, 0.5, 0.2).multiplyScalar(0.18);
  for (const zn of ZONES) {
    const d = Math.hypot(x - zn.x, z - zn.z) / zn.r;
    const w = Math.max(0, 1 - d / 1.3); const ww = w * w * (3 - 2 * w);
    out.r += zn.color[0] * ww; out.g += zn.color[1] * ww; out.b += zn.color[2] * ww; tot += ww;
  }
  out.multiplyScalar(1 / tot);
}

const BASE = import.meta.env.BASE_URL || './';
const dummy = new THREE.Object3D();
const tint = new THREE.Color();

function assetURL(rel) {
  const base = (typeof document !== 'undefined' && document.baseURI) ? document.baseURI : BASE;
  try { return new URL(rel, base).href; } catch (e) { return rel; }
}

const meshCache = new Map();
async function extractMesh(key) {
  if (meshCache.has(key)) return meshCache.get(key);
  const p = loadGLB(key).then(g => {
    if (!g || !g.scene) return null;
    let mesh = null;
    g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    if (!mesh) return null;
    const geometry = mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    const material = lambertFrom(mesh.material);
    material.flatShading = true;
    return { geometry, material };
  }).catch(e => { console.warn('ow mesh failed', key, e); return null; });
  meshCache.set(key, p);
  return p;
}

function instanced(part, count, { cast = false, receive = true, colors = false } = {}) {
  if (!part || count <= 0) return null;
  const mat = part.material;
  const im = new THREE.InstancedMesh(part.geometry, mat, count);
  im.frustumCulled = false;
  im.castShadow = !!cast;
  im.receiveShadow = !!receive;
  im.count = 0;
  if (colors) {
    // ensure instanceColor buffer exists
    dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    im.setMatrixAt(0, dummy.matrix);
    im.setColorAt(0, tint.set(0xffffff));
  }
  return im;
}

function setItem(im, i, { x, y, z, yaw = 0, rz = 0, sx = 1, sy = 1, sz = 1, color }) {
  dummy.position.set(x, y, z);
  dummy.rotation.order = 'YXZ';
  dummy.rotation.set(0, yaw, rz);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  im.setMatrixAt(i, dummy.matrix);
  if (color && im.instanceColor) im.setColorAt(i, color);
}

function jitterColor(c, amt, rand) {
  const f = 1 - amt + rand() * amt * 2;
  return c.setRGB(Math.min(1, c.r * f), Math.min(1, c.g * f), Math.min(1, c.b * f));
}

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function solidCyl(world, x, z, y, r, top, kind, wall) {
  world?.solids?.push({ type: 'cyl', x, z, r, y0: y - 1, top: y + top, kind: kind || 'decor', wall: !!wall });
  if (wall) world?.colliders?.push({ x, z, r, top });
}
function solidBox(world, x, z, y, hx, hz, yaw, top, kind) {
  world?.solids?.push({ type: 'box', x, z, hx, hz, yaw, y0: y - 1, top: y + top, kind: kind || 'decor' });
}

const SIGN_FACE = {
  home_meadow: 'sign_home_meadow.png',
  training_garden: 'sign_training_garden.png',
  creek_bend: 'sign_creek_bend.png',
  sunny_hollow: 'sign_sunny_hollow.png',
  picnic_lawn: 'sign_picnic_lawn.png',
  moon_meadow: 'sign_moon_meadow.png',
  festival_glade: 'sign_festival_glade.png',
  rest_stump: 'sign_rest_stump.png',
  trail_creek_bend: 'sign_trail_creek_bend.png',
  favorite_place: 'sign_favorite_place.png',
};

const PATH_WAYS = {
  'home_meadow>training_garden': [[0, 0], [24, 5], [24, 11]],
  'home_meadow>festival_glade': [[0, 0], [20, 4], [38, 8], [52, 32]],
  'sunny_hollow>creek_bend': [[10, -46], [-8, -45], [-28, -49]],
  'creek_bend>picnic_lawn': [[-28, -49], [-40, -36], [-52, -21], [-62, -18]],
  'home_meadow>sunny_hollow': [[0, 0], [6, -20], [10, -46]],
  'picnic_lawn>moon_meadow': [[-62, -18], [-70, 16], [-78, 58]],
};

const CREEK_PTS = [[8, -40], [-10, -52], [-34, -58], [-48, -40], [-58, -22]];

const HEROES = {
  home_meadow: ['hero-home-daisy-mound', 'hero-home-sunflower-trio', 'hero-home-planter'],
  festival_glade: ['hero-festival-bunting-bed', 'hero-festival-lupin-ring', 'hero-festival-lantern-bed'],
  sunny_hollow: ['hero-sunny-buttercups'],
  creek_bend: ['hero-creek-irises'],
  picnic_lawn: ['hero-picnic-clover-patch'],
  moon_meadow: ['hero-moon-bluebells'],
};

const TREE_KINDS = [
  ...Array(8).fill('tree-round'),
  ...Array(6).fill('tree-pine'),
  ...Array(6).fill('tree-blossom'),
  ...Array(6).fill('tree-apple'),
];

function waysFor(a, b) {
  return PATH_WAYS[a + '>' + b] || PATH_WAYS[b + '>' + a] || null;
}

function resample(pts, n) {
  let total = 0; const lens = [0];
  for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(total); }
  const out = [];
  for (let i = 0; i <= n; i++) {
    const target = (i / n) * total;
    let k = 1; while (k < lens.length && lens[k] < target) k++;
    const a = pts[k - 1], b = pts[Math.min(pts.length - 1, k)];
    const span = (lens[k] - lens[k - 1]) || 1, u = (target - lens[k - 1]) / span;
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
}

async function loadFace(name) {
  const url = assetURL((BASE || './') + 'ui/openworld/signs/' + name);
  const loader = new THREE.TextureLoader();
  const tex = await loader.loadAsync(url).catch(e => { console.warn('sign face', name, e); return null; });
  if (!tex) return null;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function addFacePlane(root, tex, x, y, z, yaw, w, h, zOff) {
  if (!tex) return null;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, toneMapped: false, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  // offset along local +Z so it sits on the blank panel
  mesh.translateZ(zOff);
  mesh.castShadow = false;
  root.add(mesh);
  return mesh;
}


/** Remap path-stone UVs onto colormap col 6, row 4 (#faddba…), leaving the pack sand row alone. */
function remapStoneUVs(geometry) {
  const uv = geometry && geometry.getAttribute && geometry.getAttribute('uv');
  if (!uv) return geometry;
  const tw = 64 / 512, th = 64 / 512;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const col = Math.floor(u / tw), row = Math.floor(v / th);
    // Pack sand (col 2, rows 6–7, #efbf92) and the target cell stay put.
    if ((col === 2 && (row === 6 || row === 7)) || (col === 6 && (row === 4 || row === 5))) continue;
    const lu = u - col * tw, lv = v - row * th;
    uv.setXY(i, 6 * tw + lu, 4 * th + lv);
  }
  uv.needsUpdate = true;
  return geometry;
}

/** Distance alpha fade on near trees: smoothstep(2, 4.5, viewZ). No camera move, no pulse. */
function attachCanopyFade(mat) {
  if (!mat || mat.userData.owCanopy) return mat;
  mat.userData.owCanopy = true;
  mat.transparent = true;
  mat.depthWrite = true;
  mat.alphaTest = 0;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, ...rest) => {
    if (prev) prev(shader, ...rest);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vViewZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvViewZ = -mvPosition.z;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vViewZ;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= smoothstep(2.0, 4.5, vViewZ);');
  };
  mat.customProgramCacheKey = () => (typeof prev === 'function' && prev.cacheKey) ? String(prev.cacheKey) + '|ow-canopy' : 'ow-canopy-fade';
  mat.needsUpdate = true;
  return mat;
}

/** 6 m corridor along the camera boom behind a point (yaw faces forward). */
function inBoom(x, z, ox, oz, yaw, len = 6, halfW = 3.2) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const dx = x - ox, dz = z - oz;
  const behind = -(dx * fx + dz * fz);
  const side = Math.abs(-fz * dx + fx * dz);
  return behind >= -0.4 && behind <= len && side <= halfW;
}

function lodPair() {
  return { items: [], hi: null, lo: null, cut: 25, alwaysLo: false };
}

function applyLod(pair, cam, alwaysLo) {
  const items = pair.items;
  if (!items.length) return;
  const useLoOnly = alwaysLo || !pair.hi;
  const cut = pair.cut;
  const cx = cam ? cam.position.x : 0, cy = cam ? cam.position.y : 0, cz = cam ? cam.position.z : 0;
  let hiN = 0, loN = 0;
  for (const it of items) {
    const d = Math.hypot(it.x - cx, (it.y || 0) - cy, it.z - cz);
    const far = useLoOnly || d > cut;
    if (far && pair.lo) {
      setItem(pair.lo, loN++, it);
    } else if (pair.hi) {
      setItem(pair.hi, hiN++, it);
    } else if (pair.lo) {
      setItem(pair.lo, loN++, it);
    }
  }
  if (pair.hi) { pair.hi.count = hiN; pair.hi.instanceMatrix.needsUpdate = true; if (pair.hi.instanceColor) pair.hi.instanceColor.needsUpdate = true; pair.hi.visible = hiN > 0; }
  if (pair.lo) { pair.lo.count = loN; pair.lo.instanceMatrix.needsUpdate = true; if (pair.lo.instanceColor) pair.lo.instanceColor.needsUpdate = true; pair.lo.visible = loN > 0; }
}

export async function buildOwProps({ root, heightAt, world, getTier, places, paths, wilts, favoritePlaces }) {
  const byId = Object.fromEntries(places.map(p => [p.id, p]));
  const R = rng(20261201);
  const fades = []; // { mat, t, dur }
  const lods = [];
  const rest = [];
  const markers = new Map();
  let foamMat = null;
  let wiltIm = null, wiltList = [];
  let lodAcc = 0;

  const keys = [
    'openworld/trees/tree-round', 'openworld/trees/tree-round-lod1',
    'openworld/trees/tree-pine', 'openworld/trees/tree-pine-lod1',
    'openworld/trees/tree-blossom', 'openworld/trees/tree-blossom-lod1',
    'openworld/trees/tree-apple', 'openworld/trees/tree-apple-lod1',
    'openworld/stumps/stump-rest', 'openworld/stumps/stump-rest-lod1', 'openworld/stumps/stump-small',
    'openworld/signs/signpost-board', 'openworld/signs/signpost-arrow', 'openworld/signs/sign-plaque',
    'openworld/path/path-stone-a', 'openworld/path/path-stone-b', 'openworld/path/path-stone-c',
    'openworld/fence/fence-post', 'openworld/fence/fence-straight', 'openworld/fence/fence-corner', 'openworld/fence/fence-gate-arch',
    'openworld/flowers/flower-tuft-pink', 'openworld/flowers/flower-tuft-pink-lod1',
    'openworld/flowers/flower-tuft-yellow', 'openworld/flowers/flower-tuft-yellow-lod1',
    'openworld/flowers/flower-tuft-white', 'openworld/flowers/flower-tuft-white-lod1',
    'openworld/flowers/hero-home-daisy-mound', 'openworld/flowers/hero-home-sunflower-trio', 'openworld/flowers/hero-home-planter',
    'openworld/flowers/hero-festival-bunting-bed', 'openworld/flowers/hero-festival-lupin-ring', 'openworld/flowers/hero-festival-lantern-bed',
    'openworld/flowers/hero-sunny-buttercups', 'openworld/flowers/hero-creek-irises',
    'openworld/flowers/hero-picnic-clover-patch', 'openworld/flowers/hero-moon-bluebells',
    'openworld/cues/cue-rest-ring', 'openworld/cues/cue-discovered-marker',
  ];
  const parts = {};
  await Promise.all(keys.map(async k => { parts[k] = await extractMesh(k); }));

  const faces = {};
  await Promise.all(Object.entries(SIGN_FACE).map(async ([id, file]) => { faces[id] = await loadFace(file); }));

  function part(rel) { return parts['openworld/' + rel]; }

  const low = () => (getTier && getTier()) === 'low';

  // ---------- trees (26, typed) ----------
  const treeItems = { 'tree-round': [], 'tree-pine': [], 'tree-blossom': [], 'tree-apple': [] };
  let ti = 0;
  for (const pl of places) {
    const n = pl.id === 'training_garden' ? 2 : 4;
    // Spawn faces Sunny Hollow; keep a 6 m tree-free corridor behind spawn and each rest stump.
    const spawnYaw = Math.atan2(10 - 2, -46 - 2);
    const booms = [{ x: 2, z: 2, yaw: spawnYaw }];
    for (const rp of places) booms.push({ x: rp.x + 3.2, z: rp.z - 2.4, yaw: Math.atan2(rp.x - (rp.x + 3.2), rp.z - (rp.z - 2.4)) });
    for (let i = 0; i < n; i++) {
      const kind = TREE_KINDS[ti++ % TREE_KINDS.length];
      const a = (i / n) * 6.283 + R() * 0.4;
      // training_garden: sit inside the fence (5.5–7 m), still consumes one R().
      const d = pl.id === 'training_garden' ? (5.5 + R() * 1.5) : (pl.r * (0.7 + R() * 0.25));
      let x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d;
      if (booms.some((b) => inBoom(x, z, b.x, b.z, b.yaw))) {
        // Step the tree sideways out of the boom; still one tree, no extra R().
        const ox = Math.cos(a + 1.15) * (d + 2.2), oz = Math.sin(a + 1.15) * (d + 2.2);
        x = pl.x + ox; z = pl.z + oz;
        if (booms.some((b) => inBoom(x, z, b.x, b.z, b.yaw))) continue;
      }
      const y = heightAt(x, z), s = 0.85 + R() * 0.4, yaw = R() * 6.28;
      jitterColor(tint.set(0xffffff), 0.08, R);
      treeItems[kind].push({ x, y, z, yaw, sx: s, sy: s, sz: s, color: tint.clone() });
      solidCyl(world, x, z, y, 0.32 * s, 1.7 * s, 'tree', true);
    }
  }
  for (const kind of Object.keys(treeItems)) {
    const list = treeItems[kind];
    const hi = instanced(part('trees/' + kind), list.length, { cast: true, colors: true });
    const lo = instanced(part('trees/' + kind + '-lod1'), list.length, { cast: true, colors: true });
    if (hi) { hi.material = hi.material.clone(); attachCanopyFade(hi.material); hi.renderOrder = 1; root.add(hi); }
    if (lo) { lo.material = lo.material.clone(); attachCanopyFade(lo.material); lo.renderOrder = 1; root.add(lo); }
    const pair = { items: list, hi, lo, cut: 25, alwaysLo: false };
    lods.push(pair);
  }

  // ---------- rest stumps + rings + rest plaques ----------
  const restList = [], ringMeshes = [];
  const restHi = instanced(part('stumps/stump-rest'), places.length, { cast: true });
  const restLo = instanced(part('stumps/stump-rest-lod1'), places.length, { cast: true });
  if (restHi) root.add(restHi); if (restLo) root.add(restLo);
  const plaqueP = part('signs/sign-plaque');
  const restPlaques = instanced(plaqueP, places.length, { cast: true });
  if (restPlaques) root.add(restPlaques);
  const ringPart = part('cues/cue-rest-ring');
  places.forEach((pl, i) => {
    const x = pl.x + 3.2, z = pl.z - 2.4, y = heightAt(x, z);
    restList.push({ x, y, z, yaw: R() * 6.28, sx: 1, sy: 1, sz: 1 });
    rest.push({ x, z, y, id: pl.id, name: pl.name });
    solidCyl(world, x, z, y, 0.7, 0.55, 'decor', false);
    // rest plaque 0.9 m toward the path (toward home / origin-ish)
    const dx = -3.2, dz = 2.4, dl = Math.hypot(dx, dz) || 1;
    const px = x + (dx / dl) * 0.9, pz = z + (dz / dl) * 0.9, py = heightAt(px, pz);
    const yaw = Math.atan2(-dx, -dz);
    if (restPlaques) setItem(restPlaques, i, { x: px, y: py, z: pz, yaw });
    addFacePlane(root, faces.rest_stump, px, py + 0.9, pz, yaw, 0.68, 0.34, 0.12);
    solidCyl(world, px, pz, py, 0.1, 1.2, 'decor', false);
    if (ringPart) {
      const mat = ringPart.material.clone();
      mat.transparent = true; mat.opacity = 0; mat.depthWrite = false;
      const mesh = new THREE.Mesh(ringPart.geometry, mat);
      mesh.position.set(x, y + 0.02, z);
      mesh.castShadow = false; mesh.visible = false;
      mesh.userData.fadeMat = mat;
      root.add(mesh);
      ringMeshes.push({ mesh, mat, x, z, on: false });
    }
  });
  if (restPlaques) { restPlaques.count = places.length; restPlaques.instanceMatrix.needsUpdate = true; }
  lods.push({ items: restList, hi: restHi, lo: restLo, cut: 25, alwaysLo: false });

  // ---------- small stumps (10) ----------
  const smalls = [];
  for (let i = 0; i < 10; i++) {
    const a = R() * 6.283, d = 8 + R() * 70;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z);
    smalls.push({ x, y, z, yaw: R() * 6.28, sx: 1, sy: 1, sz: 1 });
    solidCyl(world, x, z, y, 0.36, 0.46, 'decor', false);
  }
  const smallIm = instanced(part('stumps/stump-small'), smalls.length, { cast: true });
  if (smallIm) {
    smalls.forEach((it, i) => setItem(smallIm, i, it));
    smallIm.count = smalls.length; smallIm.instanceMatrix.needsUpdate = true; root.add(smallIm);
  }

  // ---------- place signpost-boards + Squid faces at y 2.35 ----------
  const boards = [];
  const boardIm = instanced(part('signs/signpost-board'), places.length, { cast: true });
  if (boardIm) root.add(boardIm);
  places.forEach((pl, i) => {
    let x = pl.x, z = pl.z - Math.min(6, pl.r * 0.45);
    // Keep the 180° turn, but shift off the gate axis so the arch no longer clips the face.
    if (pl.id === 'training_garden') x = pl.x + 4.5;
    const y = heightAt(x, z);
    // face toward the place centre (and typically the path). Training Garden
    // stands just behind the gate, so flip it 180° so arrivals see the face.
    let yaw = Math.atan2(pl.x - x, pl.z - z) || 0;
    if (pl.id === 'training_garden') yaw += Math.PI;
    // Home name was ~8.5 css px at spawn (spec ≥ 12) → scale board by 12/8.5.
    const isHome = pl.id === 'home_meadow';
    const bw = isHome ? 4.52 : 3.0, bh = isHome ? 2.26 : 1.5;
    const sx = bw / 2.5, sy = bh / 1.2;
    boards.push({ x, y, z, yaw, sx, sy, sz: 1 });
    if (boardIm) setItem(boardIm, i, { x, y, z, yaw, sx, sy, sz: 1 });
    addFacePlane(root, faces[pl.id], x, y + 2.35 * sy, z, yaw, bw, bh, 0.16);
    solidCyl(world, x, z, y, 0.15, 3.1 * sy, 'decor', false);
  });
  if (boardIm) { boardIm.count = boards.length; boardIm.instanceMatrix.needsUpdate = true; }

  // ---------- path ribbons, stones, arrow signs ----------
  const pathPolys = [];
  const stonesA = [], stonesB = [], stonesC = [];
  const arrows = [];
  const stoneKinds = [stonesA, stonesB, stonesC];
  for (const [ia, ib] of paths) {
    const pts = waysFor(ia, ib) || [[byId[ia].x, byId[ia].z], [byId[ib].x, byId[ib].z]];
    pathPolys.push(pts);
    const ribbon = makePathRibbon(pts, heightAt);
    if (ribbon) root.add(ribbon);
    const samples = resample(pts, 18);
    samples.forEach((s, i) => {
      const x = s[0] + Math.sin(i * 1.7) * 0.12, z = s[1] + Math.cos(i * 1.3) * 0.12;
      const y = heightAt(x, z) - 0.06;
      const yaw = i * 0.4;
      const rec = { x, y, z, yaw, sx: 1, sy: 1, sz: 1 };
      const nearHome = Math.hypot(x, z) < 28;
      if (nearHome) stonesC.push(rec);
      else stoneKinds[i % 2].push(rec); // a/b mix away from home
    });
    // arrow at ~40% along the path, +X toward destination
    const mid = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.4))];
    const nxt = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.4) + 1)] || mid;
    const ayaw = Math.atan2(nxt[0] - mid[0], nxt[1] - mid[1]) - Math.PI / 2; // model arm 1 is +X
    const ax = mid[0], az = mid[1], ay = heightAt(ax, az);
    arrows.push({ x: ax, y: ay, z: az, yaw: ayaw });
    solidCyl(world, ax, az, ay, 0.12, 2.5, 'decor', false);
  }
  // creek stepping-stone crossing near creek bend
  const cross = [[-26, -51], [-28, -52.2], [-30, -53.2], [-32, -52.4], [-34, -51]];
  for (const [x, z] of cross) stonesC.push({ x, y: heightAt(x, z) - 0.06, z, yaw: x * 0.3, sx: 1, sy: 1, sz: 1 });

  function flushStones(list, key) {
    const src = part(key);
    if (src && src.geometry) remapStoneUVs(src.geometry);
    const im = instanced(src, list.length, { cast: false, receive: true });
    if (!im) return;
    im.material = im.material.clone();
    im.material.color.setRGB(1.0, 1.12, 0.92);
    list.forEach((it, i) => setItem(im, i, it));
    im.count = list.length; im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    root.add(im);
  }
  flushStones(stonesA, 'path/path-stone-a');
  flushStones(stonesB, 'path/path-stone-b');
  flushStones(stonesC, 'path/path-stone-c');

  const arrowIm = instanced(part('signs/signpost-arrow'), arrows.length, { cast: true });
  if (arrowIm) {
    arrows.forEach((it, i) => setItem(arrowIm, i, it));
    arrowIm.count = arrows.length; arrowIm.instanceMatrix.needsUpdate = true; root.add(arrowIm);
  }
  // trail face on the creek-bend path arrow
  const creekArrow = arrows[paths.findIndex(([a, b]) => a === 'sunny_hollow' && b === 'creek_bend')];
  if (creekArrow && faces.trail_creek_bend) {
    addFacePlane(root, faces.trail_creek_bend, creekArrow.x, creekArrow.y + 1.6, creekArrow.z, creekArrow.yaw + Math.PI / 2, 2.4, 1.2, 0.12);
  }

  // ---------- Training Garden fence + collision + gate arch ----------
  const garden = byId.training_garden;
  const cx = garden.x, cz = garden.z, hw = 10, hd = 9;
  const posts = [], straights = [], corners = [];
  const ring = [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]];
  const cornerKey = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
  const cornerUsed = new Set();
  const isGateBay = (x, z0, z1) => z0 === z1 && z0 < 0 && Math.abs(x - cx) < 1.7;
  const isGatePost = (x, z0, z1) => z0 === z1 && z0 < 0 && Math.abs(x - cx) < 1.9;
  const cornerYaw = { [cornerKey(cx - hw, cz - hd)]: 0, [cornerKey(cx + hw, cz - hd)]: Math.PI / 2, [cornerKey(cx + hw, cz + hd)]: Math.PI, [cornerKey(cx - hw, cz + hd)]: -Math.PI / 2 };
  for (const [x0, z0, x1, z1] of ring) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), n = Math.max(2, Math.round(len / 1.15));
    const bay = len / n;
    const yaw = Math.atan2(dx, dz);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = cx + x0 + dx * t, z = cz + z0 + dz * t;
      if (isGatePost(x, z0, z1)) continue;
      const y = heightAt(x, z);
      const isCorner = (i === 0 || i === n) && (Math.abs(Math.abs(x - cx) - hw) < 0.05 && Math.abs(Math.abs(z - cz) - hd) < 0.05);
      if (isCorner) {
        const k = cornerKey(x, z);
        if (cornerUsed.has(k)) continue;
        cornerUsed.add(k);
        corners.push({ x, y, z, yaw: cornerYaw[k] || 0 });
        solidCyl(world, x, z, y, 0.14, 1.3, 'fence', true);
      } else {
        posts.push({ x, y, z, yaw: 0 });
        solidCyl(world, x, z, y, 0.1, 1.18, 'fence', true);
      }
    }
    for (let i = 0; i < n; i++) {
      const tm = (i + 0.5) / n, x = cx + x0 + dx * tm, z = cz + z0 + dz * tm;
      if (isGateBay(x, z0, z1)) continue;
      const xS = cx + x0 + dx * (i / n), zS = cz + z0 + dz * (i / n);
      const xE = cx + x0 + dx * ((i + 1) / n), zE = cz + z0 + dz * ((i + 1) / n);
      const yS = heightAt(xS, zS), yE = heightAt(xE, zE);
      const dy = yE - yS;
      const y = (yS + yE) / 2;
      const sx = Math.hypot(bay, dy) / 1.15;
      const syaw = Math.atan2(dx, dz) - Math.PI / 2;
      straights.push({ x, y, z, yaw: syaw, rz: Math.atan2(dy, bay), sx, sy: 1, sz: 1 });
      solidBox(world, x, z, y, (1.15 * sx) * 0.5, 0.06, syaw, 0.95, 'fence');
    }
  }
  function flushIm(list, key, cast = true) {
    const im = instanced(part(key), list.length, { cast });
    if (!im) return null;
    list.forEach((it, i) => setItem(im, i, it));
    im.count = list.length; im.instanceMatrix.needsUpdate = true; root.add(im);
    return im;
  }
  flushIm(posts, 'fence/fence-post');
  flushIm(straights, 'fence/fence-straight');
  flushIm(corners, 'fence/fence-corner');
  // gate arch, walk-through, 3.4 m gap on -Z
  const gx = cx, gz = cz - hd, gy = heightAt(gx, gz);
  const archP = part('fence/fence-gate-arch');
  if (archP) {
    const arch = new THREE.Mesh(archP.geometry, archP.material);
    arch.position.set(gx, gy, gz);
    arch.castShadow = true;
    root.add(arch);
    addFacePlane(root, faces.training_garden, gx, gy + 2.0, gz, 0, 0.9, 0.45, 0.07);
    addFacePlane(root, faces.training_garden, gx, gy + 2.0, gz, Math.PI, 0.9, 0.45, 0.07);
    solidCyl(world, gx - 1.75, gz, gy, 0.15, 2.3, 'fence', true);
    solidCyl(world, gx + 1.75, gz, gy, 0.15, 2.3, 'fence', true);
  }

  // ---------- flower tufts (204) + wilted (20) ----------
  const tuftNames = ['flower-tuft-pink', 'flower-tuft-yellow', 'flower-tuft-white'];
  const tuftLists = { 'flower-tuft-pink': [], 'flower-tuft-yellow': [], 'flower-tuft-white': [] };
  for (const pl of places) {
    const n = pl.id === 'home_meadow' ? 48 : pl.id === 'training_garden' ? 16 : 28;
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * (pl.r * 0.92);
      const x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d, y = heightAt(x, z);
      const s = 0.85 + R() * 0.5, yaw = R() * 6.28;
      const kind = tuftNames[i % 3];
      jitterColor(tint.set(0xffffff), 0.08, R);
      tuftLists[kind].push({ x, y, z, yaw, sx: s, sy: s, sz: s, color: tint.clone() });
    }
  }
  // ow-p7 flora density: append (flora - 1) x more tufts per place with a separate RNG.
  const flora = floraMultiplier();
  const baseTufts = tuftNames.reduce((a, k) => a + tuftLists[k].length, 0);
  if (flora > 1) {
    const FR = rng(20261207);
    for (const pl of places) {
      const base = pl.id === 'home_meadow' ? 48 : pl.id === 'training_garden' ? 16 : 28;
      const extra = Math.round(base * flora) - base;
      for (let i = 0; i < extra; i++) {
        const a = FR() * 6.283, d = Math.sqrt(FR()) * (pl.r * 0.92);
        const x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d, y = heightAt(x, z);
        const s = 0.85 + FR() * 0.5, yaw = FR() * 6.28;
        const kind = tuftNames[i % 3];
        jitterColor(tint.set(0xffffff), 0.08, FR);
        tuftLists[kind].push({ x, y, z, yaw, sx: s, sy: s, sz: s, color: tint.clone() });
      }
    }
  }
  const floraStats = { flora, flowerTuftsBase: baseTufts, flowerTufts: tuftNames.reduce((a, k) => a + tuftLists[k].length, 0), grassBase: 0, grassExtra: 0 };
  for (const kind of tuftNames) {
    const list = tuftLists[kind];
    const hi = instanced(part('flowers/' + kind), list.length, { cast: false, colors: true });
    const lo = instanced(part('flowers/' + kind + '-lod1'), list.length, { cast: false, colors: true });
    if (hi) root.add(hi); if (lo) root.add(lo);
    lods.push({ items: list, hi, lo, cut: 15, alwaysLo: false });
  }

  const wlist = [];
  for (const w of wilts) {
    for (let i = 0; i < w.n; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * 3.2;
      const x = w.x + Math.cos(a) * d, z = w.z + Math.sin(a) * d, y = heightAt(x, z);
      wlist.push({ x, y, z, yaw: R() * 6.28, sx: 0.8 + R() * 0.4, sy: 1, sz: 1, color: new THREE.Color(hexComfort(LOOK.wilted)), wid: w.id });
    }
  }
  wiltList = wlist;
  const wiltHi = instanced(part('flowers/flower-tuft-white'), wlist.length, { cast: false, colors: true });
  const wiltLo = instanced(part('flowers/flower-tuft-white-lod1'), wlist.length, { cast: false, colors: true });
  if (wiltHi) { wiltHi.userData.wilts = wlist; root.add(wiltHi); }
  if (wiltLo) { wiltLo.userData.wilts = wlist; root.add(wiltLo); }
  lods.push({ items: wlist, hi: wiltHi, lo: wiltLo, cut: 15, alwaysLo: false });
  wiltIm = wiltHi || wiltLo;

  // ---------- ow-p7 extra grass tufts (Open Meadow only; shares world.grass geometry + material) ----------
  {
    const grass = world && world.grass;
    const baseN = grass && grass.isInstancedMesh ? grass.count : 0;
    floraStats.grassBase = baseN;
    const extra = Math.round(baseN * flora) - baseN;
    if (grass && extra > 0) {
      const GR = rng(20261208);
      const im = new THREE.InstancedMesh(grass.geometry, grass.material, extra);
      im.name = 'ow-flora-grass';
      im.frustumCulled = false;
      im.castShadow = false; im.receiveShadow = grass.receiveShadow;
      const cc = new THREE.Color();
      let n = 0;
      for (let tries = 0; n < extra && tries < extra * 4; tries++) {
        const a = GR() * 6.283, d = Math.sqrt(GR()) * (WORLD_R + 5), x = Math.cos(a) * d, z = Math.sin(a) * d;
        const dp = Math.hypot(x - POND.x, z - POND.z); if (dp < POND.r * 1.4) continue;
        grassZoneTint(x, z, cc);
        if (cc.r > 0.7 && GR() < 0.85) continue; // sparse in desert (same as world.js)
        dummy.position.set(x, heightAt(x, z) - 0.05, z); dummy.rotation.set(0, GR() * 6.28, 0); dummy.scale.set(0.9 + GR() * 0.6, 0.55 + GR() * 0.8, 0.9 + GR() * 0.6); dummy.updateMatrix();
        im.setMatrixAt(n, dummy.matrix); cc.multiplyScalar(0.95 + GR() * 0.25).addScalar(0.05); im.setColorAt(n, cc); n++;
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      root.add(im);
      floraStats.grassExtra = n;
    }
  }

  // ---------- hero clusters (2 of each), merged to one mesh per landmark ----------
  for (const [pid, names] of Object.entries(HEROES)) {
    const pl = byId[pid]; if (!pl) continue;
    const geoms = [];
    let heroMat = null;
    for (const name of names) {
      const src = part('flowers/' + name);
      if (!src) continue;
      if (!heroMat) heroMat = src.material;
      for (let k = 0; k < 2; k++) {
        const a = (names.indexOf(name) * 2 + k) * 1.3 + 0.4, d = pl.r * 0.38;
        const x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d, y = heightAt(x, z);
        const g = src.geometry.clone();
        dummy.position.set(x, y, z);
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(0, a + Math.PI, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        g.applyMatrix4(dummy.matrix);
        geoms.push(g);
      }
    }
    if (!geoms.length || !heroMat) continue;
    let merged = geoms[0];
    if (geoms.length > 1) {
      const pos = [], nrm = [], uv = [], idx = [];
      let base = 0;
      for (const g of geoms) {
        const pa = g.getAttribute('position'), na = g.getAttribute('normal'), ua = g.getAttribute('uv');
        for (let i = 0; i < pa.count; i++) {
          pos.push(pa.getX(i), pa.getY(i), pa.getZ(i));
          if (na) nrm.push(na.getX(i), na.getY(i), na.getZ(i));
          if (ua) uv.push(ua.getX(i), ua.getY(i));
        }
        const index = g.index;
        if (index) {
          for (let i = 0; i < index.count; i++) idx.push(index.getX(i) + base);
        } else {
          for (let i = 0; i < pa.count; i++) idx.push(base + i);
        }
        base += pa.count;
        g.dispose();
      }
      merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      if (nrm.length) merged.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      else merged.computeVertexNormals();
      if (uv.length) merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      merged.setIndex(idx);
    }
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, heroMat);
    mesh.castShadow = true;
    root.add(mesh);
  }

  // ---------- favorite plaques ----------
  const favs = [];
  for (const fp of (favoritePlaces || [])) {
    const at = byId[fp.sitsAt] || byId.home_meadow;
    const x = at.x + 5.5, z = at.z + 4.2, y = heightAt(x, z);
    const yaw = Math.atan2(at.x - x, at.z - z);
    favs.push({ x, y, z, yaw });
    addFacePlane(root, faces.favorite_place, x, y + 0.9, z, yaw, 0.68, 0.34, 0.12);
    solidCyl(world, x, z, y, 0.1, 1.2, 'decor', false);
  }
  // friends plaque at home
  {
    const x = 6, z = 6, y = heightAt(x, z), yaw = Math.atan2(-6, -6);
    favs.push({ x, y, z, yaw });
    addFacePlane(root, faces.favorite_place, x, y + 0.9, z, yaw, 0.68, 0.34, 0.12);
    solidCyl(world, x, z, y, 0.1, 1.2, 'decor', false);
  }
  const favIm = instanced(part('signs/sign-plaque'), favs.length, { cast: true });
  if (favIm) {
    favs.forEach((it, i) => setItem(favIm, i, it));
    favIm.count = favs.length; favIm.instanceMatrix.needsUpdate = true; root.add(favIm);
  }

  // ---------- creek ----------
  const creek = makeCreek(heightAt, CREEK_PTS);
  root.add(creek.group);
  foamMat = creek.foamMat;

  // ---------- discovered markers (hidden until visit) ----------
  const markPart = part('cues/cue-discovered-marker');
  function plantMarker(place) {
    if (!markPart || markers.has(place.id)) return;
    const x = place.x + 1.4, z = place.z + 1.1, y = heightAt(x, z);
    const mat = markPart.material.clone();
    mat.transparent = true; mat.opacity = 0; mat.depthWrite = false;
    const mesh = new THREE.Mesh(markPart.geometry, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = Math.atan2(-1.4, -1.1);
    mesh.castShadow = false;
    root.add(mesh);
    markers.set(place.id, mesh);
    fades.push({ mat, t: 0, dur: 1.5 });
  }

  function startRing(r) {
    if (r.on) return;
    r.on = true; r.mesh.visible = true;
    fades.push({ mat: r.mat, t: 0, dur: 1.5 });
  }

  function visitPlace(place) { plantMarker(place); }

  function healColors(wiltedId) {
    const c = new THREE.Color();
    wlist.forEach((it, i) => {
      if (it.wid !== wiltedId) return;
      const h = LOOK.bloomH[0] + (i % 5) * (LOOK.bloomH[1] - LOOK.bloomH[0]) / 5;
      c.setHSL(h, LOOK.bloomS, LOOK.bloomL);
      it.color = c.clone();
    });
    // refresh both LOD IMs next lod apply
  }

  function update(dt, cam, player) {
    const isLow = low();
    lodAcc += dt;
    if (lodAcc > 0.4 || dt === 0) {
      lodAcc = 0;
      for (const pair of lods) applyLod(pair, cam, isLow || pair.alwaysLo);
    }
    if (foamMat && foamMat.map) {
      foamMat.map.offset.y += (0.03 * dt) / 8; // 0.03 m/s; uv v is metres / 8
    }
    if (player) {
      for (const r of ringMeshes) {
        if (!r.on && Math.hypot(player.x - r.x, player.z - r.z) < 10) startRing(r);
      }
    }
    for (let i = fades.length - 1; i >= 0; i--) {
      const f = fades[i];
      f.t += dt;
      const k = Math.min(1, f.t / Math.max(1.5, f.dur));
      f.mat.opacity = k;
      f.mat.transparent = k < 1;
      if (k >= 1) { f.mat.opacity = 1; fades.splice(i, 1); }
    }
  }

  // first lod fill (Low uses lod1)
  applyLod({ items: [], hi: null, lo: null, cut: 15 }, null, low());
  for (const pair of lods) applyLod(pair, null, low());

  return { rest, wiltIm, wiltList, pathPolys, garden: { x: cx, z: cz, hw, hd }, update, visitPlace, healColors, plantMarker, floraStats };
}
