import * as THREE from 'three';
/** Phase 1 Open Meadow: Home Meadow + Valley landmarks, no puzzle walls.
 *  ow-p2: Beans instanced models (new paths only) + Squid look values + Talk tray SPEC.
 */
import { EMOTE_COOLDOWN, EMOTE_SHOW, emoteOf } from './net/emotes.js';
import { FAVORITE_ANIMALS, FAVORITE_PLACES } from './openworld-favorites.js';
import { PHRASES, phraseOf } from './openworld-phrases.js';
import { hexComfort, comfortCamFlags } from './openworld-comfort.js';
import { paintMeadowGround, restoreGround, applyMeadowAlbedo } from './openworld-look.js';
import { buildOwProps } from './openworld-props.js';
import { createTalk } from './openworld-talk.js';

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
  let rest = [];
  let wiltIm = null, wiltList = [];
  let lastHint = 0;
  const hidden = [];
  let props = null;
  let buildP = null;

  const talk = createTalk({
    getP: () => ctx.getP && ctx.getP(),
    getFriends: () => ctx.getFriends && ctx.getFriends(),
    worldToScreen: (x, y, z) => ctx.worldToScreen && ctx.worldToScreen(x, y, z),
    speak: (kind, id) => speak(kind, id),
    rawToast: (a, b) => ctx.toast && ctx.toast(a, b),
    talkT: () => state.talkT,
  });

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
      if (o.geometry && o.geometry.type === 'RingGeometry') continue;
      if (!o.visible) continue;
      o.visible = false;
      if (!hidden.includes(o)) hidden.push(o);
    }
  }
  function showCampaignExtras() {
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
  }

  async function build() {
    if (state.built) return;
    if (buildP) return buildP;
    buildP = (async () => {
      props = await buildOwProps({
        root, heightAt, world: ctx.world, getTier: () => ctx.getTier && ctx.getTier(),
        places: PLACES, paths: PATHS, wilts: WILTS, favoritePlaces: FAVORITE_PLACES,
      });
      rest = props.rest || [];
      wiltIm = props.wiltIm;
      wiltList = props.wiltList || [];
      state.built = true;
    })().catch(e => { console.warn('openworld build failed', e); buildP = null; });
    return buildP;
  }

  async function paintGround() {
    const g = ctx.world && ctx.world.ground;
    if (!g || !props) return;
    paintMeadowGround(g, { pathPolys: props.pathPolys || [], garden: props.garden, places: byId, heightAt, getTier: () => ctx.getTier && ctx.getTier() });
    await applyMeadowAlbedo(g, { getTier: () => ctx.getTier && ctx.getTier(), renderer: ctx.renderer });
  }

  function speak(kind, id) {
    const now = performance.now() / 1000;
    if (now < state.talkT) return;
    const item = kind === 'phrase' ? phraseOf(id) : emoteOf(id);
    if (!item) return;
    state.talkT = now + EMOTE_COOLDOWN;
    state.bubbleT = now + EMOTE_SHOW;
    const text = `${item.em || ''} ${item.text}`.trim();
    talk.showBubble(text);
    talk.markUse();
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
    let best = null, bd = 1e9;
    for (const p of PLACES) {
      if (state.visited.has(p.id)) continue;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) return { x: best.x, z: best.z, name: best.name, color: hexComfort(best.color), dist: bd, id: best.id };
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
    if (props && props.visitPlace) props.visitPlace(place);
    ctx.toast?.(`${place.emoji} ${place.name} · ${place.blurb}`, 3600);
    try { ctx.audio?.blip?.(5); } catch (e) {}
  }

  function tryHeal(p) {
    if (!wiltIm && !wiltList.length) return;
    let hit = null, bd = 9;
    for (const w of WILTS) {
      if (state.wilted.has(w.id)) continue;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < 4.5 && d < bd) { bd = d; hit = w; }
    }
    if (!hit) return false;
    state.wilted.add(hit.id);
    if (props && props.healColors) props.healColors(hit.id);
    if (props && props.update) props.update(0, ctx.camera, p);
    ctx.toast?.('🌸 The wilted flowers bloom again!', 2800);
    ctx.journalUnlock?.('w:' + hit.id, 'A wilted patch bloomed');
    try { ctx.audio?.blip?.(4); } catch (e) {}
    return true;
  }

  async function enter() {
    await build();
    state.active = true;
    root.visible = true;
    hideCampaignExtras();
    document.body.classList.add('openWorld', 'freePlay');
    document.documentElement.classList.add('comfort246', 'openWorld');
    if (ctx.look && ctx.look.setBakeGradeOverride && ctx.getTier && ctx.getTier() === 'low') {
      ctx.look.setBakeGradeOverride({ lightTint: '#e8f8e0', hazeMix: 0.06 });
    }
    await paintGround();
    talk.enter();
    const home = byId.home_meadow;
    visit(home);
    state.lastPlace = home.id;
    ctx.toast?.('🌼 Open Meadow · wander the Valley. No timers, no walls. Rest at a stump, follow the arrow, tap Talk to say something.', 4800);
  }

  function leave() {
    state.active = false;
    root.visible = false;
    showCampaignExtras();
    restoreGround(ctx.world && ctx.world.ground);
    try { ctx.look && ctx.look.setBakeGradeOverride && ctx.look.setBakeGradeOverride(null); } catch (e) {}
    document.body.classList.remove('openWorld');
    document.documentElement.classList.remove('openWorld');
    talk.leave();
  }

  function update(dt) {
    if (!state.active) return;
    hideCampaignExtras();
    const p = ctx.getP?.();
    if (props) props.update(dt, ctx.camera, p);
    talk.layout();
    if (!p) return;
    const here = placeOf(p.x, p.z);
    if (here && state.lastPlace !== here.id) {
      state.lastPlace = here.id;
      visit(here);
      if (here.id === 'training_garden') ctx.toast?.('🌱 Training Garden · practice flying, climbing and shoving. The gate is open.', 3200);
    } else if (!here) {
      state.lastPlace = null;
    }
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

  // Prefetch GLBs during the title screen so enter() does not stall a frame later.
  build();

  return {
    get active() { return state.active; },
    get built() { return state.built; },
    get visited() { return state.visited; },
    get talkOpen() { return talk.open; },
    PLACES, FAVORITE_ANIMALS, FAVORITE_PLACES, PHRASES,
    comfortCamFlags,
    build, enter, leave, update, preRender: hideCampaignExtras, speak, tryHeal, nextTarget, placeOf, placesJournal,
    restAt: () => rest,
    floraStats: () => (props && props.floraStats) || null,
    root,
    closeTalk: () => talk.close(),
    openTalk: () => talk.open(),
    holdToast: (msg, ms) => talk.holdToast(msg, ms),
    showFriendBubble: (who, text) => talk.showFriendBubble(who, text),
  };
}

