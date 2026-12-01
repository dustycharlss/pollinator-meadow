/** Squid preview-3 look values for the Open Meadow ground, path ribbons and creek.
 *  Recolor world.ground only while Open Meadow is active; restore on leave so Trials stay unchanged.
 */
import * as THREE from 'three';
import { hexComfort, COMFORT_MAX_RGB } from './openworld-comfort.js';

export const LOOK = {
  grassSun: '#9fd49a',
  grassPatch: '#b8e2a4',
  grassDry: '#cfe6b0',
  grassShade: '#6f9c86',
  mown: '#aedca0',
  lawnStripe: '#b2dea4',
  valley: '#a8d898',
  sunny: '#bcdc9e',
  moon: '#a4ccb8',
  earth: '#e6c89c',
  pathEdge: '#d8b48c',
  creekDeep: '#8fc8e8',
  creekShallow: '#b8ecf4',
  foam: '#f6eee0',
  bank: '#f6dcc2',
  mud: '#e8b8a0',
  wilted: '#c8b49a',
  bloomH: [0.08, 0.20],
  bloomS: 0.45,
  bloomL: 0.62,
};

function C(hex) { return new THREE.Color(hexComfort(hex)); }

const cap = COMFORT_MAX_RGB;
function clampCol(c) {
  c.r = Math.min(c.r, cap); c.g = Math.min(c.g, cap); c.b = Math.min(c.b, cap);
  return c;
}

/** Min distance from (x,z) to a polyline of [x,z] points. */
export function distToPoly(x, z, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
    let t = ((x - ax) * dx + (z - az) * dz) / len2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}

/** Option A / v2: albedo carries the colour. Vertex colours are multipliers
 *  (white, except shade: High/Med 0.504/0.535/0.652, Low 0.511/0.510/0.719). An `owValley` attribute blends the valley map in.
 */
export function paintMeadowGround(ground, { pathPolys = [], garden, places = {}, heightAt, getTier } = {}) {
  if (!ground || !ground.geometry) return;
  const geo = ground.geometry;
  const pa = geo.attributes.position, ca = geo.attributes.color, na = geo.attributes.normal;
  if (!pa || !ca) return;
  if (!ground.userData.owColorSave) ground.userData.owColorSave = new Float32Array(ca.array);
  ground.userData.terrain = true;
  const nrm = new THREE.Vector3();
  const sunDir = new THREE.Vector3(0.45, 0.82, 0.35).normalize();
  const valley = new Float32Array(pa.count);
  const low = !!(getTier && getTier() === 'low');
  // High/Med (0.504, 0.535, 0.652) unchanged. Low (0.511, 0.510, 0.719) retuned for colour (1.868, 2.300, 2.126); target ~#819d7d.
  const sR = low ? 0.511 : 0.504, sG = low ? 0.510 : 0.535, sB = low ? 0.719 : 0.652;
  const SP = 4.62; // fixed hollow sample spacing (Low's 33x33 mesh is ~11.56 m)
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i);
    let r = 1, g = 1, b = 1;
    let shadeK = 0;
    if (na) {
      nrm.fromBufferAttribute(na, i);
      const nd = nrm.dot(sunDir);
      // Flat-up nd is ~0.82. The old 0.35 cutoff never fired on this gentle meadow.
      if (nd < 0.70) shadeK = Math.max(shadeK, Math.min(1, (0.70 - nd) / 0.45));
    }
    if (typeof heightAt === 'function') {
      const h0 = heightAt(x, z);
      const nAvg = (heightAt(x + SP, z) + heightAt(x - SP, z) + heightAt(x, z + SP) + heightAt(x, z - SP)) / 4;
      const dip = nAvg - h0;
      if (dip > 0.10) shadeK = Math.max(shadeK, Math.min(1, (dip - 0.10) / 0.35));
    }
    if (shadeK > 0) {
      r = 1 + (sR - 1) * shadeK;
      g = 1 + (sG - 1) * shadeK;
      b = 1 + (sB - 1) * shadeK;
    }
    const hy = Math.hypot(x, z);
    valley[i] = hy <= 22 ? 0 : Math.min(1, (hy - 22) / 12);
    ca.setXYZ(i, r, g, b);
  }
  ca.needsUpdate = true;
  geo.setAttribute('owValley', new THREE.BufferAttribute(valley, 1));
}

export function restoreGround(ground) {
  const ud = ground && ground.userData;
  const save = ud && ud.owColorSave;
  if (save && ground.geometry && ground.geometry.attributes.color) {
    ground.geometry.attributes.color.array.set(save);
    ground.geometry.attributes.color.needsUpdate = true;
  }
  restoreMeadowAlbedo(ground);
  if (ud) ud.terrain = false;
}

const BASE = import.meta.env.BASE_URL || './';
function assetURL(rel) {
  const base = (typeof document !== 'undefined' && document.baseURI) ? document.baseURI : BASE;
  try { return new URL(rel, base).href; } catch (e) { return rel; }
}

const texCache = new Map();
function loadAlbedo(name) {
  if (texCache.has(name)) return texCache.get(name);
  const p = new THREE.TextureLoader().loadAsync(assetURL((BASE || './') + 'textures/openworld/' + name)).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }).catch((e) => { console.warn('meadow albedo failed', name, e); texCache.delete(name); return null; });
  texCache.set(name, p);
  return p;
}

/** Swap the campaign grass map for Squid's home+valley albedo while Open Meadow is active. */
export async function applyMeadowAlbedo(ground, { getTier, renderer } = {}) {
  if (!ground || !ground.material) return;
  const low = getTier && getTier() === 'low';
  const wide = (typeof innerWidth !== 'undefined' ? innerWidth : 400) >= 700;
  const hiRes = !low && (wide || ((typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1) >= 2));
  const size = hiRes ? '1024' : '512';
  const [home, valley] = await Promise.all([
    loadAlbedo('meadow_albedo_home_' + size + '.png'),
    loadAlbedo('meadow_albedo_valley_' + size + '.png'),
  ]);
  if (!home) return;
  const mat = ground.material;
  if (!ground.userData.owMatSave) {
    ground.userData.owMatSave = {
      map: mat.map,
      repeat: mat.map ? mat.map.repeat.clone() : null,
      onBeforeCompile: mat.onBeforeCompile,
      customProgramCacheKey: mat.customProgramCacheKey,
      color: mat.color.clone(),
    };
  }
  // Existing ground UVs are world xz / 12. 1 albedo tile = 4 m → repeat 3.
  home.repeat.set(3, 3);
  if (valley) valley.repeat.set(3, 3);
  if (renderer && renderer.capabilities) {
    const a = Math.min(4, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);
    home.anisotropy = a;
    if (valley) valley.anisotropy = a;
  }
  mat.map = home;
  // v2 approach: exempt from presetB pastelize, same v1 albedo PNGs, no emissive.
  // Squid's lab triple (1.686, 2.285, 1.964) overshoots on this High pipeline
  // (grade + 1024 map + slightly hotter sun/hemi) and undershoots on Low even
  // with the Open Meadow bake tint #e8f8e0 / haze 0.06. Per-tier colours were
  // solved on the Squid ground mask at 390x844 dpr 2 so lit lands on #9fd49a.
  ground.userData.terrain = true;
  // After the 4.62 m g fix, Low no longer needs the brighter compensatory colour.
  if (low) mat.color.setRGB(1.868, 2.300, 2.126);
  else mat.color.setRGB(2.153, 1.983, 2.089);
  const prev = ground.userData.owMatSave.onBeforeCompile;
  mat.onBeforeCompile = (shader, ...rest) => {
    if (prev) prev(shader, ...rest);
    shader.fragmentShader = shader.fragmentShader.replace(
      /\{ vec3 c = diffuseColor\.rgb;[\s\S]*?diffuseColor\.rgb = clamp\(c, 0\.0, 1\.0\); \}/,
      ''
    );
    shader.uniforms.uValleyMap = { value: valley || home };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', 'attribute float owValley;\nvarying float vOwValley;\n#include <common>')
      .replace('#include <fog_vertex>', 'vOwValley = owValley;\n#include <fog_vertex>');
    shader.fragmentShader = 'uniform sampler2D uValleyMap;\nvarying float vOwValley;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec4 sampledDiffuseColor = texture2D( map, vMapUv );',
      'vec4 sampledDiffuseColor = mix(texture2D( map, vMapUv ), texture2D( uValleyMap, vMapUv ), clamp(vOwValley, 0.0, 1.0));'
    );
  };
  mat.customProgramCacheKey = () => 'ow-meadow-albedo-v2';
  mat.needsUpdate = true;
}

export function restoreMeadowAlbedo(ground) {
  const save = ground && ground.userData && ground.userData.owMatSave;
  if (!save || !ground.material) return;
  const mat = ground.material;
  mat.map = save.map;
  if (save.map && save.repeat) save.map.repeat.copy(save.repeat);
  if (save.color) mat.color.copy(save.color);
  else mat.color.set(0xffffff);
  mat.onBeforeCompile = save.onBeforeCompile;
  mat.customProgramCacheKey = save.customProgramCacheKey;
  mat.needsUpdate = true;
  ground.userData.owMatSave = null;
}

/** 1.6 m trodden-earth ribbon with a 0.3 m edge, 20 segments, +0.03 m, polygonOffset. */
export function makePathRibbon(pts, heightAt) {
  if (!pts || pts.length < 2) return null;
  const SEGS = 20;
  const half = 0.8, edge = 0.3;
  // resample polyline to SEGS
  let total = 0;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(total);
  }
  const samples = [];
  for (let i = 0; i <= SEGS; i++) {
    const target = (i / SEGS) * total;
    let k = 1;
    while (k < lens.length && lens[k] < target) k++;
    const a = pts[k - 1], b = pts[Math.min(pts.length - 1, k)];
    const span = (lens[k] - lens[k - 1]) || 1;
    const u = (target - lens[k - 1]) / span;
    samples.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  const pos = [], col = [], idx = [];
  const ce = C(LOOK.earth), ed = C(LOOK.pathEdge);
  const rings = 3; // centre, mid (start of edge), outer
  for (let i = 0; i < samples.length; i++) {
    const [x, z] = samples[i];
    const [x2, z2] = samples[Math.min(samples.length - 1, i + 1)];
    const [x1, z1] = samples[Math.max(0, i - 1)];
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    const px = -dz / len, pz = dx / len;
    const y = heightAt(x, z) + 0.03;
    const ws = [0, half - edge, half];
    for (const side of [-1, 1]) {
      for (let r = 0; r < rings; r++) {
        const w = ws[r];
        pos.push(x + px * side * w, y, z + pz * side * w);
        const c = r === 0 ? ce : (r === 1 ? ce : ed);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  // 6 verts per sample: -outer -mid -ctr +ctr +mid +outer  but we did side then r
  // layout: for side -1 r0,r1,r2 then side +1 r0,r1,r2  => [-c,-m,-o, +c,+m,+o]
  const V = 6;
  for (let i = 0; i < samples.length - 1; i++) {
    const a = i * V;
    // left half (centre to outer, side -1): verts 0,1,2
    // right half: 3,4,5
    const pairs = [[0, 1], [1, 2], [3, 4], [4, 5]];
    for (const [p, q] of pairs) {
      idx.push(a + p, a + q, a + V + p, a + q, a + V + q, a + V + p);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  return mesh;
}

/** Creek ribbon: 3.6 m wide, deep→shallow gradient, foam strip, banks. Returns a group + foam mat for a 0.03 m/s UV scroll. */
export function makeCreek(heightAt, pts) {
  const group = new THREE.Group();
  group.name = 'ow-creek';
  const SEGS = 28, half = 1.8;
  const samples = [];
  for (let i = 0; i <= SEGS; i++) {
    const t = i / SEGS, f = t * (pts.length - 1), i0 = Math.min(pts.length - 2, Math.floor(f)), u = f - i0;
    samples.push([pts[i0][0] + (pts[i0 + 1][0] - pts[i0][0]) * u, pts[i0][1] + (pts[i0 + 1][1] - pts[i0][1]) * u]);
  }
  // water with 3-across verts
  const pos = [], col = [], uv = [], idx = [];
  const deep = C(LOOK.creekDeep), sh = C(LOOK.creekShallow);
  let dist = 0;
  for (let i = 0; i < samples.length; i++) {
    const [x, z] = samples[i];
    const [x2, z2] = samples[Math.min(samples.length - 1, i + 1)];
    const [x1, z1] = samples[Math.max(0, i - 1)];
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    if (i) dist += Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1]);
    const px = -dz / len, pz = dx / len;
    const y = heightAt(x, z) - 0.12;
    const ws = [-half, 0, half];
    const cs = [sh, deep, sh];
    for (let k = 0; k < 3; k++) {
      pos.push(x + px * ws[k], y, z + pz * ws[k]);
      col.push(cs[k].r, cs[k].g, cs[k].b);
      uv.push(k / 2, dist / 8);
    }
  }
  for (let i = 0; i < samples.length - 1; i++) {
    const a = i * 3;
    idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const water = new THREE.Mesh(g, new THREE.MeshLambertMaterial({
    vertexColors: true, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false,
  }));
  water.castShadow = false; water.userData.noCast = true;
  group.add(water);

  // foam 0.25 m along each bank
  const fpos = [], fuv = [], fidx = [];
  dist = 0;
  const fw = 0.25;
  let fv = 0;
  for (let i = 0; i < samples.length; i++) {
    const [x, z] = samples[i];
    const [x2, z2] = samples[Math.min(samples.length - 1, i + 1)];
    const [x1, z1] = samples[Math.max(0, i - 1)];
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    if (i) dist += len;
    const px = -dz / len, pz = dx / len;
    const y = heightAt(x, z) - 0.10;
    for (const sign of [-1, 1]) {
      const mid = sign * (half - fw * 0.5);
      fpos.push(x + px * (mid - sign * fw * 0.5), y, z + pz * (mid - sign * fw * 0.5));
      fpos.push(x + px * (mid + sign * fw * 0.5), y, z + pz * (mid + sign * fw * 0.5));
      fuv.push(0, dist, 1, dist);
    }
  }
  // 4 verts per sample: L-in L-out R-in R-out
  for (let i = 0; i < samples.length - 1; i++) {
    const a = i * 4, b = (i + 1) * 4;
    fidx.push(a, a + 1, b, a + 1, b + 1, b, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  fg.setIndex(fidx); fg.computeVertexNormals();
  const foamC = document.createElement('canvas'); foamC.width = 32; foamC.height = 32;
  { const g = foamC.getContext('2d'); g.clearRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(246,238,224,0.0)'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(246,238,224,0.85)';
    for (let i = 0; i < 6; i++) { const y = 4 + i * 5; g.fillRect(0, y, 32, 1); }
  }
  const foamTex = new THREE.CanvasTexture(foamC);
  foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping; foamTex.colorSpace = THREE.SRGBColorSpace;
  const foamMat = new THREE.MeshBasicMaterial({
    map: foamTex, color: hexComfort(LOOK.foam), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide,
  });
  const foam = new THREE.Mesh(fg, foamMat);
  foam.castShadow = false; foam.userData.noCast = true;
  group.add(foam);

  // banks + mud, slightly wider
  const bpos = [], bcol = [], bidx = [];
  const bank = C(LOOK.bank), mud = C(LOOK.mud);
  for (let i = 0; i < samples.length; i++) {
    const [x, z] = samples[i];
    const [x2, z2] = samples[Math.min(samples.length - 1, i + 1)];
    const [x1, z1] = samples[Math.max(0, i - 1)];
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    const px = -dz / len, pz = dx / len;
    const y = heightAt(x, z) - 0.02;
    for (const sign of [-1, 1]) {
      bpos.push(x + px * sign * half, y, z + pz * sign * half);
      bcol.push(mud.r, mud.g, mud.b);
      bpos.push(x + px * sign * (half + 0.55), y + 0.04, z + pz * sign * (half + 0.55));
      bcol.push(bank.r, bank.g, bank.b);
    }
  }
  for (let i = 0; i < samples.length - 1; i++) {
    const a = i * 4, b = (i + 1) * 4;
    bidx.push(a, a + 1, b, a + 1, b + 1, b, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
  bg.setAttribute('color', new THREE.Float32BufferAttribute(bcol, 3));
  bg.setIndex(bidx); bg.computeVertexNormals();
  const banks = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  banks.castShadow = false; banks.userData.noCast = true;
  group.add(banks);

  return { group, foamMat, samples };
}

