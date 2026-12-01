/** Squid preview-4 Talk button and tray (04-talk-bar/SPEC.md), using Beans btn-talk 42/84 sprites.
 *  Opacity-only motion, no flash, no zoom, no camera move. All 13 edge-case rules.
 */
import { EMOTES, EMOTE_COOLDOWN, EMOTE_SHOW } from './net/emotes.js';
import { PHRASES } from './openworld-phrases.js';

const TALK_W = 52, TALK_GAP = 20, JUMP_H = 84, TRAY_H = 92;
const HYSTERESIS = 500;
const IDLE_CLOSE = 6000;
const BUBBLE_MS = 2500;
const BUBBLE_FADE = 200;

export function createTalk(ctx) {
  const state = {
    open: false,
    dock: 'A',
    lastSwitch: 0,
    lastUse: 0,
    cdUntil: 0,
    bubbleUntil: 0,
    bubbleFade: 0,
    bubbleBeside: false,
    built: false,
    queued: [],
  };

  function els() {
    return {
      talk: document.getElementById('owTalk'),
      bar: document.getElementById('owBar'),
      bubble: document.getElementById('owBubble'),
      btns: document.getElementById('btns'),
      dock: document.getElementById('crewDock'),
      toast: document.getElementById('toast'),
    };
  }

  function ensure() {
    if (state.built) return;
    const { btns } = { btns: document.getElementById('btns') };
    let talk = document.getElementById('owTalk');
    if (!talk) {
      talk = document.createElement('button');
      talk.id = 'owTalk';
      talk.type = 'button';
      talk.className = 'owTalkBtn';
      talk.setAttribute('aria-label', 'Talk');
      talk.innerHTML = '<span class="owTalkIc" aria-hidden="true"></span><span class="owTalkLb">Talk</span>';
      if (btns) btns.appendChild(talk);
      else document.body.appendChild(talk);
      talk.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); toggle(); });
    }
    let bar = document.getElementById('owBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'owBar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', 'Emotes and phrases');
      const emo = EMOTES.map(e => `<button type="button" class="owE" data-k="e:${e.id}" title="${e.text}" aria-label="${e.text}"><span>${e.em}</span></button>`).join('');
      const phr = PHRASES.map(p => `<button type="button" class="owP" data-k="p:${p.id}" title="${p.text}">${p.em} ${p.text}</button>`).join('');
      bar.innerHTML = `<div class="owRow owEmotes">${emo}</div><div class="owPhrases"><div class="owPhrasesIn">${phr}</div></div>`;
      bar.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b || !b.dataset.k) return;
        const [kind, id] = b.dataset.k.split(':');
        if (ctx.speak) ctx.speak(kind === 'p' ? 'phrase' : 'emote', id);
        close();
      });
      document.body.appendChild(bar);
    }
    let bub = document.getElementById('owBubble');
    if (!bub) {
      bub = document.createElement('div');
      bub.id = 'owBubble';
      bub.hidden = true;
      bub.innerHTML = '<i class="owTail"></i><span class="owBubTx"></span>';
      document.body.appendChild(bub);
    }
    state.built = true;
  }

  function setOpenUi(open) {
    const { talk, bar } = els();
    if (bar) {
      bar.classList.toggle('on', open);
      bar.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    if (talk) {
      talk.classList.toggle('isClose', open);
      talk.setAttribute('aria-label', open ? 'Close' : 'Talk');
      const lb = talk.querySelector('.owTalkLb');
      if (lb) lb.textContent = open ? 'Close' : 'Talk';
    }
    document.body.classList.toggle('owTalkOpen', open);
  }

  function toggle() {
    if (state.open) close(); else open();
  }
  function open() {
    ensure();
    state.open = true;
    state.lastUse = performance.now();
    setOpenUi(true);
    layout();
  }
  function close() {
    if (!state.open) return;
    state.open = false;
    setOpenUi(false);
    document.body.classList.remove('owTalkDockB');
    flushToast();
  }

  function holdToast(msg, ms) {
    if (!state.open || state.dock !== 'B') return false;
    state.queued.push({ msg, ms });
    return true;
  }
  function flushToast() {
    if (!state.queued.length) return;
    const next = state.queued.shift();
    state.queued.length = 0;
    if (ctx.rawToast) ctx.rawToast(next.msg, next.ms);
  }

  function railLeft() {
    const d = document.getElementById('crewDock');
    if (d && d.offsetParent !== null && d.getClientRects().length) {
      const r = d.getBoundingClientRect();
      if (r.width > 0 && r.left > innerWidth * 0.45) return r.left;
    }
    const safeR = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--owSafeR')) || 0;
    return innerWidth - Math.max(14, safeR) - 68;
  }

  function safeInsets() {
    const cs = getComputedStyle(document.documentElement);
    const read = (name, fb) => {
      const v = cs.getPropertyValue(name).trim();
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : fb;
    };
    // env() isn't on html; measure a sentinel if needed. Fall back to visualViewport / env via a probe.
    const probe = document.getElementById('owSafeProbe') || (() => {
      const p = document.createElement('div'); p.id = 'owSafeProbe';
      p.setAttribute('aria-hidden', 'true');
      p.style.cssText = 'position:fixed;pointer-events:none;left:env(safe-area-inset-left,0px);top:env(safe-area-inset-top,0px);right:env(safe-area-inset-right,0px);bottom:env(safe-area-inset-bottom,0px);width:0;height:0;';
      document.body.appendChild(p); return p;
    })();
    const r = probe.getBoundingClientRect();
    return { l: r.left, t: r.top, r: innerWidth - r.right, b: innerHeight - r.bottom };
  }

  function characterZone(p) {
    if (!p || !ctx.worldToScreen) return null;
    const fy = p.floorY ?? p.y;
    const head = ctx.worldToScreen(p.x, fy + 1.8, p.z);
    const feet = ctx.worldToScreen(p.x, fy, p.z);
    if (!head || !feet) return null;
    const ax = head.x, headY = head.y, feetY = feet.y;
    return { ax, headY, feetY, left: ax - 80, right: ax + 80, top: headY - 64, bottom: feetY + 36, ok: head.ok !== false };
  }

  function layout() {
    if (!state.built) return;
    const { bar, talk, bubble, btns } = els();
    if (!bar) return;
    const safe = safeInsets();
    const rLeft = railLeft();
    const landscape = innerHeight <= 560 && innerWidth > innerHeight;
    const trayW = Math.max(160, Math.min(rLeft - 24, landscape ? rLeft - 12 - 70 : (innerWidth >= 412 ? rLeft - 24 : rLeft - 24)));
    bar.style.width = trayW + 'px';

    const p = ctx.getP && ctx.getP();
    const ckz = characterZone(p);
    let dockATop, dockAX, dockBTop, dockBX;
    if (landscape) {
      dockAX = Math.max(70, safe.l + 8);
      dockBX = dockAX;
      dockATop = 8 + safe.t;
      dockBTop = dockATop;
    } else {
      dockAX = 12 + safe.l;
      dockBX = dockAX;
      const clusterTop = btns ? btns.getBoundingClientRect().top : (innerHeight - Math.max(22, safe.b) - 200);
      dockATop = clusterTop - 12 - TRAY_H;
      dockBTop = Math.max(70, 64 + safe.t + 6);
    }
    // keep tray off the species rail
    const maxRight = rLeft - 12;
    if (dockAX + trayW > maxRight) dockAX = Math.max(8, maxRight - trayW);
    if (dockBX + trayW > maxRight) dockBX = Math.max(8, maxRight - trayW);

    let want = 'A';
    if (!landscape && ckz) {
      if (ckz.bottom > dockATop - 12) want = 'B';
    }
    const now = performance.now();
    if (want !== state.dock && now - state.lastSwitch > HYSTERESIS) {
      state.dock = want;
      state.lastSwitch = now;
    }
    const useB = state.dock === 'B' && !landscape;
    const x = useB ? dockBX : dockAX;
    const y = useB ? dockBTop : dockATop;
    bar.style.left = x + 'px';
    bar.style.top = y + 'px';
    bar.style.bottom = 'auto';
    bar.style.transform = 'none';
    document.body.classList.toggle('owTalkDockB', !!(state.open && useB));

    // Talk sits 20 px above Jump, right-aligned; #btns already includes safe insets.
    if (talk && btns) {
      talk.style.right = '0px';
      talk.style.bottom = (JUMP_H + TALK_GAP) + 'px';
    }

    // cooldown dim (opacity only)
    const onCd = now / 1000 < (ctx.talkT ? ctx.talkT() : 0);
    bar.classList.toggle('owCd', onCd);

    if (state.open && now - state.lastUse > IDLE_CLOSE) close();

    placeBubble(ckz, rLeft, safe, useB ? { x, y, w: trayW, h: TRAY_H } : null);
  }

  function placeBubble(ckz, rLeft, safe, dockB) {
    const bubble = document.getElementById('owBubble');
    if (!bubble) return;
    const now = performance.now();
    if (bubble.hidden && now > state.bubbleUntil) return;
    if (now > state.bubbleUntil && now > state.bubbleFade) {
      bubble.hidden = true; bubble.style.opacity = '';
      return;
    }
    if (now > state.bubbleUntil) {
      const k = 1 - (now - state.bubbleUntil) / BUBBLE_FADE;
      bubble.style.opacity = String(Math.max(0, k));
    } else {
      bubble.style.opacity = '1';
    }
    const p = ctx.getP && ctx.getP();
    if (!p || !ctx.worldToScreen) return;
    const fy = p.floorY ?? p.y;
    const head = ctx.worldToScreen(p.x, fy + 1.8, p.z);
    if (!head) return;
    const minX = 12 + safe.l, maxX = rLeft - 12;
    const minY = Math.max(72, safe.t + 8);
    let x = head.x, y = head.y - 12, beside = false, tail = true;
    // default: above the head
    bubble.style.transform = 'translate(-50%, -100%)';
    // overlap dock B or CKZ? Prefer beside, left first, at head height, no tail. Never below the head.
    const brW = Math.min(200, bubble.offsetWidth || 160);
    const brH = bubble.offsetHeight || 36;
    const overlaps = (bx, by, w, h, r) => r && !(bx + w < r.x || bx > r.x + r.w || by + h < r.y || by > r.y + r.h);
    const aboveRect = { x: x - brW / 2, y: y - brH, w: brW, h: brH };
    const ckzRect = ckz ? { x: ckz.left, y: ckz.top, w: ckz.right - ckz.left, h: ckz.bottom - ckz.top } : null;
    const dockRect = dockB;
    if ((ckzRect && overlaps(aboveRect.x, aboveRect.y, aboveRect.w, aboveRect.h, ckzRect) && aboveRect.y + aboveRect.h > ckzRect.y + 8)
        || (dockRect && overlaps(aboveRect.x, aboveRect.y, aboveRect.w, aboveRect.h, dockRect))) {
      beside = true; tail = false;
      x = head.x - 90;
      y = head.y;
      bubble.style.transform = 'translate(-100%, -50%)';
      if (x - brW < minX) { x = head.x + 90; bubble.style.transform = 'translate(0, -50%)'; }
    }
    x = Math.max(minX + (beside ? 0 : brW / 2), Math.min(maxX - (beside ? 0 : brW / 2), x));
    y = Math.max(minY, y);
    // never below the head
    if (y > head.y + 4) y = head.y;
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
    bubble.classList.toggle('noTail', !tail);
  }

  function showBubble(text) {
    ensure();
    const bubble = document.getElementById('owBubble');
    if (!bubble) return;
    const tx = bubble.querySelector('.owBubTx') || bubble;
    if (tx !== bubble) tx.textContent = text;
    else {
      bubble.textContent = text;
    }
    bubble.hidden = false;
    bubble.style.opacity = '1';
    const now = performance.now();
    state.bubbleUntil = now + BUBBLE_MS;
    state.bubbleFade = state.bubbleUntil + BUBBLE_FADE;
    state.lastUse = now;
  }

  function enter() {
    ensure();
    state.open = false;
    setOpenUi(false);
    const { talk } = els();
    if (talk) talk.classList.add('on');
    document.body.classList.add('owTalkReady');
    layout();
  }
  function leave() {
    close();
    const { talk, bubble } = els();
    if (talk) talk.classList.remove('on');
    if (bubble) bubble.hidden = true;
    document.body.classList.remove('owTalkReady', 'owTalkDockB', 'owTalkOpen');
    state.queued.length = 0;
  }

  return {
    get open() { return state.open; },
    ensure, enter, leave, layout, open, close, toggle, holdToast, showBubble,
    markUse() { state.lastUse = performance.now(); },
  };
}

