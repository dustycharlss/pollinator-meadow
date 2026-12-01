/** Phase 1 Open Meadow: Home Meadow + Valley landmarks, no puzzle walls.
 *  Scenery is procedural (no new model files, no existing model swaps).
 */
import * as THREE from 'three';
import { EMOTES, EMOTE_COOLDOWN, EMOTE_SHOW, emoteOf } from './net/emotes.js';
import { FAVORITE_ANIMALS, FAVORITE_PLACES } from './openworld-favorites.js';
import { PHRASES, phraseOf } from './openworld-phrases.js';
import { COMFORT_MAX_RGB, COMFORT_HEX, hexComfort, comfortCamFlags } from './openworld-comfort.js';

/** Named places in the first slice. Coordinates are on the existing meadow heightfield. */
export const PLACES = [
  { id: 'home_meadow', name: 'Home Meadow', emoji: '🏡', x: 0, z: 0, r: 26, color: '#8fce6a', blurb: 'Your starting meadow. Rest, swap friends, and wander.' },
  { id: 'training_garden', name: 'Training Garden', emoji: '🌱', x: 24, z: 20, r: 11, color: '#7ec8a0', blurb: 'A quiet fenced corner to practice flying, climbing and shoving. No puzzles.' },
  { id: 'sunny_hollow', name: 'Sunny Hollow', emoji: '☀️', x: 10, z: -46, r: 16, color: '#e2c56a', blurb: 'A warm dip of wildflowers on the way into the Valley.' },
  { id: 'creek_bend', name: 'Creek Bend', emoji: '🌊', x: -34, z: -58, r: 15, color: '#6eb3c8', blurb: 'The creek turns here. Follow the water toward the picnic lawn.' },
  { id: 'picnic_lawn', name: 'Picnic Lawn', emoji: '🧺', x: -62, z: -18, r: 16, color: '#9dcc6e', blurb: 'A soft lawn for a rest in the shade.' },
  { id: 'moon_meadow', name: 'Moon Meadow', emoji: '🌙', x: -78, z: 58, r: 18, color: '#7aa3c8', blurb: 'Cooler grass near the pond garden.' },
  { id: 'festival_glade', name: 'Festival Glade', emoji: '🎉', x: 52, z: 32, r: 17, color: '#d4a0c0', blurb: 'A cheerful clearing at the edge of the Valley.' },
];

const PATHS = [
  ['home_meadow', 'training_garden'],
  ['home_meadow', 'sunny_hollow'],
  ['sunny_hollow', 'creek_bend'],
  ['creek_bend', 'picnic_lawn'],
  ['picnic_lawn', 'moon_meadow'],
  ['home_meadow', 'festival_glade'],
];

const WILTS = [
  { id: 'wilt_hollow', x: 18, z: -38, n: 7 },
  { id: 'wilt_picnic', x: -50, z: -8, n: 6 },
  { id: 'wilt_glade', x: 42, z: 22, n: 7 },
];

const byId = Object.fromEntries(PLACES.map(p => [p.id, p]));

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeFlowerGeo() {
  const g = new THREE.BufferGeometry();
  const pos = [], col = [], idx = [];
  // stem
  pos.push(0, 0, 0,  0.04, 0, 0,  0, 0.85, 0); col.push(0.32, 0.55, 0.28,  0.32, 0.55, 0.28,  0.38, 0.62, 0.3); idx.push(0, 1, 2);
  // petals as a small disc (triangle fan)
  const v0 = pos.length / 3;
  pos.push(0, 0.92, 0); col.push(0.95, 0.88, 0.45);
  const N = 6;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    pos.push(Math.cos(a) * 0.22, 0.9, Math.sin(a) * 0.22);
    col.push(0.92, 0.55, 0.62);
  }
  for (let i = 0; i < N; i++) idx.push(v0, v0 + 1 + i, v0 + 1 + ((i + 1) % N));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function labelTexture(emoji, title, sub, maxW = 512) {
  const c = document.createElement('canvas'); c.width = maxW; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = hexComfort('#f3efd8'); g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = hexComfort('#6a8a58'); g.lineWidth = 10; g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = hexComfort('#3a4a32');
  g.font = '64px ui-rounded, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(emoji, c.width / 2, 90);
  g.font = 'bold 42px ui-rounded, system-ui, sans-serif';
  g.fillText(title, c.width / 2, 150);
  if (sub) { g.font = '28px ui-rounded, system-ui, sans-serif'; g.fillStyle = hexComfort('#5a6a52'); g.fillText(sub, c.width / 2, 200); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}


export function placesJournalList() {
  return PLACES.map(p => ({
    id: 'p:' + p.id,
    name: p.name,
    icon: p.emoji,
    fact: p.blurb,
    hint: 'Wander the meadow until you find ' + p.name + '.',
    team: [],
  }));
}

export function createOpenWorld(ctx) {
  const { scene, heightAt } = ctx;
  const root = new THREE.Group(); root.name = 'openworld'; root.visible = false; scene.add(root);
  const state = {
    active: false,
    built: false,
    visited: new Set(),
    wilted: new Set(),
    lastPlace: null,
    talkT: 0,
    bubbleT: 0,
    bubble: null,
  };
  const rest = []; // {x,z,id}
  let flowerIm = null, wiltIm = null, wiltMats = [];
  let lastHint = 0;
  const hidden = [];
  const postList = [];
  const dummy = new THREE.Object3D();

  function flushPosts() {
    if (!postList.length) return;
    const im = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 2.2, 0.18),
      new THREE.MeshLambertMaterial({ color: hexComfort('#8a6a3a') }),
      postList.length
    );
    postList.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true; im.castShadow = false; root.add(im);
    postList.length = 0;
  }

  function addSign(place, x, z, sub) {
    const y = heightAt(x, z);
    postList.push({ x, y: y + 1.1, z });
    // Unique board texture, but share one back material across signs via instancing later; board stays a single mesh (few signs).
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.3),
      new THREE.MeshBasicMaterial({ map: labelTexture(place.emoji, place.name, sub || 'Valley trail'), toneMapped: true })
    );
    board.position.set(x, y + 2.35, z); board.userData.billboard = true; root.add(board);
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.3),
      new THREE.MeshLambertMaterial({ color: hexComfort('#d8c898') })
    );
    back.position.set(x, y + 2.35, z); back.rotation.y = Math.PI; root.add(back);
  }

  const restStumps = [], restDiscs = [];
  function addRest(place) {
    const x = place.x + 3.2, z = place.z - 2.4, y = heightAt(x, z);
    restStumps.push({ x, y: y + 0.28, z });
    restDiscs.push({ x, y: y + 0.04, z });
    rest.push({ x, z, y, id: place.id, name: place.name });
    ctx.world?.solids?.push({ type: 'cyl', x, z, r: 0.7, y0: y - 1, top: y + 0.55, kind: 'decor' });
  }
  function flushRests() {
    if (restStumps.length) {
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 0.85, 0.55, 10), new THREE.MeshLambertMaterial({ color: hexComfort('#8b6238') }), restStumps.length);
      restStumps.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true; root.add(im);
    }
    if (restDiscs.length) {
      const g = new THREE.CircleGeometry(1.8, 16); g.rotateX(-Math.PI / 2);
      const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: hexComfort('#f0d878'), transparent: true, opacity: 0.35, depthWrite: false }), restDiscs.length);
      restDiscs.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true; root.add(im);
    }
  }

  function addFence(cx, cz, hw, hd) {
    const posts = [], rails = [];
    const ring = [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]];
    for (const [x0, z0, x1, z1] of ring) {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), n = Math.max(2, Math.round(len / 1.15));
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = cx + x0 + dx * t, z = cz + z0 + dz * t;
        if (z0 === z1 && z0 < 0 && Math.abs(x - cx) < 1.7) continue;
        const y = heightAt(x, z);
        posts.push({ x, y: y + 0.55, z });
        if (i < n) {
          const x2 = cx + x0 + dx * (i + 0.5) / n, z2 = cz + z0 + dz * (i + 0.5) / n;
          if (z0 === z1 && z0 < 0 && Math.abs(x2 - cx) < 1.7) continue;
          const y2 = heightAt(x2, z2);
          rails.push({ x: x2, y: y2 + 0.72, z: z2, sx: len / n, yaw: Math.atan2(dx, dz) });
        }
      }
    }
    if (posts.length) {
      const mat = new THREE.MeshLambertMaterial({ color: hexComfort('#c8b07a') });
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), mat, posts.length);
      posts.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true; root.add(im);
      if (rails.length) {
        const imr = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.08), mat, rails.length);
        rails.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, it.yaw, 0); dummy.scale.set(it.sx, 1, 1); dummy.updateMatrix(); imr.setMatrixAt(i, dummy.matrix); });
        imr.instanceMatrix.needsUpdate = true; root.add(imr);
      }
    }
  }

  const pathStones = [];
  function addPath(a, b) {
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = a.x + (b.x - a.x) * t + Math.sin(i * 1.7) * 0.35;
      const z = a.z + (b.z - a.z) * t + Math.cos(i * 1.3) * 0.35;
      pathStones.push({ x, y: heightAt(x, z) + 0.025, z, s: 0.7 + (i % 3) * 0.12, yaw: i * 0.4 });
    }
  }
  function flushPaths() {
    if (!pathStones.length) return;
    const stone = new THREE.CircleGeometry(0.55, 8);
    stone.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(stone, new THREE.MeshLambertMaterial({ color: hexComfort('#d2c49a') }), pathStones.length);
    pathStones.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, it.yaw, 0); dummy.scale.setScalar(it.s); dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true; im.castShadow = false; root.add(im);
  }

  function scatterFlowers() {
    const R = rng(20261201);
    const geo = makeFlowerGeo();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const list = [];
    for (const pl of PLACES) {
      const n = pl.id === 'home_meadow' ? 48 : pl.id === 'training_garden' ? 16 : 28;
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283, d = Math.sqrt(R()) * (pl.r * 0.92);
        const x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d;
        list.push({ x, z, s: 0.85 + R() * 0.5, yaw: R() * 6.28, hue: R() });
      }
    }
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const dummy = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((it, i) => {
      dummy.position.set(it.x, heightAt(it.x, it.z), it.z);
      dummy.rotation.set(0, it.yaw, 0);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      // keep petals under the 246 cap (no near-white)
      c.setHSL(it.hue * 0.15 + 0.02, 0.45, 0.52);
      im.setColorAt(i, c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = true; root.add(im); flowerIm = im;

    const trunks = [], leaves = [];
    for (const pl of PLACES) {
      const n = pl.id === 'training_garden' ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + R() * 0.4, d = pl.r * (0.7 + R() * 0.25);
        const x = pl.x + Math.cos(a) * d, z = pl.z + Math.sin(a) * d;
        const y = heightAt(x, z), s = 0.85 + R() * 0.4;
        trunks.push({ x, y: y + 1.2 * s, z, s });
        leaves.push({ x, y: y + 2.5 * s, z, s });
        ctx.world?.colliders?.push({ x, z, r: 0.35 * s, top: 1.2 * s });
        ctx.world?.solids?.push({ type: 'cyl', x, z, r: 0.35 * s, y0: y - 1, top: y + 1.2 * s, wall: true, kind: 'tree' });
      }
    }
    if (trunks.length) {
      const trunkM = new THREE.MeshLambertMaterial({ color: hexComfort('#6a4a2c') });
      const leafM = new THREE.MeshLambertMaterial({ color: hexComfort('#4f8a48') });
      const imT = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 6), trunkM, trunks.length);
      const imL = new THREE.InstancedMesh(new THREE.SphereGeometry(1.35, 8, 6), leafM, leaves.length);
      trunks.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(it.s); dummy.updateMatrix(); imT.setMatrixAt(i, dummy.matrix); });
      leaves.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(it.s); dummy.updateMatrix(); imL.setMatrixAt(i, dummy.matrix); });
      imT.instanceMatrix.needsUpdate = true; imL.instanceMatrix.needsUpdate = true; root.add(imT, imL);
    }

    // wilted (optional discoveries)
    const wlist = [];
    for (const w of WILTS) {
      for (let i = 0; i < w.n; i++) {
        const a = R() * 6.283, d = Math.sqrt(R()) * 3.2;
        wlist.push({ x: w.x + Math.cos(a) * d, z: w.z + Math.sin(a) * d, s: 0.8 + R() * 0.4, yaw: R() * 6.28, wid: w.id });
      }
    }
    const wmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: hexComfort('#9a9488') });
    const wim = new THREE.InstancedMesh(geo, wmat, wlist.length);
    wlist.forEach((it, i) => {
      dummy.position.set(it.x, heightAt(it.x, it.z), it.z);
      dummy.rotation.set(0, it.yaw, 0);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      wim.setMatrixAt(i, dummy.matrix);
      c.setRGB(0.55, 0.52, 0.46);
      wim.setColorAt(i, c);
    });
    wim.instanceMatrix.needsUpdate = true; if (wim.instanceColor) wim.instanceColor.needsUpdate = true;
    wim.userData.wilts = wlist; root.add(wim); wiltIm = wim;
  }

  function addCreek() {
    // a shallow ribbon from sunny hollow past creek bend toward picnic
    const pts = [
      [8, -40], [-10, -52], [-34, -58], [-48, -40], [-58, -22],
    ];
    const segs = 28;
    const pos = [], idx = [];
    const samples = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, f = t * (pts.length - 1), i0 = Math.min(pts.length - 2, Math.floor(f)), u = f - i0;
      const x = pts[i0][0] + (pts[i0 + 1][0] - pts[i0][0]) * u;
      const z = pts[i0][1] + (pts[i0 + 1][1] - pts[i0][1]) * u;
      samples.push([x, z]);
    }
    for (let i = 0; i < samples.length; i++) {
      const [x, z] = samples[i];
      const [x2, z2] = samples[Math.min(samples.length - 1, i + 1)];
      const [x1, z1] = samples[Math.max(0, i - 1)];
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
      const px = -dz / len * 1.5, pz = dx / len * 1.5;
      const y = heightAt(x, z) - 0.12;
      pos.push(x - px, y, z - pz, x + px, y, z + pz);
    }
    for (let i = 0; i < samples.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: hexComfort('#5a9ab0'), transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    mesh.userData.noCast = true; root.add(mesh);
  }

  function addFavorites() {
    for (const fp of FAVORITE_PLACES) {
      const at = byId[fp.sitsAt] || byId.home_meadow;
      addSign({ emoji: '💛', name: fp.name }, at.x + 5.5, at.z + 4.2, 'Favorite (placeholder)');
    }
    // a small plaque at home listing favorite animals
    const lines = FAVORITE_ANIMALS.map(a => `${a.emoji} ${a.name}`).join(' · ');
    addSign({ emoji: '🐾', name: 'Favorite friends' }, 6, 6, 'Placeholders — swap later');
    void lines;
  }

  function build() {
    if (state.built) return;
    for (const p of PLACES) { addSign(p, p.x, p.z - Math.min(6, p.r * 0.45)); addRest(p); }
    addFence(byId.training_garden.x, byId.training_garden.z, 10, 9);
    for (const [a, b] of PATHS) addPath(byId[a], byId[b]);
    addCreek();
    scatterFlowers();
    addFavorites();
    flushPosts();
    flushRests();
    flushPaths();
    state.built = true;
  }

  function hideCampaignExtras() {
    const keep = new Set((ctx.keep && ctx.keep()) || []);
    keep.add(root);
    const scene = ctx.scene;
    const world = ctx.world || {};
    if (world.ground) keep.add(world.ground);
    if (world.water) keep.add(world.water);
    if (world.grass) keep.add(world.grass);
    for (const o of scene.children) {
      if (keep.has(o) || o === root) continue;
      if (o.isLight || (o.children && o.children.some && o.children.some(c => c.isLight))) continue;
      if (o.name === 'presetB-sky' || o.name === 'presetB-pollen') continue;
      if (o.geometry && o.geometry.type === 'RingGeometry') continue; // pond rim
      if (!o.visible) continue;
      o.visible = false;
      if (!hidden.includes(o)) hidden.push(o);
    }
  }
  function showCampaignExtras() {
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
  }

  function ensureBar() {
    let bar = document.getElementById('owBar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'owBar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Emotes and phrases');
    const emo = EMOTES.map(e => `<button type="button" class="owE" data-k="e:${e.id}" title="${e.text}">${e.em}</button>`).join('');
    const phr = PHRASES.map(p => `<button type="button" class="owP" data-k="p:${p.id}" title="${p.text}">${p.em} ${p.text}</button>`).join('');
    bar.innerHTML = `<div class="owRow owEmotes">${emo}</div><div class="owRow owPhrases">${phr}</div>`;
    bar.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      const [kind, id] = b.dataset.k.split(':');
      speak(kind === 'p' ? 'phrase' : 'emote', id);
    });
    document.body.appendChild(bar);
    let bub = document.getElementById('owBubble');
    if (!bub) {
      bub = document.createElement('div'); bub.id = 'owBubble'; bub.hidden = true; document.body.appendChild(bub);
    }
    state.bubble = bub;
    return bar;
  }

  function speak(kind, id) {
    const now = performance.now() / 1000;
    if (now < state.talkT) return;
    const item = kind === 'phrase' ? phraseOf(id) : emoteOf(id);
    if (!item) return;
    state.talkT = now + EMOTE_COOLDOWN;
    state.bubbleT = now + EMOTE_SHOW;
    const text = `${item.em || ''} ${item.text}`.trim();
    const bub = state.bubble || document.getElementById('owBubble');
    if (bub) { bub.textContent = text; bub.hidden = false; }
    ctx.toast?.(text, 2000);
    try { ctx.audio?.blip?.(3); } catch (e) {}
  }

  function placeOf(x, z) {
    let best = null, bd = 1e9;
    for (const p of PLACES) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r && d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function nextTarget(x, z) {
    // nearest unvisited place (home counts as visited once entered)
    let best = null, bd = 1e9;
    for (const p of PLACES) {
      if (state.visited.has(p.id)) continue;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) return { x: best.x, z: best.z, name: best.name, color: hexComfort(best.color), dist: bd, id: best.id };
    // else nearest wilted discovery
    for (const w of WILTS) {
      if (state.wilted.has(w.id)) continue;
      const d = Math.hypot(x - w.x, z - w.z);
      if (d < bd) { bd = d; best = { id: w.id, x: w.x, z: w.z, name: 'Wilted flowers', color: hexComfort('#c8b888') }; }
    }
    return best ? { ...best, dist: bd, color: best.color } : null;
  }

  function visit(place) {
    if (!place || state.visited.has(place.id)) return;
    state.visited.add(place.id);
    ctx.journalUnlock?.('p:' + place.id, place.name);
    ctx.toast?.(`${place.emoji} ${place.name} · ${place.blurb}`, 3600);
    try { ctx.audio?.blip?.(5); } catch (e) {}
  }

  function tryHeal(p) {
    if (!wiltIm) return;
    const list = wiltIm.userData.wilts || [];
    // find nearest wilt cluster
    let hit = null, bd = 9;
    for (const w of WILTS) {
      if (state.wilted.has(w.id)) continue;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < 4.5 && d < bd) { bd = d; hit = w; }
    }
    if (!hit) return false;
    state.wilted.add(hit.id);
    const c = new THREE.Color();
    list.forEach((it, i) => {
      if (it.wid !== hit.id) return;
      c.setHSL(0.08 + (i % 5) * 0.03, 0.5, 0.52);
      wiltIm.setColorAt(i, c);
    });
    if (wiltIm.instanceColor) wiltIm.instanceColor.needsUpdate = true;
    ctx.toast?.('🌸 The wilted flowers bloom again!', 2800);
    ctx.journalUnlock?.('w:' + hit.id, 'A wilted patch bloomed');
    try { ctx.audio?.blip?.(4); } catch (e) {}
    return true;
  }

  function enter() {
    build();
    state.active = true;
    root.visible = true;
    hideCampaignExtras();
    document.body.classList.add('openWorld', 'freePlay');
    document.documentElement.classList.add('comfort246', 'openWorld');
    ensureBar();
    const bar = document.getElementById('owBar'); if (bar) bar.classList.add('on');
    const home = byId.home_meadow;
    visit(home);
    state.lastPlace = home.id;
    ctx.toast?.('🌼 Open Meadow · wander the Valley. No timers, no walls. Rest at a stump, follow the arrow, tap a phrase to talk.', 4800);
  }

  function leave() {
    state.active = false;
    root.visible = false;
    showCampaignExtras();
    document.body.classList.remove('openWorld');
    const bar = document.getElementById('owBar'); if (bar) bar.classList.remove('on');
    const bub = document.getElementById('owBubble'); if (bub) bub.hidden = true;
  }

  function update(dt) {
    if (!state.active) return;
    hideCampaignExtras();
    const p = ctx.getP?.();
    if (!p) return;
    const here = placeOf(p.x, p.z);
    if (here && here.id !== state.lastPlace) {
      state.lastPlace = here.id;
      visit(here);
      if (here.id === 'training_garden') ctx.toast?.('🌱 Training Garden · practice flying, climbing and shoving. The gate is open.', 3200);
    } else if (!here) {
      state.lastPlace = null;
    }
    // rest hint
    const now = performance.now();
    if (now - lastHint > 8000) {
      for (const r of rest) {
        if (Math.hypot(p.x - r.x, p.z - r.z) < 1.8) {
          ctx.toast?.(`🪵 Rest spot · ${r.name}`, 1800);
          lastHint = now;
          break;
        }
      }
    }
    // slow billboards (no spin flicker)
    root.traverse(o => {
      if (o.userData.billboard && ctx.camera) o.lookAt(ctx.camera.position);
    });
    const t = performance.now() / 1000;
    if (state.bubble && t > state.bubbleT) state.bubble.hidden = true;
    if (state.bubble && !state.bubble.hidden && ctx.worldToScreen && p) {
      const h = 1.8;
      const s = ctx.worldToScreen(p.x, (p.floorY ?? p.y) + h, p.z);
      if (s) { state.bubble.style.left = s.x + 'px'; state.bubble.style.top = s.y + 'px'; }
    }
  }

  function placesJournal() {
    return PLACES.map(p => ({
      id: 'p:' + p.id,
      name: p.name,
      icon: p.emoji,
      fact: p.blurb,
      hint: 'Wander the meadow until you find ' + p.name + '.',
      team: [],
    }));
  }

  return {
    get active() { return state.active; },
    get visited() { return state.visited; },
    PLACES, FAVORITE_ANIMALS, FAVORITE_PLACES, PHRASES,
    comfortCamFlags,
    build, enter, leave, update, preRender: hideCampaignExtras, speak, tryHeal, nextTarget, placeOf, placesJournal,
    restAt: () => rest,
    root,
  };
}
