// l20p: per-level fuller art (Beans fuller spec §5/§7): decor, vignettes, clutter, landmark. Level-local coords from
// fuller-levels/<level>.json. One InstancedMesh per key (per mesh part) per level; no shadows cast; static.
// Clutter is thinned per tier (clutter-sets.json). Route-corridor declutter data is handed to declutter.js.
import * as THREE from 'three';
import { loadGLB } from './models.js';
import SETS from './fuller-clutter-sets.json';
import { setRouteClip } from './declutter.js';

const LEVELS = import.meta.glob('./fuller-levels/*.json', { import: 'default' });
export const FULLER_LEVEL_IDS = Object.keys(LEVELS).map(k => k.replace(/^.*\//, '').replace(/\.json$/, ''));
const parts = new Map(); // key -> Promise<[{geo, mat, m4}]>
// l20s: Beans's lite clutter + decor (assets-incoming/fuller/manifest.json liteMap; same nodes/pivots, one vertex-colour material) load from
// models/fuller-lite/ on every tier; the wall kit stays Squid's (models/fuller/walls). frost_hollow's hedge keys use Beans's frost variants
// (snow lip + frosted greens, same key count = +0 draws). ?lite=0 previews the full-detail clutter/decor.
const LITE_KEYS = new Set(['grass-tuft', 'grass-tuft-tall', 'clover-patch', 'pebbles', 'fallen-petals', 'flower-dots', 'mushroom-tiny', 'leaf-litter', 'snow-tuft', 'reed-tuft', 'twig-bits', 'moss-tile'].map(k => 'fuller/clutter/' + k)
  .concat(['flower-clump', 'reed-bed', 'bush-flowering', 'fruit-tree'].map(k => 'fuller/decor/' + k)));
const FROST_KEYS = new Set(['hedge-2m-h2.2', 'hedge-2m-h3.4', 'hedge-post-h2.2', 'hedge-window-h2.2'].map(k => 'fuller/walls/' + k));
// l20s: Squid's LOD kit far silhouettes (<= 80 tris, same pivots / 2 m module) exist for every near 2 m run, post, window and arch
const FARS = new Set(['cliff-2m-h2', 'cliff-2m-h4', 'cliff-2m-h7', 'cliff-post-h2', 'cliff-post-h4', 'cliff-post-h7', 'fence-low-2m', 'hedge-2m-h1.6', 'hedge-2m-h2.2', 'hedge-2m-h3.4', 'hedge-arch-h3.4', 'hedge-low-2m-h0.9', 'hedge-post-h1.6', 'hedge-post-h2.2', 'hedge-post-h3.4', 'hedge-window-h2.2', 'hedge-window-h3.4', 'ledge-cap-2m'].map(k => 'fuller/walls/' + k));
const NOLITE = typeof location !== 'undefined' && /[?&]lite=0\b/.test(location.search);
// l20s: Squid's LOD wall kit lives in models/fuller-lod/walls/ (new path: the live staging builds share models/ via <base>, so the l20n-l20r
// kit in models/fuller/walls/ stays byte-identical for them). Every 'fuller/walls/*' key loads from there.
const KITDIR = k => k.replace('fuller/walls/', 'fuller-lod/walls/');
const srcKey = (key, levelId) => !NOLITE && levelId === 'frost_hollow' && FROST_KEYS.has(key) ? key.replace('fuller/walls/', 'fuller-lite/walls/frost/') : !NOLITE && LITE_KEYS.has(key) ? key.replace('fuller/', 'fuller-lite/') : KITDIR(key);
function partsOf(key, levelId) {
  const src = srcKey(key, levelId);
  if (parts.has(src)) return parts.get(src);
  const p = loadGLB(src).then(g => {
    if (!g) return [];
    const root = g.scene; root.updateMatrixWorld(true); const out = [];
    root.traverse(o => { if (o.isMesh && o.geometry) out.push({ geo: o.geometry, mat: o.material, m4: o.matrixWorld.clone(), emissive: !!(o.material && o.material.emissive && o.material.emissive.getHex()) }); });
    return out;
  }).catch(() => []);
  parts.set(src, p); return p;
}
// Off switch for A/B and for draw bisecting: ?fuller=0 (none), ?fuller=nodecor / noclutter / novig / nolm.
const Q = typeof location !== 'undefined' ? location.search : '';
/** ?cuts=0 previews every level with all budget cuts restored (see /workspace/boot-wip/l20p-decor-cuts.md). */
const NOCUTS = /[?&]cuts=0\b/.test(Q);
/** The CUTS entry for a level + tier ({} with ?cuts=0). zones.js reads noNooks from it. */
export const cutFor = (levelId, tn) => NOCUTS ? {} : (CUTS[levelId] && (CUTS[levelId][tn] || CUTS[levelId].all)) || {};
/** l20u: Low ground plane defaults to 64 segs (18,432 -> 8,192 tris, -10.2k). High stays 96. ?cuts=0 restores 96. Override with cut.groundSeg. */
export const groundSegFor = (levelId, tn) => {
  if (tn !== 'low' || NOCUTS) return 96;
  const cut = (CUTS[levelId] && (CUTS[levelId].low || CUTS[levelId].all)) || {};
  return cut.groundSeg || 64;
};
const OFF = k => new RegExp('[?&]fuller=(0|[^&]*no' + k + ')').test(Q);
export const dropped = (cut, key) => !!(cut.drop && cut.drop.some(x => key === x || String(key).endsWith(x)));
// Per-level cuts made to stay inside the draw budget (filled in from the per-level census; see l20b-notes ## l20p).
// Keys: per tier ('low'/'med'/'high'/'ultra') or 'all'. { trisCap: n / trisCut: n (thin decor+clutter evenly to n tris / by n tris, draws unchanged), clutterSets: n (drop the last n sets), vignettes: true, decor: [keys], drop: [keys] (skip named decor/vignette keys, incl. nook vignettes; arches stay), landmark: true, kit: true, shortKit: true, nooks: true (arch + vignettes only), noNooks: true (zones builds no nooks on that tier: closed hedges, l20n bounds), none: true }
// l20p census 10:20 AM America/Chicago (l20n baseline vs l20p, Low max): training_garden 154 -> 162, log_jam 160 -> 172 (fuller pushed them over).
// LITE = keep the wall kits + nooks (they replace boxes / colliders), drop all decor, clutter, vignettes and the landmark.
const LITE = { clutterSets: 99, vignettes: true, decor: '*', landmark: true };
// l20s wall-kit LOD (Squid's kit): KLF = static far silhouettes (rim pieces, upper stacked courses, wall pieces > 11 m from the route,
// far 8 m backdrops); BAND* = camera band (pieces > 12 m from the camera use the far silhouette; +1 draw per banded key).
const KLF = { far: 11, top: true, backdrop: true, rim: true }, BAND1 = { ...KLF, band: 12, bandKeys: ['hedge-2m-h2.2'] }, BAND2 = { ...KLF, band: 12, bandKeys: ['hedge-2m-h2.2', 'hedge-2m-h3.4'] };
// l20u Low 70k: force every kit piece onto Squid's existing far silhouette (no camera band — that would add draws and is wasted once everything is already far).
const LOW_FAR = { ...KLF, allFar: true };
export const CUTS = {
  // l20s (High follow-cam assist target <= 110k tris; trisCap = Beans's lite decor + clutter thinned evenly, draws unchanged)
  cliff_orchard: { low: { kitLod: LOW_FAR, trisCap: 16000, groundSeg: 48 }, all: { kitLod: { ...KLF, band: 14 }, trisCap: 29000 } }, // l20w W2: fruit-tree isn't in FOLIAGE_RE; trisCap 29000→16000 + groundSeg 48 (after still 68.0k). High unchanged.
  creek_bend: { low: { kitLod: LOW_FAR, trisCap: 31000, foliage: 0.48, drop: ['vignette-snail-stump'] }, all: { kitLod: KLF, trisCap: 31000, drop: ['vignette-snail-stump'] } }, // l20w W2: Low foliage 0.85→0.48. l20x W23: drop the 3 snail-stump vignettes on both tiers (snail.foundIn no longer lists creek; no live snail / nook). Reversible: delete `drop` or ?cuts=0. High otherwise unchanged.
  picnic_lawn: { low: { kitLod: LOW_FAR, trisCap: 20000, foliage: 0.24, groundSeg: 48 }, all: { kitLod: KLF, trisCap: 30000 } }, // l20w W2: foliage 0.70→0.24, trisCap 30000→20000, groundSeg 48 (after2 66,332; -3.6k ground). High unchanged.
  moon_meadow: { low: { kitLod: LOW_FAR, foliage: 0.70 }, all: { kitLod: KLF } }, // l20w W2: Low foliage 0.70 on night-tree (SPAWN_R; after worst 66.9k, baseline undercounted). High unchanged.
  sunny_hollow: { low: { kitLod: LOW_FAR, trisCap: 27000, foliage: 0.40 }, all: { kitLod: KLF, trisCap: 27000 } }, // l20w W2: Low foliage 0.50→0.40 (spawn portrait worst 68.6k @412). High unchanged. S2 SPAWN_R=12 keeps the near canopy.
  windy_rise: { low: { kitLod: LOW_FAR, trisCap: 28000, foliage: 0.70 }, all: { kitLod: KLF, trisCap: 34000 } }, // l20w W2: Low trisCap 34000→28000 + foliage 0.70 (spawn portrait worst 68.3k @390). High unchanged.
  bramble_patch: { low: { kitLod: LOW_FAR, trisCap: 19000, foliage: 0.30, spawnR: 22, groundSeg: 40 }, all: { kitLod: BAND2, trisCap: 21000 } }, // l20w W2 (Squid): do NOT drop foliage below l20v 0.30 (mid-left canopy already thinner than l20u). Keep 0.30, spawnR 22 restores mid-left box-trees (~18–25 m) that the 12 m SPAWN_R missed, trisCap 21000→19000 skips near canopy, groundSeg 40 for the rest of the 72.1k. High unchanged.
  sunbeam_grove: { low: { kitLod: LOW_FAR, trisCap: 12000, foliage: 0.12, groundSeg: 48 }, all: { kitLod: BAND2, trisCap: 21000 } }, // l20w W2: foliage 0.48→0.12, trisCap 21000→12000, groundSeg 48 (after2 67,282; -3.6k ground; SPAWN_R keeps near canopy). High unchanged.
  weathervane_hill: { low: { kitLod: LOW_FAR, trisCap: 18000, foliage: 0.28 }, all: { kitLod: BAND2, trisCap: 24000 } }, // l20w W2: Low foliage 0.65→0.28 (after worst 66.4k). High unchanged.
  owl_wood: { low: { kitLod: LOW_FAR, foliage: 0.32 }, all: { kitLod: BAND2 } }, // l20w W2: Low foliage 0.95→0.32 (after worst 68.0k). High unchanged.
  training_garden: { low: { none: true }, all: { trisCap: 38000 } }, // l20s: High assist 116.1k (no wall kit) -> cap // l20n Low 154; l20p 162-163 with the lighter cut (2 clutter sets + vignettes) -> none
  log_jam: { low: { ...LITE, noNooks: true, kitLod: KLF }, all: { kitLod: { ...KLF, band: 14 } } }, // l20u: already under 70k — kitLod unchanged; Low still gets groundSeg default 64 // l20n Low 160 (at budget). l20s: kit LOD (High assist 118.4k -> ~102k); Low kit RESTORED (was none): kit only (LITE) + static far, census Low 154
  festival_glade: { low: { none: true }, all: { kitLod: KLF, trisCap: 31000 } }, // l20s: High assist 127k -> cap // l20n Low 193 (over budget already); l20p 201-210 with decor; ?fuller=0 = 193
  backyard_split: { low: { ...LITE, noNooks: true, kitLod: { ...KLF, far: 4 }, groundSeg: 48 }, all: { ...LITE, keep: ['fruit-tree', 'bush-flowering'], drop: ['vignette-snail-stump', 'vignette-ladybird-picnic'] } }, // l20w W2: Low trisCap 20000 was a no-op (LITE left only wall kits, thinned:null). kitLod far:4 (KLF far:11 changed nothing in a tight yard; no +draws) + groundSeg 48. High drop/keep unchanged. Reversible: delete `drop` or ?cuts=0
  // l20n Low 203; l20p 218 (c8) with decor + nooks, 208 with LITE (c10), 230 with none (c11): Low builds no nooks (hedges stay closed, bounds unchanged); other tiers LITE (High 297 vs l20n 281 on c12)
  mill_pond: { low: { ...LITE, kitLod: BAND1 }, high: { clutterSets: 99, vignettes: true, kitLod: BAND1 } }, // l20u: already under 70k — kitLod unchanged; Low still gets groundSeg default 64 // l20n 317/241; l20p c8 318/244. l20s: band on hedge-2m-h2.2 (+1 draw; kit 28.7k -> ~14k)
  frost_hollow: { low: { ...LITE, noNooks: true, keep: ['snowy-tree', 'snow-tuft'], foliage: 0.55 }, all: { ...LITE, noNooks: true, keep: ['snowy-tree', 'snow-tuft'] } }, // l20w W2: Low foliage 0.55 on snowy-tree (SPAWN_R; spawn portrait 67.0k). High keep unchanged.
  // l20n 283/232; l20p c8 290/240; LITE 282-287 (c10, final): + noNooks
  grand_garden: { all: { noCritters: ['frog'] } }, // l20q: L23 landscape spawn 559 calls vs l20n 556 (pre-existing over 240); the fuller frog is 5 rig draws -> skip it (Low already uses the l20n mix)
  trailhead_trials: { low: { none: true }, all: { noFrog: true, trisCap: 30000 } }, // l20q H2 (Squid l20p re-check): High assist portrait 205.5k tris vs l20n 72.5k (budget 110k); fuller decor+clutter 131.6k -> trisCap 30k (thinned evenly, draws unchanged)
  // l20n Low 390; l20p c8 403. l20q: the shoreline frog fallback costs +4 draws (High mechanic-landscape 497 vs l20n 494) -> noFrog
  // l20s B4 re-test without noFrog (l20s-dev3, 2 x 16-view census): High 497 / 497 vs l20n 494 -> frog stays off; critter-mix.json drops trailhead's frog so the journal no longer promises one (noFrog kept as a guard)
  hornet_hedge: { low: { kitLod: LOW_FAR, trisCut: 3000, foliage: 0.42 }, all: { kitLod: BAND1, trisCut: 3000 } }, // l20w W2: Low foliage 0.85→0.42 (spawn portrait 69.3k). High BAND1 + trisCut 3000 unchanged. Was:
  // hornet_hedge: { all: { trisCut: 6200 } }, // l20r S1 (Squid l20q re-check): the l20q nook slide (z23 -> 20) lets the 3rd nook build (+4 hedge-2m-h3.4 alcove pieces, +1 arch, +1 snail vignette = +4,572 tris) and the l20r bee rig adds ~+1.3k (incl. shadow pass); decor+clutter thinned evenly by 6.2k tris (draws unchanged) so spawn tris <= l20p on High and Low. Reversible with ?cuts=0
};

export function createFullerDecor({ group, L2W, rims = () => [], runs = () => [], walls = () => [], nooks = () => [], tier = () => 'high', anchor = () => ({ x: 0, z: 0 }), style = null }) {
  let root = null, token = 0, info = null;
  function clear() { token++; if (root) { root.removeFromParent(); root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); root = null; } info = null; setRouteClip(null); }
  async function build(levelId) {
    clear(); const my = token;
    if (OFF('') && /[?&]fuller=0/.test(Q)) return null;
    const ld = LEVELS['./fuller-levels/' + levelId + '.json']; if (!ld) return null;
    const L = await ld(); if (my !== token) return null;
    const tn = tier(), cut = NOCUTS ? {} : (CUTS[levelId] && (CUTS[levelId][tn] || CUTS[levelId].all)) || {}, T = (SETS.tiers && SETS.tiers[tn === 'med' ? 'med' : tn]) || SETS.tiers.high;
    const A = anchor();
    if (cut.none) { info = { levelId, keys: 0, draws: 0, inst: 0, tier: tn, cut: 'none' }; if (typeof window !== 'undefined') window.__fullerDecor = info; return info; }
    // route corridor for declutter (level-local → world)
    const D = L.declutter || {};
    setRouteClip({ route: (D.route || []).map(([x, z]) => [A.x + x, A.z + z]), half: D.routeHalfWidth || 2.5, lane: D.lane ? [A.x + D.lane[0], A.x + D.lane[1], A.z + D.lane[2], A.z + D.lane[3]] : null, keep: (D.keepClear || []).map(k => ({ x: A.x + (k.x ?? k[0]), z: A.z + (k.z ?? k[1]), r: k.r ?? k[2] ?? 1.5 })) });
    // collect placements per key: [x, z, scale, yaw, yOff]
    const byKey = new Map(); const add = (key, x, z, s, yaw, yo = 0, sy = 1, sl = 1) => { if (!byKey.has(key)) byKey.set(key, []); const l = byKey.get(key); l.push([x, z, s, yaw, yo, sy, sl]); return l.length - 1; };
    if (!OFF('decor')) for (const d of L.decor || []) { if (cut.decor && (cut.decor === '*' || cut.decor.includes(d.key)) && !(cut.keep && cut.keep.some(k => d.key.endsWith(k)))) continue; if (dropped(cut, d.key)) continue; add(d.key, d.x, d.z, d.s ?? 1, d.yaw || 0); }
    if (!OFF('vig') && !cut.vignettes) for (const v of L.vignettes || []) { if (dropped(cut, v.key)) continue; add(v.key, v.x, v.z, v.s ?? 1, v.yaw || 0); }
    const route = D.route && D.route.length ? D.route : [[0, 0]];
    const dRoute = (x, z) => { let b = 1e9; for (let i = 0; i < route.length; i++) { const a = route[i], c = route[Math.min(i + 1, route.length - 1)]; const vx = c[0] - a[0], vz = c[1] - a[1], l2 = vx * vx + vz * vz || 1; let t = ((x - a[0]) * vx + (z - a[1]) * vz) / l2; t = Math.max(0, Math.min(1, t)); b = Math.min(b, Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t)); } return b; };
    // l20s wall-kit LOD (Squid's kit; per level via CUTS kitLod, ?kitlod=0 = off): far: m from the route past which rim / long-wall
    // pieces use the '-far' silhouettes; top: upper stacked courses always '-far'; backdrop: whole far 8 m stretches of long walls become one
    // 8 m backdrop (scaled to the wall height); rim: all level-rim hedge pieces far; bucket: m cell size so each kit key splits into per-cell InstancedMeshes (frustum culling).
    // Lane runs and short faded walls stay near unless kitLod.allFar (l20u Low 70k). Nooks stay near (player walks through the arch). Colliders unchanged.
    const KLQ = (Q.match(/[?&]kitlod=([^&]*)/) || [])[1]; // test: ?kitlod=far11,top,bd,b18 (any level); 0 = off
    const KL = KLQ === '0' ? {} : KLQ ? { far: +((KLQ.match(/far(\d+)/) || [])[1] || 0), top: /top/.test(KLQ), backdrop: /bd/.test(KLQ), rim: /rim/.test(KLQ), bucket: +((KLQ.match(/(?:^|,)b(\d+)/) || [])[1] || 0), band: +((KLQ.match(/band(\d+)/) || [])[1] || 0) } : cut.kitLod || {};
    const frostK = k => levelId === 'frost_hollow' && FROST_KEYS.has(k) && !NOLITE;
    const farK = (k, x, z, force) => (KL.far || KL.allFar || force) && FARS.has(k) && !frostK(k) && (KL.allFar || force || dRoute(x, z) > KL.far) ? k + '-far' : k;
    if (!OFF('clutter')) {
      const sets = Object.keys(L.clutter || {}); const dropN = cut.clutterSets || 0;
      const keptSets = sets.slice(0, Math.max(0, sets.length - dropN)).concat(cut.keep ? sets.slice(Math.max(0, sets.length - dropN)).filter(k => cut.keep.some(x => k.endsWith(x))) : []); // l20q: CUTS keep = restored keys
      for (const key of keptSets) {
        let n = 0; for (const c of L.clutter[key]) { n++; if ((n % (T.keepEvery || 1)) !== 0 && T.keepEvery > 1) continue; if (dRoute(c[0], c[1]) > (T.maxDistance || 60)) continue; add(key, c[0], c[1], c[2] ?? 1, c[3] || 0); }
      }
    }
    // wall kit for the level rim: low hedge 2 m runs + end posts (one InstancedMesh per piece part). Colliders unchanged.
    const R = OFF('kit') || cut.kit ? [] : rims();
    if (R.length) { for (const r of R) { const along = Math.max(r.ww, r.dd), xAxis = r.ww >= r.dd, n = Math.floor(along / 2), rem = along - n * 2, s0 = -along / 2;
      const ra = (k, x, z, yaw) => add(farK(k, x, z, KL.rim), x, z, 1, yaw, -0.3); // l20s: KL.rim = every rim piece far (Beans: rims the player never walks along)
      for (let i = 0; i < n; i++) { const c = s0 + 1 + i * 2; ra('fuller/walls/hedge-2m-h1.6', xAxis ? r.x + c : r.x, xAxis ? r.z : r.z + c, xAxis ? 0 : Math.PI / 2); }
      for (const c of [s0, -s0]) ra('fuller/walls/hedge-post-h1.6', xAxis ? r.x + c : r.x, xAxis ? r.z : r.z + c, 0);
      if (rem > 0.2) ra('fuller/walls/hedge-post-h1.6', xAxis ? r.x + s0 + n * 2 + rem / 2 : r.x, xAxis ? r.z : r.z + s0 + n * 2 + rem / 2, 0); } }
    // Act 2 lane hedges (hedgeRun): 2 m kit runs every 2 m along z, nearest height variant scaled to h; window pieces where the
    // level asks for them (visual only; lane colliders unchanged). Fades keep working: each 0.5 m fade entry also hides its kit piece.
    const HV = [1.6, 2.2, 3.4], RU = OFF('kit') || cut.kit ? [] : runs(), runRecs = [];
    const wins = ((L.act2 && L.act2.windows) || []).filter(w => /hedge-window/.test(w.piece || '')), winUsed = new Set();
    // l20s B1 (Beans l20q re-check): match each design window to its nearest lane run, then to that run's nearest full 2 m slot (not a nook
    // gap / end post), instead of requiring |w.z - zc| <= 1.0 against the 2 m grid (mill_pond built 2 of 4: z 8 / 44 fall on the nook gaps).
    const hvOf = r => HV.reduce((a, b) => Math.abs(b - r.h) < Math.abs(a - r.h) ? b : a), winAt = new Map();
    for (const w of wins) { let br = null; for (const r of RU) if (hvOf(r) === 2.2 && Math.abs(w.x - r.x) < 1.5 && (!br || Math.abs(w.x - r.x) < Math.abs(w.x - br.x))) br = r; if (!br) continue;
      let bz = null; for (let z = br.z0; z < br.z1 - 0.01; z += 2) { const L2 = Math.min(2, br.z1 - z), zc = z + L2 / 2; if (L2 <= 1.9 || (br.gaps || []).some(([g0, g1]) => g1 > z && g0 < z + L2)) continue;
        if (winAt.has(br.x + ':' + zc.toFixed(2))) continue; if (bz === null || Math.abs(zc - w.z) < Math.abs(bz - w.z)) bz = zc; }
      if (bz !== null && Math.abs(bz - w.z) <= 4) { winAt.set(br.x + ':' + bz.toFixed(2), w); winUsed.add(w); } }
    for (const r of RU) { const hv = hvOf(r), sy = r.h / hv, pcs = [];
      for (let z = r.z0; z < r.z1 - 0.01; z += 2) { const L2 = Math.min(2, r.z1 - z), zc = z + L2 / 2;
        const gp = (r.gaps || []).filter(([g0, g1]) => g1 > z && g0 < z + L2);
        if (gp.length) { let segs = [[z, z + L2]]; for (const [g0, g1] of gp) segs = segs.flatMap(([a, b]) => (g1 <= a || g0 >= b) ? [[a, b]] : [[a, g0], [g1, b]].filter(([p, q]) => q - p > 0.05)); // l20p nook opening: partial pieces either side
          for (const [a, b] of segs) { const key = farK('fuller/walls/hedge-2m-h' + hv, r.x, (a + b) / 2); pcs.push({ key, z: (a + b) / 2, idx: add(key, r.x, (a + b) / 2, 1, Math.PI / 2, -0.1, sy, (b - a) / 2) }); }
          continue; }
        const win = hv === 2.2 && L2 > 1.9 && winAt.get(r.x + ':' + zc.toFixed(2)); // l20q: a design window is used once; l20s: pre-matched above
        const key = farK(win ? 'fuller/walls/hedge-window-h2.2' : L2 > 1.9 ? 'fuller/walls/hedge-2m-h' + hv : 'fuller/walls/hedge-post-h' + hv, r.x, zc);
        pcs.push({ key, z: zc, idx: add(key, r.x, zc, 1, Math.PI / 2, -0.1, sy) }); }
      runRecs.push({ r, pcs }); }
    // long boundary walls (>= 14 m, no camera fade): hedge or cliff kit, 2 m runs along the long axis, height variant nearest T, stacked past 7 m
    const WALL = OFF('kit') || cut.kit ? [] : walls(), WL = WALL.filter(w => !w.short), SW = OFF('shortkit') || cut.shortKit ? [] : WALL.filter(w => w.short), wallRecs = [], shortRecs = [];
    for (const wv of WL) { const hed = wv.look === 'hedge', V3 = hed ? [1.6, 2.2, 3.4] : [2, 4, 7], along = Math.max(wv.w, wv.d), xAxis = wv.w >= wv.d, depth = Math.min(wv.w, wv.d);
      const stack = Math.max(1, Math.ceil(wv.T / (V3[2] * 1.25))), hs = wv.T / stack, hv = V3.reduce((a, b) => Math.abs(b - hs) < Math.abs(a - hs) ? b : a), sy = hs / hv;
      const run = (hed ? 'fuller/walls/hedge-2m-h' : 'fuller/walls/cliff-2m-h') + hv, post = (hed ? 'fuller/walls/hedge-post-h' : 'fuller/walls/cliff-post-h') + hv;
      const n = Math.floor(along / 2), rem = along - n * 2, c0 = -along / 2, cy = Math.cos(wv.yaw), sn = Math.sin(wv.yaw), keys0 = new Set();
      const at = c => { const lx = xAxis ? c : 0, lz = xAxis ? 0 : c; return [wv.x + lx * cy + lz * sn, wv.z - lx * sn + lz * cy]; };
      const bd = hed ? 'fuller/walls/hedge-backdrop-8m-h3.4' : 'fuller/walls/cliff-backdrop-8m-h7', bdH = hed ? 3.4 : 7, ry = wv.yaw + (xAxis ? 0 : Math.PI / 2), bdDone = new Set();
      if (KL.backdrop && KL.far) for (let j = 0; j + 4 <= n; j += 4) { const [mx, mz] = at(c0 + j * 2 + 4), [ax, az] = at(c0 + j * 2), [bx, bz] = at(c0 + j * 2 + 8); // l20s: an 8 m stretch whose ends + middle are all far = one backdrop
        if (Math.min(dRoute(mx, mz), dRoute(ax, az), dRoute(bx, bz)) <= KL.far) continue; add(bd, mx, mz, 1, ry, wv.bot, wv.T / bdH); keys0.add(bd); for (let q = j; q < j + 4; q++) bdDone.add(q); }
      for (let k = 0; k < stack; k++) { const yo = wv.bot + k * hs;
        for (let i = 0; i < n; i++) { if (bdDone.has(i)) continue; const [px, pz] = at(c0 + 1 + i * 2), kk = farK(run, px, pz, KL.top && k > 0); add(kk, px, pz, 1, ry, yo, sy); keys0.add(kk); }
        if (rem > 0.2) { const [px, pz] = at(c0 + n * 2 + rem / 2), kk = farK(post, px, pz, KL.top && k > 0); add(kk, px, pz, 1, wv.yaw, yo, sy); keys0.add(kk); } }
      wallRecs.push({ wv, keys: [...keys0] }); }
    // short faded walls: only kit keys already placed above (so 0 new draws); n pieces stretched to fit, stacked like long walls
    for (const wv of SW) { const hed = wv.look === 'hedge', V3 = hed ? [1.6, 2.2, 3.4] : [2, 4, 7], pre = hed ? 'fuller/walls/hedge-2m-h' : 'fuller/walls/cliff-2m-h';
      const kOf = h => { const near = pre + h, far = near + '-far'; if (KL.allFar) return (byKey.has(far) || FARS.has(near)) ? far : near; return byKey.has(near) ? near : far; }, have = V3.filter(h => byKey.has(kOf(h)) || (KL.allFar && (byKey.has(pre + h) || byKey.has(pre + h + '-far')))); if (!have.length) continue; // l20s: or its far silhouette; l20u allFar prefers -far
      const along = Math.max(wv.w, wv.d), xAxis = wv.w >= wv.d, stack = Math.max(1, Math.ceil(wv.T / (have[have.length - 1] * 1.25))), hs = wv.T / stack;
      const hv = have.reduce((a, b) => Math.abs(b - hs) < Math.abs(a - hs) ? b : a), sy = hs / hv, key = kOf(hv), n = Math.max(1, Math.round(along / 2)), sc = along / (2 * n);
      const cy = Math.cos(wv.yaw), sn = Math.sin(wv.yaw), at = c => { const lx = xAxis ? c : 0, lz = xAxis ? 0 : c; return [wv.x + lx * cy + lz * sn, wv.z - lx * sn + lz * cy]; }, pcs = [];
      for (let k = 0; k < stack; k++) for (let i = 0; i < n; i++) { const [px, pz] = at(-along / 2 + sc * (1 + 2 * i)); pcs.push({ key, idx: add(key, px, pz, sc, wv.yaw + (xAxis ? 0 : Math.PI / 2), wv.bot + k * hs, sy) }); }
      shortRecs.push({ wv, pcs }); }
    // Act 2 nooks: arch over the opening + critter vignette in the pocket (visual only; zones owns colliders and the bloom reward)
    if (!OFF('nook') && !cut.nooks) for (const n of nooks()) { add(n.arch, n.hx, n.z, 1, Math.PI / 2, -0.1);
      if (n.reward !== 'bloom') { const vk = n.reward === 'snail' ? 'fuller/vignettes/vignette-snail-stump' : 'fuller/vignettes/vignette-ladybird-picnic'; if (!dropped(cut, vk)) add(vk, n.px, n.pz, 0.8, n.e > 0 ? -Math.PI / 2 : Math.PI / 2); } }
    const lm = !OFF('lm') && !cut.landmark && L.landmark && L.landmark.key ? L.landmark : null;
    const keys = [...byKey.keys()]; if (lm) keys.push(lm.key);
    // l20s camera band (KL.band m): these kit keys get a near + a far InstancedMesh (+1 draw each) and each placement is re-sorted into
    // one of them by its distance to the camera (throttled, on render; l20t: 1.5 m hysteresis + staggered flips), so only the pieces around the camera pay near-kit tris
    const bandKeys = KL.band ? keys.filter(k => FARS.has(k) && !frostK(k) && byKey.has(k) && (!KL.bandKeys || KL.bandKeys.some(x => k.endsWith(x)))) : [];
    const [P, PF] = await Promise.all([Promise.all(keys.map(k => partsOf(k, levelId))), Promise.all(bandKeys.map(k => partsOf(k + '-far', levelId)))]); if (my !== token) return null;
    // l20u: cut.foliage = 0..1 keeps that fraction of box-tree / flower-clump / mushroom-cluster instances (Low 70k). >= 1 per key, draws unchanged. ?cuts=0 restores.
    // l20v S2 (Squid l20u): uniform stride dropped the big near box-tree canopy at sunny_hollow spawn (and can bare
    // other Low foliage cuts). Always keep foliage within SPAWN_R of home/spawn; apply the fraction to the rest,
    // targeting the same count as a uniform stride when the near set is smaller than that count.
    const FOLIAGE_RE = /^fuller\/decor\/(box-tree-[sml]|flower-clump|mushroom-cluster|snowy-tree|night-tree)$/; // l20w: snowy-tree / night-tree are frost/moon foliage (SPAWN_R still applies)
    const SPAWN_R = cut.spawnR != null ? +cut.spawnR : 12; // l20w: bramble mid-left canopy sits at ~18–25 m
    const homeXZ = Array.isArray(L.home) ? L.home : (L.home && (L.home.x != null) ? [L.home.x, L.home.z] : [0, 0]);
    if (cut.foliage != null && cut.foliage < 1) {
      const f = +cut.foliage;
      const near = p => Math.hypot((p[0] || 0) - (homeXZ[0] || 0), (p[1] || 0) - (homeXZ[1] || 0)) <= SPAWN_R;
      const stride = (arr, ff) => { const out = arr.filter((_, i) => Math.floor((i + 1) * ff) > Math.floor(i * ff)); return out.length ? out : (arr.length ? arr.slice(0, 1) : out); };
      keys.forEach(k => {
        if (!FOLIAGE_RE.test(k) || !byKey.has(k)) return;
        const pl = byKey.get(k), keptNear = pl.filter(near), far = pl.filter(p => !near(p));
        const uniform = stride(pl, f), budget = Math.max(uniform.length, keptNear.length);
        const farBudget = Math.max(0, budget - keptNear.length);
        const farOut = farBudget <= 0 || !far.length ? [] : (farBudget >= far.length ? far : stride(far, farBudget / far.length).slice(0, farBudget));
        const out = keptNear.concat(farOut);
        byKey.set(k, out.length ? out : pl.slice(0, 1));
      });
    }
    // l20q H2: CUTS trisCap = thin decor + clutter placements evenly (stride sampling, >= 1 per key, so draws are unchanged) until the
    // fuller decor/clutter tris fit the cap. Instanced meshes draw every instance whenever the bounding sphere is in view, so this is the only lever.
    let thinned = null;
    if (cut.trisCap || cut.trisCut) { const tpi = keys.map((k, ki) => P[ki].reduce((a, pt) => a + (pt.geo.index ? pt.geo.index.count : pt.geo.attributes.position.count) / 3, 0));
      const thin = k => /^fuller\/(clutter|decor)\//.test(k) && byKey.has(k);
      const near = p => Math.hypot((p[0] || 0) - (homeXZ[0] || 0), (p[1] || 0) - (homeXZ[1] || 0)) <= SPAWN_R;
      const canopy = k => FOLIAGE_RE.test(k) || /bush-flowering/.test(k);
      let tT = 0; keys.forEach((k, ki) => { if (thin(k)) tT += tpi[ki] * byKey.get(k).length; });
      const cap = cut.trisCap || Math.max(0, tT - cut.trisCut); // l20r: trisCut = take n tris off whatever this tier builds (Low/High differ)
      if (tT > cap) { const f = cap / tT; thinned = { before: Math.round(tT), f: +f.toFixed(3) };
        // l20w: never stride away spawn/canopy foliage or flowering bushes (Squid: bramble mid-left). Cut far/non-canopy first.
        keys.forEach(k => { if (!thin(k)) return; const pl = byKey.get(k);
          if (canopy(k)) { const keptNear = pl.filter(near), far = pl.filter(p => !near(p));
            const farOut = far.filter((_, i) => Math.floor((i + 1) * f) > Math.floor(i * f));
            const out = keptNear.concat(farOut); byKey.set(k, out.length ? out : pl.slice(0, 1)); }
          else { const out = pl.filter((_, i) => Math.floor((i + 1) * f) > Math.floor(i * f)); byKey.set(k, out.length ? out : pl.slice(0, 1)); }
        });
        let t2 = 0; keys.forEach((k, ki) => { if (thin(k)) t2 += tpi[ki] * byKey.get(k).length; }); thinned.after = Math.round(t2); } }
    root = new THREE.Group(); root.name = 'fullerDecor:' + levelId;
    const M = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    let draws = 0, inst = 0, buckets = 0; const imsByKey = new Map(), slots = new Map(); // slots: key -> per placement [{ im, i }] (fade kits)
    const mk = (part, n, key) => { const im = new THREE.InstancedMesh(part.geo, part.mat, n); im.name = 'fuller:' + key.split('/').pop(); im.castShadow = false; im.receiveShadow = true; im.userData.fullerDecor = true; im.userData.noOutline = true; return im; };
    const bandUp = [];
    keys.forEach((key, ki) => {
      const pl = key === (lm && lm.key) && !byKey.has(key) ? [[lm.x, lm.z, lm.s ?? 1, lm.yaw || 0]] : byKey.get(key);
      const bi = bandKeys.indexOf(key);
      if (bi >= 0 && PF[bi].length) { // l20s camera band: near + far InstancedMesh pair; fades go through a shim (placement index -> hidden)
        const n = pl.length, W = pl.map(([x, z, s, yaw, yo, sy, sl]) => { const w = L2W(x, z, yo || 0); V.set(w.x, w.y, w.z); Q4.setFromAxisAngle(Y, yaw); S.set(s * (sl || 1), s * (sy || 1), s); return { x: w.x, z: w.z, m: M.compose(V, Q4, S).clone() }; });
        const nearI = P[ki].map(part => ({ im: mk(part, n, key), m4: part.m4 })), farI = PF[bi].map(part => ({ im: mk(part, n, key + '-far'), m4: part.m4 }));
        const hidden = new Uint8Array(n), base = W.map(w => w.m.clone().multiply(P[ki][0].m4)), T4 = new THREE.Matrix4();
        // l20t F: 1.5 m hysteresis (near→far at band+1.5, far→near at band) + at most 3 flips/tick so a 12 m hard swap doesn't pop all at once
        const nearOf = new Uint8Array(n); nearOf.fill(255); // 255 = unset, 1 = near, 0 = far
        let lx = 1e9, lz = 1e9, dirty = true, lastF = -1, pending = false;
        const upd = (cam, f) => { if (f === lastF) return; lastF = f; const cx = cam.position.x, cz = cam.position.z; if (!dirty && !pending && Math.hypot(cx - lx, cz - lz) < 0.75) return; lx = cx; lz = cz; dirty = false;
          const IN = KL.band, OUT = KL.band + 1.5, IN2 = IN * IN, OUT2 = OUT * OUT;
          let a = 0, b = 0, flipped = 0;
          for (let i = 0; i < n; i++) { if (hidden[i]) continue; const dx = W[i].x - cx, dz = W[i].z - cz, d2 = dx * dx + dz * dz;
            let near;
            if (nearOf[i] === 255) { near = d2 < IN2; nearOf[i] = near ? 1 : 0; }
            else {
              const curN = nearOf[i] === 1;
              near = curN ? d2 < OUT2 : d2 < IN2;
              if (near !== curN) { if (flipped >= 3) near = curN; else { nearOf[i] = near ? 1 : 0; flipped++; } }
            }
            for (const q of near ? nearI : farI) q.im.setMatrixAt(near ? a : b, T4.multiplyMatrices(W[i].m, q.m4)); if (near) a++; else b++; }
          pending = flipped >= 3;
          for (const q of nearI) { q.im.count = a; q.im.instanceMatrix.needsUpdate = true; } for (const q of farI) { q.im.count = b; q.im.instanceMatrix.needsUpdate = true; } };
        for (const q of [...nearI, ...farI]) { q.im.frustumCulled = false; q.im.count = 0; q.im.onBeforeRender = (r, sc, cam) => { if (cam && cam.isPerspectiveCamera) upd(cam, r.info.render.frame); }; root.add(q.im); draws++; if (!imsByKey.has(key)) imsByKey.set(key, []); imsByKey.get(key).push(q.im); }
        inst += n; bandUp.push(upd);
        const shim = { setMatrixAt: (i, m) => { const h = m.elements[0] === 0 && m.elements[5] === 0 ? 1 : 0; if (hidden[i] !== h) { hidden[i] = h; dirty = true; } }, getMatrixAt: (i, m) => m.copy(base[i]), instanceMatrix: {} };
        slots.set(key, pl.map((_, i) => [{ im: shim, i }])); return; }
      // l20s: wall-kit keys split into KL.bucket-sized cells (one InstancedMesh per cell per part) so far cells cull; everything else = 1 cell
      const cells = new Map(), bk = KL.bucket && /^fuller\/walls\//.test(key) ? KL.bucket : 0;
      pl.forEach((p, i) => { const c = bk ? Math.floor(p[0] / bk) + ':' + Math.floor(p[1] / bk) : '0'; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(i); });
      const sl0 = pl.map(() => []); slots.set(key, sl0); if (cells.size > 1) buckets += cells.size;
      for (const part of P[ki]) for (const idxs of cells.values()) {
        const im = new THREE.InstancedMesh(part.geo, part.mat, idxs.length); im.name = 'fuller:' + key.split('/').pop();
        im.castShadow = false; im.receiveShadow = true; im.userData.fullerDecor = true; im.userData.noOutline = true;
        idxs.forEach((pi, i) => { const [x, z, s, yaw, yo, sy, sl] = pl[pi]; const w = L2W(x, z, yo || 0); V.set(w.x, w.y, w.z); Q4.setFromAxisAngle(Y, yaw); S.set(s * (sl || 1), s * (sy || 1), s); M.compose(V, Q4, S).multiply(part.m4); im.setMatrixAt(i, M); sl0[pi].push({ im, i }); });
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox?.(); im.frustumCulled = true;
        root.add(im); draws++; inst += idxs.length; if (!imsByKey.has(key)) imsByKey.set(key, []); imsByKey.get(key).push(im);
      }
    });
    const kitOf = (key, idx) => slots.get(key)[idx].map(({ im, i }) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return { im, i, base: m }; });
    group.add(root);
    const A2 = anchor();
    for (const { r, pcs } of runRecs) { if (!pcs.every(p => (imsByKey.get(p.key) || []).length)) continue;
      for (const im of r.ims) im.visible = false;
      for (const e of r.fadeEs) { const zc = (e.z0 + e.z1) / 2 - A2.z; let best = pcs[0]; for (const p of pcs) if (Math.abs(p.z - zc) < Math.abs(best.z - zc)) best = p;
        e.kit = kitOf(best.key, best.idx); } }
    for (const { wv, keys: ks } of wallRecs) if (ks.every(k => (imsByKey.get(k) || []).length)) wv.m.visible = false;
    for (const { wv, pcs } of shortRecs) { if (!pcs.every(p => (imsByKey.get(p.key) || []).length)) continue; wv.m.visible = false; if (wv.cap) wv.cap.visible = false;
      if (wv.fade) wv.fade.kit = pcs.flatMap(p => kitOf(p.key, p.idx)); }
    { const rk = ['fuller/walls/hedge-2m-h1.6', 'fuller/walls/hedge-2m-h1.6-far'].filter(k => byKey.has(k)); // l20s: near and/or far rim pieces
      if (R.length && rk.length && rk.every(k => (P[keys.indexOf(k)] || []).length)) for (const r of R) r.m.visible = false; }
    info = { levelId, keys: keys.length, draws, inst, tier: tn, shortWalls: shortRecs.length, thinned, windows: winUsed.size + '/' + wins.length, kitLod: KL.far || KL.top || KL.bucket || KL.rim || KL.band ? KL : null, buckets, band: bandKeys.map(k => k.split('/').pop()) };
    if (typeof window !== 'undefined') window.__fullerDecor = info;
    try { style?.(root); } catch (e) {} // l20t (Beans): style fuller IMs on build (same as zones styleNew) so they aren't left un-pastelled/neon until the periodic styleScene sweep
    return info;
  }
  return { build, clear, get info() { return info; }, get root() { return root; } };
}
