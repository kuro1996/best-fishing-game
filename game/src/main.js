// Golden Hour Angler — the entry point: the loop, the screens, the wiring
// between input, world, renderer and audio. The rules live in world.js; this
// file only decides what a gesture means on each screen.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { draw, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_BITE, EVENT_BUY, EVENT_CAST, EVENT_CAUGHT, EVENT_DAYEND, EVENT_DENIED,
  EVENT_SNAPPED, EVENT_SPLASH, PHASE_DAYEND, World,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shotName = params.get('shot');

const world = new World(seed);
const input = new Input(canvas);
const audio = new Audio();

let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) ?? '0') || 0; } catch { best = 0; }

let time = 0;
let accumulator = 0;
let last = performance.now();
let reelTickTimer = 0;
/** Edge intents latched until the next simulation step consumes them. */
let pendingCast = null;
let pendingBuy = null;

function saveBest() {
  if (world.dayValue > best) {
    best = world.dayValue;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

function announce(message) {
  if (status) status.textContent = message;
}

function handleEvents(events) {
  if (events & EVENT_CAST) audio.cast();
  if (events & EVENT_SPLASH) audio.splash();
  if (events & EVENT_BITE) { audio.bite(); announce('A fish bit! Hold to reel it in.'); }
  if (events & EVENT_CAUGHT) { audio.catch(); saveBest(); announce(world.banner ? world.banner.text : 'Caught!'); }
  if (events & EVENT_SNAPPED) { audio.snap(); announce('The line snapped.'); }
  if (events & EVENT_BUY) audio.buy();
  if (events & EVENT_DENIED) audio.denied();
  if (events & EVENT_DAYEND) {
    audio.dayEnd(world.win);
    saveBest();
    screen = SCREEN_OVER;
    announce(world.win ? `Day over — a fine catch, $${world.dayValue}.` : `Day over — $${world.dayValue}. The lake waits for tomorrow.`);
  }
}

function clickBuysBait() {
  // The shop lives in the right-hand panel: a click on a bait row buys it.
  // Geometry mirrors render.js (PANEL_X / SHOP_Y / SHOP_ROW_H).
  const { x, y } = input.mouse;
  if (x < 976 || x > 1264) return null;
  for (let i = 0; i < 3; i += 1) {
    const by = 424 + 56 + i * 56;
    if (y >= by && y <= by + 50) return i;
  }
  return null;
}

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  time += elapsed;

  if (screen === SCREEN_TITLE) {
    if (input.pressed || input.anyKey(['Space', 'Enter'])) {
      audio.ensure();
      audio.click();
      screen = SCREEN_PLAY;
      announce('Fishing. Click the water to cast.');
    }
  } else if (screen === SCREEN_PLAY) {
    if (input.anyKey(['KeyP', 'Escape'])) {
      screen = SCREEN_PAUSE;
      announce('Paused.');
    } else if (input.anyKey(['KeyM'])) {
      audio.ensure();
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    } else {
      let buy = null;
      if (input.anyKey(['Digit1'])) buy = 0;
      else if (input.anyKey(['Digit2'])) buy = 1;
      else if (input.anyKey(['Digit3'])) buy = 2;
      if (input.pressed) {
        audio.ensure();
        const baitRow = clickBuysBait();
        if (baitRow !== null) buy = baitRow;
        else if (input.mouse.y > 52) pendingCast = { x: input.mouse.x };
      }
      if (buy !== null) pendingBuy = buy;
      const intent = {
        cast: pendingCast !== null,
        castX: pendingCast ? pendingCast.x : input.mouse.x,
        held: input.held,
        buy: pendingBuy,
      };
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        handleEvents(world.step(STEP, intent));
        // The reel tick is a sound, not a rule: tick while reeling.
        if (world.phase === 'reeling' && input.held) {
          reelTickTimer -= STEP;
          if (reelTickTimer <= 0) { audio.reelTick(); reelTickTimer = 0.09; }
        }
        pendingCast = null;
        pendingBuy = null;
        intent.cast = false;
        intent.buy = null;
      }
      if (world.phase === PHASE_DAYEND && screen === SCREEN_PLAY) screen = SCREEN_OVER;
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.anyKey(['KeyP', 'Escape']) || input.pressed) {
      screen = SCREEN_PLAY;
      announce('Back to fishing.');
    }
  } else if (screen === SCREEN_OVER) {
    if (input.pressed || input.anyKey(['KeyR', 'Space', 'Enter'])) {
      audio.ensure();
      audio.click();
      world.reset();
      screen = SCREEN_PLAY;
      announce('A new day. Click the water to cast.');
    }
  }

  draw(ctx, world, screen, time, best, input);
  input.endFrame();
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}

// Screenshot mode: stage the named scene once, paint it twice, and say so.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  saveBest();
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  draw(ctx, world, screen, 42, best, input);
  draw(ctx, world, screen, 42, best, input);
  window.__shotReady = true;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  requestAnimationFrame(frame);
}
