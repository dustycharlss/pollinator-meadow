import * as THREE from 'three';
import { SPECIES, SPECIES_ORDER, STAGE_AT, WORLD_R, ZONES, WATER_Y, inWater } from './data.js';
import { ABILITIES, abilityFx } from './abilities.js';
import { buildMeadow } from './meadow.js';
import { buildWorld, heightAt, meadowHeightAt, setZoneHeight, timeU, POLS, polOf } from './world.js';
import { buildRiders, buildAmbient, updateFlaps, buildSkinRider } from './creatures.js';
import { SKINS, SKIN_BASE, SKIN_INFO, skinOfCls, skinOf, skinName, skinEm, setSkin, skinText } from './skins.js';
import { buildGroundAmbient, animateGround, animateBirdWings, isBird, playOneShot, stepOneShot, SPECIAL_CLIP } from './animals.js';
import { buildNests } from './nests.js';
import { createInput, composeSources } from './input.js';
import { createSlots } from './slots.js';
import { createNet } from './net/session.js';
import { ONLINE_ENABLED, isOnlineDev, canShowFriendsStation } from './net/flags.js';
import { createLobby, ANIMAL_OF } from './net/lobby.js';
import { createLevelFlow } from './net/level-flow.js';
import { installOnlineArt } from './net/art.js';
import { emoteOf, EMOTE_SHOW } from './net/emotes.js';
import './online.css';
import { onAssets, iconUrl, ico } from './assets.js';
import { createWheels } from './wheels.js';
import { createHomeInd } from './homeind.js';
import { createAudio } from './audio.js';
import { loadMany } from './models.js';
import { flightStep, PAT_NAME } from './flight.js';
import { buildCoop, badge } from './coop.js';
import { SPECIAL as SPECIAL0 } from './journal.js';
import { FEATURES } from './features.js';
import { createHelpers, HIRE, HIRE_ORDER, HIRE_MAX } from './helpers.js';
import { createHazards } from './hazards.js';
import { createRivals } from './rivals.js';
import { createGoals } from './goals.js';
import { createOnboarding } from './onboarding.js';
import { createItems } from './items.js';
import { createCosmetics, EMOTES } from './cosmetics.js';
import { createValley, PATCHES, HEAL_PACKUP, ACT1_PATCHES, ACT2_PATCHES, ACT3_PATCHES, ACT1_IDS, HUB_ID, HUB_FRIENDS, testUnlock, LEVEL_GATES_ENABLED } from './valley.js';
import { createZones, hasLevel } from './zones.js';
import { createMapScreen } from './map-screen.js';
import { showIntroCard, dismissIntroCard, preloadIntroCard, hasIntroCard, introCardId } from './intro-card.js';
import { bindVoice, presentLevelTips, preloadTips, fillHowTips, dismissLevelTips } from './tips-ui.js';
import { noteInteractTip, seenInteractTip, markInteractTip, resetInteractTips, TIP_MS, interactTipsState } from './interact-tips.js';
import { CLIP, inRoute } from './declutter.js';
import { createLook } from './look.js';
import { comfortCamFlags } from './openworld-comfort.js';
import { createOpenWorld, placesJournalList } from './openworld.js';
import { createCritters } from './critters.js';
// Adventure refocus (Nov 9): build mode, species buildings, resource economy, Command wheel/helper AI,
// heal meter + Pack Up gate are cut. Levels end when their goal is met. Petals are the score.
export const ADVENTURE = true;
document.body.classList.toggle('adv', ADVENTURE);
let openWorld = null, wantOpenWorld = false;
import { createOutlines, OUTLINE_SELF } from './outline.js';
import CRIT_J from './critter-journal.json';
import { CLASSES, CLASS_OF, CLASS_ORDER, classOf, badgeImg, setColorBlind } from './classes.js';
import { createCrew, STARTER_CREW, SKILLS, crewTags, priceForCrew, isFlyer, crewValid } from './crew.js';
import { createContests } from './contests.js';
import { createPackUp } from './packup.js';
import { paintValleyMap, setHealArt, playPackupBurst } from './valley-art.js';
const SPECIAL = FEATURES.teamFoods ? SPECIAL0 : [];
import { ANIMAL_FACTS, MOMENTS } from './moments.js';
import { SEASONS_ENABLED, SEASONS, SEASON_INFO, SU, LOOK, patchSeason, createClock, nightOf, warmOf, NIGHT_T, DAY_T, DUSK_T } from './seasons.js';
import { buildWeather } from './weather.js';
import { armShaderFallback, installFallbackHooks, skipCustomShaders, isCaveLevel } from './l20-fallback.js';
import { createGear, GEAR, SLOTS, SLOT_LABEL, RANGE_M, SPEED_M, DRAIN_M, RECH_M, capBonus, costOf, ringMult } from './gear.js';
import { buildBabies } from './babies.js';
import { ACT } from './creatures.js';
import { createTerritory } from './territory.js';
import { createBuild, BUILD_ORDER, CATALOG, RES_KEYS, RES_ICON, RES_OF, buildInfo, TIER_LOOK, BUILDS_OF } from './build.js';
import { createTiers, KID } from './tiers.js';
let tiers = null;
import { track as fdTrack, slotRect as fdSlot } from './frontdoor.js';
import { createRound, LENGTHS, CATS, loadSettings, saveSettings, bests, setBest, savedRound, clearRound, wipeAll } from './round.js';
import { createAdmin } from './admin.js';
import { ARCH, priceFor, barsHtml, SIZE_NAME, statBars } from './species.js';
import { createTech, TREES, TIER, nodeOf } from './tech.js';
import { mapWhenReady } from './tex.js';
import { lodTick, lodSummary, setLodLite } from './lod.js';

const $ = id => document.getElementById(id);
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
const QUALITY = isMobile ? 0.55 : 1;
const canvas = $('c');
if (new URLSearchParams(location.search).has('failtest')) {
  const err = new Error('failtest: forced boot error');
  window.__bootFail?.(err);
  throw err;
}
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  if (!gl) throw new Error('WebGL context was not created');
  if (typeof WebGL2RenderingContext !== 'undefined' && !(gl instanceof WebGL2RenderingContext)) {
    throw new Error('WebGL2 is not available');
  }
} catch (e) {
  window.__bootFail?.(e);
  throw e;
}
window.__bootProgress?.();
// During boot, surface shader compile/link failures in the loader fail UI.
renderer.debug.checkShaderErrors = true;
renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const msg = [
    'Shader compile or link failed',
    (gl.getProgramInfoLog(program) || '').trim(),
    'vertex: ' + (gl.getShaderInfoLog(vs) || '').trim(),
    'fragment: ' + (gl.getShaderInfoLog(fs) || '').trim(),
  ].filter(Boolean).join('\n');
  console.error(msg);
  // Safety net: swap to Squid's phone-safe kit and keep booting instead of failing the loader.
  armShaderFallback(msg);
};
canvas.addEventListener('pointerdown', ev => { try { if (playing && !paused && critters && critters.pick) critters.pick(ev.clientX, ev.clientY, camera, innerWidth, innerHeight); } catch (e) {} }, { passive: true }); // l20p: tap a critter to spot it
canvas.addEventListener('webglcontextlost', ev => {
  ev.preventDefault();
  if (!window.__bootReady) window.__bootFail?.(new Error('WebGL context lost during load'));
});
// art pass: pixel ratio + tone mapping now come from look.js / perf.js tiers (phones capped at 1.5, Neutral tone mapping)
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const DAYFOG = new THREE.Color(0xb9d8ee), NIGHTFOG = new THREE.Color(0x0b1233), MOON_KEY = new THREE.Vector3(-45, 95, -35), MOOD_L = new THREE.PointLight(0xb8ccff, 0, 16, 1.2), MOOD_FILL = new THREE.HemisphereLight(0xc8b8ea, 0x1a2448, 0);
scene.fog = new THREE.Fog(DAYFOG.clone(), 70, 300);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 700);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a8a4a, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.4); sun.position.set(60, 120, 40); scene.add(sun);
const look = createLook({ renderer, scene, camera, hemi, sun, isMobile, getPlayer: () => (typeof P !== 'undefined' && P && P[cur]) ? P[cur] : null });
document.documentElement.classList.add('comfort246');
try { look.setComfort({ bloom: false, maxRgb: 246 / 255 }); } catch (e) {}

const audio = createAudio();
const input = createInput(canvas);
const SAVE_KEY = 'pollinator-meadow-v1';
let save = { units: {}, species: 'bee', dew: [], coop: { stage: {} }, journal: {} }; try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {}
save.critterSeen = save.critterSeen || {}; // l20p critter journal: { kind: { first, count } }
save.pos = save.pos || {}; save.coop = save.coop || { stage: {} }; save.coop.stage = save.coop.stage || {}; save.journal = save.journal || {};
save.gear = save.gear || {}; for (const id of SPECIES_ORDER) { const g = save.gear[id] = save.gear[id] || { t: [0, 0, 0], bank: save.units[id] || 0 }; g.t = (g.t || [0, 0, 0]).map(v => Math.max(0, Math.min(3, v | 0))); g.bank = g.bank || 0; }
const settings = loadSettings();
let NEWFLAG = null; try { const v = sessionStorage.getItem('pm-auto'); if (v) { sessionStorage.removeItem('pm-auto'); NEWFLAG = JSON.parse(v); } } catch (e) {}
if (NEWFLAG) clearRound();
const savedR = savedRound();
if (!savedR) { save.units = {}; save.pos = {}; save.dew = []; save.coop = { stage: {} }; } // a fresh round starts with fresh nests
const roundDone = savedR ? (savedR.roundDone || {}) : {};
let noSave = false;
const savePos = () => { for (const id of SPECIES_ORDER) { const q = P[id]; if (q && isFinite(q.x + q.y + q.z)) save.pos[id] = [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), +q.yaw.toFixed(2)]; } };
let clockSnap = null; // S4: snapshot of clock.t / speed while a Master Bell level owns the clock (not written to the save)
const persist = () => { if (noSave) return; savePos(); const snap = clock.serialize(); if (clockSnap) snap.t = +clockSnap.t.toFixed(4); save.clock = snap; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

// polish2: Squid textless launch splash — title, "Loading…" text and the 9-slice bar placed over the cover art (README layout, CSS px of the 390x844 / 844x390 art)
const LS = { portrait: { w: 390, h: 844, title: [195, 420, 32], txt: [195, 640], bar: [75, 656] }, landscape: { w: 844, h: 390, title: [422, 222, 30], txt: [422, 276], bar: [302, 292] } };
function layoutSplash() {
  const L = document.getElementById('load'); if (!L) return;
  const W = innerWidth, H = innerHeight, m = W > H ? LS.landscape : LS.portrait, s = Math.max(W / m.w, H / m.h), ox = (W - m.w * s) / 2, oy = (H - m.h * s) / 2;
  const at = (el, x, y) => { el.style.left = (ox + x * s) + 'px'; el.style.top = (oy + y * s) + 'px'; };
  const t = L.querySelector('.lsTitle'), tx = L.querySelector('.lsTxt'), b = L.querySelector('.lsBar');
  at(t, m.title[0], m.title[1]); t.style.fontSize = (m.title[2] * s) + 'px'; at(tx, m.txt[0], m.txt[1]); tx.style.fontSize = (15 * s) + 'px';
  at(b, m.bar[0], m.bar[1]); b.style.transform = `scale(${s})`;
}
layoutSplash(); addEventListener('resize', layoutSplash);
// real load progress: each boot stage owns a slice of the bar; inside a slice, the bar follows three's loading manager (models, textures, HDR)
let ldP = 0, ldStage = 0, ldNext = 0.05;
const ldShow = p => { ldP = Math.max(ldP, Math.min(1, p)); const b = $('loadBar'); if (!b) return; b.style.width = (18 + ldP * 214) + 'px'; b.parentNode.setAttribute('aria-valuenow', Math.round(ldP * 100)); };
const LD_STAGES = [0, 0.05, 0.25, 0.3, 0.7, 0.85, 1];
THREE.DefaultLoadingManager.onProgress = (url, done, total) => { if (total > 0) ldShow(ldStage + (ldNext - ldStage) * 0.9 * done / total); };
function setLoad(p, txt) { ldStage = Math.max(ldStage, p); ldNext = LD_STAGES.find(v => v > ldStage + 1e-6) ?? 1; ldShow(p); if (txt) $('loadTxt').textContent = txt; window.__bootProgress?.(); }
let critters = null; // art pass: ambient critters per level (critters.js)
let shopBase = 0, shopT = 0, gearFx, shopOpen = false, shopPv = [0, 0, 0], shopSel = 0, world, riders, nests, ambient, groundAmb, stars, moon, shadow, fx, coop, meadow; const shadows = {}, marks = {};
const state = {};
const NEEDED = ['bee', 'bumblebee', 'butterflyB', 'hummingbird', 'moth', 'bat', 'beehive', 'honeycomb', 'twig', 'acorn', 'strawberry', 'raccoonQ', 'opossum', 'bearB', 'robinJ', 'beeRig']; // l20r: beeRig = Squid's node-rigged bee with clips (rider only; ambient bees keep 'bee')

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 70 : 62; camera.updateProjectionMatrix();
  world && world.resize(h * renderer.getPixelRatio(), camera.fov); look.resize();
}
addEventListener('pagehide', () => persist()); document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
addEventListener('resize', resize); addEventListener('orientationchange', resize);

// ---------- home abilities (unlocked by home stage-ups) ----------
const abCache = {};
function abOf(id) {
  const st = nests ? nests[id].stage : 0; let c = abCache[id];
  const gt = save.gear[id].t, gk = gt.join('');
  const sk = build ? build.storageCount() : 0, tv = tech ? tech.ver : 0, nb = night > 0.5 ? 1 : 0, eb = round && round.running && round.elapsed < round.total / 3 ? 1 : 0;
  if (!c || c.st !== st || c.gk !== gk || c.sk !== sk || c.tv !== tv || c.nb !== nb || c.eb !== eb) {
    const T = tech ? tech.fx(id) : null, A = ARCH[id] || {};
    const sm = (T ? T.spd * (nb ? T.night : 1) * (eb ? T.early : 1) : 1) * (nb ? (A.night || 1) : 1);
    const f = abilityFx(id, st), sp = SPECIES[id], m0 = sp.mv, mv = Object.assign({}, m0, { run: m0.run * f.run * SPEED_M[gt[1]] * sm });
    if (m0.fly) mv.fly = Object.assign({}, m0.fly, { drain: m0.fly.drain * f.drain * DRAIN_M[gt[1]] * (T ? T.drain : 1), rech: m0.fly.rech * RECH_M[gt[1]] * (T ? T.rech : 1) }, m0.fly.speed ? { speed: m0.fly.speed * f.speed * sm } : {});
    const rm = T ? T.reach : 1;
    c = abCache[id] = { st, gk, sk, tv, nb, eb, fx: f, T, mv, sm, cap: sp.carry + f.carry + capBonus(sp.carry, gt[2]) + sk + (T ? T.cap + T.larder * sk : 0), reach: sp.reach * f.reach * RANGE_M[gt[0]] * rm, dig: (sp.dig || 0) * f.reach * RANGE_M[gt[0]] * rm, pick: T ? T.pick : 0, hover: !!(T && T.hover), autodig: !!(T && T.autodig), pts: T ? T.pts : 1, conv: T ? T.conv : [] };
  }
  if (items && items.capMul() !== 1) return Object.assign({}, c, { cap: Math.round(c.cap * items.capMul()) });
  return c;
}
// ---------- carry ring: a radial progress ring on the ground around the animal (replaces the old carry bar) ----------
let ringShown = 0, ringMesh = null;
function buildRing() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    uniforms: { uFill: { value: 0 }, uColor: { value: new THREE.Color('#ffd23f') }, uIn: { value: 0.7 }, uOut: { value: 0.82 }, uPulse: { value: 0 }, uFull: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz * vec2(1.0, -1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uFill,uIn,uOut,uPulse,uFull; uniform vec3 uColor;
      void main(){ float r = length(vP); float a = atan(vP.x, vP.y); if (a < 0.0) a += 6.2831853; float f = a / 6.2831853;
        float aa = 0.02; float band = smoothstep(uIn - aa, uIn + aa, r) * (1.0 - smoothstep(uOut - aa, uOut + aa, r));
        float fillM = 1.0 - smoothstep(uFill - 0.004, uFill + 0.004, f); fillM *= step(0.001, uFill);
        vec3 col = clamp(mix(uColor * 1.25, vec3(1.0, 0.86, 0.35), 0.5), 0.0, 1.0); vec3 c = mix(vec3(1.0), col, fillM);
        float al = band * mix(0.45, 1.0, fillM);
        float glow = exp(-abs(r - (uIn + uOut) * 0.5) * 9.0) * uFull * (0.25 + 0.35 * uPulse);
        c = mix(c, vec3(1.0, 0.96, 0.7), uFull * (0.35 + 0.4 * uPulse) * fillM);
        al = max(al, glow * (1.0 - smoothstep(0.98, 1.0, r)));
        if (al < 0.01) discard; gl_FragColor = vec4(c, al); }` });
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); return mesh;
}
let ringK = 1, ringR = 1.4;
function viewTiers(id) { return shopOpen && id === cur ? shopPv : save.gear[id].t; }
function updateRing(p, sp, t, dt) {
  if (!ringMesh) return;
  const u = ringMesh.material.uniforms, target = Math.min(1, p.carried / abOf(cur).cap), full = p.carried >= abOf(cur).cap ? 1 : 0;
  ringShown += (target - ringShown) * Math.min(1, dt * 9); if (Math.abs(target - ringShown) < 0.002) ringShown = target;
  ringK += (ringMult(viewTiers(cur)[0]) - ringK) * Math.min(1, dt * 8); const R = (0.3 * sp.size + 1.05) * ringK, Q = R * 1.45; ringR = R;
  ringMesh.visible = playing; ringMesh.position.set(p.x, (p.floorY ?? p.y) + 0.1, p.z); ringMesh.scale.setScalar(Q);
  u.uIn.value = (R - 0.24) / Q; u.uOut.value = R / Q; u.uFill.value = ringShown; u.uColor.value.set(sp.color); u.uFull.value += (full - u.uFull.value) * Math.min(1, dt * 6); u.uPulse.value = 0.5 + 0.5 * Math.sin(t * 5);
}

// ---------- stamina ring: second hoop around the character (cyan); HUD bar removed ----------
let stamMesh = null, stamShown = 1;
function buildStamRing() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    uniforms: { uFill: { value: 1 }, uColor: { value: new THREE.Color('#7fd8ff') }, uIn: { value: 0.7 }, uOut: { value: 0.82 }, uPulse: { value: 0 }, uTired: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz * vec2(1.0, -1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uFill,uIn,uOut,uPulse,uTired; uniform vec3 uColor;
      void main(){ float r = length(vP); float a = atan(vP.x, vP.y); if (a < 0.0) a += 6.2831853; float f = a / 6.2831853;
        float aa = 0.02; float band = smoothstep(uIn - aa, uIn + aa, r) * (1.0 - smoothstep(uOut - aa, uOut + aa, r));
        float fillM = 1.0 - smoothstep(uFill - 0.004, uFill + 0.004, f); fillM *= step(0.001, uFill);
        vec3 col = mix(uColor, vec3(1.0, 0.55, 0.45), uTired);
        vec3 c = mix(vec3(0.15, 0.22, 0.28), col * 1.15, fillM);
        float al = band * mix(0.35, 0.95, fillM);
        if (al < 0.01) discard; gl_FragColor = vec4(c, al); }` });
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); return mesh;
}
function updateStamRing(p, sp, t, dt) {
  if (!stamMesh) return;
  const fly = !!(sp.mv && sp.mv.fly);
  const target = fly ? Math.max(0, Math.min(1, p.stam)) : 1;
  stamShown += (target - stamShown) * Math.min(1, dt * 10); if (Math.abs(target - stamShown) < 0.002) stamShown = target;
  // sit just outside the carry hoop
  const R = ringR + 0.28, Q = R * 1.45;
  stamMesh.visible = playing && fly; // only flyers drain stamina
  stamMesh.position.set(p.x, (p.floorY ?? p.y) + 0.08, p.z); stamMesh.scale.setScalar(Q);
  const u = stamMesh.material.uniforms;
  u.uIn.value = (R - 0.18) / Q; u.uOut.value = R / Q; u.uFill.value = stamShown;
  u.uTired.value += (((p.tired || stamShown < 0.15) ? 1 : 0) - u.uTired.value) * Math.min(1, dt * 6);
  u.uPulse.value = 0.5 + 0.5 * Math.sin(t * 6);
}

// ---------- player ----------
const P = {}; // per-species state
function initPlayer(id) {
  const n = SPECIES[id].nest, a = Math.atan2(n.z, n.x) + 0.5;
  const x = n.x + Math.cos(a) * 15, z = n.z + Math.sin(a) * 15;
  P[id] = { x, z, y: heightAt(x, z), yaw: Math.atan2(n.x - x, n.z - z), vx: 0, vz: 0, vy: 0, grounded: true, coyote: 0, buf: 0, jumpsLeft: 0, airT: 0, flapArmed: true, flapping: false, jumpUp: false, stam: 1,
    carried: 0, boostT: 0, boostCd: 0, digT: 0, digCd: 0, t: 0, speed: 0, fl: null, sneak: false };
  const q = save.pos && save.pos[id]; // animals stay where you parked them, even across reloads
  if (q && isFinite(q[0] + q[1] + q[2]) && Math.hypot(q[0], q[2]) < WORLD_R - 4) { const P0 = P[id]; P0.x = q[0]; P0.z = q[2]; P0.y = Math.max(q[1], heightAt(q[0], q[2])) + 0.6; P0.yaw = q[3] || 0; P0.grounded = false; }
}
SPECIES_ORDER.forEach(initPlayer);
const clock = createClock(save.clock); let weather, babies; const wxCol = new THREE.Color(), tmpC = new THREE.Color(), tmpC2 = new THREE.Color(), SW = [0, 0, 0, 0];
let lead = (settings.lead && SPECIES[settings.lead]) ? settings.lead : 'bee', tech = null, techOpen = false;
let valley = null, crew = null, contests = null, packup = null;
let valleySession = null; // { patchId } when playing a valley patch
let healAmt = 0; // 0..1
let zones = null;
let outlines = null; const outlineCands = []; // l20p
const price = total => {
  if (valleySession && crew && !crew.arcade) return crew.price(total);
  return priceFor(lead, total);
};
let cur = 'bee', night = 0, curNight = false, cam = { yaw: 0, pitch: 0.35, fx: 0, fy: 0, fz: 0, fov: 62, hold: 0, zoom: 1, zoomT: 1, offX: 0, offY: 0, offXT: 0, offYT: 0 };
input.getCamYaw = () => cam.yaw;
input.getSneak = () => !!(zones && zones.sneakOn && zones.sneakOn());
const slots = createSlots({ getCur: () => cur });
let net = null;
(function bootSlots() {
  const n = +new URLSearchParams(location.search).get('slots') || 1;
  if (n >= 2) {
    if (input.keyboard && input.keyboard.hub) input.keyboard.hub.useAllHooks = false;
    const yaw = () => cam.yaw;
    const active = () => input.active;
    const left = composeSources([input.keyboard.left, input.touch, input.gamepad], { id: 'p1', isActive: active, getCamYaw: yaw });
    const right = composeSources([input.keyboard.right], { id: 'p2', isActive: active, getCamYaw: yaw });
    slots.setupDebug2({ left, right });
  } else {
    slots.setupSolo(cur, input);
  }
})();


// species voice on switch (integration-map species.*.voice); fallback blip
const VOICE = { bee: 'bee-buzz-short', bumblebee: 'bee-buzz-short', hummingbird: 'hummingbird-hum', bat: 'bat-squeak', raccoon: 'raccoon-chitter', robin: 'robin-chirp', opossum: 'possum-chitter', bear: 'bear-happy-grunt', butterfly: 'butterfly-flutter', moth: 'moth-flutter' };
const voiceT = {}; // species voice, throttled per species so hire/deposit/switch don't spam it
function voice(id, vol = 0.35, gap = 5) { const t = performance.now() / 1000; if (!VOICE[id] || t - (voiceT[id] ?? -99) < gap) return false; voiceT[id] = t; audio.sample('species/' + VOICE[id], vol); return true; }
function selectSpecies(id, first) {
  if (shopOpen) return;
  if (rts.possessed && !first && id !== rts.possessed.sp) releaseHelper();
  const prev = cur; cur = id; save.species = id; persist(); input.jump = false; if (slots) slots.onSwap(id);
  if (!first && prev !== id) { cam.swoop = 1.3; voice(id, 0.4, 0.6) || VOICE[id] || audio.blip(6); fx.burst(P[id].x, P[id].y + 2.2, P[id].z, 16, 4); }
  const sp = SPECIES[id], p = P[id];
  $('spEm').textContent = skinEm(id); $('spName').textContent = skinName(id); $('actTxt').textContent = sp.actName; $('actEm').textContent = sp.actEmoji; /* stamChip hidden — stamina is a world ring */
  if (sp.nocturnal !== curNight && !(zones && zones.timeLocked && zones.timeLocked())) setNight(sp.nocturnal, true);
  journalUnlock('a:' + id, sp.name);
  world.sparkle.setSpecies(id, performance.now() / 1000);
  if (first) { cam.yaw = p.yaw; cam.fx = p.x; cam.fz = p.z; cam.fy = p.y; } cam.pitch = 0.35; fxColor(sp.color); buildTray(); coopTipT = 0;
  updateHud(); if (looks) looks.apply(riders[id]); if (!first) toast(ADVENTURE ? `${skinEm(id)} ${skinName(id)}` : `${sp.emoji} ${sp.name}${sp.mv.fly ? ' · ' + PAT_NAME[id] : ''}`, 2200);
  buildCards(); setActLabel(); if (build && build.active) renderBTray(true);
}
function setNight(v, auto) { clock.set(v ? NIGHT_T : DAY_T); if (!auto) state.skipT = 0; syncNightFlag(); }
// S4 Master Bell: dusk is 18.7/24 (warmOf already strong). Day/night keep today's snap. holdClock freezes and restores the pre-level clock; serialize uses the snapshot.
function setTimeOfDay(mode, auto = true) {
  if (mode === 'dusk') clock.set(DUSK_T);
  else clock.set(mode === 'night' ? NIGHT_T : DAY_T);
  if (!auto) state.skipT = 0;
  syncNightFlag();
}
function holdClock(on) {
  if (on) { if (!clockSnap) clockSnap = { t: clock.t, speed: clock.speed }; clock.speed = 0; }
  else if (clockSnap) { clock.t = clockSnap.t; clock.speed = clockSnap.speed; clockSnap = null; syncNightFlag(); }
}
function syncNightFlag() { const v = nightOf(clock.t) > 0.5; if (v === curNight) return; if (state.musicLive) { moodOver = v ? 'dusk' : 'morning'; moodOverT = performance.now() / 1000 + 26; } curNight = v; $('bNight').textContent = v ? '☀️ Switch to day' : '🌙 Switch to night'; }

// ---------- HUD ----------
let toastT = 0, toastDoc = null, tipT = 0;
/* l20n: first-time tips live in their own #tipBox so a later toast (e.g. "… solved!") can't clear them.
   The tip sits just below the toast when both are up, so they never overlap. */
function layoutTip() {
  const b = $('tipBox'); if (!b || !b.classList.contains('on')) return;
  const t = $('toast'); let top = 0;
  if (t && t.classList.contains('on') && getComputedStyle(t).display !== 'none') { const r = t.getBoundingClientRect(); if (r.height > 0) top = Math.round(r.bottom + 8); }
  // l20p: while the tip is up it only ever moves DOWN (to clear a new toast), never back up when the toast hides, so the ×
  // does not jump out from under a finger (T1: a missed × tap no longer closes the tip through the world tap).
  const cur = parseInt(b.style.top, 10) || 0; if (top > cur) b.style.top = top + 'px';
}
function dismissTip(byUser) {
  // l20p T1: a close before the tip has been visible 2 s does not save the kind (it shows again next time);
  // a close at 2 s or later (or the 10 s timeout) saves it.
  if (tipPend) { if (performance.now() - tipPend.at >= 2000) commitTip(); else { clearTimeout(tipPend.t); tipPend = null; } }
  const b = $('tipBox'); if (b) { b.classList.remove('on'); b.replaceChildren(); b.style.top = ''; }
  if (tipT) { clearTimeout(tipT); tipT = 0; }
  if (toastDoc) { const tb = $('tipBox'); if (tb) tb.removeEventListener('pointerdown', toastDoc); toastDoc = null; }
}
function dismissToast() {
  const t = $('toast');
  t.classList.remove('on', 'tipBox'); t.replaceChildren(); t.style.pointerEvents = '';
  if (toastT) { clearTimeout(toastT); toastT = 0; }
  layoutTip();
}
function toast(msg, ms = 2400) {
  if (openWorld && openWorld.active && openWorld.holdToast && openWorld.holdToast(msg, ms)) return;
  const t = $('toast'); const hostOnly = msg === 'Only the host can start a level';
  t.replaceChildren(); t.classList.remove('tipBox'); t.style.pointerEvents = '';
  if (hostOnly) { t.classList.add('olToastHost'); const im = document.createElement('img'); im.className = 'olToastBadge'; im.src = (import.meta.env.BASE_URL || './') + 'ui/online/host/badge-host-only.png'; im.alt = ''; t.append(im, document.createTextNode(skinText(msg))); }
  else { t.classList.remove('olToastHost'); t.textContent = skinText(msg); }
  t.classList.add('on');
  /* #objT is position:fixed, so offsetParent is always null */
  const measure = () => { const o = $('objT'); const h = o && getComputedStyle(o).display !== 'none' ? o.getBoundingClientRect().height : 0; document.body.style.setProperty('--objH', Math.round(h) + 'px'); layoutTip(); };
  measure(); requestAnimationFrame(measure); setTimeout(layoutTip, 400); clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('on'); layoutTip(); }, ms);
}
/** First-time interaction tip: own #tipBox, stays up 10 s, tap or X closes early. Not used for the 16 s unlock tray. */
function toastTip(msg, ms = TIP_MS) {
  let b = $('tipBox');
  if (!b) { b = document.createElement('div'); b.id = 'tipBox'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  if (toastDoc) { b.removeEventListener('pointerdown', toastDoc); toastDoc = null; }
  document.body.appendChild(b); // l20p T2: last in the body so it stacks above the same-z #pipCard
  b.replaceChildren();
  b.style.top = ''; // a new tip lays out fresh (layoutTip below only moves it down while it is up)
  const tx = document.createElement('span'); tx.className = 'tipTx'; tx.textContent = skinText(msg);
  const x = document.createElement('button'); x.type = 'button'; x.className = 'tipX'; x.setAttribute('aria-label', 'Close tip'); x.textContent = '×';
  b.append(tx, x); b.classList.add('on', 'tipBox');
  const close = ev => { ev && ev.stopPropagation && ev.stopPropagation(); dismissTip(true); };
  x.addEventListener('click', close);
  // l20p T1: only the × or a tap ON the tip closes it; joystick / world / other pointerdowns leave it up.
  toastDoc = ev => { if (ev.target === x || (ev.target.closest && ev.target.closest('.tipX'))) return; close(ev); };
  b.addEventListener('pointerdown', toastDoc);
  const measure = () => { const o = $('objT'); const h = o && getComputedStyle(o).display !== 'none' ? o.getBoundingClientRect().height : 0; document.body.style.setProperty('--objH', Math.round(h) + 'px'); layoutTip(); };
  measure(); requestAnimationFrame(measure); if (tipT) clearTimeout(tipT); tipT = setTimeout(() => dismissTip(), ms);
}
let tipSparkles = 0;
/* l20n: the kind is saved as seen only after its tip has been visible ~2 s, or the player closes it. */
let tipPend = null;
function commitTip() { if (tipPend) { markInteractTip(tipPend.kind); clearTimeout(tipPend.t); tipPend = null; } }
function actTip(kind, msg, pos) {
  if (tipPend && tipPend.kind === kind) return; // this tip is already up
  if (!seenInteractTip(kind)) { if (tipPend) { clearTimeout(tipPend.t); tipPend = null; } toastTip(msg, TIP_MS); tipPend = { kind, at: performance.now(), t: setTimeout(commitTip, 2000) }; }
  else if (pos && fx) { tipSparkles++; fx.burst(pos.x, (pos.y || 0) + 0.8, pos.z, 16, 5); }
}
function setHint(s) { $('hint').textContent = s; }
function updateHud() {
  const sp = SPECIES[cur], p = P[cur], n = nests[cur];
  $('carryTxt').textContent = `${p.carried} / ${abOf(cur).cap} ${sp.pickName}`; 
  const st = n.stage, next = STAGE_AT[st + 1], u = n.units;
  $('nestTxt').textContent = `${sp.nest.emoji} ${sp.nest.name} · ${sp.nest.stages[st]} (${st + 1}/4)` + (next ? ` · ${u}/${next}` : ' · complete!');
  const prevAt = STAGE_AT[st]; $('nestFill').style.width = (next ? 100 * (u - prevAt) / (next - prevAt) : 100) + '%';
  $('abTxt').textContent = (ABILITIES[cur] || []).map((a, i) => i < st ? a.icon : '🔒').join(' ') + (ABILITIES[cur] && st < 3 ? '  · next: ' + ABILITIES[cur][st].name + ' at ' + (st + 2 > 4 ? '' : 'stage ' + (st + 2)) : '  · all abilities!');
  $('gTxt').textContent = '🛠️ ' + gearLine(cur);
  $('dewTxt').textContent = `${save.dew.length} / ${world.platforms.count}`;
}
function renderMenuTeam() { const b = $('menuTeam'); if (!b) return; if (!crew) { b.innerHTML = ''; return; }
  b.innerHTML = `<b>🐾 Your team</b><span class="mt">${crew.get().map(id => `<button class="mtc ${id === cur ? 'on' : ''}" data-id="${id}">${skinEm(id)}<small>${skinName(id)}</small></button>`).join('')}</span><button class="pill" id="mtEdit">✏️ Change team</button>`;
  b.querySelectorAll('.mtc').forEach(c => c.onclick = () => { const id = c.dataset.id; if (valleySession) crew.swapById(id); else selectSpecies(id); closeMenu(); });
  $('mtEdit').onclick = () => { closeMenu(); openTeamPick(() => { if ($('menu')) renderMenuTeam(); }); }; }
function buildCards() {
  const ORDER = valleySession && crew ? crew.get() : SPECIES_ORDER;
  $('cards').innerHTML = ORDER.map((id, i) => { const sp = SPECIES[id], n = nests[id]; const next = STAGE_AT[n.stage + 1];
    return `<div class="card ${id === cur ? 'sel' : ''}" data-id="${id}"><span class="em">${sp.emoji}</span><div style="flex:1"><b>${i + 1}. ${sp.name}</b>${sp.nocturnal ? '<span class="tag">🌙 night</span>' : '<span class="tag">☀️ day</span>'}<small>${sp.blurb}</small><small>🏠 ${sp.nest.name} — ${sp.nest.stages[n.stage]} (stage ${n.stage + 1}/4)</small><small class="abs">${(ABILITIES[id] || []).map((a, i) => i < n.stage ? `<span title="${a.desc}">${a.icon} <b>${a.name}</b> — ${a.desc}</span>` : `<span class="lk">🔒 ${a.name} (stage ${i + 2})</span>`).join('<br>')}</small><div class="pg"><i style="width:${next ? 100 * (n.units - STAGE_AT[n.stage]) / (next - STAGE_AT[n.stage]) : 100}%"></i></div></div></div>`; }).join('');
  document.querySelectorAll('.card').forEach(c => c.onclick = () => { if (valleySession && crew) crew.swapById(c.dataset.id); else selectSpecies(c.dataset.id); closeMenu(); });
}
const openMenu = () => { if (shopOpen) return; buildCards(); renderMenuTeam(); $('menu').classList.add('on'); input.active = false; paused = true; };
const closeMenu = () => { $('menu').classList.remove('on'); syncPause(); };
const swapOK = () => {
  if (valleySession && crew) return true; // crew of 3 always free to swap
  return !!adm.allowSwap || (round && round.mode === 'relaxed');
};
input.hooks.swap = d => playing && !paused && swapOK() && swapNext(d);
input.hooks.menu = () => shopOpen ? 0 : $('menu').classList.contains('on') ? closeMenu() : (playing && (swapOK() ? openMenu() : openHub('animals')));
input.hooks.species = i => {
  if (!(playing && swapOK())) return;
  if (valleySession && crew && i >= 0 && i < 3) { crew.swapTo(i); return; }
  selectSpecies(SPECIES_ORDER[i]);
};
input.hooks.night = () => playing && !(zones && zones.isAct2 && zones.isAct2()) && setNight(!curNight);
input.hooks.season = () => playing && !paused && toggleBuild();
$('bSeason').onclick = () => playing && clock.nextSeason();
if (!SEASONS_ENABLED && $('bSeason')) $('bSeason').style.display = 'none'; // t159u: no season UI
$('bSwap').addEventListener('pointerdown', e => { e.preventDefault(); if (playing && !paused) swapNext(1); });
$('bSwap').oncontextmenu = e => e.preventDefault();
$('spChip').onclick = () => swapOK() ? openMenu() : openHub('animals'); $('menuClose').onclick = closeMenu;
$('bNight').onclick = () => setNight(!curNight);
const escH = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function showCredits() {
  // polish2: kid-friendly scrolling Credits (Squid kit) — 70 required CC-BY entries first (CREDITS-ALL.md order), then CC0, then the game's earlier credits.json
  const body = $('crBody'); if (!body.dataset.done) { try {
    const B = import.meta.env.BASE_URL, [L, c] = await Promise.all([fetch(B + 'credits-list.json').then(r => r.json()), fetch(B + 'credits.json').then(r => r.json()).catch(() => null)]);
    const row = e => `<div class="crRow"><span class="crT"><b>${escH(e.title)}</b><span class="crA">${escH(e.author)}</span><span class="crL">${e.licenseUrl ? `<a href="${escH(e.licenseUrl)}" target="_blank" rel="noopener">${escH(e.license)}</a>` : escH(e.license)}${e.sourceUrl ? ` · <a href="${escH(e.sourceUrl)}" target="_blank" rel="noopener">source</a>` : ''}</span></span><i class="crSeal ${e.requiredAttribution ? 'by' : 'c0'}" role="img" aria-label="${e.requiredAttribution ? 'CC-BY' : 'CC0'}"></i></div>`;
    const req = L.entries.filter(e => e.requiredAttribution), cc0 = L.entries.filter(e => !e.requiredAttribution);
    body.innerHTML = `<p>Thanks to everyone whose work is in this game.</p><div class="ksSec">Required credits (CC-BY) · ${req.length}</div>${req.map(row).join('')}<div class="ksSec">Free to use (CC0 / public domain) · ${cc0.length}</div>${cc0.map(row).join('')}`
      + (c ? `<div class="ksSec">More thanks · models, sounds and textures from earlier updates</div><ul class="crMore">${c.attribution.map(e => `<li>${escH(e.credit)}${e.url ? ` — <a href="${escH(e.url)}" target="_blank" rel="noopener">source</a>` : ''} <b>${escH(e.license)}</b></li>`).join('')}${c.cc0.map(e => `<li>${escH(e)}</li>`).join('')}</ul><p class="ksNote">${escH(c.footer)}</p>` : '')
      + `<p class="ksNote">Online play lobby loop, friends-joined sting, and co-op complete jingle: original CC0 1.0 composition, 2026.</p>`
      + `<p class="ksNote">Made with Three.js.</p>`;
    body.dataset.done = 1; } catch (e) { body.textContent = 'Credits unavailable.'; } }
  body.scrollTop = 0; openOv('credits');
}
$('bInfo').onclick = () => showCredits(); $('startCredits').onclick = showCredits;
$('crClose').onclick = () => closeOv('credits');
let playing = false, paused = true, lobby = null, levelFlow = null;
function swapNext(d = 1) {
  const hl = helpers ? helpers.list : [], L = [...SPECIES_ORDER, ...hl], n = L.length;
  const i = rts.possessed ? SPECIES_ORDER.length + hl.indexOf(rts.possessed) : SPECIES_ORDER.indexOf(cur); const nx = L[(i + d + n) % n];
  if (typeof nx === 'string') { if (rts.possessed) releaseHelper(); selectSpecies(nx); } else possessHelper(nx);
}


// ---------- pickup fx ----------
function buildFx() {
  const N = 120, g = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3).fill(-9999), vel = new Float32Array(N * 3), life = new Float32Array(N);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const tex = null; // polish2: shared KTX2 star (WebP fallback) set via mapWhenReady
  const psize = new Float32Array(N).fill(1);
  g.setAttribute('psize', new THREE.BufferAttribute(psize, 1));
  const m = new THREE.PointsMaterial({ map: tex, size: 1.6, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffd23f }); mapWhenReady(m, 'star');
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('uniform float size;', 'uniform float size; attribute float psize;').replace('gl_PointSize = size;', 'gl_PointSize = size * psize;'); };
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  let head = 0;
  return { m, burst(x, y, z, n = 14, spd = 5, o = {}) { if (reduceOn()) n = Math.min(n, 2); const sc = o.size || 1, lf = o.life || 1;
      for (let i = 0; i < n; i++) { const k = head++ % N; pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; const a = Math.random() * 6.28, b = Math.random() * 2 - 0.5; vel[k * 3] = Math.cos(a) * spd * (0.4 + Math.random()); vel[k * 3 + 1] = b * spd; vel[k * 3 + 2] = Math.sin(a) * spd * (0.4 + Math.random()); life[k] = (0.8 + Math.random() * 0.5) * lf; psize[k] = sc; }
      g.attributes.psize.needsUpdate = true; },
    update(dt) { let any = false; for (let k = 0; k < N; k++) { if (life[k] > 0) { life[k] -= dt; any = true; pos[k * 3] += vel[k * 3] * dt; pos[k * 3 + 1] += vel[k * 3 + 1] * dt; pos[k * 3 + 2] += vel[k * 3 + 2] * dt; vel[k * 3 + 1] -= 2 * dt; if (life[k] <= 0) pos[k * 3 + 1] = -9999; } } if (any) g.attributes.position.needsUpdate = true; } };
}
function fxColor(c) { fx && fx.m.color.set(c); }


// ---------- gear workbench ----------
const tierName = (id, si, t) => t ? GEAR[id][si].names[t - 1] : 'No gear yet';
function gearLine(id, long) { const g = save.gear[id].t; return SLOTS.map((_, i) => long ? `${GEAR[id][i].icon} ${g[i] ? GEAR[id][i].names[g[i] - 1] + ' ' + '★'.repeat(g[i]) : '—'}` : `${GEAR[id][i].icon}${g[i]}`).join(long ? '  ·  ' : ' '); }
function gearEffect(id, si, t) {
  const sp = SPECIES[id];
  if (si === 0) return `Pickup reach ×${RANGE_M[t].toFixed(2).replace(/0$/, '')}`;
  if (si === 1) return `Speed +${Math.round((SPEED_M[t] - 1) * 100)}%` + (sp.mv.fly ? ` · stamina +${Math.round((1 / DRAIN_M[t] - 1) * 100)}%` : '');
  return `Carry ${sp.carry + capBonus(sp.carry, t)} ${sp.pickName}`;
}
const gCost = (id, t) => costOf(SPECIES[id].carry, t);
function nearHome() { const n = nests[cur], p = P[cur]; return Math.hypot(p.x - n.x, p.z - n.z) < 16; }
function affordable(id) { const g = save.gear[id]; return g.t.some(t => t < 3 && g.bank >= gCost(id, t + 1)); }
function updateShopChip() {
  if (ADVENTURE) { const c0 = $('shopChip'); if (c0) c0.style.display = 'none'; return; }
  const show = playing && !paused && !shopOpen && nests && nearHome(), c = $('shopChip');
  c.style.display = show ? '' : 'none';
  if (show) { $('shopChipN').textContent = affordable(cur) ? '✨ upgrades ready!' : ''; if (!save.gearHint && !document.body.classList.contains('buildOn')) { save.gearHint = 1; toast('🛠️ You can spend what you gather on silly gear — tap 🤝 Interact at home (or press G)!', 4200); } }
}
function renderShop() {
  const id = cur, sp = SPECIES[id], g = save.gear[id];
  $('shAn').textContent = `${sp.emoji} ${sp.name}'s Workbench`; $('shBank').textContent = `${sp.pickEmoji || '🎁'} ${g.bank} ${sp.pickName}`;
  $('shRows').innerHTML = SLOTS.map((k, si) => {
    const t = g[si === 0 ? 't' : 't'][si], gi = GEAR[id][si], next = t < 3 ? gCost(id, t + 1) : 0, can = t < 3 && g.bank >= next;
    const pips = [1, 2, 3].map(n => `<i class="${n <= t ? 't' + n : ''}"></i>`).join('');
    const info = t < 3 ? `${t ? gearEffect(id, si, t) : 'Base'} → <b style="color:#ffd23f">${gearEffect(id, si, t + 1)}</b> · ${gi.names[t]}` : `${gearEffect(id, si, 3)} · fully upgraded!`;
    return `<div class="shr ${si === shopSel ? 'sel' : ''}" data-s="${si}"><span class="ic">${gi.icon}</span><div class="tx"><b>${SLOT_LABEL[k]}: ${tierName(id, si, t)}<span class="pp">${pips}</span></b><small>${info}</small></div>` +
      (t < 3 ? `<button class="buy" data-s="${si}" ${can ? '' : 'disabled'}>${can ? 'Buy ' : ''}${next}</button>` : `<button class="buy max" disabled>MAX ★</button>`) + `</div>`;
  }).join('');
  $('shNote').textContent = save.gear[id].t.every(t => t === 3) ? '🌟 All gear maxed — what a fancy animal!' : 'Tap a row to preview the next upgrade on your animal.';
}
function previewShop() { const g = save.gear[cur].t; shopPv = g.map((t, i) => (i === shopSel && t < 3 ? t + 1 : t)); gearFx.set(cur, shopPv); }
function openShop() {
  if (ADVENTURE) return;
  if (!playing || paused || shopOpen) return;
  if (!nearHome()) { toast(`🛠️ Your workbench is at home — head to your ${SPECIES[cur].nest.name} to upgrade gear`, 2800); return; }
  shopOpen = true; input.active = false; paused = true; document.body.classList.add('shopOn');
  const g = save.gear[cur].t; let si = g.findIndex((t, i) => t < 3 && save.gear[cur].bank >= gCost(cur, t + 1)); if (si < 0) si = g.findIndex(t => t < 3); shopSel = Math.max(0, si);
  cam.fx = P[cur].x; cam.fz = P[cur].z; { const nn = nests[cur]; shopBase = Math.atan2(nn.x - P[cur].x, nn.z - P[cur].z); shopT = 0; P[cur].yaw = shopBase + Math.PI; riders[cur].rotation.y = P[cur].yaw; } cam.yaw = shopBase; cam.zoomT = 0.42; const land = innerWidth > innerHeight; cam.offXT = land ? 0.3 : 0; cam.offYT = land ? 0 : -0.27; if (!land) cam.pitch = 0.22;
  renderShop(); previewShop(); $('shop').classList.add('on'); audio.blip(3);
}
function closeShop() {
  if (!shopOpen) return; shopOpen = false; gearFx.set(cur, save.gear[cur].t); shopPv = save.gear[cur].t;
  $('shop').classList.remove('on'); document.body.classList.remove('shopOn'); cam.zoomT = 1; cam.offXT = cam.offYT = 0;
  syncPause();
  updateHud(); updateShopChip();
}
function buyGear(id, si) {
  const g = save.gear[id], t = g.t[si]; if (t >= 3) return false; const cost = gCost(id, t + 1); if (g.bank < cost) return false;
  g.bank -= cost; g.t[si] = t + 1; abCache[id] = null; gearFx.set(id, g.t); gearFx.burst(id, t === 2 ? 0xffd23a : 0xbff7c8);
  audio.sample('act3/shop-purchase', 0.45); setTimeout(() => audio.sample('ui2/gear-equip-clink', 0.4), 160); persist(); buildTray(); updateHud(); // polish4: purchase cue + equip clink
  toast(`${GEAR[id][si].icon} ${GEAR[id][si].names[t]}! ${gearEffect(id, si, t + 1)}`, 2600);
  if (shopOpen) { shopSel = g.t[si] < 3 ? si : Math.max(0, g.t.findIndex(v => v < 3)); renderShop(); previewShop(); }
  return true;
}
function gearSet(id, tiers) { save.gear[id].t = tiers.slice(); abCache[id] = null; gearFx.set(id, tiers); buildTray(); if (id === cur) updateHud(); }
$('shopChip').onclick = () => openShop(); $('shClose').onclick = closeShop;
input.hooks.shop = () => { if (zones && zones.isAct2 && zones.isAct2() && playing) { zones.toggleGear(); renderCrewDock(); return; } return shopOpen ? closeShop() : openShop(); };
input.hooks.sneak = () => { if (playing && !paused && zones && zones.isAct2 && zones.isAct2()) zones.toggleSneak(); };
input.hooks.call = () => { if (playing && !paused && zones && zones.callEscort) zones.callEscort(); };
$('shRows').addEventListener('click', e => { const b = e.target.closest('.buy'); if (b) { buyGear(cur, +b.dataset.s); return; } const r = e.target.closest('.shr'); if (r) { shopSel = +r.dataset.s; renderShop(); previewShop(); audio.blip(1); } });

// ---------- co-op UI: tray, tip pill, journal ----------
let coopTipT = 0, tipMute = 0, tipNeed = null, guide = null, tipKey = '';
const SHORT = { bee: 'Bee', butterfly: 'Butterfly', hummingbird: 'Hummer', moth: 'Moth', bat: 'Bat', raccoon: 'Raccoon', robin: 'Robin', opossum: 'Possum', bear: 'Bear', bumblebee: 'Bumble' };
let trayHelpers = false;
function buildTray() {
  const hl = helpers ? helpers.list.filter(h => !h.visitor) : []; if (!hl.length) trayHelpers = false;
  if (trayHelpers) { $('tray').innerHTML = `<button class="tc tg" data-tg="0" title="Your animals">◀<small>Animals</small></button>` + hl.map(h => `<button class="tc hl ${h === rts.possessed ? 'sel' : ''}" data-h="${h.uid}" title="${SPECIES[h.sp].name} helper">${SPECIES[h.sp].emoji}<small>Helper</small></button>`).join(''); return; }
  $('tray').innerHTML = SPECIES_ORDER.map(id => `<button class="tc ${id === cur && !rts.possessed ? 'sel' : ''}" data-id="${id}" title="${SPECIES[id].name}">${SPECIES[id].emoji}<small>${SHORT[id]}</small><span class="gp">${save.gear[id].t.map(t => `<i class="${t ? 't' + t : ''}"></i>`).join('')}</span></button>`).join('')
    + (hl.length ? `<button class="tc tg ${rts.possessed ? 'sel' : ''}" data-tg="1" title="Your helpers">🐾<small>Helpers ${hl.length}</small></button>` : '');
}
$('tray').addEventListener('pointerdown', e => { const b = e.target.closest('.tc'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (!playing || paused) return; if (b.dataset.tg) { trayHelpers = b.dataset.tg === '1'; buildTray(); return; } if (b.dataset.h) { const h = helpers.list.find(q => q.uid === +b.dataset.h); if (h && h !== rts.possessed) possessHelper(h); } else if (swapOK() || b.dataset.id === lead || b.dataset.id === cur) selectSpecies(b.dataset.id); else toast('Locked to ' + SPECIES[lead].emoji + ' ' + SPECIES[lead].name + ' this round (Relaxed can swap)', 2400); });
const JTOTAL = SPECIAL.length + SPECIES_ORDER.length + MOMENTS.length;
const specialFound = () => SPECIAL.filter(s => save.journal[s.id]).length;
const jFound = () => specialFound() + Object.keys(save.journal).filter(k => k[0] === 'a' && k[1] === ':' || k[0] === 'm' && k[1] === ':').length;
function refreshJournalBadge() { $('jBadge').textContent = jFound() + '/' + JTOTAL; }
/** record a new Animals / Meadow Moments page (once) */
function journalUnlock(key, label) {
  if (save.journal[key]) return false; save.journal[key] = { t: Date.now() }; persist(); refreshJournalBadge();
  if (playing && round && round.running) round.add('team', 15);
  if (playing) { $('bPause').classList.add('pulse'); $('bJournal').classList.add('pulse'); // hub pulses (journal lives in the hub; Fern onboarding beat 16)
    toast('📖 New journal page: ' + label, 3200); audio.blip(5); }
  if ($('journal').classList.contains('on')) renderJournal(); return true;
}
let jTab = FEATURES.teamFoods ? 0 : 1; const jPages = [0, 0, 0, 0, 0];
const JTABS = [() => SPECIAL, () => SPECIES_ORDER.map(id => ({ id: 'a:' + id, sp: SPECIES[id] })), () => MOMENTS.map(m => ({ ...m, id: 'm:' + m.id })), () => CRIT_J.entries, () => placesJournalList()];
// ---- l20p: Critter Spotting tab (3x4 cards; tap a card for its page). Gentle: nothing is gated on it. ----
const CRIT_N = CRIT_J.entries.length;
const critSeenN = () => CRIT_J.entries.filter(e => save.critterSeen[e.id]).length;
const lvName = id => { try { return (valley && valley.def(id) && valley.def(id).name) || (id === 'meadow_hub' ? 'the Meadow' : String(id || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())); } catch (e) { return id; } };
const WET = new Set(['creek_bend', 'mill_pond', 'flooded_mill', 'log_jam']);
function critHint(e) {
  const when = e.time === 'night' ? ' at night' : e.time === 'day' ? ' in the daytime' : '';
  const wet = ['frog', 'fish', 'dragonfly'].includes(e.id) || (e.foundIn || []).filter(i => WET.has(i)).length > (e.foundIn || []).length / 2;
  const ord = PATCHES.map(q => q && (q.id || q)), fi = (e.foundIn || []).filter(i => i !== 'meadow_hub'), here = valleySession && valleySession.patchId;
  const pickL = fi.includes(here) ? here : fi.slice().sort((a, b) => ((ord.indexOf(a) + 999) % 999) - ((ord.indexOf(b) + 999) % 999))[0];
  const at = wet ? 'near water' : (pickL ? 'in ' + lvName(pickL) : 'around the meadow');
  return 'Look ' + at + when + '!';
}
let critOpen = null;
function critterSpotted(kind) {
  const e = CRIT_J.entries.find(q => q.id === kind); if (!e) return;
  const was = save.critterSeen[kind];
  if (was) { was.count = (was.count || 1) + 1; persist(); return; }
  const lv = (valleySession && valleySession.patchId) || 'meadow_hub';
  save.critterSeen[kind] = { first: lv, count: 1 }; persist();
  try { audio.sample('ui2/journal-chime', 1.0); } catch (err) {} // l20q: Beans's -20 LUFS chime file (procedural chime was -28 LUFS)
  toast('📖 New friend: ' + e.name + '!', 3000);
  $('bJournal').classList.add('critNew'); $('bPause').classList.add('pulse');
  if ($('journal').classList.contains('on') && jTab === 3) renderJournal();
}
function renderCritters() {
  const box = $('jCrit'), all = CRIT_J.entries, n = critSeenN();
  $('jPg').style.display = 'none'; document.querySelector('#journal .nav').style.display = 'none'; box.style.display = '';
  document.querySelector('#journal .book').classList.toggle('goldLeaf', n >= CRIT_N);
  $('jCount').textContent = n + ' / ' + CRIT_N + ' spotted';
  const img = (a, b, cls) => `<img class="${cls}" src="${a}" srcset="${a} 1x, ${b || a} 2x" alt="">`;
  if (critOpen) {
    const e = all.find(q => q.id === critOpen), sv = save.critterSeen[critOpen];
    box.innerHTML = `<div class="cPage">${sv ? img(e.icon, e.icon2x, 'cBig') : img(e.unspotted, e.unspotted.replace('.png', '@2x.png'), 'cBig')}
      <div class="cTx"><div class="nm">${sv ? e.name : '??? Not spotted yet'}</div>
      <p>${sv ? e.fact : '💡 ' + critHint(e)}</p>
      ${sv ? `<p class="cMeta">First seen in ${lvName(sv.first)} · seen ${sv.count} time${sv.count === 1 ? '' : 's'}</p>` : ''}
      ${sv ? `<img class="cStamp" src="ui/fuller/journal/stamp-spotted.png" alt="Spotted!">` : ''}</div>
      <button class="cBack" type="button">◀ All critters</button></div>`;
    box.querySelector('.cBack').onclick = () => { critOpen = null; renderJournal(true); };
  } else {
    box.innerHTML = '<div class="cGrid">' + all.map(e => { const sv = save.critterSeen[e.id];
      return `<button class="cCard ${sv ? 'got' : ''}" data-c="${e.id}" type="button">${sv ? img(e.icon, e.icon2x, 'cIc') : img(e.unspotted, e.unspotted.replace('.png', '@2x.png'), 'cIc')}
        <b>${sv ? e.name : '???'}</b>${sv ? '<img class="cSt" src="ui/fuller/journal/stamp-spotted.png" alt="">' : `<small>${critHint(e)}</small>`}</button>`; }).join('') + '</div>';
    box.querySelectorAll('.cCard').forEach(b => b.onclick = () => { critOpen = b.dataset.c; renderJournal(true); });
  }
}
function openJournal(page, tab) {
  if (openWorld && openWorld.closeTalk) openWorld.closeTalk();
  if (shopOpen) return;
  if (tab != null) jTab = tab; if (jTab === 0 && !FEATURES.teamFoods) jTab = 1;
  if (jTab === 4) {
    art.className = 'art' + (got ? '' : ' empty'); art.innerHTML = `<span>${d.icon || '📍'}</span>`;
    $('jName').textContent = got ? d.name : '??? Not visited yet';
    jt.textContent = got ? 'A place in the Open Meadow' : 'Wander the meadow to find this place.';
    $('jFact').textContent = got ? (d.fact || '') : ''; $('jHint').textContent = got ? '' : '💡 ' + (d.hint || '');
    $('jGuide').style.display = got ? 'none' : '';
    $('jGuide').onclick = () => { closeJournal(); toast('📍 Follow the arrow to ' + d.name, 2800); };
  } else if (jTab === 0) { const firstUn = SPECIAL.findIndex(s => !save.journal[s.id]); jPages[0] = page != null ? page : Math.max(0, firstUn < 0 ? 0 : jPages[0]); }
  else if (page != null) jPages[jTab] = page;
  renderJournal();
  $('journal').classList.add('on'); input.active = false; paused = true; $('bJournal').classList.remove('pulse'); $('bPause').classList.remove('pulse');
}
function closeJournal() { $('journal').classList.remove('on'); syncPause(); }
function tabCounts() {
  const tc = [specialFound(), SPECIES_ORDER.filter(i => save.journal['a:' + i]).length, MOMENTS.filter(m => save.journal['m:' + m.id]).length, critSeenN(), Object.keys(save.journal).filter(k => k[0] === 'p' && k[1] === ':').length];
  document.querySelectorAll('#jTabs button').forEach(b => { b.classList.toggle('act', +b.dataset.t === jTab); b.querySelector('small').textContent = tc[+b.dataset.t] + '/' + JTABS[+b.dataset.t]().length; });
  return tc;
}
function renderJournal(anim) {
  $('bJournal').classList.remove('critNew');
  if (jTab === 3) { renderCritters(); tabCounts(); return; }
  if (jTab === 4) { /* places: use the standard page layout below */ }
  $('jPg').style.display = ''; document.querySelector('#journal .nav').style.display = ''; $('jCrit').style.display = 'none'; critOpen = null;
  const list = JTABS[jTab]() || []; if (!list.length) { tabCounts(); return; }
  const jPage = (jPages[jTab] = Math.max(0, Math.min(jPages[jTab], list.length - 1))), d = list[jPage], got = save.journal[d.id];
  const art = $('jArt'), jt = $('jTeam');
  $('jGuide').style.display = 'none'; $('jFact').style.display = got ? '' : 'none'; $('jHint').style.display = got ? 'none' : '';
  if (jTab === 0) {
    const pz = coop.puzzles.find(z => z.def.id === d.id);
    art.className = 'art' + (got ? '' : ' empty'); art.innerHTML = `<span>${d.icon}</span>`;
    $('jName').textContent = got ? d.name : '??? Undiscovered';
    const tm = got ? got.team || d.team : d.team, em = i => i === 'any' ? '🐾' : SPECIES[i].emoji, nm = i => i === 'any' ? 'Any animal' : SPECIES[i].name;
    jt.textContent = got ? 'Teamwork: ' + tm.map(i => em(i) + ' ' + nm(i)).join(' + ') : 'Team needed: ' + (tm[0] === 'any' ? '🐾 any two animals' : tm.map(em).join(' ')) + (d.night ? '  🌙 night only' : '');
    $('jFact').textContent = got ? d.fact : ''; $('jHint').textContent = got ? '' : '💡 ' + d.hint;
    $('jGuide').style.display = got ? 'none' : ''; $('jGuide').onclick = () => { guide = pz; closeJournal(); toast('📍 Follow the arrow to the ' + d.name, 3000); };
  } else if (jTab === 1) {
    const sp = d.sp, id = d.id.slice(2), n = nests[id], ab = ABILITIES[id] || [];
    art.className = 'art' + (got ? '' : ' empty'); art.innerHTML = `<span>${sp.emoji}</span>`;
    $('jName').textContent = got ? sp.name : '??? Not met yet';
    jt.textContent = got ? `${sp.nest.emoji} ${sp.nest.name}: ${sp.nest.stages[n.stage]} · ${ab.filter((_, i) => i < n.stage).length}/${ab.length} abilities` + (sp.nocturnal ? ' · 🌙 night' : '') : '';
    $('jFact').textContent = got ? ANIMAL_FACTS[id] + (ab.length ? '\n' + ab.map((a, i) => (i < n.stage ? a.icon + ' ' + a.name : '🔒 ???')).join('  ·  ') : '') + '\n🛠️ ' + gearLine(id, true) : '';
    $('jHint').textContent = '💡 Pick this animal from the tray (or press ' + (SPECIES_ORDER.indexOf(id) + 1) % 10 + ') to meet it.';
  } else {
    art.className = 'art' + (got ? '' : ' empty'); art.innerHTML = `<span>${d.icon}</span>`;
    $('jName').textContent = got ? d.name : '??? Not witnessed yet'; jt.textContent = '';
    $('jFact').textContent = got ? d.fact : ''; $('jHint').textContent = '💡 ' + d.hint;
  }
  $('jFact').style.whiteSpace = 'pre-line';
  const tc = tabCounts();
  $('jCount').textContent = tc[jTab] + ' / ' + list.length + ' found';
  $('jDots').innerHTML = list.map((s, i) => `<i class="${save.journal[s.id] ? 'f' : ''} ${i === jPage ? 'c' : ''}" data-i="${i}"></i>`).join('');
  $('jDots').querySelectorAll('i').forEach(e => e.onclick = () => { jPages[jTab] = +e.dataset.i; renderJournal(true); });
  $('jPrev').disabled = jPage === 0; $('jNext').disabled = jPage === list.length - 1;
  const pg = $('jPg'); pg.classList.remove('flip'); void pg.offsetWidth; pg.classList.add('flip');
}
document.querySelectorAll('#jTabs button').forEach(b => b.onclick = () => { jTab = +b.dataset.t; renderJournal(true); });
$('bJournal').onclick = () => playing && openJournal();
$('jClose').onclick = closeJournal; $('jPrev').onclick = () => { jPages[jTab] = Math.max(0, jPages[jTab] - 1); renderJournal(true); }; $('jNext').onclick = () => { jPages[jTab] = Math.min(JTABS[jTab]().length - 1, jPages[jTab] + 1); renderJournal(true); };
input.hooks.journal = () => playing && !shopOpen && ($('journal').classList.contains('on') ? closeJournal() : openJournal());
input.hooks.esc = () => {
  if (openWorld && openWorld.active && openWorld.talkOpen) { openWorld.closeTalk(); return; }
  const on = id => $(id).classList.contains('on');
  if (shopOpen) closeShop(); else if (on('confirm')) closeOv('confirm'); else if (on('parentGate')) closeOv('parentGate'); else if (on('credits')) closeOv('credits'); else if (on('access')) closeOv('access'); else if (on('parentInfo')) closeOv('parentInfo'); else if (on('journal')) closeJournal(); else if (on('settings')) closeOv('settings'); else if (on('how')) closeOv('how'); else if (on('credits')) closeOv('credits'); else if (on('menu')) closeMenu();
  else if (on('results')) return; else if (build && build.active) setBuild(false); else if (on('pause')) closeOv('pause'); else if (playing && !paused) openPause();
};
function updateTip(dt, t) {
  tipMute -= dt; const tip = $('coopTip'); let sg = null;
  if (tipMute <= 0 && !guide) sg = coop.suggestion(cur);
  const key = sg ? sg.puzzle.def.id + '|' + sg.text + '|' + (sg.need || '') : '';
  if (key !== tipKey) { tipKey = key; tipNeed = sg && sg.need; if (sg) tip.innerHTML = `${sg.text}${sg.need ? `<u>Tap to switch to ${SPECIES[sg.need].emoji} ${SPECIES[sg.need].name}</u>` : ''}`; }
  tip.classList.toggle('on', !!sg);
}
$('coopTip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (tipNeed && SPECIES[tipNeed] && swapOK()) selectSpecies(tipNeed); else tipMute = 25; $('coopTip').classList.remove('on'); tipKey = ''; });
// ---------- music mood ----------
let moodOver = null, moodOverT = 0, inZone = false, resultsAt = 0, lastTick = 0;
function updateMusic(t) {
  let m = 'title';
  if ($('valley') && $('valley').classList.contains('on') && mapUI && mapUI.view === 'act3') m = 'act3map';
  else if (playing && !$('menu').classList.contains('on') && !$('results').classList.contains('on')) {
    if (moodOver && t < moodOverT) m = moodOver;
    else {
      moodOver = null;
      const pid = valleySession && valleySession.patchId, rec = pid && zones && zones.MAPS && zones.MAPS[pid], def = pid && valley && valley.def(pid);
      if ((rec && rec.hub) || pid === HUB_ID) m = 'hub';
      else if (pid === 'starheart_summit') m = 'finale';
      else if (pid === 'mirror_caves' || (rec && rec.moody && pid && pid.indexOf('cave') >= 0)) m = 'cave';
      else if (rec && (rec.night || (rec.moody && (night > 0.5 || (zones.moody && zones.moody()))))) m = 'night';
      else if (def && (def.act === 3 || def.act === 'lab')) m = 'act3';
      else if ((def && def.act === 2) || (rec && rec.act2)) m = 'act2';
      else if (pid && def) m = 'act1';
      else {
        let near = 1e9; const p = P[cur];
        for (const z of coop.puzzles) if (!z.done) near = Math.min(near, Math.hypot(z.hintPos.x - p.x, z.hintPos.z - p.z));
        inZone = inZone ? near < 40 : near < 26;
        m = night > 0.5 ? 'night' : inZone ? 'puzzle' : SEASONS[clock.season];
      }
    }
    if (round.running && !round.free && round.left <= 60) m = 'final'; // faster, higher take of the day song for the last minute
    if (round.running && !round.free) { const sec = Math.ceil(round.left); if (sec !== lastTick && sec >= 1 && sec <= 10) audio.sample(sec <= 3 ? 'round/countdown-final-tick' : 'round/countdown-tick', 0.45); lastTick = sec; }
  } else if ($('results').classList.contains('on')) m = performance.now() - resultsAt < 7600 ? 'hush' : 'results'; // win theme plays first
  audio.music.mood(m);
}
addEventListener('pointerdown', () => audio.start(), { once: true });

// ---------- platformer controller ----------
const tmpV = new THREE.Vector3();
const WORLD_LIM = WORLD_R - 6;
let msgT = 0;
function lightNear(p) {
  let best = null, bd = 1e9;
  for (const pz of coop.puzzles) { if (pz.done || !pz.prize || !pz.prizeG.visible) continue; const d = Math.hypot(pz.prize.x - p.x, pz.prize.z - p.z); if (d < bd) { bd = d; best = pz; } }
  return best && bd < 24 ? { x: best.prize.x, z: best.prize.z, d: bd } : null;
}
function placeShadow(id, p, sp) {
  const phys = world.phys, sf = phys.floor(p.x, p.z, p.y + 0.05, 0.05), alt = Math.max(0, p.y - sf.y), rad = (0.28 * sp.size + 0.25) * Math.max(0.55, 1 - alt * 0.045), sh = shadows[id];
  sh.position.set(p.x, sf.y + 0.07, p.z); sh.scale.setScalar(rad); sh.material.opacity = Math.max(0.28, 0.62 - alt * 0.03); p.floorY = sf.y;
}
// l20r: crew one-shot clips (Squid anims-main3). Celebrate is never cut; a Pickup never cuts another clip.
const ACT_CLIP = { bell: 'Bell', aim: 'Bell', lever: 'Bell', crank: 'Bell', sluice: 'Bell', master: 'Bell', pluck: 'Bell', pick: 'Pickup', drop: 'Pickup', plant: 'Pickup', throw: 'Pickup', smash: 'Special', stomp: 'Special', sling: 'Special', dig: 'Special' };
function crewAnim(id, name) {
  const R = riders && riders[id], U = R && R.userData; if (!U || !U.os) return false;
  if (name === 'Special') name = SPECIAL_CLIP[id] || 'Interact';
  const busy = U.osCur && U.osCur.name; if (busy === 'Celebrate' && name !== 'Celebrate') return false; if (name === 'Pickup' && busy) return false;
  if (!playOneShot(R, name) && !(name !== 'Interact' && playOneShot(R, name = 'Interact'))) return false;
  if (name === 'BigScoot') U.osCur.onT = { t: 0.458, fn: () => { const p = P[id]; if (!reduceOn()) cam.shakeT = 0.3; if (p) fx.burst(p.x, p.y + 0.28, p.z, 18, 3.5, { size: 1.85, life: 1.25 }); } }; // l20t G: slightly bigger/longer dust so it reads on a phone (same Points draw)
  return true;
}
function wingAmp(R, p, dt, k) {
  if (R.userData.beeRig) { const w = stepOneShot(R.userData, dt); k *= 1 - w; if (R.visible) R.userData.mixer.update(dt); } // l20r: rigged bee: clip wings replace the shader buzz while a clip plays
  // Bat: honour Flying clip_alias time scales (idle 1.0 / jump-flap 1.4 / excited 1.6).
  if (R.userData.mixer && R.userData.flyAct) {
    const want = k >= 0.85 ? 1.4 : k >= 0.35 ? 1.0 : 0.55;
    const act = R.userData.flyAct;
    act.timeScale += (want - act.timeScale) * Math.min(1, dt * 6);
    R.userData.mixer.update(dt);
    return;
  }
  // Birds use dedicated wing meshes (animateBirdWings) — do not drive vertex body-flap.
  if (R.userData.birdWings) return;
  for (const m of R.userData.flapMats || []) m.userData.uAmp.value += (k * m.userData.baseAmp - m.userData.uAmp.value) * Math.min(1, dt * 10);
}
function stepPlayer(dt, t, id, frame) {
  if (id == null) id = cur;
  if (!P[id]) return;
  if (!frame) frame = input.pollFrame ? input.pollFrame() : { sx: 0, sy: 0, jump: false, jumpPressed: !!input.jumpPressed, actPressed: !!input.actPressed, cy: cam.yaw };
  const sp = SPECIES[id], AB = abOf(id), mv = adm.speed === 1 ? AB.mv : speedMv(AB.mv), p = P[id], c = { sx: frame.sx || 0, sy: frame.sy || 0, jump: !!frame.jump }, phys = world.phys, fly = mv.fly, col = sp.coll || { h: 1.4, r: 0.8 };
  const isView = id === cur;
  if (frame.sneakOn != null) p.sneak = !!frame.sneakOn;
  p.t += dt;
  if (isView && build && build.active) { state.bmStick = { sx: c.sx, sy: c.sy }; c.sx = c.sy = 0; c.jump = false; }
  if (playing) { if (adm.stam) p.stam = 1; if (adm.fly && c.jump) { p.vy = Math.max(p.vy, 9); p.grounded = false; p.coyote = 0; } }
  // --- intent (camera relative)
  const mag = Math.min(1, Math.hypot(c.sx, c.sy)), fyw = (frame.cy != null ? frame.cy : cam.yaw);
  const wx = (Math.sin(fyw) * c.sy - Math.cos(fyw) * c.sx), wz = (Math.cos(fyw) * c.sy + Math.sin(fyw) * c.sx), wl = Math.hypot(wx, wz) || 1;
  // --- action button (puzzle interaction first, then the species' own ability)
  let pressed = false;
  if (frame.actPressed && isView && build && build.active) { frame.actPressed = false; if (build.placeGhost()) setBuild(false); }
  else if (frame.actPressed) {
    frame.actPressed = false; pressed = true;
    // Rival tidy-up taps only while a dismantle is already underway (start it from Interact wheel)
    if (playing && valleySession && zones && zones.act()) { }
    else if (playing && tiers && tiers.act(t)) { crewAnim(id, 'Interact'); }
    else if (playing && rivals && rivals.dismantle) { rivals.tapDismantle(); }
    else if (playing && coop.onAction(p, sp, id, t)) { crewAnim(id, 'Interact'); if (sp.ground) { p.digT = 0.45; p.digCd = 0.35 * AB.fx.digCd; } }
    else if (sp.ground) { if (p.digCd <= 0) { p.digT = 0.45; p.digCd = 0.35 * AB.fx.digCd; gather(p, sp, t, AB.dig, true); crewAnim(id, 'Special'); } }
    else if (p.boostCd <= 0) { crewAnim(id, 'Special'); p.boostT = 0.6; p.boostCd = 3.1 * AB.fx.boostCd; audio.blip(3); fx.burst(p.x, p.y + 0.8, p.z, 8, 3); if (AB.fx.buzz) { fx.burst(p.x, p.y + 0.5, p.z, 26, 7); gather(p, sp, t, AB.reach * 2.6, false); } }
  }
  p.boostCd = Math.max(0, p.boostCd - dt); p.digCd = Math.max(0, p.digCd - dt); p.digT = Math.max(0, p.digT - dt); p.boostT = Math.max(0, p.boostT - dt);
  if (isView) $('bAct').classList.toggle('cd', (sp.ground ? p.digCd : p.boostCd) > 0);
  if (isView) { const ba = $('bAct'), ck = CLASS_OF[cur] || 'trickster'; if (ba && ba.dataset.cls !== ck) ba.dataset.cls = ck; } // l20p: class-coloured action sprite
  // --- jumping
  if (p.grounded) { p.coyote = 0.12; p.jumpsLeft = mv.jumps - 1; p.airT = 0; } else { p.coyote -= dt; p.airT += dt; }
  if (frame.jumpPressed) { frame.jumpPressed = false; p.buf = 0.14; }
  p.buf -= dt;
  if (p.buf > 0) {
    if (p.coyote > 0) { p.vy = mv.jump; p.coyote = 0; p.buf = 0; p.grounded = false; p.jumpsLeft = mv.jumps - 1; p.flapArmed = false; p.jumpUp = true; audio.blip(2); }
    else if (p.jumpsLeft > 0) { p.vy = mv.jump2 || mv.jump * 0.9; p.jumpsLeft--; p.buf = 0; p.flapArmed = false; p.jumpUp = true; audio.blip(4); fx.burst(p.x, p.y + 0.3, p.z, 8, 3); }
    else if (fly) { p.flapArmed = true; p.buf = 0; }
  }
  if (!c.jump) p.flapArmed = true;
  if (p.grounded || (!c.jump && p.stam > 0.2)) p.tired = false;
  let flapping = !!fly && !p.tired && c.jump && !p.grounded && p.jumpsLeft <= 0 && (p.flapArmed || p.vy < 0) && p.stam > 0 && p.airT > 0.1;
  if (fly && sp.id === 'hummingbird' && !p.grounded && !p.tired && p.stam > 0.04 && p.airT > 0.1 && (pressed || (p.fl && p.fl.burst > 0))) flapping = true; // the dart works even without holding Jump
  if (flapping) p.flapArmed = true;
  p.flapping = flapping;
  // --- horizontal
  const stam0 = p.stam;
  const fo = fly ? flightStep(p, sp, mv, { flapping, press: pressed, mag, dx: wx / wl, dz: wz / wl, dt, t, light: sp.id === 'moth' && !p.grounded ? lightNear(p) : null, boost: (p.boostT > 0 ? 1.7 * AB.fx.boost : 1) * (tiers ? tiers.speedMul : 1) }) : null;
  if (tiers && tiers.noDrain && p.stam < stam0) p.stam = stam0;
  if (fo && fo.glide) fo.glide *= AB.fx.sink;
  if (hazards && hazards.locked(t)) { p.vx *= Math.exp(-8 * dt); p.vz *= Math.exp(-8 * dt); p.speed = Math.hypot(p.vx, p.vz); }
  else if (!(fo && fo.h)) {
    let maxS = mv.run * (p.boostT > 0 ? 1.7 * AB.fx.boost : 1) * (tiers ? tiers.speedMul : 1);
    if (hazards) maxS = hazards.modSpeed(maxS, t);
    const tx = mag > 0.05 ? (wx / wl) * mag * maxS : 0, tz = mag > 0.05 ? (wz / wl) * mag * maxS : 0;
    const acc = (p.grounded ? mv.accel : mv.accel * mv.air) * (p.boostT > 0 ? 1.5 : 1);
    const dx = tx - p.vx, dz = tz - p.vz, l = Math.hypot(dx, dz), st = acc * dt; if (l <= st || l < 1e-6) { p.vx = tx; p.vz = tz; } else { p.vx += dx / l * st; p.vz += dz / l * st; }
  }
  if (p.sneak || (zones && zones.sneakOn && zones.sneakOn() && isView)) { const cap = mv.run * 0.5, sp0 = Math.hypot(p.vx, p.vz); if (sp0 > cap) { p.vx *= cap / sp0; p.vz *= cap / sp0; } }
  p.speed = Math.hypot(p.vx, p.vz);
  const wOx = p.x, wOz = p.z;
  p.x += p.vx * dt; p.z += p.vz * dt; if (onb && p.speed > 1) onb.flags.moved = 1;
  const rr = Math.hypot(p.x, p.z); if (rr > WORLD_LIM) { p.x *= WORLD_LIM / rr; p.z *= WORLD_LIM / rr; if (t - msgT > 4) { msgT = t; toast('🌲 The meadow edge — turn back, there is lots to find!', 2000); } }
  if (playing) coop.tryPush(p, sp, dt, t);
  phys.resolve(p, col.r, col.h, 0.55);
  // water is a solid edge for walkers on the ground: bump back (jump or fly over it instead)
  if (!fly && p.grounded && !inWater(wOx, wOz, col.r * 0.5) && inWater(p.x, p.z, col.r * 0.5) && !zones?.crossAt?.(p.x, p.z)) { p.x = wOx; p.z = wOz; p.vx *= -0.35; p.vz *= -0.35; if (t - (p.wBumpT || 0) > 1.2) { p.wBumpT = t; audio.blip(1); fx.burst(p.x, p.y + 0.3, p.z, 6, 2); if (t - msgT > 4) { msgT = t; toast('💧 Water! Jump over it', 1500); } } }
  if (!(fo && fo.lockYaw) && mag > 0.1 && p.speed > 0.6) { const want = Math.atan2(p.vx, p.vz); let d = want - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * (1 - Math.exp(-14 * dt)); }
  // --- vertical
  const wasG = p.grounded, oldY = p.y, vyBefore = p.vy;
  if (fo && fo.v) { if (flapping) { p.stam = Math.max(0, p.stam - fly.drain * fo.drain * dt); if (p.stam <= 0.001) p.tired = true; } }
  else if (!wasG) {
    let g = mv.grav; if (!c.jump && p.vy > 3 && p.jumpUp) g *= 2.2;
    p.vy = Math.max(-34, p.vy - g * dt);
    if (fo && fo.glide && p.vy < -fo.glide) p.vy = -fo.glide;
  }
  if (!flapping) p.stam = Math.min(1, p.stam + (wasG ? (fly ? fly.rech : 1) : 0.08) * dt);
  if (!wasG || p.vy > 0) p.y += p.vy * dt;
  const fl = phys.floor(p.x, p.z, oldY, 0.6); p.floorY = fl.y;
  if (p.vy <= 0 && (p.y <= fl.y || (wasG && p.y - fl.y <= 0.35))) {
    p.y = fl.y;
    if (fl.solid && fl.solid.bounce && vyBefore < -4 && !wasG) { p.vy = fl.solid.bounce; p.grounded = false; p.jumpsLeft = mv.jumps - 1; p.jumpUp = false; audio.blip(5); fx.burst(p.x, p.y + 0.2, p.z, 10, 4); }
    else { if (!wasG && vyBefore < -9) fx.burst(p.x, p.y + 0.1, p.z, 5, 2); p.vy = 0; p.grounded = true; p.jumpUp = false; }
  } else p.grounded = false;
  if (p.y < -2.5) p.y = fl.y;
  // --- rig
  const R = riders[id], bodyG = R.userData;
  R.position.set(p.x, p.y, p.z); R.rotation.y = p.yaw;
  if (sp.ground) {
    animateGround(R, dt, t, Math.min(1, p.speed / mv.run), !p.grounded, flapping, p.digT > 0 ? Math.sin((1 - p.digT / 0.45) * Math.PI) : 0);
    if (sp.id === 'robin' || R.userData.skin === 'robin') wingAmp(R, p, dt, p.grounded ? 0.06 : flapping ? 1 : 0.35);
  } else {
    const tp = fo && fo.pitch != null ? fo.pitch : (flapping ? 0.2 : (p.grounded ? 0 : -0.1)), tr = fo ? fo.roll : 0, kk = Math.min(1, dt * (sp.id === 'bat' ? 12 : 8));
    R.rotation.x += (tp - R.rotation.x) * kk; R.rotation.z += (tr - R.rotation.z) * kk;
    // Birds: no whole-body bob — wings flap instead. Other flyers keep a tiny hover bob.
    const bird = isBird(sp.id);
    const bob = bird ? 0 : (p.grounded ? Math.abs(Math.sin(p.t * 9)) * 0.08 * Math.min(1, p.speed / mv.run) : Math.sin(p.t * 5.5) * 0.04);
    bodyG.body.position.y = -(bodyG.box ? bodyG.box.min.y : 0) + bob;
    if (bodyG.birdWings) animateBirdWings(R, t, { air: !p.grounded, flapping, grounded: !!p.grounded });
    wingAmp(R, p, dt, p.grounded ? 0.16 : flapping ? 1 : (sp.id === 'bat' ? 0.1 : 0.3));
  }
  placeShadow(id, p, sp); updateRing(p, sp, t, dt); updateStamRing(p, sp, t, dt);
  if (playing) { gather(p, sp, t, AB.reach, false); nestCheck(p, sp, t); dewCheck(p, sp, t); }
  if (isView) $('stam').style.width = (p.stam * 100) + '%';
}
// Animals you are not controlling stay exactly where you left them: they settle onto the ground and idle.
function stepParked(id, dt, t) {
  const sp = SPECIES[id], mv = sp.mv, p = P[id], phys = world.phys, col = sp.coll || { h: 1.4, r: 0.8 }, R = riders[id], U = R.userData;
  p.t += dt; p.vx = p.vz = 0; p.speed = 0; p.flapping = false; p.boostT = 0; p.digT = 0;
  const fs = !p.goto && playing && !paused ? followSlot(id) : null;
  if (fs) { const L = P[cur]; let wob = Math.sin(p.t * 0.7 + id.length) * 0.9;
    let tx, tz;
    if (openWorld && openWorld.active) {
      const at = owFollowXZ(L, Math.max(0, followerIds().indexOf(id)));
      const cam = camera.position, dxw = L.x - cam.x, dzw = L.z - cam.z, ln = Math.hypot(dxw, dzw) || 1;
      tx = at.tx + (-dzw / ln) * wob * 0.35; tz = at.tz + (dxw / ln) * wob * 0.35;
    } else {
      const spr = fs.spread || 2.4;
      tx = L.x - Math.sin(L.yaw) * fs.back + Math.cos(L.yaw) * (fs.side * spr + wob);
      tz = L.z - Math.cos(L.yaw) * fs.back - Math.sin(L.yaw) * (fs.side * spr + wob);
    }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), dl = Math.hypot(L.x - p.x, L.z - p.z);
    if (dl > 45) placeFollowers(true);
    else if (d > 1.2 && (dl > 3.4 || d > 3)) { const sp2 = Math.min(mv.run * (d > 10 ? 1.25 : 0.85), d * 3); const v = Math.min(d, sp2 * dt); p.x += dx / d * v; p.z += dz / d * v; p.yaw = Math.atan2(dx, dz); p.speed = sp2; }
    else { p.yaw += (Math.atan2(Math.sin(L.yaw - p.yaw), Math.cos(L.yaw - p.yaw))) * Math.min(1, dt * 2); }
    if (mv.fly) { const gy = heightAt(p.x, p.z), ty = Math.max(gy, L.y + (L.grounded ? 0 : 0.6)); if (ty > gy + 0.3 || !p.grounded) { p.y += (ty - p.y) * Math.min(1, dt * 3); p.vy = 0; p.grounded = false; } }
    else {
      // Walkers: at most one normal jump. If the player is above what a normal jump can reach, wait at the bottom (no infinite hop).
      const jump = mv.jump || 10, grav = mv.grav || 28;
      const apex = (jump * jump) / (2 * grav) + (mv.jumps > 1 ? ((mv.jump2 || jump * 0.9) ** 2) / (2 * grav) : 0);
      const need = L.y - p.y;
      if (p.grounded && need > 0.7 && need <= apex + 0.5 && dl < 8) { p.vy = jump; p.grounded = false; }
      else if (p.grounded && need <= apex + 0.5 && inWater(p.x + Math.sin(p.yaw) * 1.2, p.z + Math.cos(p.yaw) * 1.2, 0)) { p.vy = jump; p.grounded = false; }
      // else: cliff / water too tall — wait at the bottom
    }
  }
  if (p.goto && playing && !paused) { const dx = p.goto.x - p.x, dz = p.goto.z - p.z, d = Math.hypot(dx, dz); if (d < 1) p.goto = null; else { const v = Math.min(d, mv.run * 0.7 * dt); p.x += dx / d * v; p.z += dz / d * v; p.yaw = Math.atan2(dx, dz); p.speed = mv.run * 0.7; } }
  const wasG = p.grounded, oldY = p.y;
  if (!wasG) { p.vy = Math.max(sp.mv.fly ? -6 : -30, p.vy - mv.grav * dt); p.y += p.vy * dt; }
  phys.resolve(p, col.r, col.h, 0.55);
  const fl = phys.floor(p.x, p.z, oldY, 0.6);
  if (p.vy <= 0 && (p.y <= fl.y || (wasG && p.y - fl.y <= 0.35))) { p.y = fl.y; p.vy = 0; p.grounded = true; } else p.grounded = false;
  if (p.y < -2.5) p.y = fl.y;
  p.stam = Math.min(1, p.stam + (p.grounded ? 0.5 : 0.08) * dt);
  R.position.set(p.x, p.y, p.z); R.rotation.y = p.yaw;
  if (sp.ground) {
    animateGround(R, dt, t, p.speed ? 0.7 : 0, !p.grounded, false, 0);
    if (sp.id === 'robin' || R.userData.skin === 'robin') wingAmp(R, p, dt, p.grounded ? 0.04 : 0.7);
  } else { const kk = Math.min(1, dt * 8); R.rotation.x += (0 - R.rotation.x) * kk; R.rotation.z += (0 - R.rotation.z) * kk; const bird = isBird(id); U.body.position.y = -(U.box ? U.box.min.y : 0) + (bird ? 0 : (p.grounded ? Math.sin(t * 1.7 + id.length) * 0.015 : 0)); if (U.birdWings) animateBirdWings(R, t, { air: !p.grounded, flapping: !p.grounded, grounded: !!p.grounded }); wingAmp(R, p, dt, p.grounded ? 0.12 : 0.8); }
  placeShadow(id, p, sp);
  const m = marks[id];
  const bob = (openWorld && openWorld.active) ? 0 : Math.sin(t * 2 + p.x) * 0.12;
  m.position.set(p.x, p.y + sp.size * 0.9 + 2.4 + bob, p.z);
  // Hide friend emoji name-tags within 9 m of the camera (they were the edge "blobs").
  // Skip them entirely in Open Meadow.
  if ((openWorld && openWorld.active) || m.position.distanceTo(camera.position) < 9) m.visible = false;
  else m.visible = playing;
}

function gather(p, sp, t, reach, dig, extra) {
  if (ADVENTURE) return; // adventure refocus: no flower gathering economy (Petals are level pickups)
  if (tiers && tiers.carrying && !extra) return;
  const B = world.blooms, bit = 1 << POLS.indexOf(polOf(cur)), AB = abOf(cur); let got = 0, sawFull = false, near = 0; if (AB.autodig) dig = true;
  const cy = sp.ground ? p.y : p.y + 0.9;
  B.query(p.x, p.z, reach + 3, i => {
    if (!(B.mask[i] & bit) || B.readyAt[i] > t) return;
    const fd = B.isFood(i) ? B.foodAt(i) : null;
    if (fd && fd.buried && !dig) return;
    const dx = B.x[i] - p.x, dz = B.z[i] - p.z, dy = B.y[i] - cy;
    if (sp.ground) { if (dx * dx + dz * dz > reach * reach || dy > 3 || dy < -2.2) return; }
    else { const rr = reach + B.r[i]; if (dx * dx + dy * dy + dz * dz > rr * rr) return; if (p.speed > sp.maxSlow && sp.maxSlow && !AB.hover) { if (t - msgT > 2.5) { msgT = t; toast('🐦 Slow down to sip from the flower', 1500); } return; } }
    near++;
    if (p.carried >= abOf(cur).cap) { sawFull = true; return; }
    const val = (fd ? fd.val : (sp.yield || 1)) + AB.pick;
    p.carried = Math.min(abOf(cur).cap, p.carried + val); got++;
    B.readyAt[i] = t + 45 / adm.respawn; world.sparkle.set(i, false); if (fd) world.food.take(i, t);
    fx.burst(B.x[i], B.y[i], B.z[i], 10, 3.5); audio.blip(p.carried); if (onb) onb.note('gathered');
  });
  if (got && tiers && !extra) { const ex = tiers.onPick(got, t); if (ex > 0) round.addRes('p', ex); }
  if (got) { updateHud(); if (p.carried >= abOf(cur).cap) { if (onb) onb.flags.full = 1; if (t - msgT > 0.5) { msgT = t; toast(`${sp.emoji} Full! Head home to your ${sp.nest.name}`, 2600); } } }
  else if (sawFull && t - msgT > 4) { msgT = t; toast(`${sp.emoji} Full! Head home to your ${sp.nest.name}`, 2200); }
  else if (dig && !near && t - msgT > 1.2) { msgT = t; toast('🔎 Nothing buried here — follow the sparkles', 1600); }
}
function nestCheck(p, sp, t, force) {
  if (ADVENTURE) { p.carried = 0; return; }
  const n = nests[cur]; const d = Math.hypot(p.x - n.x, p.z - n.z);
  if ((force || (d < 9 && p.y < n.y + 30)) && p.carried > 0) {
    const amt = p.carried, was = n.stage; p.carried = 0; save.gear[cur].bank += amt; const up = n.set(n.units + amt, true); save.units[cur] = n.units; persist();
    round.addRes('p', amt); if (tiers) tiers.onPick && 0; round.add('gather', amt * 5 * (1 + 0.12 * build.storageCount()) * abOf(cur).pts); bonusRes(cur, amt); round.stats.units += amt; if (round.elapsed < 60) round.stats.quickStart = 1; if (onb) { onb.note('delivered'); onb.flags.full = 0; } if (items) items.onDeliver(); round.flash(RES_OF[cur]); if (up >= 0) build.refreshHomes();
    const grown = meadow.setUnits(cur, n.units, true); if (grown) fx.burst(n.x, n.y + 2, n.z, 10 + grown, 6);
    if (up >= 0) { meadow.setStage(cur, n.stage); abCache[cur] = null; }
    const gained = up >= 0 ? (ABILITIES[cur] || []).slice(was, up) : []; fx.burst(n.x, n.y + 4, n.z, 30, 7); up >= 0 ? audio.music.jingle('stage') : audio.chime(); voice(cur, 0.3, 8); if (gained.length) audio.sample('ui2/control-unlock-tada', 0.45); updateHud();
        toast(up >= 0 ? `🎉 ${sp.nest.stages[up]} unlocked!` + gained.map(a => `\n${a.icon} New ability: ${a.name} — ${a.desc}`).join('') : `${sp.nest.emoji} +${amt} ${sp.pickName} deposited · 🌼 the meadow blooms`, up >= 0 ? 5200 : 1900);
    if (up >= 0) { fx.burst(n.x, n.y + 8, n.z, 50, 10); babies.sync(); if (babies.list.length) journalUnlock('m:baby', 'Little Ones'); }
    babies.love(cur);
  }
}
/** species by-product (lead flavour) + tech conversions: e.g. bees make a little honey, bears bring wood */
const convAcc = {};
function bonusRes(id, amt) {
  const L = [...(abOf(id).conv || [])]; const by = ARCH[id]?.by; if (by) L.push(by); const got = [];
  L.forEach((c, i) => { const key = id + i + c.k; convAcc[key] = (convAcc[key] || 0) + amt; const n = Math.floor(convAcc[key] / c.per); if (n > 0) { convAcc[key] -= n * c.per; round.addRes(c.k, n); got.push(`+${n}${RES_ICON[c.k] || '🌼'}`); } });
  return got;
}
function dewCheck(p, sp, t) {
  for (const d of world.platforms.dewdrops) {
    if (d.got) continue; if (Math.abs(p.x - d.x) > 1.8 || Math.abs(p.z - d.z) > 1.8 || Math.abs(p.y + 0.9 - d.y) > 2.2) continue;
    d.got = true; round.add('explore', 20); round.stats.dew++; save.dew.push(d.id); persist(); p.carried = Math.min(abOf(cur).cap, p.carried + 3);
    fx.burst(d.x, d.y, d.z, 40, 8); audio.sample('round/golden-dewdrop', 0.55); updateHud(); toast(`✨ Golden dewdrop! ${save.dew.length} / ${world.platforms.count}`, 2400);
  }
}

// ---------- camera: behind and above, like a 3D platformer ----------
const bmF = { x: 0, z: 0, y: 0, floorY: 0, speed: 0, yaw: 0, on: false };
function bmFocus(dt) {
  const p = P[cur]; if (!bmF.on) { bmF.on = true; bmF.x = p.x; bmF.z = p.z; }
  const s = state.bmStick || { sx: 0, sy: 0 }, yw = cam.yaw, v = 24 * dt;
  bmF.x += (Math.sin(yw) * s.sy - Math.cos(yw) * s.sx) * v; bmF.z += (Math.cos(yw) * s.sy + Math.sin(yw) * s.sx) * v;
  const r = Math.hypot(bmF.x, bmF.z); if (r > WORLD_LIM) { bmF.x *= WORLD_LIM / r; bmF.z *= WORLD_LIM / r; }
  bmF.y = bmF.floorY = Math.max(heightAt(bmF.x, bmF.z), -1.6); bmF.yaw = cam.yaw; return bmF;
}
// ---------- declutter (t158u): clear the play area while a level is open ----------
// World decor / grass / dew platforms inside the level rect are hidden per-instance; nests, meadow, territory,
// helpers and other gather-era systems are moved to an unrendered layer; ambient critters are clipped (CLIP).
const DCL = { W: [0, 0], AMB: [0, 0], NEST: [0, 0], TERR: [0, 0], HELP: [0, 0], on: false, layered: [], inst: [], solids: [], rect: null };
const _M0 = new THREE.Matrix4().makeScale(0, 0, 0);
function dclLayer(o) { o.traverse(q => { if (q.userData._dl == null) { q.userData._dl = q.layers.mask; q.layers.set(1); } }); DCL.layered.push(o); }
function declutterOn(r) {
  DCL.on = true; DCL.rect = r; const M = 14, inR = (x, z, m) => { const q = inRoute(x, z, m > 14 ? 1 : 0); if (q != null) return q; return x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m; }; // l20p: route corridor when the level has one
  Object.assign(CLIP, { on: true, x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, keep: 1 });
  const C = scene.children;
  for (let i = DCL.W[0]; i < DCL.W[1] && i < C.length; i++) {
    const o = C[i];
    if (ADVENTURE) { if (o !== world.ground || isCaveLevel()) dclLayer(o); continue; } // campaign hides the meadow; the cave also hides the meadow ground. l20x: Low keeps world.ground visible (32-seg plane from buildWorld) so far trees don't float on sky. High still uses the dipped 12.8k plane.
    if (o.isInstancedMesh && o.userData.lodBucket) continue; // polish3: LOD buckets declutter below
    if (o.isInstancedMesh) {
      const a = o.instanceMatrix.array, idx = [], save = [];
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r0 = o.geometry.boundingSphere?.radius || 1;
      for (let k = 0; k < o.count; k++) {
        const x = a[k * 16 + 12], z = a[k * 16 + 14], sc = Math.hypot(a[k * 16], a[k * 16 + 1], a[k * 16 + 2]), big = r0 * sc;
        const m = o.count > 1500 ? 2 : big > 2.5 ? M + 14 : M; // big trees: wide berth so canopies never loom over the level
        if (inR(x, z, m)) { idx.push(k); save.push(a.slice(k * 16, k * 16 + 16)); }
      }
      if (idx.length) { DCL.inst.push({ o, idx, save }); for (const k of idx) a.set(_M0.elements, k * 16); o.instanceMatrix.needsUpdate = true; }
    } else if (o.isPoints || o.isSprite) dclLayer(o);
  }
  for (const b of world.lodBuckets || []) b.hideWhere((x, z, big) => inR(x, z, big > 2.5 ? M + 14 : M));
  if (ADVENTURE) { const rs = new Set([...Object.values(riders), ...Object.values(baseRiders)]); for (let i = DCL.W[1]; i < DCL.AMB[0] && i < C.length; i++) if (!rs.has(C[i])) dclLayer(C[i]); } // meadow swarms between riders and ambient
  for (const [a, b] of [DCL.NEST, DCL.TERR, DCL.HELP, ...(ADVENTURE ? [DCL.AMB] : [])]) for (let i = a; i < b && i < C.length; i++) dclLayer(C[i]); // art pass: the meadow's big ambient animals stay out of campaign levels (critters.js adds small ones)
  const inRect = (x, z, m) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m; // solids keep the whole-rect rule (hidden meadow props must never block a level)
  for (const so of world.solids) if (so.kind !== 'zone' && so.kind !== 'pond' && !so.off && inRect(so.x, so.z, 2)) { so.off = true; DCL.solids.push(so); }
  // t159u: dip the meadow grass under level creeks so the water shows.
  // l20k: also dip it under the whole level rect. In non-cave campaign levels the meadow
  // ground stayed on layer 0 and sat up to a metre above the L1 (sunny_hollow) and
  // Trailhead exit floors, so Bear and Bee clipped into the visible dirt by the pink stone and flag.
  const G = world.ground, D = zones?.deepRects?.() || [], R = DCL.rect;
  // l20x: Low no longer hides world.ground (see buildWorld's 32-seg meadow plane). Both
  // tiers dip verts under water + the level pad so the meadow doesn't poke through the floor.
  if (G && (D.length || R)) { const pa = G.geometry.attributes.position, tf = G.matrixWorld, v = new THREE.Vector3(), save = [];
    const inWater = (x, z) => D.some(r => x > r.x0 - 1.6 && x < r.x1 + 1.6 && z > r.z0 - 1.6 && z < r.z1 + 1.6);
    const inLevel = (x, z) => R && x > R.x0 - 6 && x < R.x1 + 6 && z > R.z0 - 6 && z < R.z1 + 6;
    for (let i = 0; i < pa.count; i++) { v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(tf); if (inWater(v.x, v.z) || inLevel(v.x, v.z)) { save.push([i, pa.getY(i)]); pa.setY(i, pa.getY(i) - 8); } }
    if (save.length) { pa.needsUpdate = true; G.geometry.computeBoundingSphere(); DCL.ground = save; } }
}
function declutterOff() {
  DCL.on = false; CLIP.on = false;
  for (const o of DCL.layered) o.traverse(q => { if (q.userData._dl != null) { q.layers.mask = q.userData._dl; delete q.userData._dl; } });
  for (const e of DCL.inst) { const a = e.o.instanceMatrix.array; e.idx.forEach((k, j) => a.set(e.save[j], k * 16)); e.o.instanceMatrix.needsUpdate = true; }
  for (const b of world.lodBuckets || []) b.unhide();
  for (const so of DCL.solids) so.off = false;
  if (DCL.ground && world.ground) { const pa = world.ground.geometry.attributes.position; for (const [i, y] of DCL.ground) pa.setY(i, y); pa.needsUpdate = true; world.ground.geometry.computeBoundingSphere(); DCL.ground = null; }
  DCL.layered = []; DCL.inst = []; DCL.solids = [];
  for (const id of SPECIES_ORDER) { if (riders[id]) riders[id].traverse(q => q.layers.enable(0)); if (marks[id]) marks[id].scale.set(3, 1.5, 1); }
}
function declutterTick() {
  const want = !!(valleySession && zones && zones.active());
  if (want && !DCL.on) declutterOn(zones.rect());
  else if (!want && DCL.on) declutterOff();
  if (!DCL.on) return;
  // animated instanced meshes (dew drops / rays) rewrite their matrices: keep the in-rect ones zeroed
  for (const e of DCL.inst) { const a = e.o.instanceMatrix.array; let dirty = false; for (const k of e.idx) if (a[k * 16] !== 0 || a[k * 16 + 5] !== 0) { a.set(_M0.elements, k * 16); dirty = true; } if (dirty) e.o.instanceMatrix.needsUpdate = true; }
  // only the crew is drawn inside the level; other species' riders/shadows stay out of the way
  const crewL = crew ? crew.get() : [], r = DCL.rect;
  for (const id of SPECIES_ORDER) {
    const R = riders[id]; if (!R) continue; const inside = R.position.x > r.x0 - 10 && R.position.x < r.x1 + 10 && R.position.z > r.z0 - 10 && R.position.z < r.z1 + 10;
    const show = crewL.includes(id) || !inside;
    R.traverse(q => { if (show) q.layers.enable(0); else q.layers.disable(0); });
    if (shadows[id]) shadows[id].visible = shadows[id].visible && show;
    if (marks[id] && !crewL.includes(id)) marks[id].visible = false;
    else if (marks[id] && marks[id].visible) { // parked-friend pins: small, and gone when right next to the camera
      const m = marks[id], dc = m.position.distanceTo(camera.position); if (dc < 9) { m.visible = false; continue; } const w = Math.min(2.2, 1.2 + dc * 0.04); m.scale.set(w, w / 2, 1); // l20q: a pin right next to the camera is hidden (was drawn at scale 0.001: a wasted draw)
    }
  }
}
function updateCamera(dt) {
  const p = playing ? (build && build.active ? bmFocus(dt) : P[cur]) : titleTarget(dt), sp = SPECIES[cur], now = performance.now(), bm = !!(build && build.active);
  const cf = comfortCamFlags();
  if (playing) { cam.zoomT = 1; cam.swoop = 0; cam.shakeT = 0; } // comfort: no zoom, no swoop, no shake
  cam.yaw += input.dYaw; cam.pitch = Math.max(0.1, Math.min(0.95, cam.pitch + input.dPitch)); input.dYaw = input.dPitch = 0;
  const idle = !input.orbiting && now - input.lastOrbit > 1200;
  if (!playing) { cam.yaw += dt * 0.12; cam.zoomT = 3.4; cam.pitch += (0.5 - cam.pitch) * Math.min(1, dt); }
  else if (idle && p.speed > 1) { let d = p.yaw - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 2.2) cam.yaw += d * 1.4 * (1 - Math.abs(d) / 2.3) * dt; }
  if (playing && !input.orbiting && now - input.lastOrbit > (bm ? 1200 : 2500)) cam.pitch += ((bm ? 0.8 : 0.35) - cam.pitch) * Math.min(1, dt * (bm ? 2.5 : 0.8));
  if (cam.swoop > 0 && (reduceOn() || cf.noSwoop)) cam.swoop = 0; // comfort + reduce motion: no swoosh cuts
  const sw = cam.swoop > 0; if (sw) cam.swoop -= dt; const k = 1 - Math.exp(-(!playing ? cf.titleK : sw ? cf.swoopK : cf.followK) * dt); cam.fx += (p.x - cam.fx) * k; cam.fz += (p.z - cam.fz) * k;
  const floorY = p.floorY ?? p.y, tgtY = Math.max(floorY, p.y - 4.5); cam.fy += (tgtY - cam.fy) * (1 - Math.exp(-(!playing ? 0.7 : sw ? 3 : 5) * dt));
  cam.zoom += ((cam.zoomT ?? 1) * (playing ? 1 : (bm ? 1.9 : 1)) - cam.zoom) * Math.min(1, dt * 4);
  const dist = (8 + sp.size * 1.2) * cam.zoom, cp = Math.cos(cam.pitch), spn = Math.sin(cam.pitch);
  const focusY = cam.fy + 0.9 + sp.size * 0.25 + Math.max(0, p.y - cam.fy) * 0.5;
  let cx = cam.fx - Math.sin(cam.yaw) * dist * cp, cz = cam.fz - Math.cos(cam.yaw) * dist * cp, cy = focusY + dist * spn;
  cy = Math.max(cy, heightAt(cx, cz) + 1.2);
  cam.offX += (cam.offXT - cam.offX) * Math.min(1, dt * 4); cam.offY += (cam.offYT - cam.offY) * Math.min(1, dt * 4);
  const ox = -Math.cos(cam.yaw) * cam.offX * dist, oz = Math.sin(cam.yaw) * cam.offX * dist, oy = cam.offY * dist; cx += ox; cz += oz; cy += oy;
  { // occlusion pull-in (playtest-01 H2: was shop-only): pull the camera in front of rocks / stumps / logs / decor and tree canopies
    // between it and the focus, in play, build mode, the shop and the title orbit.
    const room = (playing && zones && valleySession && zones.camRoomAt) ? zones.camRoomAt(cam.fx, cam.fz) : null;
    if (room && room.anchor) {
      const ax = room.anchor.x, az = room.anchor.z, ay = room.anchor.y != null ? room.anchor.y : (heightAt(ax, az) + 1.6);
      const u = room.mix != null ? room.mix : 0.72;
      cx = cx + (ax - cx) * u; cz = cz + (az - cz) * u; cy = cy + (ay - cy) * u;
      cy = Math.max(cy, heightAt(cx, cz) + 0.9);
    }
    const fx = cam.fx + ox, fy = focusY + oy, fz = cam.fz + oz; let want = 1;
    if (room) want = 1; // a camera volume owns framing — do not jam against the bee / walls
    if (!room && world?.phys) {
      const segR = Math.hypot(cx - fx, cz - fz), CN = [];
      for (const c of world.canopies || []) { const dx = c.x - fx, dz = c.z - fz; if (dx * dx + dz * dz < (segR + c.r + 1) ** 2 && Math.hypot(dx, dz) > c.r * 0.7 + 0.3) CN.push(c); }
      for (let i = 1; i <= 14 && want === 1; i++) {
        const u = i / 14, x = fx + (cx - fx) * u, y = fy + (cy - fy) * u, z = fz + (cz - fz) * u;
        for (const c of CN) if (y > c.y0 && y < c.y1 && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) { want = Math.max(0.3, u - 0.12); break; }
        if (want < 1) break;
        world.phys.near(x, z, (so) => {
          if (want < 1 || so.wall === false && so.kind === 'trunk' || so.fadeM) return; // level walls / trees fade instead of pulling the camera in
          const f = world.phys.foot(so, x, z); if (f.d > 0.9 || y > so.top + 0.5 || y < so.y0) return;
          const f0 = world.phys.foot(so, fx, fz); if (f0.d < 0.4) return; // the focus is on/in it: ignore
          want = Math.max(0.3, u - 0.12);
        });
      }
    }
    cam.occ = want;
    if (zones && valleySession) zones.fadeLine(cx, cy, cz, fx, fy, fz, dt);
    cam.shopK = cam.shopK ?? 1; cam.shopK += (want - cam.shopK) * Math.min(1, dt * (want < cam.shopK ? 12 : 2.5));
    if (cf.noOcclusionPull) cam.shopK = 1;
    if (cam.shopK < 0.999) { cx = fx + (cx - fx) * cam.shopK; cy = fy + (cy - fy) * cam.shopK; cz = fz + (cz - fz) * cam.shopK; cy = Math.max(cy, heightAt(cx, cz) + 0.9); }
  }
  camera.position.set(cx, cy, cz); tmpV.set(cam.fx + ox, focusY + oy, cam.fz + oz); camera.lookAt(tmpV);
  if (cam.shakeT > 0) { cam.shakeT = 0; } // comfort: no camera shake
  { // l20p: camera-settle flag (hub draw cap). A player jump > 3 m between camera frames (teleport / spawn / respawn) unsettles it;
    // it settles once the camera-to-player offset moves < 2 m/s (slow pitch easing allowed) with the focus lag < 1 m and the zoom eased, for 0.25 s (8 s fallback).
    const pl = P[cur];
    if (playing && pl) {
      if (cam.sx == null || Math.hypot(pl.x - cam.sx, pl.z - cam.sz) > 3) { cam.settled = false; cam.settleT = 0; cam.unsetT = 0; }
      const rx = cx - pl.x, ry = cy - pl.y, rz = cz - pl.z, sr = cam.srel, dr = sr ? Math.hypot(rx - sr[0], ry - sr[1], rz - sr[2]) : 99; cam.srel = [rx, ry, rz];
      if (!cam.settled && dt > 0) { cam.unsetT += dt; const calm = dr / dt < 2 && Math.hypot(cam.fx - pl.x, cam.fz - pl.z) < 1 && Math.abs(cam.zoom - (cam.zoomT ?? 1)) < 0.03;
        cam.settleT = calm ? cam.settleT + dt : 0; if (cam.settleT >= 0.25 || cam.unsetT > 8) cam.settled = true; }
      cam.sx = pl.x; cam.sz = pl.z;
    }
  }
  const baseFov = innerWidth / innerHeight < 1 ? 70 : 62; const wantFov = baseFov; cam.fov += (wantFov - cam.fov) * Math.min(1, dt * 4); if (Math.abs(camera.fov - cam.fov) > 0.05) { camera.fov = cam.fov; camera.updateProjectionMatrix(); world.resize(innerHeight * renderer.getPixelRatio(), camera.fov); }
}

// ---------- compass arrow ----------
let arrowT = 0, nearestBloom = -1, assistHold = 0, assistForce = false, assistClock = 0, _ax = 0, _az = 0, _ah = false;
function updateAssist(dt, t) {
  if (!homeInd) homeInd = createHomeInd(scene);
  const p = P[cur];
  const on = settings.arrowAssist !== false;
  const owT = (on && openWorld && openWorld.active) ? openWorld.nextTarget(p.x, p.z) : null;
  const o = owT || ((on && valleySession && zones && zones.active()) ? zones.objective() : null);
  const has = !!(o && o.x != null);
  const idle = has && zones.idleSec ? zones.idleSec() : 0;
  const dx = has ? o.x - p.x : 0, dz = has ? o.z - p.z : 0, dist = Math.hypot(dx, dz) || 1;
  const vx = p.x - _ax, vz = p.z - _az; _ax = p.x; _az = p.z;
  const spd = Math.hypot(vx, vz);
  const approaching = has && spd > 0.02 && (vx * dx + vz * dz) / (spd * dist) > 0.35;
  // Game-time clock (dt only runs while playing and unpaused, and from T.step via frameSim).
  assistClock += dt;
  if (!has) { assistHold = assistClock; _ah = false; }
  if (approaching || (has && idle < 0.25 && _ah)) assistHold = assistClock + 30;
  const show = !paused && !!(has && (assistForce || (assistClock >= assistHold && idle >= 30)) && !approaching);
  _ah = show;
  const h = (SPECIES[cur] && SPECIES[cur].coll && SPECIES[cur].coll.h) || 1.4;
  const y = (p.floorY ?? p.y) + h + 0.85;
  const ang = has ? Math.atan2(dx, dz) : 0;
  homeInd.updateAssist({ x: p.x, y, z: p.z, ang, show, color: (o && o.color) || '#ffd23f', t, dt, bob: !reduceOn(), cam: camera });
}
function updateArrow(dt, t) {
  const sp = SPECIES[cur], p = P[cur], n = nests[cur]; arrowT -= dt;
  if (openWorld && openWorld.active) {
    const o = openWorld.nextTarget(p.x, p.z);
    const A = $('arrowA');
    if (!homeInd) homeInd = createHomeInd(scene);
    const far = o ? Math.hypot(o.x - p.x, o.z - p.z) : 0;
    const show = !!(o && far > 6 && !rts.on);
    homeInd.update({ x: p.x, y: p.floorY ?? p.y, z: p.z, R: ringR, ang: o ? Math.atan2(o.x - p.x, o.z - p.z) : 0, show, color: (o && o.color) || '#e2c56a', mode: settings.ind || 'ring', t, dt, far });
    if (A) {
      A.style.opacity = show ? 1 : 0;
      $('arrowL').textContent = show ? `${o.name} · ${Math.round(far)}m` : '';
      if (show) { const want = Math.atan2(o.x - p.x, o.z - p.z); A.style.transform = `rotate(${-(want - cam.yaw) * 57.3}deg)`; A.firstElementChild.querySelector('path').setAttribute('fill', o.color || '#e2c56a'); }
    }
    return;
  }
  if (valleySession && zones && zones.active()) { // in a level the foot ring points at the next objective (not flowers)
    const o = zones.objective(), A = $('arrowA'); A.style.opacity = 0; $('arrowL').textContent = '';
    if (!homeInd) homeInd = createHomeInd(scene);
    const far = o && o.x != null ? Math.hypot(o.x - p.x, o.z - p.z) : 0;
    homeInd.update({ x: p.x, y: p.floorY ?? p.y, z: p.z, R: ringR, ang: o && o.x != null ? Math.atan2(o.x - p.x, o.z - p.z) : 0, show: far > 5, color: o?.color || '#ffd23f', mode: settings.ind || 'ring', t, dt, far });
    return;
  }
  const toNest = p.carried >= Math.max(2, abOf(cur).cap * 0.6);
  if (arrowT <= 0) { arrowT = 0.5; const B = world.blooms; let best = -1, bd = 1e12; for (const i of B.byPol[polOf(cur)]) { if (B.readyAt[i] > t) continue; const d = (B.x[i] - p.x) ** 2 + (B.z[i] - p.z) ** 2; if (d < bd) { bd = d; best = i; } } nearestBloom = best; }
  let tx, tz, label, show = true;
  if (toNest || (p.carried > 0 && nearestBloom < 0)) { tx = n.x; tz = n.z; label = `${sp.nest.emoji} ${sp.nest.name}`; }
  else if (nearestBloom >= 0) { const B = world.blooms; tx = B.x[nearestBloom]; tz = B.z[nearestBloom]; label = sp.ground ? '✨ nearest food' : '✨ nearest flower'; if (Math.hypot(tx - p.x, tz - p.z) < 8) show = false; }
  else show = false;
  if (guide && guide.done) guide = null;
  if (guide) { tx = guide.hintPos.x; tz = guide.hintPos.z; const gd = Math.hypot(tx - p.x, tz - p.z); label = '📍 ' + guide.def.name; show = gd > 12; if (gd < 12 && t - (state.gT || 0) > 1) { /* arrived */ } }
  if (pingHomeT > 0) { pingHomeT -= dt; tx = n.x; tz = n.z; show = Math.hypot(tx - p.x, tz - p.z) > 6; }
  if (!homeInd) homeInd = createHomeInd(scene);
  { const far = Math.hypot(tx - p.x, tz - p.z) || 0, col = guide ? '#7ff7e8' : (toNest || pingHomeT > 0) ? '#' + new THREE.Color(sp.nest.color).getHexString() : '#ffd23f';
    homeInd.update({ x: p.x, y: p.floorY ?? p.y, z: p.z, R: ringR, ang: Math.atan2((tx ?? p.x) - p.x, (tz ?? p.z) - p.z), show: show && !rts.on && !(build && build.active), color: col, mode: settings.ind || 'ring', t, dt, far }); }
  const A = $('arrowA'); A.style.opacity = show ? 1 : 0; $('arrowL').textContent = show ? `${label} · ${Math.round(Math.hypot(tx - p.x, tz - p.z))}m` : '';
  if (show) { const want = Math.atan2(tx - p.x, tz - p.z); const rel = want - cam.yaw; A.style.transform = `rotate(${-rel * 57.3}deg)`; }
  A.firstElementChild.querySelector('path').setAttribute('fill', guide ? '#7ff7e8' : toNest ? '#' + new THREE.Color(sp.nest.color).getHexString() : '#ffd23f');
}

// ---------- day/night ----------
// Mood lights stay in the scene (visible, intensity 0) for the whole of a moody level, not only while the mood is
// ramped in: toggling their visibility changes the light count and recompiles every lit program mid-play.
function syncMoodLights(md) {
  const lit = md > 0 || (zones && zones.moody ? zones.moody() : null) != null;
  if (lit && !MOOD_L.parent) scene.add(MOOD_L); if (lit && !MOOD_FILL.parent) scene.add(MOOD_FILL);
  MOOD_L.visible = lit; MOOD_FILL.visible = lit; MOOD_L.intensity = 4.2 * md; MOOD_FILL.intensity = 0.55 * md;
}
function updateNight(dt) {
  const cdt = (!playing || paused) ? 0 : dt;
  const sp = SPECIES[cur], nF = nightOf(clock.t);
  // the clock hurries past the hours this animal sleeps through, and lingers over the ones it loves
  clock.speed = sp.nocturnal ? (nF < 0.5 ? 3 : 0.55) : (nF > 0.5 ? 3 : 1);
  if (state.freeze) clock.speed = 0;
  // moody-night Act 2 levels (Owl Wood): the level's day/night bell owns the clock; restore the animal's usual sky on leaving
  const locked = playing && zones && zones.timeLocked && zones.timeLocked();
  const mw = playing && zones && zones.moody ? zones.moody() : null;
  if (locked || clockSnap) { clock.speed = 0; } // S4: the Master Bell owns t; do not snap dusk back to day
  else if (mw !== null) { clock.speed = 0; if ((nightOf(clock.t) > 0.5) !== mw) clock.set(mw ? NIGHT_T : DAY_T); }
  else if (state.moodWas != null) setNight(!!SPECIES[cur].nocturnal, true);
  state.moodWas = mw;
  const season0 = clock.season; clock.update(cdt); if (clock.season !== season0) onSeasonChange();
  syncNightFlag();
  night += (nightOf(clock.t) - night) * (1 - Math.exp(-3 * (state.nightInit ? dt : 1))); if (Math.abs(night - nightOf(clock.t)) < 0.002) night = nightOf(clock.t);
  const n = night, w = clock.weights(SW), warm = warmOf(clock.t) * (1 - n * 0.6);
  const mist = weather ? weather.v.mist : 0, rain = weather ? weather.v.rain : 0, snow = weather ? weather.v.snow : 0, grey = Math.max(rain, snow * 0.6);
  // seasons -> shared shader uniforms
  SU.uAut.value = w[2]; SU.uWin.value = w[3]; SU.uSpr.value = w[0];
  SU.uSnowG.value = w[3] * LOOK.snowG[3]; SU.uSnowT.value = w[3] * LOOK.snowT[3];
  SU.uGT.value.set(0, 0, 0); SU.uGT2.value.set(0, 0, 0);
  for (let i = 0; i < 4; i++) { SU.uGT.value.x += LOOK.gt[i][0] * w[i]; SU.uGT.value.y += LOOK.gt[i][1] * w[i]; SU.uGT.value.z += LOOK.gt[i][2] * w[i]; SU.uGT2.value.x += LOOK.gt2[i][0] * w[i]; SU.uGT2.value.y += LOOK.gt2[i][1] * w[i]; SU.uGT2.value.z += LOOK.gt2[i][2] * w[i]; }
  let fogFar = 0, sunI = 0, hemiI = 0, bgI = 0, act = 0; tmpC.setRGB(0, 0, 0); tmpC2.setRGB(0, 0, 0);
  for (let i = 0; i < 4; i++) { fogFar += LOOK.fogFar[i] * w[i]; sunI += LOOK.sun[i] * w[i]; hemiI += LOOK.hemi[i] * w[i]; bgI += LOOK.bg[i] * w[i]; act += LOOK.activity[i] * w[i]; tmpC.r += LOOK.fog[i].r * w[i]; tmpC.g += LOOK.fog[i].g * w[i]; tmpC.b += LOOK.fog[i].b * w[i]; tmpC2.r += LOOK.sunCol[i].r * w[i]; tmpC2.g += LOOK.sunCol[i].g * w[i]; tmpC2.b += LOOK.sunCol[i].b * w[i]; }
  ACT.v = act;
  const patchOwned = !!(look && look.patch);
  if (patchOwned) {
    // A look-target (L20 cave, etc.) owns hemi/sun/fog/exposure; do not let meadow or Owl-Wood mood overwrite it.
    state.mood = 0;
    syncMoodLights(0);
    if (MOOD_L.parent) scene.remove(MOOD_L);
    if (MOOD_FILL.parent) scene.remove(MOOD_FILL);
    stars.visible = false; moon.visible = false;
  } else {
  scene.backgroundBlurriness = 0;
  scene.backgroundIntensity = THREE.MathUtils.lerp(bgI, 0.06, n) * (1 - 0.3 * grey) * (1 - 0.15 * mist);
  scene.fog.color.copy(tmpC).lerp(NIGHTFOG, n).lerp(wxCol.setRGB(0.66, 0.72, 0.78).multiplyScalar(1 - 0.75 * n), 0.55 * grey).lerp(wxCol.setRGB(0.86, 0.9, 0.93).multiplyScalar(1 - 0.8 * n), 0.5 * mist);
  scene.fog.color.lerp(wxCol.setRGB(1, 0.62, 0.38), 0.22 * warm);
  scene.fog.near = (70 - 25 * n) * (1 - 0.7 * mist - 0.25 * grey); scene.fog.far = (300 - 90 * n) * fogFar * (1 - 0.65 * mist - 0.35 * grey);
  hemi.intensity = THREE.MathUtils.lerp(hemiI, 1.05, n) * (1 - 0.15 * grey); hemi.color.set(0xcfe8ff).lerp(wxCol.set(0x8fa4ff), n); hemi.groundColor.set(0x6a8a4a).lerp(wxCol.set(0x2a3a5a), n);
  sun.intensity = THREE.MathUtils.lerp(2.4 * sunI, 0.9, n) * (1 - 0.5 * grey - 0.2 * mist); sun.color.copy(tmpC2).lerp(wxCol.set(0x9fb4ff), n).lerp(wxCol.set(0xffb070), 0.55 * warm);
  const ang = (clock.t - 0.25) * 6.2832; sun.position.set(Math.cos(ang) * 100, 28 + 92 * Math.max(0, Math.sin(ang)), 40);
  stars.material.opacity = n; stars.visible = n > 0.01; moon.visible = n > 0.01; moon.material.opacity = n;
  world.sparkle.mat.uniforms.uBoost.value = 1 + 0.35 * n;
  if (!look.patch) renderer.toneMappingExposure = THREE.MathUtils.lerp(1.0, 1.35, n);
  { // deep-blue moody night (only while a moody level is at night): dim ambient, cool moon key light, close fog
    state.mood = (state.mood || 0) + (((mw && n > 0.5) ? 1 : 0) - (state.mood || 0)) * Math.min(1, Math.max(dt, 0.016) * 3); if (state.mood < 0.002) state.mood = 0;
    const md = state.mood, L = THREE.MathUtils.lerp;
    if (md > 0) {
      hemi.intensity *= 1 - 0.4 * md; hemi.color.lerp(wxCol.set(0x5a6ee0), md); hemi.groundColor.lerp(wxCol.set(0x1a2448), md);
      sun.intensity = L(sun.intensity, 1.15, md); sun.color.lerp(wxCol.set(0x9fb8ff), md); sun.position.lerp(MOON_KEY, md);
      scene.fog.color.lerp(wxCol.set(0x080d26), md); scene.fog.near = L(scene.fog.near, 20, md); scene.fog.far = L(scene.fog.far, 78, md);
      scene.backgroundIntensity *= 1 - 0.6 * md; if (!look.patch) renderer.toneMappingExposure = L(renderer.toneMappingExposure, 1.15, md);
    }
    syncMoodLights(md);
    if (md > 0 && P[cur]) MOOD_L.position.set(P[cur].x, P[cur].y + 2.4, P[cur].z + 0.8); // soft moonlit halo; hemi fill keeps parked crew and stalls readable
  }
  }
  if (Math.abs(n - (state.lastN ?? -1)) > 0.004 || !state.nightInit) { state.lastN = n; world.sparkle.setSpecies(cur, performance.now() / 1000); }
  audio.night(n, Math.max(w[3] * 0.55, rain * 0.6, snow * 0.4)); audio.rain(rain);
  { const now = performance.now(); if (now - (state.creekT || 0) > 500 && P[cur]) { state.creekT = now; const p = P[cur]; let wd = 99; // nearest water within ~24 m -> creek bed level
    if (heightAt(p.x, p.z) < WATER_Y) wd = 0; else for (const r of [5, 11, 18, 24]) { for (let a = 0; a < 6.28 && wd > r; a += 0.785) if (heightAt(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) < WATER_Y) wd = r; if (wd <= r) break; }
    audio.ambCtx(wd > 24 ? 0 : 1 - Math.max(0, wd - 4) / 22, clock.season === 3); } }
  look.tune({ n, md: state.mood || 0, grey, mist, t: performance.now() / 1000, heightAt });
  state.nightInit = true;
}
function updateDrift() {
  const a = 0.04 + 0.9 * meadow.level() / meadow.maxLevel, s = clock.weights(SW); let m = 0; for (let i = 1; i < 4; i++) if (s[i] > s[m]) m = i;
  const k = THREE.MathUtils.smoothstep(s[m], 0.5, 0.95), rain = weather.v.rain, snow = weather.v.snow;
  if (snow > 0.05) { meadow.drift.set('snow', Math.min(1, 0.3 + 0.7 * snow) * Math.max(k, snow)); return; }
  if (m === 0) meadow.drift.set('petal', a * k * (1 - 0.85 * rain));
  else if (m === 1) meadow.drift.set('petal', a * 0.55 * k * (1 - 0.85 * rain));
  else if (m === 2) meadow.drift.set('leaf', (0.35 + 0.35 * a) * k * (1 - 0.8 * rain));
  else meadow.drift.set('snow', 0.28 * k);
}
function onSeasonChange() {
  if (!SEASONS_ENABLED) return;
  const si = SEASON_INFO[clock.season]; $('bSeason').textContent = si.emoji + ' Season: ' + si.name;
  if (playing) { toast(`${si.emoji} ${si.name} · ${si.blurb}`, 3600); audio.chime(); }
  journalUnlock('m:s' + clock.season, si.name); persist();
}

// ---------- timed round, build mode, title / pause / results, admin ----------
const adm = { allowSwap: false, speed: 1, game: 1, fly: false, stam: false, grow: 1, respawn: 1, showFps: false, helperSpeed: 1, playerEdge: 0.2, rivalReact: true };
let round, terr, build, admin, simT = 1, dirty = false;
const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const BLOCK = ['skinPick', 'pause', 'results', 'settings', 'access', 'parentGate', 'parentInfo', 'how', 'confirm', 'credits', 'journal', 'menu'];
function syncPause() { const b = BLOCK.some(id => $(id).classList.contains('on')) || shopOpen; paused = !playing || b; input.active = playing && !b && !rts.on && !techOpen; }
const openOv = id => { $(id).classList.add('on'); syncPause(); };
const closeOv = id => { $(id).classList.remove('on'); syncPause(); };
let cfYes = null;
function confirmDlg(title, text, yes, fn, no = 'Cancel') { $('cfT').textContent = title; $('cfP').textContent = text; $('cfYes').textContent = yes; $('cfNo').textContent = no; cfYes = fn; openOv('confirm'); }
$('cfNo').onclick = () => closeOv('confirm'); $('cfYes').onclick = () => { const f = cfYes; cfYes = null; closeOv('confirm'); f && f(); };

// round length chips (title + settings)
function buildLens() {
  for (const id of ['lens', 'lens2']) {
    const c = $(id); c.querySelectorAll('button').forEach(b => b.remove());
    for (const m of LENGTHS) { const b = document.createElement('button'); b.textContent = m + ' min'; b.className = m === settings.len ? 'on' : ''; b.onclick = () => { settings.len = m; saveSettings(settings); buildLens(); refreshTitle(); }; c.appendChild(b); }
  }
}

// ---------- Valley · Crew · Neighbors ----------
let vSelPatch = null, vEditMode = false;
// ---- Shared map screen (map-screen.js): Act 1 · Act 2 · Act 3 · Meadow overview, one component ----
// vActPage: 0 = Meadow overview (Hub map button), 1/2/3 = that act's tile grid
let vActPage = 1;
const MAP_TIMED_KEY = 'pm_map_timed';
const mapUI = createMapScreen($('valley'), {
  def: id => valley?.def(id),
  gate: id => { if (!valley || !crew) return { ok: false, why: '' }; const g = valley.canStart(id, crew.tags()); return g.ok ? g : { ok: false, why: g.why }; },
  built: id => hasLevel(id),
  stars: id => valley?.data.stars?.[id] || null,
  visited: id => { const s = valley?.get(id); return !!s && s.state !== 'wilted'; },
  beaten: id => !!valley?.beaten(id),
  current: () => valley?.data.activePatch || null,
  petals: () => (typeof valley?.data.petals === 'number' ? valley.data.petals : null), // S7 Petal wallet; chip hidden until it exists
  starTotals: () => { const L = PATCHES.filter(p => (p.act === 2 || p.act === 3 || !p.act) && p.id !== 'training_garden' && p.id !== 'trailhead_trials'), S = valley?.data.stars || {};
    const ch = L.some(p => S[p.id] && 'challenge' in S[p.id]); // S6 challenge stars add a 4th per level once they exist
    return { got: L.reduce((a, p) => a + Math.min(3, S[p.id]?.n || 0) + (S[p.id]?.challenge ? 1 : 0), 0), of: L.length * (ch ? 4 : 3) }; },
  actCounts: k => { const L = k === 'act1' ? ACT1_PATCHES.filter(p => p.id !== 'training_garden') : k === 'act2' ? ACT2_PATCHES.filter(p => p.n) : ACT3_PATCHES; return { done: L.filter(p => valley?.beaten(p.id)).length, of: L.length }; },
  fallbackThumb: id => { const d = valley?.def(id); if (!d || d.act) return null; const s = valley.get(id)?.state; return `./ui/valley/thumbs/${id}-${s === 'wild' ? 'wild' : s === 'wilted' || !s ? 'wilted' : 'blooming'}.png`; },
  timed: () => { try { return localStorage.getItem(MAP_TIMED_KEY) === '1'; } catch (e) { return false; } },
  setTimed: on => { try { localStorage.setItem(MAP_TIMED_KEY, on ? '1' : '0'); } catch (e) {} },
  inHub: () => inHub() && playing,
  gatesOff: () => !LEVEL_GATES_ENABLED,
  onSelect: id => { vSelPatch = id; preloadIntroCard(id); },
  onPlay: (id, timed) => { vSelPatch = id; startValleyIn(timed ? 'challenge' : 'relaxed'); },
  onEnterHub: () => enterHub(),
  onBack: () => { if (inHub() && playing) { closeValleyMap(); return; } closeValleyMap(); openOv('title'); $('title').classList.add('on'); },
  blip: () => audio.blip?.(2),
});
function openValleyMap(view) {
  audio.start();
  if (!valley) { toast('🌼 Valley still waking…', 1800); return; }
  closeOv('title'); closeOv('pick'); closeOv('pause'); closeOv('results'); closeOv('festival');
  document.body.classList.add('inValley');
  if (view != null) vActPage = view;
  renderValleyMap();
  openOv('valley');
  audio.sample?.('valley/map-open', 0.45);
}
function closeValleyMap() {
  closeOv('valley'); document.body.classList.remove('inValley');
}
function renderValleyMap() {
  if (!valley || !crew) return;
  crew.loadFromValley();
  if (vSelPatch && valley.def(vSelPatch)) mapUI.select(vSelPatch);
  const key = vActPage === 0 ? 'world' : 'act' + (vActPage || 1);
  if (mapUI.view !== key) mapUI.show(key, { fromWorld: false }); else mapUI.render();
  vActPage = mapUI.view === 'world' ? 0 : +mapUI.view.slice(3);
}

// tabs / arrows / overview nodes live inside map-screen.js; keep vActPage in step for the rest of main.js
$('valley').addEventListener('click', () => { if ($('valley').classList.contains('on')) vActPage = mapUI.view === 'world' ? 0 : +mapUI.view.slice(3); });
function openTrailSign(kind) {
  const icons = ACT2_PATCHES.filter(d => d.n).map(d => `<span title="${d.name}">${d.emoji}</span>`).join('');
  if (kind === 'unlock') { $('tsH').textContent = '🪧 Pip found a new trail sign!'; $('tsTx').textContent = 'You beat all 8 levels! A new trail opened in Act 2. Try Trailhead Trials to peek at 8 new tricks and 8 sneaky critters.'; }
  else { $('tsH').textContent = '🏅 Trailhead badge!'; $('tsTx').textContent = 'You saw every new trick! Level 9, Sunbeam Grove, is open. Use Sneak 🐾 near sleepy critters.'; }
  $('tsIcons').innerHTML = icons; openOv('trailSign'); audio.music?.jingle?.('win');
}
$('tsOk').onclick = () => { if ($('trailSign').dataset.mode === 'hub') { $('trailSign').dataset.mode = ''; closeOv('trailSign'); return; } closeOv('trailSign'); vActPage = 2; const nx = ACT2_PATCHES.find(d => valley.act2Gate(d.id).ok && !valley.beaten(d.id)); if (nx) vSelPatch = nx.id; openValleyMap(); };
if ($('bSkipT')) $('bSkipT').onclick = () => zones && zones.skipKid && zones.skipKid();
if ($('bSneak')) $('bSneak').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); input.hooks.sneak?.(); });
if ($('bCall')) $('bCall').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); input.hooks.call?.(); });
function openCrewTent(after) { openTeamPick(after || renderValleyMap); }
// ---- Team picker (crew of 3): in-game overlay, replaces browser prompt
let tpSel = [], tpAfter = null;
function teamUnlocked() { const u = crew ? crew.unlocked() : STARTER_CREW; return SPECIES_ORDER.filter(id => u.includes(id)); }
function openTeamPick(after) {
  if (!crew) return; crew.loadFromValley(); tpSel = crew.get(); tpAfter = after || null; renderTeamPick(); openOv('teamPick');
}
function renderTeamPick() {
  const un = new Set(teamUnlocked());
  // Three-class crew: one slot per class (Scout · Trickster · Bruiser)
  tpSel = CLASS_ORDER.map(c => tpSel.find(id => CLASS_OF[id] === c)).filter(Boolean);
  $('tpSlots').innerHTML = CLASS_ORDER.map((c, i) => { const C = CLASSES[c], id = tpSel.find(q => CLASS_OF[q] === c); return id ? `<button class="tps on" data-s="${id}" style="border-color:${C.color}">${SPECIES[id].emoji}<small>${SPECIES[id].name}</small><img class="tpsB" src="${C.badge}" alt=""><i>✕</i></button>` : `<button class="tps" disabled style="border-color:${C.color}"><img class="tpsB0" src="${C.badge}" alt=""><small>${C.name}</small></button>`; }).join('');
  $('tpList').innerHTML = CLASS_ORDER.map(c => { const C = CLASSES[c];
    return `<div class="tpClass" style="--cc:${C.color}"><div class="tpcH"><img src="${C.badge}" alt=""><b>${C.name}</b><small>${C.tag}</small></div><div class="tpcRow">` + SPECIES_ORDER.filter(id => CLASS_OF[id] === c).map(id => { const sp = SPECIES[id], on = tpSel.includes(id), lk = !un.has(id), sk = SKILLS[id];
      return `<button class="tpc ${on ? 'on' : ''} ${lk ? 'lk' : ''}" data-s="${id}" ${lk ? 'disabled' : ''}><span>${lk ? '🔒' : sp.emoji}</span><b>${sp.name}</b><small>${sk ? sk.name : ''}</small></button>`; }).join('') + '</div></div>'; }).join('');
  const v = crewValid(tpSel);
  $('tpWhy').textContent = v.ok ? '✓ One of each class! In a level, tap a portrait to swap — friends you leave stay put.' : `Pick one of each: ${CLASS_ORDER.filter(c => !tpSel.some(id => CLASS_OF[id] === c)).map(c => CLASSES[c].em + ' ' + CLASSES[c].name).join(' · ')}`;
  $('tpWhy').classList.toggle('bad', !v.ok && tpSel.length === 3);
  $('tpGo').disabled = !v.ok;
}
$('tpList').addEventListener('click', e => { const c = e.target.closest('.tpc'); if (!c || c.disabled) return; const id = c.dataset.s; audio.blip(2);
  const i = tpSel.indexOf(id); if (i >= 0) tpSel.splice(i, 1); else { tpSel = tpSel.filter(q => CLASS_OF[q] !== CLASS_OF[id]); tpSel.push(id); } renderTeamPick(); });
$('tpSlots').addEventListener('click', e => { const c = e.target.closest('.tps.on'); if (!c) return; tpSel = tpSel.filter(q => q !== c.dataset.s); audio.blip(1); renderTeamPick(); });
$('tpDef').onclick = () => { tpSel = [...STARTER_CREW]; renderTeamPick(); };
$('tpBack').onclick = () => closeOv('teamPick');
$('tpGo').onclick = () => {
  const r = crew.set(tpSel.slice());
  if (!r.ok) { toast('⛺ ' + r.why, 2600); return; }
  closeOv('teamPick'); audio.sample?.('ui/select-pop', 0.35);
  toast('🐾 Team ready: ' + crew.get().map(id => SPECIES[id].emoji).join(' '), 2200);
  if (playing && crew.get().length) {
    if (!crew.includes(cur)) { selectSpecies(crew.get()[0]); if (valleySession) lead = crew.get()[0]; }
    crew.active = Math.max(0, crew.get().indexOf(cur)); placeFollowers(true);
    if (valleySession) renderCrewDock();
  }
  const f = tpAfter; tpAfter = null; f && f();
};
// teammates (crew minus active) trail the active animal loosely
// Three-class valley levels: crew you swap away from STAY where you left them (they keep holding plates).
function crewOthers() { if (!crew) return []; return crew.get().filter(id => id !== cur && P[id]); }
function followerIds() { if (!crew || !playing || rts.on || (valleySession && classStay())) return []; return crewOthers(); }
function classStay() { return true; }
function followSlot(id) {
  const f = followerIds(), k = f.indexOf(id); if (k < 0) return null;
  if (openWorld && openWorld.active) return { side: (k % 2 ? 1 : -1), back: 1.2 + Math.floor(k / 2) * 0.6, spread: 4.8, ow: true };
  return { side: k ? 1 : -1, back: 3.2 + k * 1.6, spread: 2.4 };
}
function owFollowXZ(L, k) {
  // Camera-relative: stand beside the player, past them off the boom line, ≥5 m from the camera.
  const cam = camera.position;
  const dx = L.x - cam.x, dz = L.z - cam.z;
  const len = Math.hypot(dx, dz) || 1;
  const fx = dx / len, fz = dz / len;
  const side = (k % 2 ? 1 : -1);
  const spread = 4.8 + Math.floor(k / 2) * 0.8;
  const ahead = 1.8;
  let tx = L.x + fx * ahead + (-fz) * side * spread;
  let tz = L.z + fz * ahead + fx * side * spread;
  let d = Math.hypot(tx - cam.x, tz - cam.z);
  const pushOff = () => {
    const along = (tx - cam.x) * fx + (tz - cam.z) * fz;
    const px = tx - (cam.x + fx * along), pz = tz - (cam.z + fz * along);
    const off = Math.hypot(px, pz);
    if (off < 1.6) {
      const ox = off > 1e-4 ? px / off : -fz, oz = off > 1e-4 ? pz / off : fx;
      tx += ox * (1.6 - off);
      tz += oz * (1.6 - off);
    }
  };
  const pushFar = () => {
    d = Math.hypot(tx - cam.x, tz - cam.z);
    if (d < 5) {
      const s = 5 / (d || 1);
      tx = cam.x + (tx - cam.x) * s;
      tz = cam.z + (tz - cam.z) * s;
    }
  };
  pushFar();
  pushOff();
  pushFar();
  pushOff();
  return { tx, tz };
}
function placeFollowers(snap) {
  const L = P[cur]; if (!L) return;
  const ow = !!(openWorld && openWorld.active);
  // In Open Meadow, snap every parked body (not just the 2 crew-mates) so none start on the boom.
  const F = ow
    ? Object.keys(P).filter((id) => id !== cur && P[id] && typeof P[id].x === 'number')
    : (snap ? crewOthers() : followerIds());
  for (const id of F) {
    const k = F.indexOf(id), s = followSlot(id) || { side: k ? 1 : -1, back: 3.2 + k * 1.6, spread: 2.4 }, p = P[id];
    let tx, tz;
    if (ow) { const at = owFollowXZ(L, k); tx = at.tx; tz = at.tz; }
    else {
      const spr = s.spread || 2.4;
      tx = L.x - Math.sin(L.yaw) * s.back + Math.cos(L.yaw) * s.side * spr;
      tz = L.z - Math.cos(L.yaw) * s.back - Math.sin(L.yaw) * s.side * spr;
    }
    if (snap || Math.hypot(p.x - L.x, p.z - L.z) > 45) {
      p.x = tx; p.z = tz; p.y = Math.max(heightAt(tx, tz), L.y) + 0.5; p.vy = 0; p.grounded = false; p.goto = null;
    }
  }
}

let netLoadingMap = null;
function focusGameForInput() {
  try {
    if (typeof document === 'undefined') return;
    const c = document.querySelector('canvas');
    if (c && c.tabIndex < 0) c.tabIndex = 0;
    (c || document.body).focus?.();
    window.focus?.();
  } catch (e) {}
}

function assignOnlineBody() {
  if (!net || !net.role || net.mode === 'nettest') return null;
  const members = (crew && crew.get && crew.get()) || ['bee', 'raccoon', 'bear'];
  const players = (lobby && lobby.players) || [];
  const me = (lobby && lobby.self) || (net.mode === 'nettest' ? (net.isHost ? 'host' : 'client') : null);
  const taken = new Set();
  const assigned = {};
  for (const pl of players) {
    const a = ANIMAL_OF[pl.cls];
    if (a && members.includes(a) && !taken.has(a)) { assigned[pl.id] = a; taken.add(a); }
  }
  for (const pl of players) {
    if (assigned[pl.id]) continue;
    const a = members.find(id => !taken.has(id)) || members[0];
    assigned[pl.id] = a;
    taken.add(a);
  }
  if (me && !assigned[me]) {
    const fallback = net.isHost ? (ANIMAL_OF.bruiser || 'bear') : members.find(id => !taken.has(id)) || members[0];
    assigned[me] = fallback;
    taken.add(fallback);
  }
  if (!Object.keys(assigned).length && me) assigned[me] = members[0];
  net.owners = assigned;
  net.ownBody = (me && assigned[me]) || null;
  if (net.isHost) {
    try { net.onHostEvent?.({ type: 'owners', owners: { ...assigned } }); } catch (e) {}
  }
  const mine = net.ownBody;
  if (mine && P[mine] && cur !== mine) {
    try { crew.swapById(mine); } catch (e) {}
    selectSpecies(mine, true);
  }
  return mine;
}

function onlineOwnsBody(id) {
  if (!net || !net.role || !id || net.mode === 'nettest') return true;
  const owners = net.owners || {};
  const me = (lobby && lobby.self) || (net.mode === 'nettest' ? (net.isHost ? 'host' : 'client') : null);
  for (const [pid, bid] of Object.entries(owners)) {
    if (bid === id && pid && pid !== me) return false;
  }
  if (typeof net.remoteBodies === 'function' && net.remoteBodies().includes(id)) return false;
  return true;
}

function startValleyPatch(patchId, opts = {}) {
  const fromNet = !!(opts && opts.fromNet);
  if (net && net.isClient && !fromNet) {
    toast('Only the host can start a level', 2400);
    return;
  }
  if (!valley || !crew) return;
  if (fromNet && netLoadingMap === patchId && zones && zones.status && zones.status()?.id === patchId) return;
  if (fromNet) netLoadingMap = patchId;
  // Never load an unbuilt valley id (nextPlayable, ensureMap, or a direct call) as an empty map.
  if (zones && !zones.MAPS?.[patchId]) { toast('🗺️ That trail is not ready yet', 2600); return; }
  // Follow the host even when the guest's campaign has not unlocked this patch yet.
  if (!fromNet) {
    const gate = valley.canStart(patchId, crew.tags());
    if (!gate.ok) { toast('🔒 ' + gate.why, 2600); return; }
  }
  const def = valley.def(patchId);
  valleySession = { patchId, neighbor: def.neighbor, contest: def.contest };
  valley.data.activePatch = patchId;
  {
    const st = valley.get(patchId);
    // UNLOCK_ALL_LEVELS: allow replaying a wild patch by resetting heal progress
    if (st && st.state === 'wild') { valley.setHeal(patchId, 0); valley.setState(patchId, 'in_progress'); st.contestDone = false; }
    else if (st && st.state === 'wilted') valley.setState(patchId, 'in_progress');
  }
  valley.save();
  crew.arcade = false;
  closeValleyMap();
  // lead = first crew member for nest/tech defaults; swap free among crew
  const members = crew.get();
  const onlineStart = (net && net.role) ? assignOnlineBody() : null;
  const startId = onlineStart || members[0];
  settings.lead = startId; saveSettings(settings);
  setLead(startId, true);
  // ensure all crew animals exist as playable
  for (const id of members) if (!P[id]) initPlayer(id);
  // kids' Training Garden starts on the Trickster so the first swap lesson is "tap the Scout"
  const sc0 = zones?.MAPS?.[patchId]?.startCls, lead0 = (sc0 && members.find(id => CLASS_OF[id] === sc0)) || members[0];
  selectSpecies(startId, true);
  crew.active = 0;
  healAmt = valley.get(patchId).heal || 0;
  if (contests) contests.resetRound();
  if (packup) packup.cancel();
  startNew(settings.len || 10);
  if (zones) {
    const p0 = P[cur] || { x: 0, z: 0 };
    // Anchor the map so local (0,0) home sits on the player; then snap onto the new heightfield.
    const origin = (fromNet && opts.A && Number.isFinite(+opts.A.x) && Number.isFinite(+opts.A.z))
      ? { x: +opts.A.x, z: +opts.A.z }
      : { x: p0.x, z: p0.z };
    zones.load(patchId, origin);
    document.body.classList.toggle('skipT', patchId === 'trailhead_trials' && !!valley.data.trailBadge);
    if (!fromNet) {
      { const h = zones.homePos ? zones.homePos() : p0; unifyHomes(h.x, h.z, members[0]); p0.x = h.x + 4; p0.z = h.z + 4; }
      const p = P[cur];
      if (p) {
        p.x = p0.x; p.z = p0.z; p.vx = p.vz = p.vy = 0;
        p.y = heightAt(p.x, p.z) + 1.0; p.grounded = true; p.coyote = 0.2;
      }
      placeFollowers(true);
    }
    if (critters) { const s0 = zones.status ? zones.status() : null; critters.spawn(patchId, { rect: zones.rect(), deep: zones.deepRects ? zones.deepRects() : [], waterY: s0 ? s0.baseY - 0.9 : null, start: P[cur] ? { x: P[cur].x, z: P[cur].z } : null }).catch(e => console.warn('critters', e)); critters.setStatic?.(zones.nookSpots ? zones.nookSpots() : []); }
    state.styT = 0.3; // art pass: pastel-style the new level soon after it is built
  }
  if (!onlineStart && lead0 !== members[0]) crew.swapById(lead0);
  if (onlineStart) assignOnlineBody();
  renderCrewDock();
  updateHealUi();
  onb?.note?.('valleyIn');
  if (patchId === HUB_ID) { toast('🏡 Meadow Hub · walk to a station! 🪧 Trail Board picks a level', 3200); hubArrived(); } else toast(ADVENTURE ? `${def.emoji} ${def.name} · solve it with your crew!` : `${def.emoji} ${def.name} · heal the meadow with your crew!`, 3200);
  preloadTips(patchId);
  const onlineLevel = !!(net && net.role && patchId !== HUB_ID);
  if (!onlineLevel) {
    showIntroCard(patchId);
    if (!hasIntroCard(patchId)) presentLevelTips(patchId);
  }
  try { net?.onMapLoaded?.(patchId); } catch (e) {}
  // Shader warm-up for the new level, so nothing links at GO (online ready-wait) or in the
  // first seconds of solo play. three links in compile(), but the blocking cost (driver
  // compile, getProgramInfoLog) lands on a program's FIRST DRAW, so we draw once here:
  // - ready-wait freezes stepPlayer/zones.update, so rings, kid-trail arrows, glow marks and
  //   the objective pip would otherwise first appear at GO;
  // - the objective pip/arrow (homeind.js) is otherwise created lazily on the first play frame;
  // - off-camera level meshes (exit sparkles, far props) would first draw when the camera turns.
  // Draw to the real canvas path (an offscreen target links different, linear-output keys).
  try { syncMoodLights(state.mood || 0); } catch (e) {}
  // Escort follow logic's first call costs ~100 ms on a slow phone (lazy path state). Run just that, with dt 0, in the
  // load hitch: no full zones.update here, so no pickups, triggers, timers or sounds happen before frame 1.
  try { zones?.warmTick?.(camera); } catch (e) {}
  const restoreKid = zones?.primeReadyVisuals?.();
  if (!homeInd) homeInd = createHomeInd(scene);
  const indMats = [];
  for (const g of [homeInd.pip, homeInd.arrow]) { g.visible = true; g.traverse(o => { if (o.material) { indMats.push([o.material, o.material.opacity]); o.material.opacity = 0; } }); }
  presentReadyVisuals();
  const unculled = [], hiddenSpr = []; // hiddenSpr: scene-level pooled sprites (species marks, icons) shown later
  try {
    look.styleScene();
    // l20v F3 (Fern): first winter switch compiled 1 new program because tint clones were
    // created in primeReadyVisuals' undo *after* this warm render. Apply winter tint now so
    // those clones compile here; undo restores the level's start season (0 new programs on flip).
    try { zones?.warmSeasonTint?.(); } catch (e) {}
    updateCamera(0);
    // Only the level's own content (not the hidden-away sandbox meadow, whose programs a level never uses).
    for (const o of scene.children) if (o.isSprite && !o.visible) { o.visible = true; hiddenSpr.push(o); }
    for (const R of [zones?.root?.(), critters?.group, ...hiddenSpr]) R?.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isSprite || o.isLine)) { o.frustumCulled = false; unculled.push(o); } });
    // No renderer.compile(scene): it links every material in the scene, including the hidden sandbox meadow
    // (~70 programs a level never draws), which then queue ahead of the level's own first draws.
    let unWarm = null; try { unWarm = tiers?.warm?.(); } catch (e) {} // l20r F1: the hub dew cluster (layer-hidden until the camera settles) is drawn once here
    try { look.render(); } finally { try { unWarm?.(); } catch (e) {} }
  } catch (e) {}
  for (const o of unculled) o.frustumCulled = true;
  for (const o of hiddenSpr) o.visible = false;
  homeInd.hide(); for (const [mt, op] of indMats) mt.opacity = op;
  try { restoreKid?.(); } catch (e) {}
}
// ---------- class skins (cosmetic only: physics/hitbox/abilities stay on bee · raccoon · bear) ----------
const baseRiders = {}, skinRiderP = {}, skinThumbs = {};
const getSkinRider = (base, sk) => (skinRiderP[base + ':' + sk] ||= buildSkinRider(scene, base, sk));
async function applySkins() {
  if (!riders) return;
  for (const c of CLASS_ORDER) {
    const base = SKIN_BASE[c], sk = skinOfCls(c);
    const R = sk === base ? baseRiders[base] : await getSkinRider(base, sk); if (R) { R.userData.isAnimal = true; R.userData.pastel = 0.15; }
    const old = riders[base]; if (!R || old === R) continue;
    R.position.copy(old.position); R.rotation.order = 'YXZ'; R.rotation.copy(old.rotation); R.visible = old.visible; old.visible = false;
    riders[base] = R; if (looks && base === cur) looks.apply(R);
  }
  (async () => { let n = 0; for (const c of CLASS_ORDER) { const k = skinOfCls(c); if (!skinThumbs[k]) { try { await skinThumb(c, k); n++; } catch (e) {} } } if (n) renderCrewDock(); })();
  if (P[cur]) { $('spEm').textContent = skinEm(cur); $('spName').textContent = skinName(cur); }
  renderCrewDock(); renderMenuTeam?.();
}
async function skinThumb(c, sk) {
  if (skinThumbs[sk]) return skinThumbs[sk];
  const base = SKIN_BASE[c], R = sk === base ? baseRiders[base] : await getSkinRider(base, sk);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a60, 2.4)); const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(3, 6, 5); sc.add(dl);
  const par = R.parent, vis = R.visible, pos = R.position.clone(), rot = R.rotation.clone(), lay = [];
  sc.add(R); R.position.set(0, 0, 0); R.rotation.set(0, 1.05, 0); R.visible = true; R.traverse(q => { lay.push([q, q.layers.mask]); q.layers.enable(0); });
  if (R.userData.mixer) R.userData.mixer.update(1 / 60); // settle skinned rigs out of their bind pose
  R.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(R, true), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const cm = new THREE.PerspectiveCamera(30, 1, 0.05, 200), d = Math.max(sz.x, sz.y, sz.z) * 2.15;
  cm.position.set(ctr.x + d * 0.3, ctr.y + d * 0.3, ctr.z + d * 0.9); cm.lookAt(ctr);
  const W = 128, rt = new THREE.WebGLRenderTarget(W, W); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const prevT = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cm);
  const px = new Uint8Array(W * W * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, W, px);
  renderer.setRenderTarget(prevT); renderer.setClearColor(cc, ca); rt.dispose();
  par ? par.add(R) : sc.remove(R); R.position.copy(pos); R.rotation.copy(rot); R.visible = vis; for (const [q, m] of lay) q.layers.mask = m;
  const cv = document.createElement('canvas'); cv.width = cv.height = W; const g2 = cv.getContext('2d'), im = g2.createImageData(W, W);
  for (let y = 0; y < W; y++) im.data.set(px.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4);
  g2.putImageData(im, 0, 0);
  return (skinThumbs[sk] = cv.toDataURL());
}
let skinAfter = null, skinTab = null;
function openSkinPick(after, cls) { skinAfter = after || null; if (cls) skinTab = cls; if (!skinTab) skinTab = CLASS_ORDER[0]; renderSkinPick(); openOv('skinPick'); }
function renderSkinPick() {
  const base = import.meta.env.BASE_URL || './';
  const tab = (skinTab && CLASS_ORDER.includes(skinTab)) ? skinTab : CLASS_ORDER[0];
  skinTab = tab;
  const tabs = $('spTabs');
  if (tabs) {
    tabs.innerHTML = CLASS_ORDER.map(c => {
      const on = c === tab;
      const src = base + 'act3/ui/closet/tab-' + c + (on ? '-selected' : '') + '.png';
      return `<button type="button" class="spTab${on ? ' on' : ''}" data-c="${c}" aria-pressed="${on}" aria-label="${CLASSES[c].name}"><img src="${src}" alt="${CLASSES[c].name}"></button>`;
    }).join('');
  }
  const C = CLASSES[tab], on = skinOfCls(tab);
  $('spRows').innerHTML = `<div class="spRow" style="--cc:${C.color}"><div class="spCards">` +
    SKINS[tab].map(k => `<button class="spc closet ${k === on ? 'on equipped' : ''}" data-c="${tab}" data-s="${k}"><span class="spCardFace"><span class="spI">${skinThumbs[k] ? `<img src="${skinThumbs[k]}" alt="">` : `<i>${SKIN_INFO[k].em}</i>`}</span></span><b>${SKIN_INFO[k].name}</b>${k === SKIN_BASE[tab] ? '<small>default</small>' : ''}</button>`).join('') + '</div></div>';
  (async () => { for (const k of SKINS[tab]) { if (skinThumbs[k]) continue; try { const u = await skinThumb(tab, k); const el = $('spRows').querySelector(`.spc[data-s="${k}"] .spI`); if (el) el.innerHTML = `<img src="${u}" alt="">`; } catch (e) { console.warn('skin thumb', k, e); } } })();
}
if ($('spTabs')) $('spTabs').addEventListener('click', e => { const b = e.target.closest('.spTab'); if (!b) return; audio.blip(2); skinTab = b.dataset.c; renderSkinPick(); });
$('spRows').addEventListener('click', async e => { const b = e.target.closest('.spc'); if (!b) return; audio.blip(2); setSkin(b.dataset.c, b.dataset.s); renderSkinPick(); await applySkins(); if ($('valley').classList.contains('on')) renderValleyMap(); });
$('spDone').onclick = () => { closeOv('skinPick'); const f = skinAfter; skinAfter = null; f && f(); };
if ($('vSkins')) $('vSkins').onclick = () => openSkinPick();
if ($('pSkins')) $('pSkins').onclick = () => openSkinPick();
function renderCrewDock() {
  const dock = $('crewDock'); if (!dock) return;
  dock.innerHTML = '';
  dock.classList.toggle('arc', !valleySession);
  if (!valleySession) {
    // arcade / free-roam rounds: species switcher (Relaxed always allows swapping)
    if (!playing || !swapOK()) return;
    SPECIES_ORDER.forEach((id, i) => {
      const sp = SPECIES[id]; if (!sp) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = id === cur ? 'on' : '';
      b.innerHTML = `${sp.emoji}<small>${i + 1}</small>`; b.title = sp.name;
      b.onpointerup = e => { e.preventDefault(); if (playing && !paused && id !== cur) { selectSpecies(id); renderCrewDock(); } };
      dock.appendChild(b);
    });
    return;
  }
  if (!crew) return;
  crew.get().forEach((id, i) => {
    const sp = SPECIES[id], sk = SKILLS[id];
    const b = document.createElement('button');
    b.type = 'button';
    const cl = classOf(id);
    b.className = (i === crew.active ? 'on ' : '') + 'cls-' + cl.id;
    b.style.borderColor = cl.color;
    { const th = skinThumbs[skinOf(id)]; b.innerHTML = `${th ? `<img class="dkI" src="${th}" alt="${skinName(id)}">` : skinEm(id)}<small>${i + 1}</small>${badgeImg(id, 'dockB')}`; }
    b.title = `${skinName(id)} — ${cl.name}: ${cl.tag}`;
    let holdT = 0, holdTimer = null;
    b.onpointerdown = e => {
      e.preventDefault();
      holdT = performance.now();
      holdTimer = setTimeout(() => { toast(`${skinEm(id)} ${skinName(id)} · ${classOf(id).name}: ${classOf(id).tag}`, 3000); holdTimer = null; }, 260);
    };
    b.onpointerup = e => {
      e.preventDefault();
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (performance.now() - holdT < 260) crew.swapTo(i);
    };
    b.onpointerleave = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
    { const gi = zones && zones.gearInfo ? zones.gearInfo(cl.id) : null;
      if (gi && gi.has) { const gs = document.createElement('span'); gs.className = 'gearS' + (gi.on ? ' on' : '') + (gi.borrowed ? ' bor' : ''); gs.dataset.g = cl.id; if (gi.icon) gs.innerHTML = `<img src="${gi.icon}" alt="${gi.em}" draggable="false" style="width:100%;height:100%;object-fit:contain">`; else gs.textContent = gi.em; gs.title = `${gi.name} · tap to switch ${gi.on ? 'off' : 'on'} (G)`;
        gs.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); }; gs.onpointerup = e => { e.preventDefault(); e.stopPropagation(); zones.toggleGear(cl.id); renderCrewDock(); }; b.appendChild(gs); } }
    dock.appendChild(b);
  });
}
function updateHealUi() {
  if (ADVENTURE) { document.body.classList.remove('packReady'); return; }
  setHealArt(healAmt);
  document.body.classList.toggle('packReady', !!(valleySession && packup && !packup.active && packup.canStart()));
}
function creditLevelResult(res, sess, lines) {
  if (!res || !valley) return;
  const was1 = valley.act1Done();
  valley.markBeaten(res.id);
  if (sess) {
    sess.newAct2 = !was1 && valley.act1Done() && !valley.data.act2Seen;
    sess.trailDone = res.id === 'trailhead_trials' && !valley.data.trailBadge;
  }
  if (res.noStars) {
    if (lines) lines.push('🏅 Trailhead badge! Level 9 is open.');
  } else if (res.kid) {
    const S = (valley.data.stars = valley.data.stars || {});
    S[res.id] = { n: 3, petals: true, star: true, par: true, best: Math.min(S[res.id]?.best || 1e9, res.time) };
    valley.save();
    if (lines) lines.push('⭐⭐⭐ Great job, friends!');
  } else {
    const st = res.stars || {};
    if (lines) {
      lines.push(`🌸 Petals ${res.petals}/${res.petalsTotal} ${st.petals ? '⭐' : '☆'} · ⭐ Starseed ${st.star ? '⭐' : '☆'} · ⏱ ${fmtT(res.time)}${res.par ? ' / par ' + fmtT(res.par) : ''} ${res.easy ? '· 🌱 Easy mode — time star not used' : st.par ? '⭐' : '☆'}`);
      if (res.end) lines.push(...res.end.map(skinText));
    }
    const S = (valley.data.stars = valley.data.stars || {}), old = S[res.id] || { n: 0 };
    S[res.id] = { n: Math.max(old.n || 0, res.n), petals: !!(old.petals || st.petals), star: !!(old.star || st.star), seed: !!(old.seed || (res.hasStar && res.star)), par: !!(old.par || st.par), best: Math.min(old.best || 1e9, res.time) };
    valley.save();
  }
}

function hostContinueLevel() {
  if (net && !net.isHost) return;
  const dest = endValleyPatchWild({ fromContinue: true });
  net?.sendContinue?.({ to: dest || 'hub' });
}

function applyHostContinue(data) {
  levelFlow?.hideComplete?.();
  if (valleySession && !data?.skipEnd) endValleyPatchWild({ fromNet: true, forceTo: data?.to });
  else if (data?.to === 'hub' || !data?.to) enterHub();
}

function endValleyPatchWild(opts = {}) {
  if (!valleySession) return;
  const id = valleySession.patchId;
  valley.markWild(id, { at: Date.now(), heal: 1 });
  { const k = PATCHES.findIndex(p => p.id === id); if (k >= 0 && PATCHES[k + 1] && !!PATCHES[k + 1].act === !!PATCHES[k].act) vSelPatch = PATCHES[k + 1].id; }
  const newAct2 = !!valleySession.newAct2, trailDone = !!valleySession.trailDone;
  const def = valley.def(id);
  toast(ADVENTURE ? `🏆 ${def.name} cleared!` : `🌿 ${def.name} is wild forever!`, 3200);
  valleySession = null; zones?.clear(); critters?.clear();
  playing = false; round.running = false; round.over = true;
  document.body.classList.remove('inRound', 'packReady');
  if (packup) packup.cancel();
  // t145u: contests removed — friendship unlocks when the patch goes wild
  if (def && def.neighbor && def.neighbor !== 'all') {
    if (valley.friendship(def.neighbor) < 1) valley.addFriendship(def.neighbor, 1);
  }
  let dest = opts.forceTo || null;
  if (!dest) {
    if (newAct2) dest = 'trail-unlock';
    else if (trailDone) dest = 'trail-badge';
    else if (id === 'backyard_split' && !valley.data.act3Seen) dest = 'act3-cut';
    else {
      const fr = zones?.MAPS?.[id]?.friend;
      if (fr && HUB_FRIENDS) {
        const added = [].concat(fr).filter(f => valley.addFriend(f));
        if (added.length) { try { sessionStorage.setItem('pm-friendcut', added.join(',')); } catch (e) {} dest = 'friend-cut'; }
      }
    }
    if (!dest && valley.checkFestival() && !valley.data.festivalSeen) dest = 'festival';
    if (!dest) dest = 'hub';
  }
  const goHub = () => enterHub({ fromNet: !!opts.fromNet || !!opts.fromContinue });
  if (dest === 'trail-unlock') { valley.data.act2Seen = true; valley.save(); vActPage = 2; vSelPatch = 'trailhead_trials'; openTrailSign('unlock'); }
  else if (dest === 'trail-badge') { valley.data.trailBadge = true; valley.save(); vActPage = 2; vSelPatch = 'sunbeam_grove'; openTrailSign('badge'); }
  else if (dest === 'act3-cut') { valley.data.act3Seen = true; valley.save(); try { sessionStorage.setItem('pm-hubcut', '1'); } catch (e) {} vActPage = 3; goHub(); }
  else if (dest === 'friend-cut') { vActPage = 3; goHub(); }
  else if (dest === 'festival') { valley.data.festivalSeen = true; valley.save(); openFestival(); }
  else goHub();
  return dest;
}
// ---------- S1 Meadow Hub: the home glade between levels (replaces the level menu as the main screen) ----------
function inHub() { return !!valleySession && valleySession.patchId === HUB_ID; }
function enterHub(opts = {}) {
  closeOv('results'); closeOv('festival'); closeOv('trailSign');
  if (!valley || !crew || !zones?.MAPS?.[HUB_ID]) { openValleyMap(); return; }
  if (inHub()) { closeValleyMap(); closeOv('title'); return; }
  startValleyPatch(HUB_ID, { fromNet: !!opts.fromNet });
}
const emoteBubbles = [];
function showOnlineEmote(from, id) {
  const em = emoteOf(id); if (!em) return;
  const who = (lobby && lobby.players || []).find(p => p.id === from);
  const bodyId = who && who.cls ? ({ bruiser: 'bear', trickster: 'raccoon', scout: 'bee' }[who.cls]) : (window.__game && window.__game.cur);
  const p = (typeof P !== 'undefined' && bodyId && P[bodyId]) || (typeof P !== 'undefined' && P[cur]) || null;
  const n = document.createElement('div'); n.className = 'olBubble'; n.textContent = em.em + ' ' + em.text;
  document.body.appendChild(n);
  const rec = { el: n, p, until: performance.now() + EMOTE_SHOW * 1000, ping: !!em.ping };
  emoteBubbles.push(rec);
  if (em.ping && p && fx) try { fx.burst(p.x, (p.y || 0) + 0.4, p.z, 16, 4); } catch (e) {}
}
function tickOnlineEmotes() {
  const now = performance.now();
  for (let i = emoteBubbles.length - 1; i >= 0; i--) {
    const b = emoteBubbles[i];
    if (now > b.until) { b.el.remove(); emoteBubbles.splice(i, 1); continue; }
    const p = b.p; if (!p || !camera) continue;
    const v = new THREE.Vector3(p.x, (p.y || 0) + 2.2, p.z); v.project(camera);
    const show = v.z < 1;
    b.el.style.display = show ? 'block' : 'none';
    if (show) { b.el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; b.el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; }
  }
}

function onHubStation(k) {
  if (k === 'friends') { if (lobby) lobby.open(); else toast('Online play is turned off on this device. Ask a grown-up.', 2800); return; }
  if (!inHub() || !playing) return; audio.blip?.(2);
  if (k === 'map') openValleyMap(0); // Trail Board → Meadow overview
  else if (k === 'crew') openCrewTent(() => {});
  else if (k === 'dock') { toast('🐥 Pond Dock · replay any level, stars shown on every tile', 2400); openValleyMap(); }
  else if (k === 'bench') { const L = zones && zones.gearList ? zones.gearList() : [], got = L.filter(g => g.has); toast(`🔧 Badger Bramble: ${got.length ? 'Your gear: ' + got.map(g => g.em + ' ' + g.name).join(' · ') + '.' : 'No gear yet!'} ${L.filter(g => !g.has).map(g => g.em + ' ' + g.name + ' is in ' + g.where).join(' · ')}${L.some(g => !g.has) ? '.' : ''} One gear slot each — swap at 🧰 gear stumps. Try them all in the 🧪 Practice Yard!`, 6000); }
  else if (k === 'closet') { toast('👗 Costume Closet · looks are just for fun', 2200); openSkinPick(() => {}); }
  else if (k === 'stars') { vActPage = 3; openValleyMap(); }
  else if (k === 'lab') startValleyPatch('act3_lab');
  else if (k === 'bell') startValleyPatch('act3_bell');
}
function hubArrived() {
  if (noSave) return; // startNew is reloading the page — the fresh page runs this again
  { const hn = $('hubNote'); if (hn) { hn.style.animation = 'none'; void hn.offsetWidth; hn.style.animation = ''; } } // replay the Play/Timed note on each Hub visit
  let cut = false; try { cut = sessionStorage.getItem('pm-hubcut') === '1'; sessionStorage.removeItem('pm-hubcut'); } catch (e) {}
  if (cut) openHubCut();
  let fc = ''; try { fc = sessionStorage.getItem('pm-friendcut') || ''; sessionStorage.removeItem('pm-friendcut'); } catch (e) {}
  if (fc && !cut) openFriendCut(fc.split(','));
}
function openFriendCut(list) {
  const fs = list.map(k => HUB_FRIENDS[k]).filter(Boolean); if (!fs.length) return;
  const OPENS = { bench: '🔧 the Gear Bench', dock: '🛶 the Pond Dock', stars: '⭐ the Star Board', closet: '👗 the Costume Closet' };
  $('tsH').textContent = `${fs.map(f => f.em).join(' ')} ${fs.map(f => f.name).join(' & ')} moved in!`;
  $('tsTx').textContent = fs.map(f => `${f.name} lives in the Meadow Hub now${f.opens ? ' and opened ' + OPENS[f.opens] + ' — walk over to see it' : ''}.`).join(' ');
  $('tsIcons').innerHTML = fs.map(f => `<span title="${f.name}">${f.em}</span>`).join('');
  $('trailSign').dataset.mode = 'hub'; openOv('trailSign'); audio.music?.jingle?.('win');
}
function openHubCut() {
  $('tsH').textContent = '🏡 Welcome home to the Meadow Hub!';
  $('tsTx').textContent = 'You beat Act 2! Pip built a cozy glade for the crew. Lost baby animals are waiting out in Act 3 — rescue them and they move in here. Level 17, Ember Ridge, is open!';
  $('tsIcons').innerHTML = Object.values(HUB_FRIENDS).map(f => `<span title="${f.name}">${f.em}</span>`).join('');
  $('trailSign').dataset.mode = 'hub'; openOv('trailSign'); audio.music?.jingle?.('win');
}
function openFestival() {
  openOv('festival');
  audio.music?.jingle?.('win');
  $('festTxt').textContent = 'Every patch is wild and every neighbor is a friend. You earned the Meadow Festival badge!';
}
function backToValleyFromPause() {
  closeOv('pause');
  confirmDlg('Leave patch?', 'Progress is saved. You can continue this patch from the Valley Map.', 'Back to Valley', () => {
    if (valleySession) {
      valley.setHeal(valleySession.patchId, healAmt);
      valley.save();
    }
    zones?.clear(); critters?.clear();
    playing = false; round.running = false;
    document.body.classList.remove('inRound', 'packReady');
    saveRound();
    openValleyMap();
  });
}


function refreshTitle() {
  const b = bests(), sr = savedRound(); $('cont').style.display = sr ? '' : 'none'; if (sr) $('cont').textContent = `⏩ Continue round · ${fmtT(sr.left)} left`;
  const L = settings.lead && SPECIES[settings.lead] ? settings.lead : 'bee', ls = spStars()[L + ':' + settings.len] || 0;
  $('bestTxt').textContent = ls ? `${SPECIES[L].emoji} Best (${settings.len} min): ${starStr(ls)}` : `No ${settings.len}-minute stars yet as ${SPECIES[L].name}. Earn up to ⭐⭐⭐!`;
}
function saveRound() { if (noSave || (net && net.isClient) || !round || !playing || !round.running || round.over || round.free) return; round.save({ tiers: tiers && tiers.serialize(), build: build.serialize(), helpers: helpers && helpers.serialize(), tech: tech && tech.serialize(), lead, roundDone, savedAt: Date.now() }); }
addEventListener('pagehide', saveRound);

function beginRound() {
  dirty = true; round.running = true; round.over = false; round.noTimer = (!!valleySession && (ADVENTURE || round.mode === 'relaxed')) || wantOpenWorld || !!(openWorld && openWorld.active); // adventure: par time is a star, no countdown; open meadow has no timer
  if (!swapOK() && cur !== lead && SPECIES[lead]) selectSpecies(lead, true);
  $('title').classList.remove('on'); document.body.classList.add('inRound'); playing = true; syncPause(); audio.start(); renderCrewDock();
  cam.zoomT = 1; cam.zoom = 1; cam.pitch = 0.35; { const p = P[cur]; cam.yaw = p.yaw; cam.swoop = 0; } // comfort: no swoop in
  setHint(isMobile ? 'Drag left to move · hold Jump in the air to fly · hold a big button for its wheel' : 'WASD move · Space jump (hold in air = fly) · E action · B build · Esc menu'); setTimeout(() => setHint(''), 10000);
  if (rivals && !rivals.active) rivals.resetRound(lead);
  if (hazards && !(hazards.list && hazards.list.length)) hazards.resetRound();
  if (goals) goals.resetRound();
  if (onb) onb.startRound();
  if (looks) looks.refreshUnlocks();
  if (wantOpenWorld || (openWorld && openWorld.active)) toast('🌼 Open Meadow · wander freely, swap friends, follow the arrow', 3200);
  else toast(`${SPECIES[lead].emoji} ${SPECIES[lead].name} leads · costs in ${payIcons(lead)} · tap 🔨 to grow your meadow`, 3800);
  updateHud(); updateRoundHud(true); setActLabel(); state.pT = 0; terr.refresh();
}
let pendingStart = null;
// t148u: one home base per map. Every species deposits at the same home; only the owner's nest model shows.
let homeOwner = null;
function unifyHomes(x, z, owner) {
  if (!nests) return; owner = owner || lead; homeOwner = owner;
  for (const id in nests) { const n = nests[id]; if (n.ox == null) { n.ox = n.x; n.oz = n.z; }
    if (x == null) { x = nests[owner].ox; z = nests[owner].oz; }
    n.x = x; n.z = z; n.y = heightAt(x, z); n.root.position.set(x, n.y, z); n.root.visible = id === owner; }
  let k = 0; for (const id in P) { if (id === cur || !P[id]) continue; const q = P[id]; if (Math.hypot(q.x - x, q.z - z) > 30) { const a = (k++) * 0.9 + 0.6; q.x = x + Math.cos(a) * 6; q.z = z + Math.sin(a) * 6; q.y = heightAt(q.x, q.z) + 1; q.vx = q.vz = q.vy = 0; } }
}
function startNew(len) {
  settings.len = len; saveSettings(settings);
  // Boot may still be loading when the kid taps Start — queue instead of throwing on undefined.reset
  if (!round || !tech) {
    pendingStart = { len };
    toast('🌼 Meadow still waking — starting in a moment…', 2000);
    return;
  }
  // NEWFLAG is a one-shot: after a pm-auto reload, skip one startNew so a
  // client tab's shared save cannot loop us. Consume it immediately so a
  // later startNew (Hub lab pad, next patch) can still reload when dirty.
  if (!NEWFLAG && (dirty || savedRound()) && !(net && net.role)) { try { sessionStorage.setItem('pm-auto', JSON.stringify({ len, lead: settings.lead, mode: settings.mode, patch: wantOpenWorld ? null : (valleySession ? valleySession.patchId : null), openWorld: !!wantOpenWorld })); } catch (e) {} clearRound(); noSave = true; location.reload(); return; }
  NEWFLAG = null;
  round.reset(len); round.mode = settings.mode === 'relaxed' ? 'relaxed' : 'challenge'; setLead(settings.lead && SPECIES[settings.lead] ? settings.lead : 'bee', true); selectSpecies(lead, true); if (!valleySession) unifyHomes(null, null, lead); if (hazards) hazards.resetRound(); if (rivals) rivals.resetRound(lead); tech.reset(); if (tiers) tiers.reset(); for (const k in convAcc) delete convAcc[k]; if (crew) crew.arcade = !valleySession; if (valleySession) { updateHealUi(); } else { document.body.classList.remove('packReady'); } beginRound();
}
function toTitle() { persist(); saveRound(); noSave = true; try { sessionStorage.removeItem('pm-auto'); } catch (e) {} location.reload(); }
function openPause() { $('bPause').classList.remove('pulse');
  if (openWorld && openWorld.closeTalk) openWorld.closeTalk();
  if (shopOpen) closeShop();
  if (!playing || round.over || $('pause').classList.contains('on')) return;
  $('pauseInfo').textContent = `${round.free ? '∞ Free play (no stars)' : `⏱ ${fmtT(round.left)} left`} `;
  const leave = $('pLeave');
  if (leave) leave.hidden = !(lobby && lobby.role);
  openOv('pause'); hubSet('game');
}
// title: Challenge / Relaxed set mode then open Valley Map (overhaul primary path)
for (const [id, mode] of [['tChallenge', 'challenge'], ['tRelaxed', 'relaxed']]) $(id).onclick = () => { settings.mode = mode; saveSettings(settings); openValleyMap(); };
if ($('tValley')) $('tValley').onclick = () => { audio.start(); closeOv('title'); enterHub(); };
function enterOpenMeadow() {
  audio.start();
  wantOpenWorld = true;
  settings.mode = 'relaxed';
  saveSettings(settings);
  if (!round || !tech) {
    pendingStart = { len: settings.len || 10, openWorld: true };
    toast('🌼 Meadow still waking — starting in a moment…', 2000);
    return;
  }
  if (!NEWFLAG && (dirty || savedRound()) && !(net && net.role)) {
    try { sessionStorage.setItem('pm-auto', JSON.stringify({ len: settings.len || 10, lead: settings.lead, mode: 'relaxed', openWorld: true })); } catch (e) {}
    clearRound(); noSave = true; location.reload(); return;
  }
  // Leave NEWFLAG set so startNew skips its auto-reload (it will clear the flag).
  valleySession = null;
  closeOv('title');
  const members = (crew && crew.get && crew.get()) || ['bee', 'raccoon', 'bear'];
  for (const id of members) if (!P[id]) initPlayer(id);
  settings.lead = members.includes(settings.lead) ? settings.lead : members[0];
  saveSettings(settings);
  setLead(settings.lead, true);
  selectSpecies(settings.lead, true);
  if (crew) crew.arcade = false;
  startNew(settings.len || 10);
  if (!playing) return; // startNew reloaded the page
  enterFree(true);
  unifyHomes(0, 0, settings.lead);
  const p = P[cur];
  if (p) {
    p.x = 2; p.z = 2; p.vx = p.vz = p.vy = 0; p.y = heightAt(p.x, p.z) + 1; p.grounded = true; p.coyote = 0.2;
    p.yaw = Math.atan2(10 - p.x, -46 - p.z); // face Sunny Hollow
    if (riders && riders[cur]) riders[cur].rotation.y = p.yaw;
  }
  const entered = openWorld ? openWorld.enter() : null;
  wantOpenWorld = false;
  if ($('pValley')) $('pValley').style.display = 'none';
  document.body.classList.add('openWorld', 'freePlay');
  document.documentElement.classList.add('comfort246', 'openWorld');
  const finish = () => {
    cam.swoop = 0; cam.zoomT = 1; cam.zoom = 1; cam.pitch = 0.35;
    if (p) { cam.fx = p.x; cam.fz = p.z; cam.fy = p.y; cam.yaw = p.yaw; }
    try { updateCamera(1 / 30); } catch (e) {}
    // Must run after enter() sets active, otherwise owFollowXZ is skipped.
    if (typeof placeFollowers === 'function') placeFollowers(true);
    renderCrewDock();
    updateRoundHud(true);
  };
  if (entered && typeof entered.then === 'function') return entered.then(() => { finish(); return entered; });
  finish();
  return entered;
}
if ($('tOpen')) $('tOpen').onclick = () => enterOpenMeadow();

if ($('bHubMap')) $('bHubMap').onclick = () => { audio.blip?.(2); openValleyMap(0); }; // Hub map button → Meadow overview
// Crew / Skins / Play-vs-Timed note moved from the map to the Hub HUD
if ($('bHubCrew')) $('bHubCrew').onclick = () => { audio.blip?.(2); openCrewTent(() => {}); };
if ($('bHubSkins')) $('bHubSkins').onclick = () => { audio.blip?.(2); openSkinPick(() => {}); };
if ($('vHub')) $('vHub').onclick = () => { audio.blip?.(2); enterHub(); };
fdTrack($('title'), 'title', C => {
  const m = $('title').querySelector('.menu'), a = fdSlot('title', 'button-challenge'), r = fdSlot('title', 'button-relaxed'); if (!m || !r) return;
  const below = C.vh - (r.y + r.h) - 10, cx = r.x + r.w / 2;
  if (C.o === 'l' && below < 150) { const left = r.x + r.w + 14, w = Math.min(280, C.vw - left - 12); Object.assign(m.style, { left: left + 'px', top: a.y + 'px', width: w + 'px', maxHeight: (C.vh - a.y - 8) + 'px', maxWidth: 'none' }); }
  else { const w = Math.min(C.vw - 24, Math.max(r.w, 380)); Object.assign(m.style, { left: (cx - w / 2) + 'px', top: (r.y + r.h + 10) + 'px', width: w + 'px', maxHeight: Math.max(60, below) + 'px', maxWidth: 'none' }); }
});
$('play').onclick = () => { audio.start(); if (savedRound()) confirmDlg('Start a new round?', 'You have a round in progress. A new round will replace it.', 'New round', openPick); else openPick(); };

function startValleyIn(mode) { if (!vSelPatch) return; if (net && net.isClient) { toast('Only the host can start a level', 2400); return; } settings.mode = mode; saveSettings(settings); startValleyPatch(vSelPatch); }
// map Back / Play / Timed are wired inside map-screen.js (createMapScreen ctx.onBack / onPlay)
if ($('vEditCrew')) $('vEditCrew').onclick = () => openCrewTent();
if ($('festOk')) $('festOk').onclick = () => { closeOv('festival'); openValleyMap(); };
if ($('packBtn')) $('packBtn').onclick = () => { if (packup) packup.begin(); };
if ($('pValley')) $('pValley').onclick = () => backToValleyFromPause();
addEventListener('orientationchange', () => { if (document.body.classList.contains('inValley')) setTimeout(renderValleyMap, 120); });
addEventListener('resize', () => { if (document.body.classList.contains('inValley')) { clearTimeout(window.__vMapR); window.__vMapR = setTimeout(renderValleyMap, 140); } });

$('cont').onclick = () => { audio.start(); beginRound(); };
$('bPause').onclick = openPause; $('pResume').onclick = () => closeOv('pause');
if ($('pLeave')) $('pLeave').onclick = () => {
  if (!(lobby && lobby.role)) return;
  closeOv('pause');
  try { lobby.leave('pause'); } catch (e) {}
  toast('You left the game', 2400);
};
$('pRestart').onclick = () => confirmDlg('Restart the meadow?', 'You will start again at Home Meadow. Your journal stays.', 'Restart', () => { if (openWorld && openWorld.active) { wantOpenWorld = true; startNew(round.len); if (playing) { enterFree(true); openWorld.enter(); wantOpenWorld = false; const p = P[cur]; if (p) { p.x = 2; p.z = 2; p.y = heightAt(p.x, p.z) + 1; p.vx = p.vz = p.vy = 0; } } } else startNew(round.len); });
$('pQuit').onclick = () => confirmDlg('Quit to title?', 'Your round is saved. You can pick it up again with “Continue round”.', 'Quit', toTitle);
if ($('pLeave')) $('pLeave').onclick = () => {
  confirmDlg('Leave game?', 'You will leave this online room and go back to the title.', 'Leave', () => {
    try { lobby?.leave?.('pause'); } catch (e) {}
    closeOv('pause');
    toTitle();
  });
};
$('pJournal').onclick = () => openJournal(); $('pSettings').onclick = () => openOv('settings');
$('tJournal').onclick = () => openJournal(); $('tSettings').onclick = () => openOv('settings');
function openHow() {
  const id = valleySession?.patchId || null;
  fillHowTips(id).then(has => {
    openOv('how');
    if (!has && settings.readAloud) audio.speak('ui.how.intro');
  });
}
$('tHow').onclick = () => openHow();
$('pHow') && ($('pHow').onclick = () => openHow());
$('howClose').onclick = () => { audio.stopVoice?.(); closeOv('how'); };

$('pAdmin').onclick = () => { closeOv('pause'); admin.showButton(true); admin.open(); };
$('sClose').onclick = () => closeOv('settings');
// t22u mixer: master + music / gameplay / ambience / rain, live while dragging, saved in settings
const MIX_DEF = { music: 1, sfx: 1, amb: 1, rain: 0.5, voice: 1 };
function mixGet(k) { return k === 'master' ? settings.vol : (settings.mix && settings.mix[k] != null ? settings.mix[k] : MIX_DEF[k]); }
function applyMix() { audio.set('master', settings.vol); for (const k in MIX_DEF) audio.set(k, mixGet(k)); }
const paintRange = el => el.style.setProperty('--p', el.value + '%'); // kit slider: honey fill width over the toasted-sand track
function syncMixUi() { for (const el of document.querySelectorAll('#mix input[data-k]')) { el.value = Math.round(mixGet(el.dataset.k) * 100); el.nextElementSibling.textContent = el.value; paintRange(el); } }
let mixPrevT = 0;
$('mix').addEventListener('input', e => { const el = e.target.closest('input[data-k]'); if (!el) return; const k = el.dataset.k, v = +el.value / 100; el.nextElementSibling.textContent = el.value; paintRange(el);
  if (k === 'master') settings.vol = v; else { settings.mix = Object.assign({}, MIX_DEF, settings.mix); settings.mix[k] = v; }
  audio.set(k, v); saveSettings(settings);
  const now = performance.now(); if (now - mixPrevT > 180 && (k === 'sfx' || k === 'master')) { mixPrevT = now; audio.blip(3); } });
$('sMute').onchange = () => { settings.mute = $('sMute').checked; audio.setMute(settings.mute); saveSettings(settings); };
bindVoice({ speak: id => audio.speak(id), stop: () => audio.stopVoice(), enabled: () => !!settings.readAloud, preload: ids => audio.preloadVoice(ids) });

function wipeSave() { confirmDlg("Erase this game's save?", 'This clears adventure progress, settings, and other saved data on this device. It cannot be undone.', 'Erase save', () => { noSave = true; wipeAll(); try { sessionStorage.removeItem('pm-auto'); } catch (e) {} location.reload(); }, 'Keep it'); }
// polish2: Squid settings kit — Accessibility / Credits / For parents rows; the parent gate (8 + 5) guards wipe and For parents (accessibility.md §8)
let gateFn = null;
function parentGate(fn) { gateFn = fn; openOv('parentGate'); }
$('parentGate').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b && e.target !== $('parentGate')) return; const fn = gateFn; gateFn = null; closeOv('parentGate'); if (b && b.dataset.a === '13' && fn) fn(); });
$('sWipe').onclick = () => parentGate(wipeSave);
$('sResetTips') && ($('sResetTips').onclick = () => { if (onb && onb.reset) onb.reset(); toast('Tips reset. First-time hints will show again.', 2800); });
$('sAccRow').onclick = () => openOv('access'); $('accBack').onclick = () => closeOv('access');
$('sCredRow').onclick = () => showCredits();
$('sParRow').onclick = () => parentGate(() => openOv('parentInfo')); $('parBack').onclick = () => closeOv('parentInfo');
// ===== POLISH · Kids & access (Fern accessibility.md §1 text size, §3 class cues, §4 reduce motion, §7 easy mode) =====
const TEXT_STEPS = { s: 0.85, m: 1, l: 1.15, xl: 1.3 };
var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
// function declarations (hoisted): read by the camera, fx and zones before this block is reached
// l20p: Buzz Boost zoom-out setting (Kids & access). Defaults on, or off when Reduce Motion is on.
function boostFovOn() { try { if (!settings) return true; } catch (e) { return true; } return settings.boostFov ?? !reduceOn(); }
function reduceOn() { try { if (!settings) return false; } catch (e) { return false; } if (settings.reduceMotion == null) { mqReduce = mqReduce || (window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null); return !!mqReduce?.matches; } return !!settings.reduceMotion; }
function easyOn() { try { return !!settings?.easyMode; } catch (e) { return false; } }
function applyAccess() {
  const de = document.documentElement;
  if (!TEXT_STEPS[settings.textSize]) settings.textSize = 'm';
  de.style.setProperty('--text', TEXT_STEPS[settings.textSize]); de.dataset.text = settings.textSize;
  de.classList.toggle('reduceMotion', reduceOn()); if (reduceOn()) cam.swoop = 0;
  document.body.classList.toggle('easyOn', easyOn());
  setColorBlind(!!settings.colorBlind);
  const ts = $('sText'); if (ts) for (const b of ts.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === settings.textSize);
  if ($('sReduce')) $('sReduce').checked = reduceOn();
  if ($('sBoostFov')) $('sBoostFov').checked = boostFovOn();
  if ($('sReduceH')) $('sReduceH').textContent = settings.reduceMotion == null ? 'Uses your device setting until you change it.' : 'Saved for this device.';
  if ($('sEasy')) $('sEasy').checked = easyOn();
  if ($('sArrow')) $('sArrow').checked = settings.arrowAssist !== false;
  if ($('sCB')) $('sCB').checked = !!settings.colorBlind;
  const readOn = !!settings.readAloud;
  if ($('sRead')) $('sRead').checked = readOn;
  if ($('sReadTest')) $('sReadTest').disabled = !readOn;
  const vRow = $('sVoiceRow'), vSl = vRow && vRow.querySelector('input[data-k="voice"]');
  if (vSl) vSl.disabled = !readOn;
  if (vRow) vRow.classList.toggle('isOff', !readOn);
  audio.setReadAloud(readOn);
  const chip = $('pAccess'); if (chip) chip.textContent = `${easyOn() ? '🌱 Easy on' : '🌱 Easy off'} · 🔠 ${({ s: 'Small', m: 'Medium', l: 'Large', xl: 'Extra large' })[settings.textSize]}`;
}
$('sText')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.textSize = b.dataset.v; saveSettings(settings); applyAccess(); audio.blip(2); });
$('sReduce') && ($('sReduce').onchange = () => { settings.reduceMotion = $('sReduce').checked; saveSettings(settings); applyAccess(); });
$('sBoostFov') && ($('sBoostFov').onchange = () => { settings.boostFov = $('sBoostFov').checked; saveSettings(settings); applyAccess(); });
$('sEasy') && ($('sEasy').onchange = () => { settings.easyMode = $('sEasy').checked; saveSettings(settings); applyAccess(); });
$('sArrow') && ($('sArrow').onchange = () => { settings.arrowAssist = $('sArrow').checked; saveSettings(settings); if (!settings.arrowAssist) { assistForce = false; if (homeInd) homeInd.updateAssist({ x: 0, y: 0, z: 0, ang: 0, show: false, color: '#ffd23f', t: 0, dt: 1, bob: false }); } applyAccess(); });
$('sCB') && ($('sCB').onchange = () => { settings.colorBlind = $('sCB').checked; saveSettings(settings); applyAccess(); toast(settings.colorBlind ? '🎨 Color-blind class colors on (rings update on the next level)' : '🎨 Class colors back to normal', 2200); });
$('sRead') && ($('sRead').onchange = () => { settings.readAloud = $('sRead').checked; saveSettings(settings); applyAccess(); if (!settings.readAloud) audio.stopVoice?.(); });
$('sReadTest') && ($('sReadTest').onclick = () => { if (!settings.readAloud) return; audio.start(); audio.speak('settings.readAloud'); });

$('pAccess') && ($('pAccess').onclick = () => { openOv('settings'); openOv('access'); });
mqReduce?.addEventListener?.('change', () => { if (settings.reduceMotion == null) applyAccess(); });
$('rsAgain').onclick = () => startNew(round.len); $('rsTitle').onclick = toTitle;
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => audio.start(), { once: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing && round && !round.over && !paused) openPause(); });

// ---- HUD
const hudCache = {};
// resource icon: Squid's resource-<name>.png, emoji fallback
const RI = k => `<span class="tier t${k}"></span>`;
function setTxt(id, s) { if (hudCache[id] !== s) { hudCache[id] = s; $(id).textContent = s; } }
function updateRoundHud(force) {
  if (tiers) $('rS').classList.toggle('carry', !!tiers.carrying);
  if (!round) return;
  setTxt('rbTime', (round.free || round.noTimer) ? '⏱ ∞' : '⏱ ' + fmtT(Math.ceil(round.left))); $('rbMain').classList.toggle('low', !round.free && !round.noTimer && round.running && round.left < 30 && !round.over);
  if ($('rbScore')) $('rbScore').style.display = 'none'; if ($('rbPct')) { $('rbPct').style.display = 'none'; $('rbPct').textContent = ''; }
  for (const k of RES_KEYS) { const h = RI(k) + ' ' + round.res[k], id = 'r' + k.toUpperCase(); if (hudCache[id] !== h) { hudCache[id] = h; $(id).innerHTML = h; } }
  if (helpers) setTxt('rHl', crewText()); if (tech) updateTechHud();
  if (round.flashT > 0 && round.flashK) { const s = $('r' + round.flashK.toUpperCase()); s.classList.remove('fl'); void s.offsetWidth; s.classList.add('fl'); round.flashT = 0; }
}
/** results: player bubble on the 1st step, score card between header and podium (portrait) or in the side panel (landscape) */
function layoutResults(C) {
  const me = $('rsMe'), card = $('rsCard'), st = fdSlot('results', 'stand-1', true), r1 = fdSlot('results', 'rank-1'), hd = fdSlot('results', 'header'), pn = fdSlot('results', 'panel');
  const sz = Math.max(40, Math.min(72, r1.w * 0.85)); Object.assign(me.style, { left: st.x + 'px', top: (st.y - 6) + 'px', width: sz + 'px', height: sz + 'px', fontSize: sz * 0.6 + 'px' });
  const put = (x, y, w, h) => Object.assign(card.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: Math.max(80, h) + 'px' });
  if (C.o === 'l') { const bh = 96; put(pn.x, hd.y + hd.h + 6, pn.w, C.vh - (hd.y + hd.h + 6) - bh - 14); Object.assign($('results').querySelector('.rsBtns').style, { position: 'absolute', left: pn.x + 'px', width: pn.w + 'px', top: (C.vh - bh - 8) + 'px', height: bh + 'px', right: 'auto' }); } else { const top = hd.y + hd.h + 6, bot = st.y - sz - 14; put(Math.max(12, C.vw / 2 - 180), top, Math.min(C.vw - 24, 360), bot - top); }
}
function showResults() {
  if (round.free) return;
  if (rts.possessed) releaseHelper(); if (rts.on) exitRts(true);
  setBuild(false); const score = round.score();
  const prev = bests()[round.len] || 0, isBest = setBest(round.len, score), sprev = spBests()[lead + ':' + round.len] || 0, spBest = setSpBest(lead, round.len, score); clearRound(); dirty = false; closeTech();
  const stars = starsFor(lead, round.len, score), stPrev = spStars()[lead + ':' + round.len] || 0, stBest = setSpStars(lead, round.len, stars);
  $('rsLead').innerHTML = `${SPECIES[lead].emoji} Led by the ${SPECIES[lead].name} · ${tech.count()} tech researched<br><small>${stBest ? '🏆 New best stars as ' + SPECIES[lead].name + '!' : `${SPECIES[lead].name} best (${round.len} min): ${starStr(stPrev)}`}</small>`;
  $('rsScore').textContent = starStr(stars); $('rsScore').classList.add('stars'); $('rsBest').textContent = stars >= 3 ? '🌸 Three bloom-stars! Amazing meadow!' : stars === 2 ? '🌼 Two bloom-stars! Gather and build more for the third.' : '🌱 One bloom-star! Deliver more and build to earn more stars.';
  $('rsBrk').innerHTML = CATS.filter(([k]) => k !== 'admin' && (round.sc[k] || 0) > 0).map(([k, ic, nm]) => `<div><span>${ic} ${nm}</span><b>✓</b></div>`).join('');
  $('results').dataset.stars = stars;
  const bl = Object.entries(round.stats.builds).map(([t, n]) => `${n} ${CATALOG[t] ? CATALOG[t].name : t}${n > 1 ? 's' : ''}`).join(', ');
  $('rsStats').textContent = `Built: ${bl || 'nothing'} · Delivered ${round.stats.units} gathered items · 🐾 ${helpers ? helpers.perm() : 0} helper${helpers && helpers.perm() === 1 ? '' : 's'} hired, who brought in ${round.stats.helperUnits || 0}${round.stats.visitors ? ` · 🎟️ ${round.stats.visitors} visitor${round.stats.visitors === 1 ? '' : 's'} brought ${round.stats.visitorUnits || 0}` : ''} · ${round.stats.dew} dewdrops`;
  if (goals) { const gl = goals.resultsLine(); if (gl) $('rsStats').textContent += ' · ' + gl; }
  if (looks && round.mode !== 'relaxed') looks.grantPlay?.(1);
  $('rsMe').textContent = SPECIES[lead].emoji; $('rsMe').title = 'You: ' + SPECIES[lead].name + (round.mode === 'relaxed' ? ' (Relaxed)' : '');
  if (rivals && rivals.active) {
    const rows = rivals.placement();
    const me = rows.find(r => r.who === 'you');
    const rv = rows.find(r => r.who === 'rival');
    if (me) $('rsMe').title += ` · #${me.rank}`;
    if (rv) {
      const line = document.createElement('div'); line.style.cssText = 'margin-top:6px;font:800 13px system-ui';
      line.textContent = `#${rv.rank} ${rv.emoji} ${rv.name}`;
      const host = $('rsBest'); if (host && !host.dataset.rival) { host.dataset.rival = '1'; host.after(line); }
    }
  }
  resultsAt = performance.now(); audio.music.jingle('win'); openOv('results'); fdTrack($('results'), 'results', layoutResults);
}

// ---- t22u: secret free play. Hold the top-left corner (80x80 px) for 5 s once the timer has run out (or in its last 10 s).
const FP_HOLD = 5000, FP_SHOW = 1500, FP_BOX = 80;
const fp = { t0: 0, id: null, raf: 0, done: false, unlocked: 0 };
const fpArmed = () => playing && round && !round.free && (round.over || (round.running && round.left <= 10));
function fpReset() { fp.t0 = 0; fp.id = null; clearInterval(fp.raf); const r = $('fpRing'); if (!r.classList.contains('sp')) { r.style.opacity = 0; r.style.transform = 'scale(.2)'; } }
function fpFrame() {
  if (!fp.t0) return; const el = performance.now() - fp.t0, r = $('fpRing');
  if (el >= FP_HOLD) { fpReset(); fpUnlock(); return; }
  if (el > FP_SHOW) { const k = (el - FP_SHOW) / (FP_HOLD - FP_SHOW); r.style.opacity = (0.12 + 0.3 * k).toFixed(3); r.style.transform = `scale(${(0.25 + 0.75 * k).toFixed(3)})`; }
}
addEventListener('pointerdown', e => { if (fp.t0 || e.clientX > FP_BOX || e.clientY > FP_BOX || !fpArmed()) return; fp.t0 = performance.now(); fp.id = e.pointerId; clearInterval(fp.raf); fp.raf = setInterval(fpFrame, 50); }, true);
addEventListener('pointermove', e => { if (fp.t0 && e.pointerId === fp.id && (e.clientX > FP_BOX + 30 || e.clientY > FP_BOX + 30)) fpReset(); }, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (fp.t0 && e.pointerId === fp.id) fpReset(); }, true);
addEventListener('click', e => { if (performance.now() - fp.done < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
function fpUnlock() {
  fp.done = performance.now(); fp.unlocked++; const r = $('fpRing'); r.classList.remove('sp'); void r.offsetWidth; r.classList.add('sp'); setTimeout(() => { r.classList.remove('sp'); r.style.opacity = 0; }, 950);
  audio.sample('round/secret-unlock-sparkle', 0.5); enterFree(); toast('✨ Free Play unlocked · no timer, just the meadow', 3400);
}
function enterFree(on = true) {
  if (!round || !playing) return;
  if (!on) { round.free = false; document.body.classList.remove('freePlay'); if (round.left < 1) round.setLeft(60); updateRoundHud(true); return; }
  if (round.running && !round.over && round.left > 0 && round.left <= 10) round.setLeft(0); // finish the timed round first so its score counts
  round.free = true; round.over = false; round.running = true; round.left = 0;
  closeOv('results'); document.body.classList.add('freePlay'); syncPause(); fx.burst(P[cur].x, P[cur].y + 1.5, P[cur].z, 30, 6); updateRoundHud(true);
}

// ---- t19u/t20u: lead species, species picker, tech tree overlay, info cards
const SPB_KEY = 'pm-best-sp';
const spBests = () => { try { return JSON.parse(localStorage.getItem(SPB_KEY) || '{}'); } catch (e) { return {}; } };
function setSpBest(id, len, score) { const b = spBests(), k = id + ':' + len; if (score > (b[k] || 0)) { b[k] = score; try { localStorage.setItem(SPB_KEY, JSON.stringify(b)); } catch (e) {} return true; } return false; }
// t147u: bloom-stars (1-3). Points stay internal; thresholds per species & round length.
// Base points-per-minute bands (2★ good, 3★ excellent) × species pace × short-round ramp. 1★ = any finished round.
const STAR_BASE = { two: 140, three: 320 };
const STAR_SP = { bee: 1, bumblebee: 1, butterfly: 0.95, moth: 0.9, hummingbird: 1.05, robin: 0.95, bat: 0.9, raccoon: 0.9, opossum: 0.85, bear: 0.85 };
const starNeed = (id, len) => { const k = (STAR_SP[id] || 0.9) * len * (len <= 3 ? 0.8 : len <= 5 ? 0.9 : 1); return { two: Math.round(STAR_BASE.two * k), three: Math.round(STAR_BASE.three * k) }; };
const starsFor = (id, len, score) => { const t = starNeed(id, len); return score >= t.three ? 3 : score >= t.two ? 2 : 1; };
const STB_KEY = 'pm-stars-sp';
const spStars = () => { try { return JSON.parse(localStorage.getItem(STB_KEY) || '{}'); } catch (e) { return {}; } };
function setSpStars(id, len, n) { const b = spStars(), k = id + ':' + len; if (n > (b[k] || 0)) { b[k] = n; try { localStorage.setItem(STB_KEY, JSON.stringify(b)); } catch (e) {} return true; } return false; }
const starStr = n => '⭐'.repeat(n) + '☆'.repeat(3 - n);
const payIcons = id => Object.keys(priceFor(id, 100)).map(k => RES_ICON[k]).join('');
const costLine = (c, free) => Object.keys(c).map(k => `<i class="${free || round.res[k] >= c[k] ? '' : 'no'}">${RI(k)}${c[k]}</i>`).join('');
function setLead(id, quiet) {
  if (!SPECIES[id]) return; lead = id; settings.lead = id; saveSettings(settings);
  for (const k in abCache) abCache[k] = null; if (tech) tech.ver++;
  $('rbLead').textContent = SPECIES[id].emoji; $('rbLead').title = 'Lead: ' + SPECIES[id].name + ' · pays in ' + payIcons(id);
  if (build && build.active) renderBTray(true); if (techOpen) renderTech();
  if (!quiet && playing) toast(`${SPECIES[id].emoji} ${SPECIES[id].name} now leads: costs in ${payIcons(id)}`, 2400);
}
// species picker (title ▶ Play)
let pickSel = 'bee';
function renderPick() {
  const b = spStars();
  $('pkList').innerHTML = SPECIES_ORDER.map(id => { const sp = SPECIES[id], A = ARCH[id], best = b[id + ':' + settings.len];
    return `<button class="pk ${id === pickSel ? 'on' : ''}" data-s="${id}"><div class="hd"><span>${sp.emoji}</span><div><b>${sp.name}</b><small>${SIZE_NAME[A.size]} · ${sp.mv.fly ? 'flier' : 'ground'} · brings ${RES_ICON[RES_OF[id]]}${A.by ? ' (+' + RES_ICON[A.by.k] + ')' : ''}</small></div></div>${barsHtml(id)}<div class="sw">＋ ${A.str.join(' · ')}</div><div class="wk">－ ${A.weak.join(' · ')}</div><div class="pay">Pays in ${payIcons(id)}${best ? ` · ${starStr(best)}` : ''}</div></button>`; }).join('');
  if ($('pkTeam') && crew) { crew.loadFromValley(); $('pkTeam').innerHTML = `🐾 Team: ${crew.get().map(id => SPECIES[id].emoji).join(' ')} <button class="pill" id="pkTeamBtn">✏️ Pick team</button>`; $('pkTeamBtn').onclick = () => openTeamPick(renderPick); }
  $('pkGo').textContent = `⏱ Challenge as ${SPECIES[pickSel].emoji}`; $('pkFree').textContent = `🌿 Free roam as ${SPECIES[pickSel].emoji}`;
}
function openPick() { pickSel = settings.lead && SPECIES[settings.lead] ? settings.lead : 'bee'; renderPick(); openOv('pick'); }
$('pkList').addEventListener('click', e => { const c = e.target.closest('.pk'); if (!c) return; audio.blip(2); pickSel = c.dataset.s; renderPick(); });
$('pkBack').onclick = () => closeOv('pick');
const pkStart = mode => { settings.mode = mode; closeOv('pick'); settings.lead = pickSel; saveSettings(settings); setLead(pickSel, true); startNew(settings.len); };
$('pkFree').onclick = () => pkStart('relaxed');
$('pkGo').onclick = () => pkStart('challenge');
if (0) $('pkGo').onclick = () => { closeOv('pick'); settings.lead = pickSel; saveSettings(settings); setLead(pickSel, true); startNew(settings.len); };
// tech tree overlay
let techSp = 'bee', techSel = null;
function openTech(sp) {
  if (ADVENTURE) return;
  if (!playing || !round || round.over || techOpen) return;
  techSp = sp && TREES[sp] ? sp : (rts.on && rts.sel.length ? rts.sel[0].sp : rts.on && rts.own ? rts.own : cur);
  techSel = null; techOpen = true; $('tech').classList.add('on'); syncPause(); renderTech(); audio.blip(4);
}
function closeTech() { if (!techOpen) return; techOpen = false; $('tech').classList.remove('on'); syncPause(); }
function renderTech() {
  if (!techOpen) return; const T = TREES[techSp], sp = techSp;
  $('tkRes').innerHTML = RES_KEYS.map(k => `${RI(k)}${round.res[k]}`).join(' ') + ` · pays in ${payIcons(lead)}`;
  $('tkTabs').innerHTML = SPECIES_ORDER.map(id => { const n = TREES[id].nodes.filter(q => tech.isDone(id, q.id)).length, a = tech.active[id];
    return `<button data-s="${id}" class="${id === sp ? 'on' : ''} ${id === lead ? 'lead' : ''}" title="${SPECIES[id].name}">${SPECIES[id].emoji}<i>${a ? '⏳' : n + '/6'}</i></button>`; }).join('');
  $('tkSub').innerHTML = `<div>${T.a}</div><div>${T.b}</div>`;
  const node = n => { const st = tech.state(sp, n), c = tech.cost(n);
    return `<button class="tn ${st} ${techSel === n.id ? 'sel' : ''}" data-n="${n.id}" style="grid-column:${n.br === 'a' ? 1 : 2};grid-row:${n.tier}"><span class="tr">T${n.tier}</span><span class="ic">${n.icon}</span><span class="tx"><b>${n.name}</b>${st === 'done' ? '<i>✓ Done</i>' : `<span>${costLine(c, tech.free)}</span>`}</span></button>`; };
  const lines = T.nodes.filter(n => n.req.length).map(n => { const r = nodeOf(sp, n.req[0]), on = tech.isDone(sp, r.id); const x = n.br === 'a' ? 25 : 75; return `<line x1="${x}%" y1="${(r.tier - 0.5) / 3 * 100}%" x2="${x}%" y2="${(n.tier - 0.5) / 3 * 100}%" stroke="${on ? '#ffd23f' : 'rgba(255,255,255,.3)'}" stroke-width="4" stroke-dasharray="${on ? '' : '6 5'}"/>`; }).join('');
  const html = `<svg>${lines}</svg>` + T.nodes.map(node).join('');
  if ($('tkTree').dataset.h !== html) { $('tkTree').dataset.h = html; $('tkTree').innerHTML = html; }
  const n = techSel ? nodeOf(sp, techSel) : null; let info;
  if (!n) { info = `<b>${SPECIES[sp].emoji} ${SPECIES[sp].name}</b> · ${SIZE_NAME[ARCH[sp].size]} ${SPECIES[sp].mv.fly ? 'flier' : 'ground'}<div>Tap a node to see what it does. Green = ready to research — finishes instantly when you pay.</div>`; }
  else { const st = tech.state(sp, n), why = tech.why(sp, n);
    info = `<b>${n.icon} ${n.name}</b> <small>· Tier ${n.tier} · ${n.br === 'a' ? T.a : T.b}</small><div>${n.desc}</div><div class="r">${st === 'done' ? '<span>✓ Researched</span>' : `<span class="co">${costLine(tech.cost(n), tech.free)}</span><button data-a="go" ${why ? 'disabled' : ''}>🧬 Research</button>${why ? `<span class="why">${why}</span>` : ''}`}</div>`; }
  if ($('tkInfo').dataset.h !== info) { $('tkInfo').dataset.h = info; $('tkInfo').innerHTML = info; }
}
$('tkTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; audio.blip(2); techSp = b.dataset.s; techSel = null; renderTech(); });
$('tkTree').addEventListener('click', e => { const b = e.target.closest('.tn'); if (!b) return; audio.sample('ui2/tech-node-hover', 0.35); techSel = b.dataset.n; renderTech(); });
$('tkInfo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.a === 'go') tech.start(techSp, techSel); else if (b.dataset.a === 'cancel') tech.cancel(techSp); renderTech(); updateRoundHud(true); });
$('tkX').onclick = closeTech; $('tech').addEventListener('click', e => { if (e.target.id === 'tech') closeTech(); });
$('pTech').onclick = () => { closeOv('pause'); openTech(); };
$('rbTech').onclick = () => openTech(Object.keys(tech.active)[0]);
input.hooks.tech = () => techOpen ? closeTech() : (playing && !paused && openTech());
function updateTechHud() {
  const ks = Object.keys(tech.active), c = $('rbTech');
  if (!ks.length) { c.classList.remove('on'); } else { const a = tech.active[ks[0]], n = nodeOf(ks[0], a.id); c.classList.add('on'); const t = `🧬 ${SPECIES[ks[0]].emoji}${n.icon} ${n.name} ${Math.ceil(a.left)}s${ks.length > 1 ? ' +' + (ks.length - 1) : ''}`; if (c.textContent !== t) c.textContent = t; }
  if (techOpen) renderTech();
}
// build info card (tray): what the selected building does, with numbers
let infoKey = '';
function infoHtml(t) {
  const C = CATALOG[t], c = build.cost(t, cur), lines = buildInfo(t, { terr: 1 + tech.g().terr, garden: 1 + tech.g().garden }), lock = !build.unlocked(t);
  return `<b>${C.icon} ${t === 'home' ? `Home Lv ${Math.min(3, build.homeLv[cur] + 1)} · ${SPECIES[cur].name}` : C.name}</b><em>${C.blurb}</em><ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul>${lock ? `<div class="co">🧬 Unlock in the ${SPECIES[C.tech].emoji} ${SPECIES[C.tech].name} tech tree</div>` : c && !build.atMax(t, cur) ? `<div class="co">${costLine(c, build.free)} <small>(priced for ${SPECIES[lead].emoji} ${SPECIES[lead].name})</small></div>` : '<div class="co">MAX</div>'}`;
}
function hireInfoHtml(sp) {
  const A = ARCH[sp]; return `<b>${SPECIES[sp].emoji} ${SPECIES[sp].name} helper</b><em>${A.str[0]}; ${A.weak[0].toLowerCase()}.</em><ul><li>Speed ${helpers.speedOf(sp).toFixed(1)} m/s · carries ${helpers.capOf(sp)} ${RES_ICON[RES_OF[sp]]} · ${(1.6 * helpers.eatOf(sp)).toFixed(1)} s per pick</li><li>${SPECIES[sp].mv.fly ? 'Flies straight over water and hills.' : 'Walks: has to go around the pond.'}</li></ul><div class="co">${costLine(helpers.cost(sp), helpers.free)}</div>`;
}
let hoverHire = null;
function updateInfoCard() {
  const el = $('bInfoC'); let h = '';
  if (build.active) h = trayMode === 'hire' ? (hoverHire ? hireInfoHtml(hoverHire) : '') : infoHtml(build.sel);
  if (h !== infoKey) { infoKey = h; el.innerHTML = h; } el.classList.toggle('on', !!h);
}
$('bTray').addEventListener('pointerover', e => { const c = e.target.closest('.bc'); hoverHire = c && c.dataset.h ? c.dataset.h : null; });
$('bTray').addEventListener('pointerleave', () => { hoverHire = null; });
// RTS: placed building card
const crewText = () => { const v = helpers.visitors().length; return '🐾 ' + helpers.perm() + (v ? ' + ⏳' + v : ''); };
function inviteBtn(p) { const sp = helpers.visitorOf(p); if (!sp && !(p.type === 'outpost')) return ''; const w = helpers.visitWhy(p), c = sp ? helpers.visitCost(p) : null;
  const here = helpers.list.find(h => h.visitor && !h.visitor.bye && h.visitor.bid === p.id);
  if (here) return `<button data-a="inv" class="no" title="Visitor here">⏳ ${helpers.timeLeft(here)}s</button>`;
  return `<button data-a="inv" class="${w ? 'no' : ''}" title="${w || 'Visitor — A friend who helps for a little while.'}">🎟️ ${sp ? SPECIES[sp].emoji : ''}${c ? ' ' + Object.keys(c).map(k => RES_ICON[k] + c[k]).join(' ') : ''}</button>`; }
function buildingCard(p) {
  const C = CATALOG[p.type], lv = p.lv || 1, uc = build.upgradeCost(p), lines = buildInfo(p.type, { terr: 1 + tech.g().terr, garden: (1 + tech.g().garden) * (1 + 0.5 * (lv - 1)) });
  return `<div class="pt">${C.icon}</div><div class="tx"><b>${C.name} · Lv ${lv}</b><small>${lines[0] || C.blurb}</small>${p.type === 'garden' ? `<small>Grows ${RES_ICON[p.kind]} ${RES_NAME_[p.kind]}</small>` : ''}${uc ? `<small>⬆ ${build.upgradeText(p)}</small>` : '<small>Fully upgraded</small>'}</div><div class="bt">${inviteBtn(p)}${uc ? `<button data-a="up">⬆ ${Object.keys(uc).map(k => RES_ICON[k] + uc[k]).join(' ')}</button>` : ''}<button data-a="x">✕</button></div>`;
}
const RES_NAME_ = { n: 'Nectar', f: 'Forage', w: 'Wood', h: 'Honey' };
function statsTable() {
  return `<table><tr><th>Sp</th><th>run</th><th>fly</th><th>carry</th><th>reach</th><th>drain</th><th>hSpd</th><th>hCap</th><th>pays</th></tr>${SPECIES_ORDER.map(id => { const sp = SPECIES[id], a = abOf(id); return `<tr><td>${sp.emoji}${id === lead ? '★' : ''}</td><td>${a.mv.run.toFixed(1)}</td><td>${a.mv.fly ? (a.mv.fly.speed || 1).toFixed(2) : '–'}</td><td>${a.cap}</td><td>${a.reach.toFixed(1)}</td><td>${a.mv.fly ? a.mv.fly.drain.toFixed(2) : '–'}</td><td>${helpers.speedOf(id).toFixed(1)}</td><td>${helpers.capOf(id)}</td><td>${Object.entries(priceFor(id, 20)).map(([k, v]) => RES_ICON[k] + v).join('')}</td></tr>`; }).join('')}</table><small>pays = price of a 20-cost item</small>`;
}

// ---- build mode
function setActLabel() { const sp = SPECIES[cur]; if (build && build.active) { $('actTxt').textContent = 'Place'; $('actEm').textContent = '✓'; } else { $('actTxt').textContent = sp.actName; $('actEm').textContent = sp.actEmoji; } }
let trayKey = '';
let trayMode = 'build';
const costHtml = (c, free) => Object.keys(c).map(k => `<i class="${free || round.res[k] >= c[k] ? '' : 'no'}">${RI(k)}${c[k]}</i>`).join('');
function renderBTray(force) {
  const nH = helpers ? helpers.perm() : 0;
  if (trayMode === 'hire') {
    const full = nH >= helpers.max(), tc = helpers.trainCost();
    const html = `<div class="bc tab" data-x="back"><div class="ic">🔨</div><b>◀ Build</b><div class="co">${nH}/${helpers.max()} hired</div></div>` + HIRE_ORDER.map(sp => `<div class="bc hr ${full ? 'mx' : ''}" data-h="${sp}"><div class="ic">${SPECIES[sp].emoji}</div><b>${SHORT[sp]} ${RES_ICON[RES_OF[sp]]}</b><div class="co">${full ? 'FULL' : costHtml(helpers.cost(sp), helpers.free)}</div><div class="sbm"><div><span>💨</span><i><b style="width:${Math.round(100 * helpers.speedOf(sp) / 11)}%"></b></i></div><div><span>🎒</span><i><b style="width:${Math.round(100 * helpers.capOf(sp) / 12)}%"></b></i></div></div></div>`).join('')
      + `<div class="bc ${tc ? '' : 'mx'}" data-x="train"><div class="ic">🎓</div><b>Train Lv ${Math.min(3, helpers.lvl + 1)}</b><div class="co">${tc ? costHtml(tc, helpers.free) : 'MAX'}</div></div>`;
    const key = 'h' + html; if (key !== trayKey || force) { trayKey = key; $('bTray').innerHTML = html; } $('bBar').classList.remove('rot'); return;
  }
  const html = `<div class="bc tab" data-x="hire"><div class="ic">🐾</div><b>Hire helpers</b><div class="co">${nH}/${helpers.max()}</div></div><div class="bc tab" data-x="tech"><div class="ic">🧬</div><b>Tech tree</b><div class="co">${tech.count()} done${Object.keys(tech.active).length ? ' ⏳' : ''}</div></div>` + trayList().map(t => { const C = CATALOG[t], cost = build.cost(t, cur), mx = build.atMax(t, cur);
    const co = !cost || mx ? 'MAX' : Object.keys(cost).map(k => `<i class="${build.free || round.res[k] >= cost[k] ? '' : 'no'}">${RES_ICON[k]}${cost[k]}</i>`).join('');
    return `<div class="bc ${t === build.sel ? 'sel' : ''} ${mx ? 'mx' : ''}" data-t="${t}">${C.tier ? `<div class="tierb">T${C.tier}</div>` : ''}<div class="ic">${C.icon}</div><b>${t === 'home' ? 'Home Lv ' + Math.min(3, build.homeLv[cur] + 1) : C.name}</b><div class="co">${co}</div></div>`; }).join('') + lockedHtml();
  const key = html + build.sel; if (key !== trayKey || force) { trayKey = key; $('bTray').innerHTML = html; }
  $('bBar').classList.toggle('rot', !!CATALOG[build.sel].rot);
}
function trayList() { const L = ['home', ...BUILDS_OF(cur)]; if (!L.includes(build.sel)) build.setSel(L[1] || 'home'); return L; }
function lockedHtml() {
  if (round.mode !== 'relaxed' && !round.free) return '';
  return BUILD_ORDER.filter(t => CATALOG[t].sp !== cur).map(t => { const C = CATALOG[t], S = SPECIES[C.sp];
    return `<div class="bc lock" data-sw="${C.sp}" title="Only ${S.name} knows how to build this. Swap to ${S.name}!"><div class="tierb">T${C.tier}</div><div class="ic">${S.emoji}${C.icon}</div><b>${C.name}</b><div class="co">Swap to ${S.name}</div></div>`; }).join('');
}
function visitorTrayHtml() {
  const vb = build.placed.filter(p => helpers.visitorOf(p)); const vs = helpers.visitors();
  return vs.map(h => `<div class="bc mx vis"><div class="ic">${SPECIES[h.sp].emoji}</div><b>⏳ Visitor</b><div class="co">${helpers.timeLeft(h)}s</div></div>`).join('')
    + vb.filter(p => !vs.some(h => h.visitor.bid === p.id)).slice(0, 4).map(p => { const w = helpers.visitWhy(p), c = helpers.visitCost(p);
      return `<div class="bc ${w ? 'mx' : ''}" data-v="${p.id}" title="${w || 'Visitor — A friend who helps for a little while.'}"><div class="ic">🎟️${SPECIES[helpers.visitorOf(p)].emoji}</div><b>Invite · ${CATALOG[p.type].name}</b><div class="co">${w ? (helpers.vCool > 0 ? Math.ceil(helpers.vCool) + 's' : '–') : costHtml(c, helpers.free)}</div></div>`; }).join('');
}
/** Tap a build icon (wheel or tray) → select + place at ghost/feet. No extra confirm. */
function pickAndPlaceBuilding(t) {
  if (!build || !playing || paused) return false;
  if (!build.active) setBuild(true);
  if (!build.active) return false;
  setTrayMode('build');
  const again = build.sel === t && state.bmPicked === t; state.bmPicked = t;
  build.setSel(t);
  if (!again) { renderBTray(true); toast(`${CATALOG[t].icon} ${t === 'home' ? 'Home' : CATALOG[t].name} · move the view, then tap again (or Place) to build`, 1800); return false; }
  build.updateGhost(P[cur], cam.yaw, state.sT || 0); updateBuildUi(0, state.sT || 0);
  const ok = !!build.placeGhost(); if (ok) { state.bmPicked = null; setBuild(false); } return ok;
  renderBTray(true);
  build.updateGhost(P[cur], cam.yaw, state.sT || 0);
  updateBuildUi(0, state.sT || 0);
  // placeGhost toasts on failure; stay in build mode so they can walk / aim / use Place
  return !!build.placeGhost();
}
function setTrayMode(m) { trayMode = m; hoverHire = null; state.bT = 0; build.hiring = m === 'hire'; document.body.classList.toggle('hireOn', m === 'hire'); renderBTray(true); }
$('bTray').addEventListener('click', e => { const c = e.target.closest('.bc'); if (!c) return; audio.blip(2);
  if (c.dataset.x === 'hire') return setTrayMode('hire'); if (c.dataset.x === 'tech') return openTech(lead); if (c.dataset.x === 'back') return setTrayMode('build');
  if (c.dataset.x === 'train') { helpers.train(); return renderBTray(true); }
  if (c.dataset.v) { const p = build.placed.find(q => String(q.id) === c.dataset.v); if (p) helpers.invite(p).then(() => { renderBTray(true); updateRoundHud(true); }); return; }
  if (c.dataset.h) { const p = rts.on ? { x: rts.x, z: rts.z } : P[cur], a = Math.random() * 6.28; helpers.hire(c.dataset.h, { x: p.x + Math.cos(a) * 4, z: p.z + Math.sin(a) * 4 }).then(h => { if (h && valley) valley.noteHire(c.dataset.h); renderBTray(true); buildTray(); updateRoundHud(); }); return; }
  if (c.dataset.sw) { const id = c.dataset.sw; if (swapOK() || round.mode === 'relaxed') { setBuild(false); selectSpecies(id); toast(`⇄ Swapped to ${SPECIES[id].name}`, 1500); setBuild(true); } else toast(`🔒 Only ${SPECIES[id].name} knows how to build this. Swap to ${SPECIES[id].name}!`, 2200); return; }
  if (c.dataset.t) { pickAndPlaceBuilding(c.dataset.t); return; } });
function setBuild(on) {
  if (ADVENTURE && on) return;
  if (!build || on === build.active) return;
  if (on) { if (!playing || paused || shopOpen) return; const p = P[cur]; p.vx = p.vz = 0; bmF.on = false; state.bmPicked = null; build.enter(); renderBTray(true); } else { build.exit(); bmF.on = false; cam.swoop = 0.6; trayMode = 'build'; build.hiring = false; document.body.classList.remove('hireOn'); }
  document.body.classList.toggle('buildOn', on); $('bBuild').classList.toggle('on', on); setActLabel(); cam.pitch = on ? 0.8 : 0.35; if (on) toast('🔨 ' + KID.build, 2600); $('bmHint').textContent = on ? '🔒 ' + KID.build : ''; $('bmHint').classList.toggle('on', on);
}
function toggleBuild() { setBuild(!build.active); }
$('bbExit').onclick = () => setBuild(false); $('bbRot').onclick = () => build.rotate();
$('bbPlace').addEventListener('pointerdown', e => { e.preventDefault(); if (playing && !paused && build.placeGhost()) setBuild(false); });
let whyKey = '';
function updateBuildUi(dt, t) {
  build.aim = bmF.on ? { x: bmF.x, z: bmF.z } : null;
  build.updateGhost(P[cur], cam.yaw, t);
  const ok = build.valid, txt = trayMode === 'hire' ? `🐾 Tap a friend to hire (${helpers.perm()}/${helpers.max()}${helpers.visitors().length ? ' + ⏳' + helpers.visitors().length : ''}). New helpers follow you — 📣 Command to gather.` : ok ? (build.sel === 'home' ? '✓ Tap Home icon (or Place) to upgrade' : '✓ Tap the icon again (or Place) to build here') : '✖ ' + (build.why || '…'); const w = $('bWhy');
  if (whyKey !== txt) { whyKey = txt; w.textContent = txt; } w.classList.toggle('bad', !ok && trayMode !== 'hire'); $('bbPlace').classList.toggle('no', !ok);
  state.bT = (state.bT || 0) - dt; if (state.bT <= 0) { state.bT = 0.25; renderBTray(); updateInfoCard(); }
}

// ---- game flow helpers
function withCur(id, fn) {
  const prev = cur;
  if (id && P[id] && id !== cur) {
    const old = cur; cur = id;
    try { return fn(); } finally { cur = old; }
  }
  return fn();
}
function presentReadyVisuals() {
  if (!playing) return;
  const t = state.sT || 0;
  for (const id of SPECIES_ORDER) {
    const p = P[id], R = riders && riders[id], sp = SPECIES[id];
    if (!p || !sp) continue;
    if (R) { R.position.set(p.x, p.y, p.z); R.rotation.y = p.yaw; }
    if (shadows[id]) placeShadow(id, p, sp);
  }
  const p = P[cur], sp = SPECIES[cur];
  if (p && sp) { updateRing(p, sp, t, 0); updateStamRing(p, sp, t, 0); }
}
function worldTick(dt, st) {
  try { net?.tick?.(0); } catch (e) {}
  const holding = !!(net && net.holding);
  const simLive = playing && !paused && !holding;
  if (holding) {
    // Ready-wait / countdown: freeze simulation (and the level timer) for everyone,
    // but keep bodies, carry/stamina rings and blob shadows posed so their programs
    // compile during the wait (same keys live compiled at level start with no hold).
    presentReadyVisuals();
  } else if (net && net.isClient) {
    // Own-animal prediction; other bodies come from interpolated snaps.
    const local = cur;
    const tweening = zones && zones.tweening && zones.tweening();
    if (!tweening && P[local]) {
      const src = input;
      const frame = src.pollFrame ? src.pollFrame() : { sx: 0, sy: 0, jump: false, cy: cam.yaw };
      stepPlayer(dt, st, local, frame);
    }
  } else if (rts.on) { for (const id of SPECIES_ORDER) stepParked(id, dt, st); }
  else {
    const driven = new Set();
    const list = slots && slots.all ? slots.all() : [];
    if (list.length) {
      for (const slot of list) {
        if (!slot.body || !P[slot.body]) continue;
        const src = slot.src || input;
        const frame = src.pollFrame ? src.pollFrame() : { sx: 0, sy: 0, jump: false, cy: cam.yaw };
        if (frame.dYaw) input.dYaw += frame.dYaw;
        if (frame.dPitch) input.dPitch += frame.dPitch;
        stepPlayer(dt, st, slot.body, frame);
        driven.add(slot.body);
      }
    } else {
      stepPlayer(dt, st);
      driven.add(cur);
    }
    for (const id of SPECIES_ORDER) if (!driven.has(id)) stepParked(id, dt, st);
  }
  coop.update(simLive ? dt : 0, st, cur);
  if (helpers) helpers.update(simLive ? dt : 0, st, simLive && round.running && !round.over);
  if (tiers) tiers.update(simLive ? dt : 0, st, simLive && round.running && !round.over);
  if (hazards) hazards.update(simLive ? dt : 0, st, { playing, paused, p: P[cur], sp: SPECIES[cur], elapsed: round.len * 60 - (round.left || 0), len: round.len });
  if (rivals) rivals.update(simLive ? dt : 0, st, { playing, paused, p: P[cur], lead });
  // Valley heal meter ← bloom %; contests + pack-up
  if (valleySession && simLive && round.running && !round.over) {
    // Heal comes from zone pickups / team lifts / contests — territory bloom retired (t135u).
    if (zones) { zones.update(dt, camera); if (!zones.keyGoalMet()) healAmt = Math.min(healAmt, HEAL_PACKUP - 0.01); }
    if (ADVENTURE && zones && zones.keyGoalMet() && valleySession && !valleySession.ending) {
      if (net && net.isClient) {
        // Host sends complete + Continue; clients credit in onLevelComplete.
      } else {
      valleySession.ending = true; audio.music?.jingle?.(net && net.role ? 'coop' : 'win');
      for (const cid of (crew ? crew.get() : [cur])) crewAnim(cid, 'Celebrate'); // l20r
      const res = zones.result?.() || null, lines = [];
      creditLevelResult(res, valleySession, lines);
      if (res && !res.noStars && !res.kid && res.end) {
        (res.endVoice || res.end.map((_, i) => `${res.id}.end.${String(i + 1).padStart(2, '0')}`)).forEach((vid, i) => {
          if (vid) setTimeout(() => audio.speak(vid), 2600 + (i + 1) * 2600);
        });
      }
      if (net && net.role) {
        try { net.abortReadyWait?.({ keepComplete: true }); } catch (e) {}
        const def = valley.def(res?.id || valleySession.patchId);
        levelFlow?.showComplete?.({
          result: { ...(res || {}), name: def?.name },
          isHost: true,
          onContinue: () => hostContinueLevel(),
        });
      } else {
        lines.forEach((l, i) => setTimeout(() => toast(l, 2800), 2600 + i * 2600));
        setTimeout(() => endValleyPatchWild(), 2600 + lines.length * 2600 + 400);
      }
      }
    }
    if (valley) valley.setHeal(valleySession.patchId, healAmt);
    updateHealUi();
    const def = valley?.def(valleySession.patchId);
    if (healAmt >= HEAL_PACKUP) {
      onb?.note?.('healReady');
      onb?.note?.('packup');
    }
    // contests disabled (t145u) — skip invite/update
    if (packup && !ADVENTURE) packup.update(dt, P[cur]);
  }

  if (items) items.update(simLive ? dt : 0);
  if (looks) looks.update(simLive ? dt : 0, riders[cur], P[cur]);
  if (goals && !ADVENTURE && simLive) goals.update();
  if (onb && simLive) { if (round.stats.builds && Object.keys(round.stats.builds).length) onb.flags.built = 1; if (helpers && helpers.perm && helpers.perm() > 0) onb.flags.hired = 1; onb.update(dt, st); }
  if (simLive && round.running && !round.over) { round.tick(dt); tech.update(dt); }
  if (openWorld && openWorld.active) openWorld.update(simLive ? dt : 0);
}
function frameSim(sdt, t, st) {
  terr.growMul = 0; terr.update(sdt, camera.position, night);
  build.update(playing && !paused ? sdt : 0, t, playing ? P[cur] : null, st);
  // Assist lives here so T.step (sim-idle probes) advances the 30 s game-time timer.
  if (playing) updateAssist(paused ? 0 : sdt, t);
}
let _smK = null, _smV = null, _smS = 0;
function speedMv(m) { if (_smK === m && _smS === adm.speed) return _smV; const f = adm.speed, o = Object.assign({}, m, { run: m.run * f }); if (m.fly) o.fly = Object.assign({}, m.fly, m.fly.speed ? { speed: m.fly.speed * f } : {}); _smK = m; _smS = f; _smV = o; return o; }
const titleP = { x: 0, y: 0, z: 0, floorY: 0, speed: 0, boostT: 0 }; let titleI = 0, titleT = 99;
function titleTarget(dt) {
  titleT += dt; if (titleT > 13) { titleT = 0; titleI = (titleI + 1) % SPECIES_ORDER.length; const n = SPECIES[SPECIES_ORDER[titleI]].nest; titleP.x = n.x; titleP.z = n.z; titleP.y = titleP.floorY = heightAt(n.x, n.z) + 1; }
  return titleP;
}

// ---------- helpers + commander (RTS) view + possess ----------
let helpers = null;
let hazards = null;
let rivals = null;
let goals = null, onb = null, items = null, looks = null;
const rts = { on: false, x: 0, z: 0, h: 95, cx: 0, cz: 0, ch: 20, sel: [], own: null, boxMode: false, ptrs: new Map(), pinch0: 0, h0: 0, possessed: null, saved: null, lastTapT: 0, lastTapU: null, keys: {}, mouse: null, cardT: 0 };
const rtsRay = new THREE.Raycaster(), rtsV = new THREE.Vector3(), rtsN = new THREE.Vector2();
const ownRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); ownRing.visible = false; ownRing.renderOrder = 8; scene.add(ownRing);
const pingRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); pingRing.renderOrder = 8; scene.add(pingRing); let pingT = 9;
const clampH = h => Math.max(28, Math.min(200, h));
function enterRts() { return; } // RTS overview removed: orders live on the Command wheel
function _enterRtsOld() {
  if (!playing || paused || round.over || rts.on) return;
  if (rts.possessed) releaseHelper();
  rts.on = true; const p = P[cur]; rts.x = rts.cx = p.x; rts.z = rts.cz = p.z; rts.ch = 14; rts.h = rts.h || 95;
  document.body.classList.add('rts'); $('bRts').classList.add('on'); syncPause(); input.sx = input.sy = 0;
  if (build.active) build.aim = { x: rts.x, z: rts.z };
  setSelection([], null); toast(isMobile ? '📣 Command · use the Command wheel to send helpers' : '📣 Command · use the Command wheel (or C) to send helpers', 2800);
}
function exitRts(quiet) {
  if (!rts.on) return; rts.on = false; setSelection([], null); boxHide(); rts.ptrs.clear();
  document.body.classList.remove('rts'); $('bRts').classList.remove('on'); build.aim = null; cam.swoop = 1.3; syncPause();
  if (!quiet) toast(`${SPECIES[cur].emoji} Back to your ${SPECIES[cur].name}`, 1800);
}
function toggleRts() { if (rts.on) exitRts(); else enterRts(); }
function possessHelper(h) {
  if (!h || !playing) return; if (h.visitor) { toast('⏳ Visitors help on their own for a little while'); return; } if (rts.possessed) releaseHelper();
  const s = h.sp, p = P[s];
  rts.saved = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, carried: p.carried, sp: s };
  p.x = h.x; p.z = h.z; p.y = Math.max(h.y, world.phys.floor(h.x, h.z, h.y + 2, 3).y); p.vx = p.vz = p.vy = 0; p.yaw = h.yaw; p.carried = Math.min(abOf(s).cap, Math.floor(h.carry)); p.goto = null;
  h.possessed = true; h.carry = 0; h.sel = false; rts.possessed = h;
  if (rts.on) exitRts(true);
  selectSpecies(s); cam.fx = p.x; cam.fz = p.z; cam.fy = p.y; cam.yaw = p.yaw; cam.swoop = 1.4;
  document.body.classList.add('possess'); buildTray(); toast(`🎮 You’re playing your ${SPECIES[s].name} helper · tap the bar to go back`, 3000);
}
function releaseHelper() {
  const h = rts.possessed; if (!h) return; const o = rts.saved, p = P[o.sp];
  h.x = p.x; h.z = p.z; h.y = p.y; h.yaw = p.yaw; h.carry = Math.min(h.cap, p.carried || 0); h.possessed = false; h.st = h.carry >= h.cap ? 'home' : 'seek'; h.timer = 0;
  p.x = o.x; p.y = o.y; p.z = o.z; p.yaw = o.yaw; p.carried = o.carried; p.vx = p.vz = p.vy = 0;
  rts.possessed = null; rts.saved = null; document.body.classList.remove('possess'); buildTray(); updateHud();
}
function setSelection(list, own) {
  for (const h of rts.sel) h.sel = false; rts.sel = list.filter(h => !h.possessed); for (const h of rts.sel) h.sel = true; rts.own = own || null; if (list.length || own) rts.bsel = null; rts.cardT = 0; renderSelCard();
}

const LEAD_ICON = s => (import.meta.env.BASE_URL || './') + `ui/online/lead/lead-${s}.png`;
function styleOfBody(id) {
  const cls = CLASS_OF[id];
  const pl = (lobby && lobby.players || []).find(p => p.cls === cls);
  if (pl && pl.style) return pl.style;
  return id === 'bear' ? 'p1' : id === 'raccoon' ? 'p2' : 'p3';
}
function syncHostOnlyBadges() {
  const on = !!(net && net.isClient);
  const src = (import.meta.env.BASE_URL || './') + 'ui/online/host/badge-host-only.png';
  const place = (el) => {
    if (!el) return;
    let b = el.querySelector(':scope > .olHostOnlyBadge');
    if (!on) { if (b) b.remove(); el.classList.remove('olHostOnlyCtrl'); return; }
    if (!b) {
      b = document.createElement('img');
      b.className = 'olHostOnlyBadge';
      b.alt = 'Only the host can start a level';
      el.appendChild(b);
    }
    if (b.getAttribute('src') !== src) b.src = src;
    el.classList.add('olHostOnlyCtrl');
  };
  place($('vGo'));
}
const escortLeadEls = [];
function tickEscortLead() {
  const online = !!(net && net.role);
  const list = (online && zones && zones.escortLead) ? (zones.escortLead() || []) : [];
  let n = 0;
  for (const b of list) {
    if (!b || !b.following || b.hide || !b.leadBody) continue;
    let el = escortLeadEls[n];
    if (!el) {
      el = document.createElement('img');
      el.className = 'olLeadMark';
      el.alt = '';
      document.body.appendChild(el);
      escortLeadEls[n] = el;
    }
    const style = styleOfBody(b.leadBody);
    const src = LEAD_ICON(style);
    if (el.getAttribute('src') !== src) el.src = src;
    const y = (b.y != null ? b.y : 0) + 1.6;
    const s = worldToScreen(b.x, y, b.z);
    el.style.display = s.ok ? 'block' : 'none';
    if (s.ok) { el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; }
    n++;
  }
  for (let i = n; i < escortLeadEls.length; i++) if (escortLeadEls[i]) escortLeadEls[i].style.display = 'none';
}

function worldToScreen(x, y, z) { rtsV.set(x, y, z).project(camera); return { x: (rtsV.x + 1) / 2 * innerWidth, y: (1 - rtsV.y) / 2 * innerHeight, ok: rtsV.z < 1 }; }
function groundAt(sx, sy) {
  rtsN.set(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2); rtsRay.setFromCamera(rtsN, camera); const o = rtsRay.ray.origin, d = rtsRay.ray.direction;
  if (d.y > -0.01) return { x: rts.x, z: rts.z }; let t = (o.y - 0) / -d.y;
  for (let i = 0; i < 6; i++) { const x = o.x + d.x * t, z = o.z + d.z * t; t = (o.y - Math.max(heightAt(x, z), -1.6)) / -d.y; }
  return { x: o.x + d.x * t, z: o.z + d.z * t };
}
function pickUnit(sx, sy) {
  let best = null, bd = 38;
  for (const h of helpers.list) { if (h.possessed) continue; const q = worldToScreen(h.x, h.y + 1, h.z); const d = Math.hypot(q.x - sx, q.y - sy); if (q.ok && d < bd) { bd = d; best = { h }; } }
  for (const id of SPECIES_ORDER) { if (!swapOK() && id !== cur) continue; const p = P[id]; const q = worldToScreen(p.x, p.y + 1, p.z); const d = Math.hypot(q.x - sx, q.y - sy) + 4; if (q.ok && d < bd) { bd = d; best = { own: id }; } }
  return best;
}
function ping(x, z, col) { pingRing.position.set(x, Math.max(heightAt(x, z), -1.6) + 0.3, z); pingRing.material.color.set(col); pingT = 0; }
function rtsCommand(g) {
  const B = world.blooms; let depot = null, bloom = -1, bd = 5.5;
  for (const p of build.placed) if (p.type === 'storage' && Math.hypot(p.x - g.x, p.z - g.z) < 4.5) depot = { x: p.x, z: p.z, r: 3.2, name: 'Acorn Larder' };
  for (const id of SPECIES_ORDER) { const n = nests[id]; if (!depot && Math.hypot(n.x - g.x, n.z - g.z) < 8) depot = { x: n.x, z: n.z, r: 7.5, name: SPECIES[id].name + ' home' }; }
  if (!depot) B.query(g.x, g.z, 5.5, i => { const d = Math.hypot(B.x[i] - g.x, B.z[i] - g.z); if (d < bd) { bd = d; bloom = i; } });
  const n = rts.sel.length;
  if (n) {
    if (depot) { for (const h of rts.sel) helpers.command(h, 'depot', depot); ping(depot.x, depot.z, 0xffd27a); toast(`🧺 ${n > 1 ? n + ' helpers' : helpers.label(rts.sel[0])} will deliver to the ${depot.name}`, 2200); }
    else if (bloom >= 0) { for (const h of rts.sel) helpers.command(h, 'gather', g.x, g.z); ping(g.x, g.z, 0x7dffb0); toast(`🌼 Gather around here (each helper picks its own food)`, 2200); }
    else { for (const h of rts.sel) helpers.command(h, 'move', g.x, g.z); ping(g.x, g.z, 0xffffff); }
  }
  if (rts.own) { P[rts.own].goto = { x: g.x, z: g.z }; ping(g.x, g.z, 0xffd23f); }
  audio.blip(3); rts.cardT = 0;
}
function rtsTap(sx, sy, right, mouse) {
  const u = right ? null : pickUnit(sx, sy), g = groundAt(sx, sy), now = performance.now();
  if (u) {
    const same = rts.lastTapU && (u.h ? rts.lastTapU.h === u.h : rts.lastTapU.own === u.own) && now - rts.lastTapT < 380; rts.lastTapU = u; rts.lastTapT = now;
    if (same) { if (!swapOK()) { if (u.own === cur) exitRts(true); return; } if (u.h) possessHelper(u.h); else { exitRts(true); selectSpecies(u.own); } return; }
    if (u.h) { if (mouse && rts.shift) setSelection(rts.sel.includes(u.h) ? rts.sel.filter(q => q !== u.h) : [...rts.sel, u.h], null); else setSelection([u.h], null); } else setSelection([], u.own);
    audio.blip(2); return;
  }
  if (build.active && !build.hiring && !right) { build.aim = g; return; }
  if (!rts.sel.length && !rts.own) { const b = g && !right ? build.nearest(g.x, g.z, 3.5) : null; rts.bsel = b; rts.cardT = 0; renderSelCard(); if (b) { audio.blip(2); ping(b.x, b.z, 0xffd27a); } return; }
  if (mouse && !right) { setSelection([], null); return; }
  rtsCommand(g);
}
function boxShow(q) { const b = $('selBox'), x = Math.min(q.x0, q.x), y = Math.min(q.y0, q.y); b.style.cssText = `display:block;left:${x}px;top:${y}px;width:${Math.abs(q.x - q.x0)}px;height:${Math.abs(q.y - q.y0)}px`; }
function boxHide() { $('selBox').style.display = 'none'; }
function boxSelect(q) {
  const x0 = Math.min(q.x0, q.x), x1 = Math.max(q.x0, q.x), y0 = Math.min(q.y0, q.y), y1 = Math.max(q.y0, q.y);
  const got = helpers.list.filter(h => { if (h.possessed) return false; const s = worldToScreen(h.x, h.y + 1, h.z); return s.ok && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; });
  setSelection(got, null); if (got.length) { audio.blip(2); toast(`🐾 ${got.length} helper${got.length > 1 ? 's' : ''} selected`, 1400); }
}
function panBy(dx, dy) { const wpp = 2 * rts.h * Math.tan(camera.fov * Math.PI / 360) / innerHeight; rts.x -= dx * wpp; rts.z -= dy * wpp; const r = Math.hypot(rts.x, rts.z), L = WORLD_R; if (r > L) { rts.x *= L / r; rts.z *= L / r; } }
{
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => {
    if (!rts.on || paused) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    const q = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, btn: e.button, mouse: e.pointerType === 'mouse', moved: false, box: false };
    rts.shift = e.shiftKey; rts.ptrs.set(e.pointerId, q);
    if (rts.ptrs.size === 2) { const [a, b] = [...rts.ptrs.values()]; rts.pinch0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; rts.h0 = rts.h; for (const k of rts.ptrs.values()) { k.moved = true; k.box = false; clearTimeout(k.lp); } boxHide(); return; }
    if (q.mouse ? q.btn === 0 : rts.boxMode) q.box = true;
    else if (!q.mouse) q.lp = setTimeout(() => { if (!q.moved && rts.ptrs.get(e.pointerId) === q) { q.box = true; navigator.vibrate?.(12); } }, 420);
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') rts.mouse = { x: e.clientX, y: e.clientY };
    const q = rts.ptrs.get(e.pointerId); if (!rts.on || !q) return;
    const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
    if (!q.moved && Math.hypot(q.x - q.x0, q.y - q.y0) > 9) { q.moved = true; if (!q.box) clearTimeout(q.lp); }
    if (rts.ptrs.size >= 2) { const [a, b] = [...rts.ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1; rts.h = clampH(rts.h0 * rts.pinch0 / d); panBy(dx / 2, dy / 2); return; }
    if (q.box) { if (q.moved) boxShow(q); return; }
    if (q.moved && (!q.mouse || q.btn !== 0)) panBy(dx, dy);
  });
  const up = e => {
    const q = rts.ptrs.get(e.pointerId); if (!q) return; rts.ptrs.delete(e.pointerId); clearTimeout(q.lp); if (!rts.on) return;
    if (q.box && q.moved) { boxSelect(q); boxHide(); return; } boxHide();
    if (q.moved || rts.ptrs.size > 0 || e.type === 'pointercancel') return;
    rtsTap(q.x, q.y, q.mouse && q.btn === 2, q.mouse);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (!rts.on) return; e.preventDefault(); rts.h = clampH(rts.h * (1 + Math.max(-0.3, Math.min(0.3, e.deltaY * 0.0012)))); }, { passive: false });
  cv.addEventListener('pointerleave', () => { rts.mouse = null; });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); rts.keys[k] = true; if (k === 'c' && !ADVENTURE && playing && !paused && !e.repeat && wheels) wheels.sticky('cmd'); });
  addEventListener('keyup', e => { rts.keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { rts.keys = {}; });
}
function rtsCamera(dt) {
  const k = 1 - Math.exp(-6 * dt); rts.cx += (rts.x - rts.cx) * k; rts.cz += (rts.z - rts.cz) * k; rts.ch += (rts.h - rts.ch) * (1 - Math.exp(-3 * dt));
  const gy = Math.max(-1.6, heightAt(rts.cx, rts.cz)), H = rts.ch;
  camera.position.set(rts.cx, gy + H, rts.cz + H * 0.42); tmpV.set(rts.cx, gy, rts.cz); camera.lookAt(tmpV);
  const fov = innerWidth / innerHeight < 1 ? 62 : 50; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = cam.fov = fov; camera.updateProjectionMatrix(); }
  scene.fog.near = Math.max(scene.fog.near, H * 1.4); scene.fog.far = Math.max(scene.fog.far, H * 3 + 120);
  cam.fx = rts.cx; cam.fz = rts.cz; cam.fy = gy;
}
function rtsUpdate(dt) {
  if (!rts.on) { rts.cardT -= dt; if (rts.cardT <= 0) { rts.cardT = 0.3; renderSelCard(); } }
  pingT += dt; pingRing.material.opacity = Math.max(0, 0.9 - pingT * 0.9); pingRing.scale.setScalar(1.5 + pingT * 4);
  const ow = rts.on && rts.own; ownRing.visible = !!ow; if (ow) { const p = P[rts.own], sz = SPECIES[rts.own].size; ownRing.position.set(p.x, Math.max(heightAt(p.x, p.z), -1.6) + 0.25, p.z); ownRing.scale.setScalar(sz * 0.9 + 0.8); }
  if (!rts.on) { $('possBar').classList.toggle('on', !!rts.possessed); return; }
  if (!paused) {
    const K = rts.keys, sp = rts.h * 0.9 * dt / (2 * rts.h * Math.tan(camera.fov * Math.PI / 360) / innerHeight);
    let px = (K['d'] || K['arrowright'] ? 1 : 0) - (K['a'] || K['arrowleft'] ? 1 : 0), pz = (K['s'] || K['arrowdown'] ? 1 : 0) - (K['w'] || K['arrowup'] ? 1 : 0);
    const m = rts.mouse; if (m && !rts.ptrs.size) { const E = 10; if (m.x < E) px = -1; else if (m.x > innerWidth - E) px = 1; if (m.y < E) pz = -1; else if (m.y > innerHeight - E) pz = 1; }
    if (px || pz) panBy(-px * sp, -pz * sp);
  }
  rts.cardT -= dt; if (rts.cardT <= 0) { rts.cardT = 0.25; renderSelCard(); }
}
let selKey = '';
function nearBuilding(r) { const p = P[cur]; let best = null, bd = r; for (const q of build.placed) { if (q.type === 'home') continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } } return best; }
function renderSelCard() {
  const c = $('selCard'); let html = '';
  if (rts.on && rts.sel.length === 1) { const h = rts.sel[0]; html = `<div class="pt">${SPECIES[h.sp].emoji}</div><div class="tx"><b>${SPECIES[h.sp].name} helper</b><small>${helpers.jobText(h)}</small><small>Carrying ${RES_ICON[h.res]} ${Math.floor(h.carry)}/${h.cap}${h.depot ? ' · to ' + h.depot.name : ''}</small></div>`; }
  else if (rts.on && rts.sel.length > 1) { const by = {}; for (const h of rts.sel) by[h.sp] = (by[h.sp] || 0) + 1; html = `<div class="pt">🐾</div><div class="tx"><b>${rts.sel.length} helpers</b><small>${Object.entries(by).map(([s, n]) => SPECIES[s].emoji + '×' + n).join(' ')}</small><small>Carrying ${rts.sel.reduce((a, h) => a + Math.floor(h.carry), 0)} things</small></div>`; }
  else if (rts.on && rts.own) { const p = P[rts.own]; html = `<div class="pt">${SPECIES[rts.own].emoji}</div><div class="tx"><b>Your ${SPECIES[rts.own].name}${rts.own === lead ? ' ★' : ''}</b><small>${p.goto ? 'Walking to a spot' : 'Resting'}</small><small>Carrying ${RES_ICON[RES_OF[rts.own]]} ${p.carried}/${abOf(rts.own).cap}</small></div>`; }
  if (html && rts.sel.length <= 1) { const id = rts.sel.length ? rts.sel[0].sp : rts.own; html += barsHtml(id); }
  const nb = playing && build && !build.active && !rts.on ? nearBuilding(4.5) : null; if (nb !== rts.dism) rts.dism = undefined; rts.bsel = nb && nb !== rts.dism ? nb : null; const bsel = rts.bsel;
  if (!html && bsel) { html = buildingCard(bsel); }
  else if (html) html += `<div class="bt">${swapOK() ? '<button data-a="ctl">🎮 Control</button>' : ''}${rts.sel.length ? '<button data-a="auto">🔄 Auto</button>' : ''}<button data-a="tech">🧬</button><button data-a="x">✕</button></div>`;
  const any = !!html;
  if (html !== selKey) { selKey = html; c.innerHTML = html; } c.classList.toggle('on', any);
}
$('selCard').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; audio.blip(2);
  if (a === 'ctl') { if (rts.sel.length) possessHelper(rts.sel[0]); else if (rts.own) { const id = rts.own; exitRts(true); selectSpecies(id); } }
  else if (a === 'auto') { for (const h of rts.sel) helpers.command(h, 'auto'); toast('🔄 Back to gathering on their own', 1600); }
  else if (a === 'tech') openTech(rts.sel.length ? rts.sel[0].sp : rts.own);
  else if (a === 'up') { if (rts.bsel) build.upgrade(rts.bsel); selKey = ''; }
  else if (a === 'inv') { if (rts.bsel) helpers.invite(rts.bsel).then(() => { selKey = ''; updateRoundHud(true); }); selKey = ''; }
  else { setSelection([], null); rts.dism = rts.bsel; rts.bsel = null; } renderSelCard(); });
$('rsAll').onclick = () => { setSelection(helpers.list.slice(), null); toast(helpers.list.length ? `🐾 All ${helpers.list.length} helpers selected · tap where they should work` : '🐾 No helpers yet: 🔨 → 🐾 Hire', 2200); };
$('rsBox').onclick = () => { rts.boxMode = !rts.boxMode; $('rsBox').classList.toggle('on', rts.boxMode); toast(rts.boxMode ? '⬚ Drag to draw a selection box' : 'Drag to pan', 1400); };
$('rsPlay').onclick = () => exitRts();

$('possBar').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (playing && !paused) releaseHelper(); });

// ---------- boot ----------
async function boot() {
  resize();
  const nestInfo = SPECIES_ORDER.map(id => SPECIES[id].nest);
  setLoad(0.05, 'Loading creatures…'); await loadMany(NEEDED, p => setLoad(0.05 + p * 0.2));
  setLoad(0.3, 'Growing the meadow…');
  DCL.W[0] = scene.children.length; setLodLite(ADVENTURE); world = await buildWorld(scene, { quality: QUALITY, nests: nestInfo, renderer, lite: ADVENTURE, tier: look && look.tier }); resize(); DCL.W[1] = scene.children.length;
  openWorld = createOpenWorld({ scene, heightAt, world, camera, renderer, look, toast: (a, b) => toast(a, b), journalUnlock, audio, getP: () => P[cur], getFriends: () => { try { return (typeof followerIds === 'function' ? followerIds() : []).map(id => P[id]).filter(Boolean); } catch (e) { return []; } }, worldToScreen: (x, y, z) => worldToScreen(x, y, z), getTier: () => look && look.tier, keep: () => {
    const a = [];
    if (world?.ground) a.push(world.ground);
    if (world?.water) a.push(world.water);
    if (world?.grass) a.push(world.grass);
    const members = (crew && crew.get && crew.get()) || ['bee', 'raccoon', 'bear'];
    for (const id of members) {
      if (riders && riders[id]) a.push(riders[id]);
      if (typeof shadows !== 'undefined' && shadows[id]) a.push(shadows[id]);
      if (typeof marks !== 'undefined' && marks[id]) a.push(marks[id]);
    }
    try { const id = typeof cur !== 'undefined' ? cur : members[0]; if (nests && nests[id] && nests[id].root) a.push(nests[id].root); } catch (e) {}
    try { if (homeInd) { if (homeInd.pip) a.push(homeInd.pip); if (homeInd.arrow) a.push(homeInd.arrow); if (homeInd.assist) a.push(homeInd.assist); } } catch (e) {}
    return a;
  } });

  setLoad(0.7, 'Waking the pollinators…');
  riders = await buildRiders(scene); gearFx = createGear(scene, riders); for (const id of SPECIES_ORDER) gearFx.set(id, save.gear[id].t); DCL.AMB[0] = scene.children.length; ambient = await buildAmbient(scene, world, QUALITY); groundAmb = buildGroundAmbient(scene, world, QUALITY); DCL.AMB[1] = scene.children.length;
  setLoad(0.85, 'Building nests…'); DCL.NEST[0] = scene.children.length; nests = await buildNests(scene);
  for (const id of SPECIES_ORDER) nests[id].set(save.units[id] || 0, false);
  meadow = await buildMeadow(scene, nests, save); state.meadow = meadow; DCL.NEST[1] = scene.children.length;
  for (const id of SPECIES_ORDER) { meadow.setUnits(id, nests[id].units, false); meadow.setStage(id, nests[id].stage); }
  // stars + moon
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const u = Math.random(), v = Math.random() * 0.9 + 0.1, th = u * 6.283, ph = Math.acos(v); sp[i * 3] = 560 * Math.sin(ph) * Math.cos(th); sp[i * 3 + 1] = 560 * Math.cos(ph); sp[i * 3 + 2] = 560 * Math.sin(ph) * Math.sin(th); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.visible = false; scene.add(stars);
  moon = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xf4f0d8, transparent: true, opacity: 0, fog: false, depthWrite: false })); moon.position.set(-250, 260, -380); moon.lookAt(0, 0, 0); moon.visible = false; scene.add(moon);
  fx = buildFx(); world.platforms.setCollected(save.dew); ringMesh = buildRing(); stamMesh = buildStamRing();
  for (const id of SPECIES_ORDER) {
    riders[id].visible = true; riders[id].rotation.order = 'YXZ';
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); sh.rotation.x = -Math.PI / 2; scene.add(sh); shadows[id] = sh;
    const mk = badge(SPECIES[id].emoji, 3.0); mk.visible = false; scene.add(mk); marks[id] = mk;
  }
  for (const id of SPECIES_ORDER) { baseRiders[id] = riders[id]; riders[id].userData.isAnimal = true; riders[id].userData.pastel = 0.15; }
  await applySkins();
  round = createRound(); round.reset(settings.len); round.onEnd = showResults;
  DCL.TERR[0] = scene.children.length; terr = await createTerritory(scene, { heightAt, nestPts: nestInfo.map(n => [n.x, n.z]), quality: QUALITY });
  tech = createTech({ round, toast, lead: () => lead, price: t => price(t), sfx: k => audio.sample(k, 0.4) }); tech.onChange = () => { for (const k in abCache) abCache[k] = null; if (techOpen) renderTech(); if (build && build.active) renderBTray(true); updateRoundHud(true); };
  build = await createBuild(scene, { territory: terr, heightAt, phys: world.phys, nests, SPECIES, round, fx, toast, audio, cur: () => cur, price: t => price(t), allowed: t => t === 'home' || (CATALOG[t] && CATALOG[t].sp === cur), spName: id => SPECIES[id] ? SPECIES[id].name : id, techBuilds: () => tech.g().builds, gardenMul: () => 1 + tech.g().garden });
  if (savedR) { if (savedR.lead && SPECIES[savedR.lead]) lead = savedR.lead; tech.restore(savedR.tech); round.restore(savedR); const rf = build.restore(savedR.build); if (rf) round.addRes('p', rf); }
  DCL.TERR[1] = scene.children.length; zones = createZones(scene, { look, easy: () => easyOn(), reduceMotion: () => reduceOn(), phys: world.phys, heightAt, meadowHeightAt, setZoneHeight, toast: (a, b) => toast(a, b), actTip, audio, getP: () => P[cur], cur: () => cur, driven: () => { const d = (slots.driven() || []).slice(); if (net && net.isHost && net.remoteBodies) { for (const id of net.remoteBodies()) if (id && !d.includes(id)) d.push(id); } return d; }, crewIds: () => crew ? crew.get() : [], parked: id => P[id], camYaw: y => { cam.yaw = y; }, onPick: () => { round.addRes('p', 1); updateRoundHud?.(true); crewAnim(cur, 'Pickup'); }, onAct: (act, who) => crewAnim(who || cur, ACT_CLIP[act] || 'Interact'), speciesName: id => `${skinEm(id)} ${skinName(id)}`, getHeal: () => healAmt, fx: (x, y, z) => fx && fx.burst(x, y, z, 24, 6), helpers: () => helpers ? helpers.list : [], addHeal: n => { if (valleySession) { healAmt = Math.min(1, healAmt + n); valley?.setHeal(valleySession.patchId, healAmt); updateHealUi(); } }, setNight: v => setNight(v, true), setTime: (mode, auto) => setTimeOfDay(mode, auto), holdClock, onSneak: v => { const b = $('bSneak'); if (b) { b.classList.toggle('on', !!v); b.setAttribute('aria-pressed', v ? 'true' : 'false'); b.querySelector('b').textContent = v ? 'Sneaking' : 'Sneak'; } }, onGear: () => renderCrewDock(), friends: () => valley ? valley.friends() : [], onHub: k => onHubStation(k), settings: () => settings, isNetClient: () => !!(net && net.isClient), swoop: () => { cam.swoop = 0.9; }, onNetEvent: ev => net?.onHostEvent?.(ev) });
  // Each critter is pastel-styled and linked before its first frame: unstyled it would link once,
  // then again as |presetB when the periodic restyle reaches it (a double compile mid-play).
  critters = createCritters(scene, { heightAt, tier: () => look.tier, getPlayer: () => (playing && !paused ? P[cur] : null), onSpot: k => critterSpotted(k), prep: obj => { look.styleScene({ children: [obj] }); if (typeof renderer.compile === 'function') renderer.compile(obj, camera, scene); } });
  DCL.HELP[0] = scene.children.length; helpers = createHelpers(scene, { world, heightAt, nests, round, territory: terr, fx, toast, build, adm, audio, tech: () => tech, price: t => price(t), night: () => night, onDeliver: (sp, amt) => bonusRes(sp, amt), spdMul: () => tiers ? tiers.helperMul() : 1, voice: (sp, v, g) => voice(sp, v, g), player: () => P[cur] });
  tiers = createTiers(scene, { camSettled: () => !!cam.settled && P[cur] && Math.hypot(P[cur].x - cam.sx, P[cur].z - cam.sz) <= 3, adventure: () => ADVENTURE && !!valleySession && valleySession.patchId !== HUB_ID, /* l20i: per level at runtime; the meadow hub keeps its dew clusters */
    hubDew: () => { if (!inHub() || !zones?.homePos) return null; const h = zones.homePos(); return h ? { x: h.x + 3.5, z: h.z + 9.5 } : null; }, /* l20j: hub dew cluster on the open glade (local 3.5, 3.5): ahead of the spawn camera, >2 m from the spawn spot (4,-2) so it is not auto-collected, clear of the banners (±3, 8.5), Trail Board (0,10) and Pond Dock (7.5,7) */ heightAt, round, fx, toast, audio, build, helpers: () => helpers, player: () => P[cur], cur: () => cur, nests, terr,
    ping: (x, z, c) => ping(x, z, c || 0xc77dff), setNight: v => { if (curNight !== v) setNight(v); }, nocturnal: () => !!SPECIES[cur].nocturnal,
    deposit: () => nestCheck(P[cur], SPECIES[cur], state.sT || 0, true), gatherAt: r => gather(P[cur], SPECIES[cur], state.sT || 0, r, true, true),
    addStep: (x, y, z) => { world.solids.push({ type: 'cyl', x, z, r: 1.1, y0: y - 1, top: y + 1.4, kind: 'decor' }); fx.burst(x, y + 1, z, 10, 3); }, yaw: () => P[cur].yaw, onChange: () => updateRoundHud(true) });
  if (savedR && savedR.tiers) tiers.restore(savedR.tiers);
  hazards = await createHazards(scene, {
    onSnag: () => tiers && tiers.onSnag && tiers.onSnag(P[cur]),
    heightAt, phys: world.phys, nests, round, toast, audio, fx, terr,
    journal: (k, lab) => journalUnlock(k, lab),
    homeLv: () => build.homeLv,
    cap: () => abOf(cur).cap,
    onPickup: () => updateHud(),
    jumpPressed: () => input.jumpPressed || input.jump,
    actPressed: () => input.actPressed,
  });
  rivals = await createRivals(scene, {
    heightAt, phys: world.phys, nests, round, toast, audio, fx, terr, adm,
    onHud: () => updateHud(),
    worldToScreen, cur: () => cur, leadId: () => lead,
  });
  valley = createValley({ toast });
  crew = createCrew({
    valley,
    lead: () => lead,
    canSwap: (id) => onlineOwnsBody(id),
    onSwap: (id) => {
      if (!playing || !swapOK()) return;
      if (!onlineOwnsBody(id)) return;
      selectSpecies(id);
      lead = id; // portrait lead follows active crew member in valley
      renderCrewDock();
      onb?.note?.('crewSwap');
      audio.sample?.('ui/select-pop', 0.35);
      toast(`${skinEm(id)} ${skinName(id)}`, 900);
    },
  });
  crew.loadFromValley();
  contests = createContests({
    toast, audio, round, valley, crew,
    cur: () => cur,
    onContestWin: (bonus) => {
      if (!valleySession) return;
      healAmt = Math.min(1, healAmt + bonus);
      valley.setHeal(valleySession.patchId, healAmt);
      updateHealUi();
      audio.sample?.('contest/win-jingle', 0.55);
    },
  });
  packup = createPackUp({
    toast, audio, fx, round, build, valley,
    playBurst: playPackupBurst,
    valleySession: () => valleySession,
    heal: () => healAmt,
    worldToScreen,
    onPackStart: () => {
      document.body.classList.remove('packReady');
      onb?.note?.('packup');
      // loop bed while packing (EXT_SFX + AAC fallback via audio.startLoop)
      try { audio.startLoop?.('valley/packup-loop', 0.35); } catch (e) {}
    },
    onPackDone: () => {
      try { audio.stopLoop?.('valley/packup-loop'); } catch (e) {}
      audio.sample?.('valley/packup-done-chime', 0.55);
      audio.sample?.('valley/patch-complete-wild', 0.6);
      endValleyPatchWild();
    },
  });

  items = createItems({ save, persist, toast, audio, onHud: () => updateHud() });
  onb = createOnboarding({ save, persist, toast, audio, hasBests: () => Object.keys(bests()).length > 0 || Object.keys(save.journal || {}).length > 0, round: () => round });
  // Settings and admin "Reset tips" share this: onboarding beats plus first-time interaction kinds.
  const _resetTips = onb.reset; onb.reset = () => { resetInteractTips(); _resetTips(); };
  goals = createGoals({
    round, toast, audio,
    terr: () => terr, techCount: () => tech.count(),
    homeLv: () => build.homeLv[lead] || 1,
    nestStage: () => nests[lead]?.stage || 0,
    journalN: () => Object.keys(save.journal || {}).length,
    lead: () => lead,
    giveJumbo: n => items.give('jumbo', n),
    activateJumbo: () => { if (items && items.count('jumbo') > 0) items.useJumbo(); },
    grantBurst: (n = 14) => {
      const keys = ['n', 'f', 'w', 'h'];
      const each = Math.max(4, Math.round(n / 2));
      for (const k of keys) round.addRes(k, each);
      toast(`📦 Resource burst! +${each} ${keys.map(k => RES_ICON[k]).join('')}`, 2800);
      updateRoundHud?.(true); updateHud?.();
    },
    grantHelper: async () => {
      if (!helpers || ADVENTURE) return null;
      if (helpers.perm() >= helpers.max()) {
        toast('🐾 Crew full — helper gift becomes a resource burst', 2600);
        for (const k of ['n', 'f', 'w', 'h']) round.addRes(k, 10);
        updateRoundHud?.(true); return null;
      }
      const opts = HIRE_ORDER.filter(s => s !== lead);
      const sp = opts[(Math.random() * opts.length) | 0] || HIRE_ORDER[0];
      const p = P[cur] || nests[lead];
      const a = Math.random() * 6.28;
      const h = await helpers.spawnFree(sp, (p?.x || 0) + Math.cos(a) * 5, (p?.z || 0) + Math.sin(a) * 5);
      buildTray(); updateRoundHud?.(true);
      return h;
    },
    grantVisitor: async () => {
      if (!helpers || ADVENTURE) return null;
      const pool = ['butterfly', 'hummingbird', 'bee', 'robin', 'raccoon', 'opossum'];
      const sp = pool[(Math.random() * pool.length) | 0];
      const p = P[cur] || nests[lead];
      const h = await helpers.grantVisitor(sp, p, round.mode === 'relaxed' || round.free ? 100 : 85);
      if (!h) {
        toast('🎟️ Crew full — visitor gift becomes a resource burst', 2600);
        for (const k of ['n', 'f', 'w', 'h']) round.addRes(k, 8);
      }
      buildTray(); updateRoundHud?.(true); return h;
    },
    grantLooks: (n = 1) => { if (looks) looks.grantPlay?.(n); },
    grantHat: (id) => { if (looks) looks.grantPlay?.(1); /* cosmetic hat ids unlock via looks play stars for now */ toast(id ? `👒 Style progress toward ${id}` : '✨ Looks unlock!', 2200); },
    onGoalReward: (def, reward) => { if (looks) looks.grantPlay?.(1); },
  });
  looks = createCosmetics({
    save, persist, toast, audio, fx, bests,
    rider: () => riders[cur],
    player: () => P[cur],
  });
  looks.apply(riders[cur]);

  if (savedR && savedR.helpers) await helpers.restore(savedR.helpers);
  const E = { world, heightAt, P, roundDone, SPECIES, save, persist, fx, audio, toast, camera, night: () => night, updateHud,
    stickCost: () => abOf('opossum').fx.build ? 1 : 2,
    reward(id, def, first) { if (round.running) { round.add('team', first ? 150 : 60); if (first) round.stats.pages++; } const z = coop && coop.puzzles.find(q => q.def.id === id); z && meadow.bloomPuzzle(z.S.id, true); audio.music.jingle('clear'); refreshJournalBadge(); $('bJournal').classList.add('pulse'); },
    onJournal(pz) { refreshJournalBadge(); renderJournal && $('journal').classList.contains('on') && renderJournal(); } };
  coop = FEATURES.teamFoods ? buildCoop(scene, E) : { puzzles: [], update() {}, onAction() { return false; }, tryPush() {}, suggestion() { return null; } };
  if (!FEATURES.teamFoods) { const b0 = document.querySelector('#jTabs button[data-t="0"]'); if (b0) b0.style.display = 'none'; } state.E = E; refreshJournalBadge();
  for (const z of coop.puzzles) if (z.done) meadow.bloomPuzzle(z.S.id, false);
  for (const id of SPECIES_ORDER) { const U = riders[id].userData; if (!SPECIES[id].ground && U.box) U.body.position.y = -U.box.min.y; }
  babies = buildBabies(scene, riders, nests); DCL.HELP[1] = scene.children.length; babies.sync(); if (babies.list.length) { save.journal['m:baby'] = save.journal['m:baby'] || { t: Date.now() }; }
  selectSpecies(SPECIES.hasOwnProperty(save.species) ? save.species : 'bee', true);
  weather = buildWeather(scene);
  installFallbackHooks({ scene, look, sky: look.sky, grass: world && world.grass, motes: look.motes, renderer, ringMesh, stamMesh, weather });
  if (SPECIES[cur].nocturnal !== (nightOf(clock.t) > 0.5)) setNight(SPECIES[cur].nocturnal, true);
  curNight = nightOf(clock.t) > 0.5; $('bNight').textContent = curNight ? '☀️ Switch to day' : '🌙 Switch to night'; $('bSeason').textContent = SEASON_INFO[clock.season].emoji + ' Season: ' + SEASON_INFO[clock.season].name; night = nightOf(clock.t); updateNight(0.01);
  setLoad(0.95, 'Warming the meadow…');
  state.musicLive = true; look.start();
  setLoad(1, 'Ready');
  try { look.render(); } catch (e) { window.__bootFail?.(e); throw e; }
  if (window.__bootFailed) return;
  window.__bootOk?.();
  // Critter models (~250 KB) load in the background on the title screen, not awaited (boot time).
  setTimeout(() => { try { critters?.prefetch?.(); } catch (e) {} }, 200);
  const loadEl = $('load'); if (loadEl) { loadEl.style.opacity = 0; setTimeout(() => { if (!window.__bootFailed) $('load')?.remove(); }, 700); }
  buildCards(); loop(performance.now());
  buildLens(); refreshTitle(); syncMixUi(); $('sMute').checked = !!settings.mute; applyMix(); applyAccess(); audio.setMute(settings.mute);
  const X = { round, terr, build, adm, rivals, goals, onb, interactTips: interactTipsState, tipSparkles: () => tipSparkles, items, looks, save, get weather() { return weather; },
    get valley() { return valley; }, get zones() { return zones; }, startValleyPatch,
    endRound: () => { if (playing && !round.over) round.finish(); }, restartRound: () => startNew(round.len),
    clearTerritory: () => { build.clear(); tiers && tiers.reset(); terr.resetBlooms(); terr.refresh(); renderBTray(true); },
    growMax: () => { for (const q of build.placed || []) if ((q.type === 'outpost' || q.type === 'marker')) terr.grow(q.id, 99); },
    freeAtFeet: type => { const p = P[cur]; build.free_place(type, p.x, p.z, cam.yaw); renderBTray(true); },
    maxHomes: () => { for (const id of SPECIES_ORDER) { build.homeLv[id] = 3; build.rebuildHome(id); } build.refreshHomes(); renderBTray(true); },
    tpHome: () => { const n = nests[cur]; X.tp(n.x + 7, n.z + 4); }, tp: (x, z) => { const p = P[cur]; p.x = x; p.z = z; p.y = world.phys.floor(x, z, 99, 99).y + 1.5; p.vx = p.vz = p.vy = 0; cam.fx = x; cam.fz = z; },
    puzzleList: () => coop.puzzles.map(z => `${z.def.icon || ''} ${z.def.name}`), tpPuzzle: i => { const z = coop.puzzles[i]; if (z) X.tp(z.hintPos.x, z.hintPos.z); },
    fillBag: () => { const p = P[cur]; p.carried = abOf(cur).cap; updateHud(); },
    gear: on => { for (const id of SPECIES_ORDER) gearSet(id, on ? [3, 3, 3] : [0, 0, 0]); persist(); updateHud(); },
    bank: n => { for (const id of SPECIES_ORDER) save.gear[id].bank += n; persist(); updateHud(); },
    unlockJournal: () => { for (const q of SPECIAL) save.journal[q.id] = save.journal[q.id] || { t: Date.now() }; for (const id of SPECIES_ORDER) save.journal['a:' + id] = save.journal['a:' + id] || { t: Date.now() }; for (const m of MOMENTS) save.journal['m:' + m.id] = save.journal['m:' + m.id] || { t: Date.now() }; persist(); refreshJournalBadge(); },
    nextSeason: () => clock.nextSeason(), isNight: () => curNight, setNight: v => setNight(v, true),
    perfText: () => { const i = renderer.info; return `${state.fps || 0} fps · ${i.render.calls} calls · ${(i.render.triangles / 1000).toFixed(0)}k tris · ${i.memory.geometries} geo · ${i.memory.textures} tex · sim ${simT.toFixed(0)}s`; },
    wipeSave, helpers,
    spawnHelper: sp => { const p = P[cur]; return helpers.spawnFree(sp, p.x + 3, p.z + 3).then(() => { buildTray(); renderBTray(true); }); },
    freePlay: () => !!(round && round.free), setFree: v => enterFree(v),
    hireFree: v => { helpers.free = v; }, clearHelpers: () => { releaseHelper(); helpers.clear(); buildTray(); },
    trainHelpers: () => { const f = helpers.free; helpers.free = true; helpers.train(); helpers.free = f; }, toggleRts: () => toggleRts(),
    tech, openTech: () => openTech(lead), speciesList: () => SPECIES_ORDER.map(id => `${SPECIES[id].emoji} ${SPECIES[id].name}${id === lead ? ' ★' : ''}`), setLead: i => setLead(SPECIES_ORDER[i]), leadText: () => `${SPECIES[lead].emoji} ${SPECIES[lead].name} (pays ${payIcons(lead)})`, statsTable };
  admin = createAdmin(X);
  if (/[?&]admin=1/.test(location.search)) admin.showButton(true);
  // Solo release: with ONLINE_ENABLED false none of the multiplayer layer is created (net, level flow, lobby, online art).
  if (ONLINE_ENABLED) {
  installOnlineArt();
  levelFlow = createLevelFlow({ audio, toast });
  net = createNet({
    getZones: () => zones,
    getCrew: () => crew ? crew.get() : ['bee', 'raccoon', 'bear'],
    isPlaying: () => !!playing || !!(zones && zones.active?.()),
    isPaused: () => !!paused,
    isInLevel: () => {
      const id = zones && zones.status && zones.status()?.id;
      if (!id) return false;
      const rec = zones.MAPS && zones.MAPS[id];
      if ((rec && rec.hub) || id === 'meadow_hub') return false;
      return !!(zones.active?.() || (rec && !rec.hub));
    },
    isHub: (id) => id === HUB_ID || !!(zones?.MAPS?.[id]?.hub),
    levelName: (id) => valley?.def?.(id)?.name || id,
    getRoster: () => {
      // ?nettest uses BroadcastChannel roles, not lobby UUIDs. Shared Playwright
      // sessionStorage can make host and client lobby.self collide, so a lobby-id
      // roster would wait forever for a ready the client never sends under that id.
      if (net && net.mode === 'nettest') {
        const r = [{ id: 'host', label: '🐻', cls: 'bruiser' }];
        if (net.isClient || (net.peers && net.peers.length)) r.push({ id: 'client', label: '🐝', cls: 'scout' });
        return r;
      }
      if (lobby && lobby.players && lobby.players.length) {
        return lobby.players.map(p => ({
          id: p.id, cls: p.cls, style: p.style,
          label: ({ bruiser: '🐻', trickster: '🦝', scout: '🐝' })[p.cls] || (p.style || ''),
        }));
      }
      const r = [{ id: 'host', label: '🐻', cls: 'bruiser' }];
      if (net && (net.isClient || (net.peers && net.peers.length))) r.push({ id: 'client', label: '🐝', cls: 'scout' });
      return r;
    },
    get levelFlow() { return levelFlow; },
    onHold: () => {},
    onGo: (map) => {
      focusGameForInput();
      if (map && map !== HUB_ID) {
        showIntroCard(map);
        if (!hasIntroCard(map)) presentLevelTips(map);
      }
      // Re-focus after the intro card mounts so Playwright mobile keys reach the game.
      setTimeout(focusGameForInput, 50);
      setTimeout(focusGameForInput, 400);
    },
    onLoadTimeout: (map) => {
      toast("Couldn't load, try again", 3200);
      if (net && net.isHost) enterHub();
      else enterHub({ fromNet: true });
    },
    onLevelComplete: (data) => {
      if (valleySession && !valleySession.ending) valleySession.ending = true;
      for (const cid of (crew ? crew.get() : [cur])) crewAnim(cid, 'Celebrate'); // l20r
      try { if (net && net.role) audio.music?.jingle?.('coop'); } catch (e) {}
      const res = data?.result || data || null;
      const lines = [];
      if (res) creditLevelResult(res, valleySession, lines);
      const def = valley?.def?.(res?.id || valleySession?.patchId);
      levelFlow?.showComplete?.({ result: { ...(res || {}), name: def?.name }, isHost: false });
    },
    onHostContinue: (data) => applyHostContinue(data),
    getPose: (id) => {
      const q = P[id]; return q ? { x: q.x, y: q.y, z: q.z, yaw: q.yaw } : null;
    },
    blendPose: (id, pos) => {
      const q = P[id]; if (!q || !pos) return;
      if (pos.x != null) q.x = pos.x; if (pos.y != null) q.y = pos.y; if (pos.z != null) q.z = pos.z;
    },
    isTweening: () => !!(zones && zones.tweening && zones.tweening()),
    now: () => performance.now(),
    toast: (a, b) => toast(a, b),
    ensureMap: (id, extra = {}) => {
      if (!id || !valley) return;
      const curId = zones && zones.status && zones.status()?.id;
      if (curId === id) return;
      // typ load/welcome forces a new map. Keep preferring that id even after
      // the load finishes, so a stale snap with the previous map cannot
      // startValleyPatch us back (N3-ACT3: guest snapped back to trailhead).
      if (!extra?.force && netLoadingMap && netLoadingMap !== id) return;
      if (netLoadingMap === id && !extra?.force) return;
      netLoadingMap = id;
      if (curId && curId !== id) levelFlow?.showCatchup?.();
      startValleyPatch(id, { fromNet: true, A: extra && extra.A, baseY: extra && extra.baseY });
    },
    pollLocalFrame: () => input && input.pollFrame ? input.pollFrame() : null,
    localBody: () => cur,
    getOwners: () => net?.owners || {},
    onOwners: (owners) => { if (owners) net.owners = owners; },
    peerId: () => (net && net.mode === 'nettest') ? (net.isClient ? 'client' : 'host') : ((lobby && lobby.self) || (net && net.isClient ? 'client' : 'host')),
    pulseWorld: (() => { let last = 0; return () => { const n = performance.now(); if (n - last < 45) return; last = n; try { if (zones && zones.update) zones.update(0, camera); } catch (e) {} }; })(),
    applyRemoteFrame: (frame, body) => {
      if (!zones || !frame) return;
      const id = (body && P[body]) ? body : cur;
      if (frame.actPressed) zones.actAs ? zones.actAs(id) : withCur(id, () => zones.act());
      if (frame.gearPressed) zones.useGearAs ? zones.useGearAs(id) : zones.useGear?.(P[id]);
      if (frame.callPressed) zones.callAs ? zones.callAs(id) : zones.callEscort?.();
    },
    applyRemoteIntent: (ev) => {
      if (!zones || !ev) return;
      const id = (ev.body && P[ev.body]) ? ev.body : cur;
      const intent = ev.intent || ev.do || 'act';
      if (intent === 'gear') return zones.useGearAs ? zones.useGearAs(id) : zones.useGear?.(P[id]);
      if (intent === 'call') return zones.callAs ? zones.callAs(id) : zones.callEscort?.();
      return zones.actAs ? zones.actAs(id) : withCur(id, () => zones.act());
    },
  });
  installOnlineArt();
  lobby = isOnlineDev() ? createLobby({
    audio, toast,
    getNet: () => net,
    getSettings: () => settings,
    saveSettings: () => saveSettings(settings),
    onOnlineSettings: (online) => {
      settings.online = online;
      saveSettings(settings);
      try { zones?.refreshFriendsStation?.(canShowFriendsStation(settings)); } catch (e) {}
    },
    onEmote: (from, id) => showOnlineEmote(from, id),
    hubMood: () => 'hub',
    openSkinPick: (cls) => openSkinPick(null, cls),
    onStartPlay: () => {
      try { audio.start(); } catch (e) {}
      try { closeOv('title'); } catch (e) {}
      if (!playing) enterHub();
    },
    onRoomReady: (info) => { try { net?.bindRoom?.(info); } catch (e) {} },
    onLeave: () => { try { net?.unbindRoom?.(); } catch (e) {} },
  }) : null;
  if (lobby) {
    lobby.settings.mount();
    try { lobby.maybeAutoJoin(); } catch (e) {}
  }
  } // ONLINE_ENABLED

  if (NEWFLAG) {
    if (NEWFLAG.lead && SPECIES[NEWFLAG.lead]) settings.lead = NEWFLAG.lead;
    if (NEWFLAG.mode) settings.mode = NEWFLAG.mode;
    saveSettings(settings);
    lead = settings.lead && SPECIES[settings.lead] ? settings.lead : lead;
  }
  setLead(lead, true);
  if (pendingStart) {
    const p = pendingStart; pendingStart = null;
    if (p.openWorld) enterOpenMeadow();
    else startNew(p.len);
  } else if (NEWFLAG && NEWFLAG.openWorld) { enterOpenMeadow(); }
  else if (NEWFLAG && NEWFLAG.patch && valley) { const pid = NEWFLAG.patch; if (valley.get(pid)?.state === 'wilted') valley.setState(pid, 'in_progress'); startValleyPatch(pid); } else if (NEWFLAG) startNew(NEWFLAG.len || settings.len);
  else if (/[?&]lab=act3\b/.test(location.search) && valley) startValleyPatch('act3_lab');
  else if (/[?&](?:lab=bell|bell=1)\b/.test(location.search) && valley) startValleyPatch('act3_bell');
  window.__game = { crewAnim, get outlines() { return outlines; }, get fullerDecor() { return window.__fullerDecor || null; }, FEATURES: Object.assign({}, FEATURES, lobby ? { n2: true, n3: true, lobby: true, directAllowed: true, iceTransportPolicy: 'all', relayOnly: false, signalling: 'dev-nostr', nostrAllowed: true } : { n2: false, n3: false, directAllowed: false, iceTransportPolicy: 'relay', relayOnly: true, signalling: 'cloudflare-signalroom', nostrAllowed: false, nostrFallback: false }), look, DCL, slots, stepPlayer, net, lobby, perf: { status: () => look.status(), setMode: m => look.perf.setMode(m), getMode: () => look.perf.getMode(), tier: () => look.tier }, get critters() { return critters; }, perfTier: () => look.tier, get tiers() { return tiers; }, startValleyPatch, levelFlow, creditLevelResult, hostContinueLevel, applyHostContinue, forceLevelComplete: (res) => { try { net?.abortReadyWait?.({ keepComplete: true }); } catch (e) {} try { if (net && net.role) audio.music?.jingle?.('coop'); } catch (e) {} const r = res || (zones && zones.result && zones.result()) || { id: zones?.status?.()?.id, n: 1, petals: 0, petalsTotal: 0, stars: {}, time: 0, end: [] }; if (valleySession) valleySession.ending = true; creditLevelResult(r, valleySession, []); const def = valley?.def?.(r.id); levelFlow?.showComplete?.({ result: { ...r, name: def?.name }, isHost: !!(net && net.isHost), onContinue: () => hostContinueLevel() }); if (net && net.isHost) net.onHostEvent?.({ type: 'complete', kind: 'complete', result: r, id: r.id }); }, showIntroCard, dismissIntroCard, hasIntroCard, get introCard() { return introCardId(); }, presentLevelTips, fillHowTips, openHow, dismissLevelTips, speak: id => audio.speak(id), openMap: v => openValleyMap(v), get mapUI() { return mapUI; }, get crew() { return crew; }, get zones() { return zones; }, get a2() { return zones && zones.getA2 && zones.getA2(); }, aimMirror: id => zones && zones.aimMirror && zones.aimMirror(id), get valley() { return valley; }, get healAmt() { return healAmt; }, get riders() { return riders; }, get wheels() { return wheels; }, get homeInd() { return homeInd; }, openHub, settings, audio, enterFree, fp, get freePlay() { return !!round.free; }, mix: { get: mixGet, sync: syncMixUi }, tech, get lead() { return lead; }, setLead, price, priceFor, buildInfo, openTech, closeTech, get techOpen() { return techOpen; }, ARCH, TREES, openPick, statsTable, updateInfoCard, renderSelCard, helpers, hazards, rivals, goals, onb, items, looks, rts, enterRts, exitRts, toggleRts, possessHelper, releaseHelper, rtsTap, worldToScreen, setTrayMode, get cur() { return cur; }, THREE, cam, gearFx, gearSet, buyGear, openShop, closeShop, gearSave: () => save.gear, riders, SPECIES, clock, weather, babies, SU, meadow, ringMesh, abOf, ABILITIES, stepN(n, dt = 1 / 60) { for (let i = 0; i < n; i++) { state.sT = (state.sT || 0) + dt; simT += dt; worldTick(dt, state.sT); frameSim(dt, state.sT, simT); updateNight(dt); if (build.active) build.updateGhost(P[cur], cam.yaw, state.sT); } }, camStep(n = 30, dt = 1 / 30) { for (let i = 0; i < n; i++) { updateCamera(dt); if (build.active) updateBuildUi(dt, state.sT || 0); } }, round, terr, build, admin, adm, startNew, setBuild, toggleBuild, openPause, showResults, refreshTitle, X, get simT() { return simT; }, coop, music: audio.music, SPECIAL, swap: swapNext, openJournal, closeJournal, shadows, marks, stepParked, get guide() { return guide; }, scene, camera, renderer, world, P, nests, ambient, state, select: selectSpecies, setNight, input, cam, get cur() { return cur; }, get playing() { return playing; }, play: () => $('play').click(),
    tp: (x, z, up = 0) => { const p = P[cur]; p.x = x; p.z = z; p.y = world.phys.floor(x, z, 99, 99).y + up; p.vx = p.vz = p.vy = 0; },
    teleportNearFlower: () => { const B = world.blooms; const arr = B.byPol[polOf(cur)]; const i = arr[0]; const p = P[cur]; p.x = B.x[i] - 1; p.z = B.z[i]; p.y = Math.max(heightAt(p.x, p.z), B.y[i] - 0.5); p.vy = 0; } };
  window.__game.enterOpenMeadow = enterOpenMeadow;
  Object.defineProperty(window.__game, 'openWorld', { get: () => openWorld });
  window.__game.assistCtl = {
    get shown() { return !!(homeInd && homeInd.assistOn()); },
    force(v = true) { assistForce = !!v; assistHold = 0; if (v && zones && zones.nudgeIdle) zones.nudgeIdle(31); },
    get idle() { return zones && zones.idleSec ? zones.idleSec() : 0; },
    get target() { const o = zones && zones.objective && zones.objective(); return o && o.x != null ? { x: o.x, y: o.y, z: o.z, text: o.text, cls: o.cls, color: o.color } : null; },
  };
  window.__game.wrongHintCtl = {
    get shown() { return !!(zones && zones.wrongHint && zones.wrongHint()); },
    get info() { return zones && zones.wrongHint && zones.wrongHint(); },
    force() { return !!(zones && zones.forceWrongHint && zones.forceWrongHint()); },
  };
}

let last = performance.now(), fpsAcc = 0, fpsN = 0;
// ---------- t31u / F / G: radial control wheels, tabbed menu, 3D home pointer ----------

// asset layer: swap emoji for delivered UI icons (assets/ui/icons/<name>.png) once the manifest loads
function applyIcons() {
  const put = (el, names) => { const u = iconUrl(names, true); if (!el || !u) return; const sp = el.querySelector('span') || el; if (sp.dataset.ico === u) return; sp.dataset.ico = u; sp.innerHTML = `<img class="ico" src="${u}" alt="" draggable="false">`; };
  put($('bBuild'), ['wheel-build', 'build']); put($('bRts'), ['wheel-command', 'command']); put($('bInt'), ['wheel-interact', 'interact']); put($('bJump'), ['wheel-jump', 'jump']); put($('bPause'), ['menu', 'tab-menu']);
  put($('bAct'), [`wheel-act-${cur}`, 'wheel-act', 'act']);
  for (const b of document.querySelectorAll('#hubTabs button')) { const k = { inv: 'inventory' }[b.dataset.tab] || b.dataset.tab, u = iconUrl([k, `tab-${k}`]); if (u && !b.querySelector('img')) b.innerHTML = `<img class="ico" src="${u}" alt="" draggable="false"> ${b.textContent.replace(/^[^A-Za-z]+/, '')}`; }
}
onAssets(applyIcons);
const BUILD_IK = { outpost: 'beacon', marker: 'marker', garden: 'patch', storage: 'larder', bridge: 'bridge', home: 'home', apiary: 'apiary', honeycave: 'cave', woodpile: 'woodpile', wormfarm: 'farm', roost: 'roost', stashden: 'stashden' };
let wheels = null, hubTab = 'game', homeInd = null, pingHomeT = 0;
function openHub(tab = 'game') {
  if (!playing || round.over) return; if (build && build.active) setBuild(false); if (rts.on) exitRts();
  if (!$('pause').classList.contains('on')) openPause(); hubSet(tab);
}
function hubSet(tab) { if (hubTab !== tab) audio.sample('ui/menu-tab', 0.35);
  if (tab === 'tech') { closeOv('pause'); openTech(lead); return; } if (tab === 'journal') { openJournal(); return; } if (tab === 'settings') { openOv('settings'); return; }
  hubTab = tab; document.querySelectorAll('#hubTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('tpGame').classList.toggle('on', tab === 'game'); $('tpAnimals').classList.toggle('on', tab === 'animals'); $('tpInv').classList.toggle('on', tab === 'inv');
  if (tab === 'animals') renderAnimals(); if (tab === 'inv') renderInv();
}
$('hubTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; audio.blip(2); hubSet(b.dataset.tab); });
$('hubResume').onclick = () => closeOv('pause');
function inviteNear() {
  const p = P[cur]; let best = null, bd = 1e9; for (const q of build.placed) { if (!helpers.visitorOf(q)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
  if (!best) { toast('🎟️ Upgrade a building to Lv2 so a visitor can come', 2200); return; }
  const w = helpers.visitWhy(best); if (w) { toast('🎟️ ' + w, 2000); return; } helpers.invite(best).then(() => updateRoundHud(true));
}

function canSendLoadHome() {
  const p = P[cur];
  if (!helpers || !p || !(p.carried > 0)) return { ok: false, why: 'Gather something first' };
  const h = helpers.pickCourier(p.x, p.z);
  if (!h) return { ok: false, why: 'Hire a helper to carry for you' };
  return { ok: true, h, amt: p.carried };
}
function sendLoadHome() {
  const gate = canSendLoadHome();
  if (!gate.ok) { toast('🏠 ' + gate.why, 2200); return false; }
  const p = P[cur], n = nests[cur] || nests[lead] || Object.values(nests)[0];
  if (!n) { toast('🏠 No nest to deliver to', 2000); return false; }
  const amt = Math.floor(p.carried);
  const depot = { x: n.x, z: n.z, r: 7.5, name: (SPECIES[cur]?.nest?.name || 'home') };
  if (!helpers.sendCourier(gate.h, amt, depot, 'p')) { toast('🏠 Could not send a helper', 2000); return false; }
  p.carried = 0;
  updateHud(); updateRoundHud?.(true);
  const sp = SPECIES[gate.h.sp];
  ping(p.x, p.z, 0xffd27a); audio.blip(3);
  toast(`${sp.emoji} Taking your ${amt} home — you keep exploring!`, 2600);
  return true;
}
function helperCmd(kind) {
  if (tiers) tiers.ordered && tiers.ordered();
  const hl = helpers ? helpers.list.filter(h => !h.possessed) : []; if (!hl.length) { toast('🐾 No helpers yet · hire some from 📣 Command or the 🐾 Animals menu', 2600); return; }
  const p = P[cur], n = nests[cur];
  for (const h of hl) { if (kind === 'follow') helpers.command(h, 'follow'); else if (kind === 'gather') helpers.command(h, 'gather', p.x, p.z); else if (kind === 'home') helpers.command(h, 'depot', { x: n.x, z: n.z, r: 7.5, name: SPECIES[cur].name + ' home' }); else if (kind === 'stay') helpers.command(h, 'stay'); else helpers.command(h, 'auto'); }
  ping(p.x, p.z, kind === 'gather' ? 0x7dffb0 : kind === 'home' ? 0xffd27a : 0xffffff); audio.blip(3);
  toast({ follow: '🧲 Helpers: follow you', gather: '🌼 Helpers: gather around here', home: '🏠 Helpers: deliver home', stay: '💤 Helpers: stay here', auto: '🔄 Helpers: work on their own' }[kind], 1800);
  if (hubTab === 'animals' && $('pause').classList.contains('on')) renderAnimals();
}
function renderAnimals() {
  const hl = helpers ? helpers.list : [], sp = SPECIES[cur];
  let h = `<h2>🐾 Your ${sp.name} colony</h2><p style="font-size:13px;margin:0 0 6px">You lead the ${sp.emoji} ${sp.name} this round. Helpers gather on their own; give orders from 📣 Command.</p>`;
  h += hl.length ? hl.map((q, i) => q.visitor ? `<div class="al vis"><span class="em">${SPECIES[q.sp].emoji}</span><div class="tx"><b>⏳ ${SPECIES[q.sp].name} visitor</b><small>${helpers.jobText(q)} · ${helpers.timeLeft(q)}s left · brought ${q.visitor.units}</small></div><button data-i="${i}" data-k="follow">🧲</button><button data-i="${i}" data-k="home">🏠</button></div>` : `<div class="al"><span class="em">${SPECIES[q.sp].emoji}</span><div class="tx"><b>${SPECIES[q.sp].name} helper</b><small>${helpers.jobText(q)} · carrying ${Math.round(q.carry)}/${q.cap}</small></div><button data-i="${i}" data-k="follow">🧲</button><button data-i="${i}" data-k="home">🏠</button>${swapOK() ? `<button data-i="${i}" data-k="poss">🎮</button>` : ''}</div>`).join('') : '<p style="opacity:.8">No helpers hired yet.</p>';
  h += `<div class="arow"><button class="abtn" data-c="hire">🐾 Hire helpers (${helpers ? helpers.perm() : 0}/${helpers ? helpers.max() : 0})</button>${swapOK() ? '<button class="abtn" data-c="swap">⇄ Switch creature (admin)</button>' : ''}</div>`;
  $('tpAnimals').innerHTML = h;
}
$('tpAnimals').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; audio.blip(2);
  if (b.dataset.c === 'hire') { closeOv('pause'); setBuild(true); if (build.active) setTrayMode('hire'); return; }
  if (b.dataset.c === 'swap') { closeOv('pause'); openMenu(); return; }
  if (b.dataset.c) return helperCmd(b.dataset.c);
  if (b.dataset.v) { const p = build.placed.find(q => String(q.id) === b.dataset.v); if (p) helpers.invite(p).then(() => renderAnimals()); return; }
  const q = helpers.list[+b.dataset.i]; if (!q) return; const p = P[cur], n = nests[cur];
  if (b.dataset.k === 'follow') helpers.command(q, 'follow'); else if (b.dataset.k === 'home') helpers.command(q, 'depot', { x: n.x, z: n.z, r: 7.5, name: 'home' }); else if (b.dataset.k === 'poss') { closeOv('pause'); possessHelper(q); return; }
  renderAnimals();
});
function renderInv() {
  const g = save.gear[cur], sp = SPECIES[cur];
  $('tpInv').innerHTML = `<h2>🎒 Inventory</h2><div class="al"><span class="em">🛠️</span><div class="tx"><b>${sp.name} gear</b><small>${gearLine(cur)} · bank ${Math.floor(g.bank || 0)}</small></div><button data-x="shop">Workbench</button></div>
    <div class="al"><span class="em">🧪</span><div class="tx"><b>Consumables</b><small>Jumbo Basket from goals · open Looks for free colours & emotes.</small></div></div>
    <p style="font-size:12px;opacity:.8">Gear is upgraded at your home's workbench (walk home, then 🤝 Interact).</p>
    <button class="abtn" data-c="looks">🎨 Looks &amp; Emotes (earned free)</button>`;
}
$('tpInv').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x === 'shop') { closeOv('pause'); openShop(); } if (b.dataset.c === 'looks') { closeOv('pause'); looks && looks.openPanel(); } });
function depositNow() {
  const n = nests[cur], p = P[cur], sp = SPECIES[cur];
  if (!n || !p) return;
  if (p.carried <= 0) { toast('Nothing to deliver yet — gather some flowers first!', 2000); return; }
  if (Math.hypot(p.x - n.x, p.z - n.z) > 12) { toast(`${sp.nest.emoji} Get closer to your ${sp.nest.name} to deliver`, 2200); return; }
  // Force a deposit by nudging nestCheck path
  const t = performance.now() / 1000;
  nestCheck(p, sp, t);
  if (p.carried > 0) toast('Move a little closer to the nest entrance', 1800);
}
function wheelOpts() {
  const sp = SPECIES[cur];
  const whyToast = w => toast('🔒 ' + w, 1600);
  return {
    act: { el: 'bAct', enabled: () => playing && !paused, why: whyToast, options: () => [
      { icon: sp.actEmoji, ik: sp.mv && sp.mv.fly ? ['fly','ability'] : 'ability', label: sp.actName, on: () => { input.actPressed = true; } },
      { icon: '📍', ik: 'show-home', label: 'Show home', on: () => { pingHomeT = 6; toast(`${sp.nest.emoji} Pointing home for a few seconds`, 1500); } },
      { icon: '🎥', ik: 'overview-x', label: 'Reset view', on: () => { cam.yaw = P[cur].yaw; cam.pitch = 0.35; } },
      ...(ADVENTURE ? [] : [{ icon: '🧺', ik: 'quick-item', label: items && items.count('jumbo') ? `Jumbo ×${items.count('jumbo')}` : 'Jumbo Basket', dis: !(items && items.count('jumbo')), why: 'Earn from goals', on: () => items && items.useJumbo() }]),
      { icon: '🎨', ik: 'looks', label: 'Looks', on: () => looks && looks.openPanel() },
    ] },
    build: { el: 'bBuild', enabled: () => playing && !paused, tap: () => toggleBuild(), options: () => {
      const L = ['home', ...BUILDS_OF(cur)].map(t => ({ icon: CATALOG[t].icon, ik: BUILD_IK[t], label: t === 'home' ? 'Home' : CATALOG[t].name.split(' ').slice(-1)[0], on: () => pickAndPlaceBuilding(t) }));
      return [...L, { icon: '🧬', ik: 'tech', label: 'Tech tree', on: () => openTech(lead) }];
    } },
    cmd: { el: 'bRts', enabled: () => playing && !paused, tapOpen: true, options: () => {
      const courier = canSendLoadHome();
      return [
      { icon: '💪', ik: 'assign', label: 'Help lift', on: () => tiers && tiers.sendHelpers() },
      ...(tiers && tiers.swarmReady && tiers.swarmReady() ? [{ icon: '👑', ik: 'gather-here', label: 'Swarm Call', on: () => tiers.swarm() }] : []),
      { icon: '🎟️', ik: 'assign', label: 'Invite visitor', on: () => inviteNear() },
      { icon: '📦', ik: 'return-home', label: 'Take these home', dis: !courier.ok, why: courier.why || 'Need a helper + carried goods', on: () => sendLoadHome() },
      { icon: '🧲', ik: 'follow', label: 'Follow me', on: () => helperCmd('follow') },
      { icon: '🌼', ik: 'gather-here', label: 'Gather here', on: () => helperCmd('gather') },
      { icon: '🏠', ik: 'return-home', label: 'Home drop', on: () => helperCmd('home') },
      { icon: '🐾', ik: 'assign', label: 'Hire', on: () => { setBuild(true); if (build.active) setTrayMode('hire'); } },
      { icon: '📋', ik: 'animals', label: 'Animals', on: () => openHub('animals') },
    ]; } },
    int: { el: 'bInt', enabled: () => playing && !paused, tap: () => interactTap(), why: whyToast, options: () => {
      const p = P[cur], opts = valleySession && zones ? zones.wheelOpts() : [];
      const home = nearHome();
      // Home context
      if (ADVENTURE) { if (home && p.carried > 0) opts.push({ icon: '🏠', ik: 'return-home', label: 'Deliver', on: () => depositNow() }); }
      else if (home) {
        opts.push({ icon: '🛠️', ik: 'tool', label: 'Workbench', on: () => openShop() });
        if (p.carried > 0) opts.push({ icon: '🏠', ik: 'return-home', label: 'Deliver', on: () => depositNow() });
      } else {
        opts.push({ icon: '🛠️', ik: 'tool', label: 'Workbench', dis: true, why: 'Head home for the workbench', on: () => {} });
      }
      // Rival colonies + neighbor contests removed (t145u). Pack-up stays.
      if (ADVENTURE) {}
      else if (packup && packup.active) opts.push({ icon: '📦', ik: 'packup', label: 'Pack building', on: () => packup.tap(p) });
      else if (packup && packup.canStart()) opts.push({ icon: '📦', ik: 'packup', label: 'Pack Up', on: () => packup.begin() });
      // Emotes (always on Interact wheel; locked ones clearly disabled)
      for (const e of EMOTES) {
        const locked = !(looks && looks.hasEmote && looks.hasEmote(e.id));
        opts.push({ icon: e.icon, ik: 'emote-' + e.id, label: e.name, dis: locked, why: 'Earn more stars to unlock', on: () => looks && looks.emote(e.id) });
      }
      opts.push(
        ...(ADVENTURE ? [] : [{ icon: '🎒', ik: 'inventory', label: 'Inventory', on: () => openHub('inv') }]),
        { icon: '📖', ik: 'journal', label: 'Journal', on: () => openJournal() },
        { icon: '☰', ik: 'menu', label: 'Menu', on: () => openHub('game') },
      );
      return opts;
    } },
  };
}
function interactTap() {
  const p = P[cur];
  if (openWorld && openWorld.active && openWorld.tryHeal(p)) return;
  if (valleySession && zones && zones.act()) return;
  if (packup && packup.active) { packup.tap(p); return; }
  if (nearHome() && p.carried > 0) { depositNow(); return; }
  if (nearHome() && !ADVENTURE) return openShop();
  if (!ADVENTURE && packup && packup.canStart()) { packup.begin(); return; }
  toast((openWorld && openWorld.active) ? '🌼 Walk a wilted flower patch and tap Interact to help it bloom, or just keep wandering.' : (ADVENTURE ? '🤝 Nothing to interact with here — look for a class badge over a puzzle' : `🤝 Nothing to interact with here · your ${SPECIES[cur].nest.name} workbench is at home`), 2200);
}
function initWheels() {
  const d = wheelOpts(); const defs = {};
  if (ADVENTURE) { delete d.build; delete d.cmd; }
  for (const k in d) defs[k] = { ...d[k], options: () => wheelOpts()[k].options() };
  wheels = createWheels({ defs, onOpen: () => document.body.classList.add('wheelOn'), onClose: () => document.body.classList.remove('wheelOn'), sound: k => audio.sample({ open: 'ui/wheel-open-whoosh', hi: 'ui/highlight-tick', pick: 'ui/select-pop', cancel: 'ui/cancel', err: 'ui/error-bonk' }[k], k === 'hi' ? 0.3 : 0.45) });
}
initWheels();
// settings: home pointer style
function syncInd() { document.querySelectorAll('#indOpt button').forEach(b => b.classList.toggle('on', b.dataset.v === (settings.ind || 'ring'))); }
$('indOpt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.ind = b.dataset.v; saveSettings(settings); syncInd(); audio.blip(2); });
syncInd();
// settings: graphics tier (art pass) — Auto picks from the first seconds of FPS; manual picks are saved in pm-perf
function syncGfx() { const m = look.perf.getMode(); document.querySelectorAll('#gfxOpt button').forEach(b => { b.classList.toggle('on', b.dataset.v === m); if (b.classList.contains('deskOnly')) b.style.display = isMobile ? 'none' : ''; }); const g = $('gfxNow'); if (g) g.textContent = 'Now: ' + ({ low: 'Low', med: 'Medium', high: 'High (phone)', ultra: 'Ultra' }[look.tier] || look.tier) + (m === 'auto' ? ' (auto)' : ''); }
$('gfxOpt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; look.perf.setMode(b.dataset.v); syncGfx(); audio.blip(2); });
look.perf.onTierChange(() => syncGfx()); syncGfx();
function loop(now) {
  requestAnimationFrame(loop); look.frame(now);
  const rdt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; const t = now / 1000; timeU.value = t;
  const dt = playing && !paused ? rdt * adm.game * (wheels && wheels.open ? 0.3 : 1) : rdt; simT += dt;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { state.fps = Math.round(fpsN / fpsAcc); fpsAcc = fpsN = 0; }
  updateNight(dt);
  updateFlaps(t);
  if (!paused || !playing) { const n = Math.max(1, Math.ceil(dt / 0.034)), h = dt / n; for (let i = 0; i < n; i++) worldTick(h, t); marks[cur].visible = false; }
  try { net?.tick?.(rdt); } catch (e) {}
  frameSim(dt, simT, simT);
  state.mT = (state.mT || 0) - dt; if (state.mT <= 0) { state.mT = 0.4; updateMusic(t); }
  if (playing && !paused) updateTip(dt, t); else if (!playing || paused) $('coopTip').classList.remove('on');
  world.platforms.update(t); world.food.update(t); groundAmb.update(dt, t);
  for (const id of SPECIES_ORDER) nests[id].update(dt, t, id === cur && P[id].carried > 0);
  if (playing && !paused) { weather.update(dt, t, { season: clock.season, hour: clock.t * 24, night, cam: camera.position }); while (weather.events.length) { const e = weather.events.pop(); journalUnlock('m:' + e, MOMENTS.find(m => m.id === e).name); } }
  babies.update(dt, t, night);
  ambient.update(dt, t, night); meadow.update(dt, t, camera.position, night, 1 + 1.4 * weather.v.rain + 0.6 * weather.v.snow); updateDrift();
  // respawn sparkles
  state.sparkAcc = (state.sparkAcc || 0) + dt; if (state.sparkAcc > 0.5) { state.sparkAcc = 0; const B = world.blooms, bit = 1 << POLS.indexOf(polOf(cur)); for (const i of B.byPol[polOf(cur)]) if (B.readyAt[i] > 0 && B.readyAt[i] <= t && !world.sparkle.isOn(i)) world.sparkle.set(i, true); }
  state.pT = (state.pT || 0) - dt; if (state.pT <= 0 && playing) { state.pT = 3; persist(); }
  { const AB = abOf(cur), pp = P[cur]; gearFx.update(dt, t, cur, paused ? 0 : Math.min(1, (pp.speed || 0) / AB.mv.run), shopOpen ? 0.65 : Math.min(1, pp.carried / AB.cap)); }
  if (shopOpen) { shopT += dt; cam.yaw = shopBase + Math.sin(shopT * 0.55) * 0.95; }
  state.gT = (state.gT || 0) - dt; if (state.gT <= 0) { state.gT = 0.4; updateShopChip(); }
  fx.update(dt); tickOnlineEmotes(); tickEscortLead(); syncHostOnlyBadges(); if (playing) rtsUpdate(rdt); updateCamera(rdt); if (build.active) updateBuildUi(rdt, t);
  state.hT = (state.hT || 0) - rdt; if (state.hT <= 0) { state.hT = 0.2; if (playing) updateRoundHud(); }
  state.rT = (state.rT || 0) - rdt; if (state.rT <= 0 && playing) { state.rT = 3; saveRound(); }
  if (admin) admin.update(rdt);
  if (playing && !paused) updateArrow(dt, t); else if (!playing && homeInd) homeInd.hide();
  world.water.position.y = -1.6 + Math.sin(t * 0.8) * 0.03;
  declutterTick();
  lodTick(camera);
  state.styT = (state.styT || 0) - rdt; if (state.styT <= 0) { state.styT = 1.5; look.styleScene(); }
  if (critters) critters.update(rdt, t, night, camera.position);
  // l20p: proximity outlines on the other crew, helpers and zones interactables (fade in from 9 m, full at 5 m)
  if (!outlines && look) outlines = createOutlines(renderer);
  if (outlines) { const pp = P[cur], oc = outlineCands; oc.length = 0;
    if (playing && pp) {
      for (const id of (crew ? crew.get() : [])) { if (!OUTLINE_SELF && id === cur) continue; const r = riders[id]; if (r && r.visible && P[id]) oc.push({ root: r, x: r.position.x, z: r.position.z }); }
      if (helpers && helpers.list) for (const h of helpers.list) if (h.obj) oc.push({ root: h.obj, x: h.x, z: h.z });
      if (zones && zones.outlineTargets) for (const q of zones.outlineTargets()) oc.push(q);
    }
    outlines.update(pp, look.tier, oc, camera); }
  // art pass: the title art covers the whole screen, so skip drawing the 3D world behind it (one frame every ~2 s keeps shaders warm)
  const covered = !playing && $('title').classList.contains('on');
  state.covT = (state.covT || 0) - rdt; if (!covered || state.covT <= 0) { state.covT = 2; if (openWorld && openWorld.active) openWorld.preRender(); look.render(); }
}
boot().catch(e => { console.error('boot failed', e); window.__bootFail?.(e); });
