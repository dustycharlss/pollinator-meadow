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
    pendingDock: 'A',
    pendingSince: 0,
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
    let fb = document.getElementById('owFriendBubble');
    if (!fb) {
      fb = document.createElement('div');
      fb.id = 'owFriendBubble';
      fb.hidden = true;
      fb.innerHTML = '<i class="owTail"></i><span class="owBubTx"></span>';
      document.body.appendChild(fb);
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
    const tip = document.getElementById('tipBox');
    if (tip) tip.classList.toggle('owHeld', open);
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
    // inset:0 + padding:env(...) — width:0;height:0 with top and bottom both set
    // made the browser ignore bottom, so c.b became innerHeight and dock B went to y -100.
    const probe = document.getElementById('owSafeProbe') || (() => {
      const p = document.createElement('div'); p.id = 'owSafeProbe';
      p.setAttribute('aria-hidden', 'true');
      document.body.appendChild(p); return p;
    })();
    probe.style.cssText = 'position:fixed;pointer-events:none;visibility:hidden;inset:0;box-sizing:border-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    const cs = getComputedStyle(probe);
    return {
      l: parseFloat(cs.paddingLeft) || 0,
      t: parseFloat(cs.paddingTop) || 0,
      r: parseFloat(cs.paddingRight) || 0,
      b: parseFloat(cs.paddingBottom) || 0,
    };
  }

  function characterZone(p) {
    if (!p || !ctx.worldToScreen) return null;
    const fy = p.floorY ?? p.y;
    const bodyY = p.y ?? fy;
    // Union of the standing box (floorY) and the flying body (y+1.8) so a
    // bee in the air is still inside the keep-clear zone.
    const headW = Math.max(fy + 1.8, bodyY + 1.8);
    const feetW = Math.min(fy, bodyY);
    const head = ctx.worldToScreen(p.x, headW, p.z);
    const feet = ctx.worldToScreen(p.x, feetW, p.z);
    if (!head || !feet) return null;
    const ax = head.x, headY = Math.min(head.y, feet.y);
    const feetY = Math.max(head.y, feet.y);
    return { ax, headY, feetY, left: ax - 80, right: ax + 80, top: headY - 64, bottom: feetY + 36, ok: head.ok !== false };
  }

  function layout() {
    if (!state.built) return;
    const { bar, talk, bubble, btns } = els();
    if (!bar) return;
    const safe = safeInsets();
    const rLeft = railLeft();
    const landscape = innerHeight <= 560 && innerWidth > innerHeight;
    const trayW = Math.max(160, Math.min(420, rLeft - 24));
    bar.style.width = trayW + 'px';
    bar.classList.toggle('owLandscape', landscape);

    const p = ctx.getP && ctx.getP();
    const ckz = characterZone(p);
    const bInt = document.getElementById('bInt');
    const talkEl = document.getElementById('owTalk');
    const intTop = bInt && bInt.getClientRects().length ? bInt.getBoundingClientRect().top : Infinity;
    const talkTop = talkEl && talkEl.getClientRects().length ? talkEl.getBoundingClientRect().top : Infinity;
    const actionTop = Math.min(intTop, talkTop);
    let dockATop, dockAX, dockBTop, dockBX, dockA = 'A', shrink = false;
    dockAX = 12 + safe.l;
    dockBX = dockAX;
    dockBTop = Math.max(8, Math.max(70, 64 + safe.t + 6));
    if (landscape) {
      dockAX = Math.max(70, safe.l + 8);
      dockBX = dockAX;
      dockATop = Math.max(8, 8 + safe.t);
      // Always compute B as bottom-left above the thumb zone (844x390 → y 268).
      // Do not copy A onto B — otherwise a B frame can still paint at y 8.
      dockBTop = Math.max(8, innerHeight - Math.max(22, safe.b) - TRAY_H - 8);
    } else {
      // Rule 1/8: dock A sits 12+92 above the action-cluster top (Interact / Talk), 588 at 390×844.
      const clusterTop = Number.isFinite(actionTop) && actionTop < innerHeight
        ? actionTop
        : (btns ? btns.getBoundingClientRect().top : (innerHeight - Math.max(22, safe.b) - 200));
      dockATop = Math.max(8, clusterTop - 12 - TRAY_H);
    }
    const maxRight = rLeft - 12;
    if (dockAX + trayW > maxRight) dockAX = Math.max(8, maxRight - trayW);
    if (dockBX + trayW > maxRight) dockBX = Math.max(8, maxRight - trayW);

    let want = 'A';
    if (ckz) {
      if (landscape) {
        // Keep-clear: if dock A (top-left) hits the character, move to
        // bottom-left above the thumb zone — not down onto a high character.
        const trayRect = { x: dockAX, y: dockATop, w: trayW, h: TRAY_H };
        const hits = !(ckz.right < trayRect.x || ckz.left > trayRect.x + trayRect.w || ckz.bottom < trayRect.y || ckz.top > trayRect.y + trayRect.h);
        if (hits || ckz.top < dockATop + TRAY_H + 8) {
          want = 'B';
          dockBTop = Math.max(8, innerHeight - Math.max(22, safe.b) - TRAY_H - 8);
        }
      } else if (ckz.bottom > dockATop - 12) {
        want = 'B';
      }
    }
    const now = performance.now();
    // Real 0.5 s hysteresis: switch only when the candidate has been held for 500 ms.
    if (want === state.dock) {
      state.pendingDock = want;
      state.pendingSince = now;
    } else if (state.pendingDock !== want) {
      state.pendingDock = want;
      state.pendingSince = now;
    } else if (now - state.pendingSince >= HYSTERESIS) {
      state.dock = want;
      state.lastSwitch = now;
    }
    const useB = state.dock === 'B';
    const x = useB ? dockBX : dockAX;
    const y = useB ? dockBTop : dockATop;
    bar.style.left = x + 'px';
    bar.style.top = y + 'px';
    bar.style.bottom = 'auto';
    bar.style.transform = 'none';
    document.body.classList.toggle('owTalkDockB', !!(state.open && useB));

    if (talk && btns) {
      talk.style.right = '0px';
      talk.style.bottom = (JUMP_H + TALK_GAP) + 'px';
    }

    const onCd = now / 1000 < (ctx.talkT ? ctx.talkT() : 0);
    bar.classList.toggle('owCd', onCd);

    if (state.open && now - state.lastUse > IDLE_CLOSE) close();

    const dockRect = state.open ? { x, y, w: trayW, h: TRAY_H } : null;
    const railRect = { x: rLeft, y: 0, w: innerWidth - rLeft, h: innerHeight };
    placeBubble(ckz, rLeft, safe, dockRect, railRect);
    placeFriendBubble(ckz, rLeft, safe, dockRect, railRect);
  }

  function placeBubble(ckz, rLeft, safe, dockRect, railRect) {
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
    const bodyY = p.y ?? fy;
    const head = ctx.worldToScreen(p.x, Math.max(fy + 1.8, bodyY + 1.8), p.z);
    if (!head) return;
    const brW = Math.min(200, bubble.offsetWidth || 160);
    const brH = bubble.offsetHeight || 36;
    const minX = 12 + safe.l, maxX = rLeft - 12 - brW;
    const minY = Math.max(72, safe.t + 8);
    const overlaps = (bx, by, w, h, r) => r && !(bx + w < r.x || bx > r.x + r.w || by + h < r.y || by > r.y + r.h);
    const blocked = (bx, by, w, h) => overlaps(bx, by, w, h, dockRect) || overlaps(bx, by, w, h, railRect);

    // 1) Above the head first: bubble bottom at headY−64−6, which sits just off the CKZ by definition.
    let x = head.x - brW / 2;
    let y = (ckz ? ckz.top : head.y - 64) - 6 - brH;
    let tail = true, beside = false;
    x = Math.max(minX, Math.min(maxX, x));
    y = Math.min(y, head.y - brH - 4);
    if (y < minY || blocked(x, y, brW, brH)) {
      // 2) Left of the head at head height, no tail, clamped off the rail.
      beside = true; tail = false;
      x = head.x - 90 - brW;
      y = head.y - brH / 2;
      x = Math.max(minX, Math.min(maxX, x));
      y = Math.max(minY, Math.min(head.y - 4, y));
      if (blocked(x, y, brW, brH) || x + brW > rLeft - 12) {
        // 3) Right, still clamped to railLeft−12 and never off-screen.
        x = Math.min(maxX, Math.max(minX, head.x + 90));
        y = Math.max(minY, Math.min(head.y - 4, head.y - brH / 2));
      }
    }
    if (y + brH > head.y + 4) y = head.y - brH;
    bubble.style.transform = beside ? 'translate(0, 0)' : 'translate(0, 0)';
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
    bubble.classList.toggle('noTail', !tail);
  }

  function placeFriendBubble(ckz, rLeft, safe, dockRect, railRect) {
    const bubble = document.getElementById('owFriendBubble');
    if (!bubble) return;
    const now = performance.now();
    if (now > (state.friendUntil || 0) && now > (state.friendFade || 0)) {
      bubble.hidden = true; bubble.style.opacity = '';
      state.friendWho = null;
      return;
    }
    if (!state.friendWho) { bubble.hidden = true; return; }
    if (now > state.friendUntil) {
      const k = 1 - (now - state.friendUntil) / BUBBLE_FADE;
      bubble.style.opacity = String(Math.max(0, k));
    } else {
      bubble.style.opacity = '1';
    }
    const p = state.friendWho;
    if (!p || !ctx.worldToScreen) return;
    const fy = p.floorY ?? p.y;
    const bodyY = p.y ?? fy;
    const head = ctx.worldToScreen(p.x, Math.max(fy + 1.8, bodyY + 1.8), p.z);
    if (!head) return;
    const brW = Math.min(200, bubble.offsetWidth || 140);
    const brH = bubble.offsetHeight || 32;
    const minX = 12 + safe.l, maxX = rLeft - 12 - brW;
    const minY = Math.max(72, safe.t + 8);
    const overlaps = (bx, by, w, h, r) => r && !(bx + w < r.x || bx > r.x + r.w || by + h < r.y || by > r.y + r.h);
    const ckzRect = ckz ? { x: ckz.left, y: ckz.top, w: ckz.right - ckz.left, h: ckz.bottom - ckz.top } : null;
    const blocked = (bx, by, w, h) => overlaps(bx, by, w, h, dockRect) || overlaps(bx, by, w, h, railRect) || overlaps(bx, by, w, h, ckzRect);

    let x = head.x - brW / 2;
    let y = (head.y - 64) - 6 - brH;
    let tail = true, beside = false;
    x = Math.max(minX, Math.min(maxX, x));
    y = Math.min(y, head.y - brH - 4);
    if (y < minY || blocked(x, y, brW, brH)) {
      beside = true; tail = false;
      x = head.x - 90 - brW;
      y = head.y - brH / 2;
      x = Math.max(minX, Math.min(maxX, x));
      y = Math.max(minY, Math.min(head.y - 4, y));
      if (blocked(x, y, brW, brH) || x + brW > rLeft - 12) {
        x = Math.min(maxX, Math.max(minX, head.x + 90));
        y = Math.max(minY, Math.min(head.y - 4, head.y - brH / 2));
      }
    }
    // If still inside the player CKZ, nudge further sideways and never stay inside it.
    if (blocked(x, y, brW, brH) && ckzRect) {
      const leftX = Math.max(minX, ckzRect.x - brW - 8);
      const rightX = Math.min(maxX, ckzRect.x + ckzRect.w + 8);
      const tryLeft = !blocked(leftX, y, brW, brH);
      const tryRight = !blocked(rightX, y, brW, brH);
      if (tryLeft) x = leftX;
      else if (tryRight) x = rightX;
      y = Math.max(minY, Math.min(head.y - 4, y));
      if (blocked(x, y, brW, brH)) {
        y = Math.max(minY, (ckzRect.y || minY) - brH - 8);
      }
    }
    if (y + brH > head.y + 4) y = head.y - brH;
    bubble.style.transform = 'translate(0, 0)';
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
    bubble.classList.toggle('noTail', !tail);
    bubble.hidden = false;
  }

  function showFriendBubble(who, text) {
    ensure();
    const bubble = document.getElementById('owFriendBubble');
    if (!bubble || !who) return;
    const tx = bubble.querySelector('.owBubTx') || bubble;
    const label = String(text || '').trim();
    if (tx !== bubble) tx.textContent = label;
    else bubble.textContent = label;
    bubble.hidden = false;
    bubble.style.opacity = '1';
    const now = performance.now();
    state.friendWho = who;
    state.friendUntil = now + BUBBLE_MS;
    state.friendFade = state.friendUntil + BUBBLE_FADE;
    layout();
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
    const fb = document.getElementById('owFriendBubble');
    if (fb) fb.hidden = true;
    state.friendWho = null;
    document.body.classList.remove('owTalkReady', 'owTalkDockB', 'owTalkOpen');
    state.queued.length = 0;
  }

  return {
    get open() { return state.open; },
    ensure, enter, leave, layout, open, close, toggle, holdToast, showBubble, showFriendBubble,
    markUse() { state.lastUse = performance.now(); },
  };
}

