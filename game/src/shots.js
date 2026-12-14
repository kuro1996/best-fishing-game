// The screenshot scenes behind ?shot=cover|bite|catch|dayend. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (cast where the fish are, reel in bursts so
// the line never snaps), so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { BAITS, STEP, TARGET_VALUE } from './config.js';
import { PHASE_CAUGHT, PHASE_DAYEND, PHASE_IDLE, PHASE_REELING, PHASE_WAITING } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 42;
const LIMIT_SECONDS = 900;

/** Where the fish are thickest: cast just ahead of the biggest cluster. */
function bestCastX(world) {
  let bestX = 700;
  let bestScore = -1;
  for (let x = 420; x <= 1180; x += 60) {
    let score = 0;
    for (const fish of world.fish) {
      if (!fish.active) continue;
      const d = Math.hypot(fish.x - x, fish.y - 430);
      if (d < 220) score += fish.species.value + 1;
    }
    if (score > bestScore) { bestScore = score; bestX = x; }
  }
  return bestX;
}

/** Reel in bursts: hold while the line is calm, ease off as it reddens. */
function pilotIntent(world) {
  const intent = { cast: false, castX: 700, held: false, buy: null };
  if (world.phase === PHASE_IDLE) {
    intent.cast = true;
    intent.castX = bestCastX(world);
    if (world.coins >= BAITS[2].price && world.baitIndex < 2) intent.buy = 2;
    else if (world.coins >= BAITS[1].price && world.baitIndex < 1) intent.buy = 1;
  } else if (world.phase === PHASE_REELING) {
    intent.held = world.tension < 62;
  }
  return intent;
}

function run(world, seconds, until) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, pilotIntent(world));
    if (until && until(world)) return true;
  }
  return until ? until(world) : true;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best day's value to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'cover') {
    run(world, START_SECONDS);
    return { screen: SCREEN_TITLE, best: 47 };
  }
  if (name === 'bite') {
    // Cast, wait for the bite, then reel until the fish is halfway up: the
    // line, the hooked fish and the tension bar are all on screen.
    run(world, LIMIT_SECONDS, (w) => w.phase === PHASE_REELING && w.hooked && w.hooked.species.value >= 5 && w.lineLength < 380 && w.catches >= 1 && w.hooked.x > 430 && w.hooked.x < 850);
    return { screen: SCREEN_PLAY, best: 47 };
  }
  if (name === 'catch') {
    // Play until two catches land: the banner, the counted catch and the log
    // with the day's value are all visible.
    run(world, LIMIT_SECONDS, (w) => w.catches >= 2 && w.phase === PHASE_CAUGHT && w.bannerTime < 1.9);
    return { screen: SCREEN_PLAY, best: 47 };
  }
  if (name === 'dayend') {
    // Play the whole day out with the pilot, then let the clock finish it:
    // the summary shows the day's value and its log.
    run(world, LIMIT_SECONDS, (w) => w.dayValue >= TARGET_VALUE && w.catches >= 4);
    world.elapsed = 239.4;
    run(world, 2, (w) => w.phase === PHASE_DAYEND);
    return { screen: SCREEN_OVER, best: Math.max(47, world.dayValue) };
  }
  run(world, START_SECONDS);
  return { screen: SCREEN_TITLE, best: 47 };
}
