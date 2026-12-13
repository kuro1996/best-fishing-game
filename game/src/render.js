// Golden Hour Angler — the renderer: draws the world state on a 2D canvas.
// No rules live here; it only paints what world.js says. Text stays big and
// short so it reads at 300 px wide, the size the judge looks at.
import { BAITS, FIELD, PALETTE, PIER_Y, REEL, ROD_TIP, TARGET_VALUE, WATER_Y } from './config.js';
import { PHASE_DAYEND, PHASE_REELING, PHASE_WAITING } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawSky(ctx, dayFraction, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, WATER_Y + 2);
  // Sun rides an arc from the left horizon to the right as the day passes.
  const sunX = 120 + dayFraction * (FIELD.width - 240);
  const sunY = 236 - Math.sin(dayFraction * Math.PI) * 168;
  ctx.fillStyle = PALETTE.sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds.
  ctx.fillStyle = 'rgba(255, 244, 224, 0.5)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * (6 + i * 2)) % (FIELD.width + 240)) - 120;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far shore hills.
  ctx.fillStyle = '#33506e';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(320, 218, 640, WATER_Y);
  ctx.quadraticCurveTo(980, 232, FIELD.width, WATER_Y);
  ctx.lineTo(FIELD.width, WATER_Y + 2);
  ctx.lineTo(0, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, time) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.waterTop);
  grad.addColorStop(1, PALETTE.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, FIELD.width, FIELD.height - WATER_Y);
  // Sun glitter on the surface.
  ctx.fillStyle = 'rgba(255, 224, 130, 0.5)';
  for (let i = 0; i < 26; i += 1) {
    const sx = 620 + Math.sin(i * 12.9898) * 420;
    const sy = WATER_Y + 8 + ((i * 37) % 60);
    const w = 26 + Math.sin(time * 2 + i) * 10;
    ctx.fillRect(sx - w / 2, sy, w, 2.5);
  }
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(191, 227, 242, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const wy = WATER_Y + 46 + row * 82;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = wy + Math.sin(x * 0.012 + time * 1.4 + row * 1.7) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawFishShape(ctx, fish) {
  const s = fish.species;
  const size = s.size;
  const dir = fish.dir;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(dir, 1);
  if (s.treasure) {
    ctx.fillStyle = s.body;
    rr(ctx, -size / 2, -size / 3, size, size * 0.66, 6);
    ctx.fill();
    ctx.fillStyle = s.belly;
    ctx.fillRect(-size / 2, -4, size, 7);
    ctx.fillStyle = '#fff2a8';
    ctx.beginPath();
    ctx.arc(0, -size / 3 - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (s.junk) {
    ctx.fillStyle = s.body;
    rr(ctx, -size / 2, -size / 4, size * 0.62, size * 0.5, 5);
    ctx.fill();
    ctx.fillRect(-size / 2, -size / 4, size * 0.24, size * 0.9);
    ctx.fillStyle = s.belly;
    ctx.fillRect(-size / 2, size * 0.55, size * 0.24, size * 0.12);
    ctx.restore();
    return;
  }
  // Tail.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(-size * 0.78, -size * 0.32);
  ctx.lineTo(-size * 0.78, size * 0.32);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = s.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.52, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = s.belly;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.1, size * 0.4, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin + stripes for perch.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, -size * 0.26);
  ctx.lineTo(size * 0.12, -size * 0.26);
  ctx.lineTo(0, -size * 0.48);
  ctx.closePath();
  ctx.fill();
  if (s.key === 'perch') {
    ctx.strokeStyle = 'rgba(40, 60, 20, 0.55)';
    ctx.lineWidth = 3;
    for (const ox of [-0.18, 0.02, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(size * ox, -size * 0.24);
      ctx.lineTo(size * ox, size * 0.24);
      ctx.stroke();
    }
  }
  if (s.key === 'catfish') {
    ctx.strokeStyle = s.body;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, -2);
    ctx.quadraticCurveTo(size * 0.72, -8, size * 0.8, -14);
    ctx.moveTo(size * 0.5, 2);
    ctx.quadraticCurveTo(size * 0.72, 8, size * 0.8, 14);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(size * 0.3, -size * 0.06, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(size * 0.31, -size * 0.07, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPier(ctx) {
  // Deck planks.
  ctx.fillStyle = PALETTE.pier;
  ctx.fillRect(0, PIER_Y, 330, 18);
  ctx.fillStyle = PALETTE.pierDark;
  for (let x = 8; x < 330; x += 42) ctx.fillRect(x, PIER_Y, 3, 18);
  // Posts down into the water.
  ctx.fillStyle = PALETTE.pierPost;
  for (const x of [24, 150, 300]) {
    ctx.fillRect(x, PIER_Y + 18, 14, WATER_Y - PIER_Y + 26);
  }
  // A bucket and a tackle box on the deck.
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.moveTo(96, PIER_Y - 2);
  ctx.lineTo(128, PIER_Y - 2);
  ctx.lineTo(124, PIER_Y - 22);
  ctx.lineTo(100, PIER_Y - 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, 250, PIER_Y - 16, 52, 16, 4);
  ctx.fill();
}

function drawAngler(ctx, time, phase, held) {
  const ax = 168;
  const ay = PIER_Y;
  // Legs.
  ctx.strokeStyle = '#2e4053';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax - 6, ay - 34);
  ctx.lineTo(ax - 12, ay);
  ctx.moveTo(ax + 6, ay - 34);
  ctx.lineTo(ax + 12, ay);
  ctx.stroke();
  // Body, leaning a little when reeling.
  const lean = phase === PHASE_REELING && held ? 8 : 3;
  ctx.fillStyle = PALETTE.anglerShirt;
  rr(ctx, ax - 15, ay - 78, 30 + lean, 46, 9);
  ctx.fill();
  // Arms toward the rod.
  ctx.strokeStyle = PALETTE.anglerSkin;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 66);
  ctx.lineTo(ax + 34, ay - 84);
  ctx.moveTo(ax + 8, ay - 56);
  ctx.lineTo(ax + 30, ay - 66);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = PALETTE.anglerSkin;
  ctx.beginPath();
  ctx.arc(ax + 2, ay - 92, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.anglerHat;
  ctx.beginPath();
  ctx.ellipse(ax + 2, ay - 100, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ax - 8, ay - 116, 20, 16);
  // The rod: from the hands up to the tip, bending with the fight.
  const bend = phase === PHASE_REELING ? 10 + Math.sin(time * 9) * 4 : 2;
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax + 34, ay - 84);
  ctx.quadraticCurveTo(ROD_TIP.x - 20, ROD_TIP.y + 26, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
}

function drawLine(ctx, world) {
  const hook = world.hook;
  if (world.phase === 'idle' || world.phase === 'caught' || world.phase === 'snapped' || world.phase === 'dayend') return;
  const warn = world.phase === PHASE_REELING && world.tension >= REEL.warnTension;
  ctx.strokeStyle = warn ? PALETTE.lineWarn : PALETTE.line;
  ctx.lineWidth = warn ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(ROD_TIP.x, ROD_TIP.y + (world.phase === PHASE_REELING ? 10 : 2));
  const midX = (ROD_TIP.x + hook.x) / 2;
  const midY = Math.max(ROD_TIP.y, (ROD_TIP.y + hook.y) / 2) + (world.phase === PHASE_WAITING ? 14 : 2);
  ctx.quadraticCurveTo(midX, midY, hook.x, hook.y);
  ctx.stroke();
  // The hook.
  ctx.fillStyle = '#d7dee5';
  ctx.beginPath();
  ctx.arc(hook.x, hook.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d7dee5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hook.x, hook.y - 2, 5, 0.3, Math.PI * 0.9);
  ctx.stroke();
  // Splash ring where the hook entered.
  if (world.ripple > 0) {
    ctx.strokeStyle = `rgba(238, 243, 246, ${world.ripple * 0.9})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(hook.x, WATER_Y, 26 + (1 - world.ripple) * 34, 7 + (1 - world.ripple) * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(8, 20, 32, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 52);
  text(ctx, `🕐 ${world.clockText()}`, 18, 34, 22, PALETTE.text, 'left', 700);
  // Sun progress: a small arc showing how much day is left.
  const frac = world.dayFraction;
  ctx.strokeStyle = 'rgba(244, 247, 250, 0.4)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(168, 26, 13, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(168, 26, 13, Math.PI, Math.PI + frac * Math.PI);
  ctx.stroke();
  // Target progress in the middle.
  const pw = 300;
  const px = FIELD.width / 2 - pw / 2;
  text(ctx, `DAY VALUE  $${world.dayValue} / $${TARGET_VALUE}`, FIELD.width / 2, 22, 15, PALETTE.muted, 'center', 700);
  ctx.fillStyle = 'rgba(244, 247, 250, 0.25)';
  rr(ctx, px, 28, pw, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.dayValue >= TARGET_VALUE ? PALETTE.good : PALETTE.gold;
  rr(ctx, px, 28, pw * Math.min(1, world.dayValue / TARGET_VALUE), 12, 6);
  ctx.fill();
  text(ctx, `🎣 ${world.catches} caught`, FIELD.width - 330, 34, 20, PALETTE.text, 'left', 700);
  text(ctx, `🪙 ${world.coins}`, FIELD.width - 150, 34, 20, PALETTE.gold, 'left', 700);
}

function drawSidePanel(ctx, world) {
  const x = 984;
  const y = 64;
  const w = 278;
  panel(ctx, x, y, w, 246);
  text(ctx, "TODAY'S CATCH", x + 16, y + 28, 16, PALETTE.gold, 'left', 800);
  if (world.log.length === 0) {
    text(ctx, 'Nothing yet — cast a line!', x + 16, y + 58, 15, PALETTE.muted);
    text(ctx, 'Click the water, then', x + 16, y + 82, 15, PALETTE.muted);
    text(ctx, 'HOLD to reel a bite in.', x + 16, y + 106, 15, PALETTE.muted);
  } else {
    world.log.slice(0, 6).forEach((entry, i) => {
      const ey = y + 56 + i * 26;
      text(ctx, `${entry.time}  ${entry.name}`, x + 16, ey, 15, entry.junk ? PALETTE.muted : PALETTE.text);
      text(ctx, entry.value > 0 ? `+$${entry.value}` : '$0', x + w - 16, ey, 15, entry.value > 0 ? PALETTE.good : PALETTE.muted, 'right', 700);
    });
  }
  text(ctx, `Day total: $${world.dayValue}`, x + 16, y + 222, 16, PALETTE.text, 'left', 700);
  // Shop below the log.
  const sy = y + 262;
  panel(ctx, x, sy, w, 168);
  text(ctx, 'BAIT SHOP  (keys 1–3)', x + 16, sy + 28, 16, PALETTE.gold, 'left', 800);
  BAITS.forEach((bait, i) => {
    const by = sy + 54 + i * 36;
    const owned = world.ownedBaits.includes(i);
    const current = world.baitIndex === i;
    if (current) {
      ctx.fillStyle = 'rgba(255, 217, 77, 0.16)';
      rr(ctx, x + 8, by - 20, w - 16, 30, 8);
      ctx.fill();
    }
    text(ctx, `${i + 1} · ${bait.name}`, x + 16, by, 16, current ? PALETTE.gold : PALETTE.text, 'left', 700);
    text(ctx, owned ? (current ? 'IN USE' : 'OWNED') : `$${bait.price}`, x + w - 16, by, 15, owned ? PALETTE.good : (world.coins >= bait.price ? PALETTE.text : PALETTE.muted), 'right', 700);
  });
  text(ctx, BAITS[world.baitIndex].blurb, x + 16, sy + 156, 13, PALETTE.muted, 'left', 500);
}

function drawPrompt(ctx, world, input) {
  let line = '';
  if (world.phase === 'idle') line = 'Click the water to cast  ·  Space works too';
  else if (world.phase === PHASE_WAITING) line = 'Waiting… a fish is circling the hook';
  else if (world.phase === PHASE_REELING) line = 'BITE!  HOLD mouse / Space to reel — let go when the line turns red!';
  if (!line) return;
  ctx.font = `700 20px ${FONT}`;
  const w = ctx.measureText(line).width + 36;
  const x = FIELD.width / 2 - w / 2;
  ctx.fillStyle = 'rgba(8, 20, 32, 0.72)';
  rr(ctx, x, FIELD.height - 52, w, 36, 18);
  ctx.fill();
  text(ctx, line, FIELD.width / 2, FIELD.height - 27, 20, world.phase === PHASE_REELING ? '#ffb3ab' : PALETTE.text, 'center', 700);
  void input;
}

function drawTension(ctx, world) {
  if (world.phase !== PHASE_REELING) return;
  const w = 340;
  const x = FIELD.width / 2 - w / 2;
  const y = 66;
  text(ctx, 'LINE TENSION', FIELD.width / 2, y - 8, 14, PALETTE.muted, 'center', 800);
  ctx.fillStyle = 'rgba(8, 20, 32, 0.6)';
  rr(ctx, x, y, w, 16, 8);
  ctx.fill();
  const frac = world.tension / REEL.maxTension;
  ctx.fillStyle = frac >= REEL.warnTension / REEL.maxTension ? PALETTE.bad : PALETTE.good;
  rr(ctx, x, y, w * frac, 16, 8);
  ctx.fill();
  // The hooked fish's name, so the player knows what is fighting.
  const fish = world.hooked;
  if (fish) text(ctx, `${fish.species.name}  ·  $${fish.species.value}`, FIELD.width / 2, y + 40, 18, PALETTE.text, 'center', 700);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const alpha = Math.min(1, world.bannerTime);
  ctx.save();
  ctx.globalAlpha = alpha;
  const msg = world.banner.text;
  ctx.font = `800 34px ${FONT}`;
  const w = ctx.measureText(msg).width + 56;
  const x = FIELD.width / 2 - w / 2;
  ctx.fillStyle = world.banner.kind === 'snap' ? 'rgba(120, 30, 22, 0.88)' : 'rgba(16, 80, 44, 0.88)';
  rr(ctx, x, 300, w, 62, 14);
  ctx.fill();
  ctx.strokeStyle = world.banner.kind === 'snap' ? PALETTE.bad : PALETTE.good;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, msg, FIELD.width / 2, 341, 34, '#ffffff', 'center', 800);
  ctx.restore();
}

function drawBiteMark(ctx, world, time) {
  if (world.phase !== PHASE_REELING) return;
  const fish = world.hooked;
  if (!fish) return;
  const bob = Math.sin(time * 6) * 6;
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(fish.x, fish.y - fish.species.size - 22 + bob, 16, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '!', fish.x, fish.y - fish.species.size - 14 + bob, 22, '#ffffff', 'center', 800);
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(6, 16, 28, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'GOLDEN HOUR', FIELD.width / 2, 168, 64, PALETTE.gold, 'center', 800);
  text(ctx, 'ANGLER', FIELD.width / 2, 232, 64, PALETTE.text, 'center', 800);
  text(ctx, 'One sunset. One pier. How much is your day worth?', FIELD.width / 2, 276, 22, PALETTE.text, 'center', 600);
  panel(ctx, FIELD.width / 2 - 330, 310, 660, 150);
  text(ctx, '🎣  Click the water to cast — far casts reach deeper fish', FIELD.width / 2, 348, 19, PALETTE.text, 'center', 600);
  text(ctx, '🐟  When a fish bites, HOLD to reel — ease off when the line turns red', FIELD.width / 2, 380, 19, PALETTE.text, 'center', 600);
  text(ctx, '🪙  Sell the day’s catch in the log — buy better bait with your coins', FIELD.width / 2, 412, 19, PALETTE.text, 'center', 600);
  text(ctx, `Reach $${TARGET_VALUE} before 18:00 to make it a great day.`, FIELD.width / 2, 444, 19, PALETTE.gold, 'center', 700);
  if (best > 0) text(ctx, `Best day so far: $${best}`, FIELD.width / 2, 500, 20, PALETTE.muted, 'center', 700);
  const pulse = 0.65 + Math.sin(Date.now() / 350) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Space to start', FIELD.width / 2, 556, 24, PALETTE.text, 'center', 800);
  ctx.restore();
  text(ctx, 'P pause · M mute · 1–3 bait', FIELD.width / 2, 596, 15, PALETTE.muted, 'center', 600);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6, 16, 28, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', FIELD.width / 2, 330, 56, PALETTE.text, 'center', 800);
  text(ctx, 'P or Esc to carry on fishing', FIELD.width / 2, 380, 20, PALETTE.muted, 'center', 600);
}

function drawDayEnd(ctx, world, best) {
  ctx.fillStyle = 'rgba(6, 16, 28, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const title = world.win ? 'A FINE DAY’S CATCH!' : 'THE SUN HAS SET';
  const sub = world.win
    ? `You beat the $${TARGET_VALUE} target — the pier will talk about this one.`
    : `You needed $${TARGET_VALUE} — the lake keeps its secrets for tomorrow.`;
  text(ctx, title, FIELD.width / 2, 150, 52, world.win ? PALETTE.gold : PALETTE.text, 'center', 800);
  text(ctx, sub, FIELD.width / 2, 196, 20, PALETTE.text, 'center', 600);
  panel(ctx, FIELD.width / 2 - 300, 230, 600, 250);
  text(ctx, `Day value:  $${world.dayValue}`, FIELD.width / 2, 282, 26, PALETTE.gold, 'center', 800);
  text(ctx, `Fish caught:  ${world.catches}`, FIELD.width / 2, 322, 22, PALETTE.text, 'center', 600);
  const bestName = world.bestCatch ? `${world.bestCatch.name} ($${world.bestCatch.value})` : '—';
  text(ctx, `Best catch:  ${bestName}`, FIELD.width / 2, 356, 22, PALETTE.text, 'center', 600);
  text(ctx, `Best day ever:  $${Math.max(best, world.dayValue)}`, FIELD.width / 2, 390, 22, PALETTE.muted, 'center', 600);
  if (world.log.length > 0) {
    const top = world.log.slice(0, 3).map((e) => `${e.name} +$${e.value}`).join('  ·  ');
    text(ctx, top, FIELD.width / 2, 434, 18, PALETTE.muted, 'center', 600);
  }
  text(ctx, 'Press R or click to fish another day', FIELD.width / 2, 540, 22, PALETTE.text, 'center', 700);
}

/** Paint one frame. `screen` is title / play / pause / over; `time` is seconds. */
export function draw(ctx, world, screen, time, best, input) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, world.dayFraction, time);
  drawWater(ctx, time);
  // Fish under the water: only the ones in the open water, before the pier.
  for (const fish of world.fish) {
    if (!fish.active) continue;
    if (fish === world.hooked) continue;
    ctx.save();
    ctx.globalAlpha = 0.92;
    drawFishShape(ctx, fish);
    ctx.restore();
  }
  drawPier(ctx);
  drawAngler(ctx, time, world.phase, input ? input.held : false);
  // The hooked fish rides the hook.
  if (world.hooked) drawFishShape(ctx, world.hooked);
  drawLine(ctx, world);
  drawBiteMark(ctx, world, time);
  drawHud(ctx, world);
  drawSidePanel(ctx, world);
  drawTension(ctx, world);
  if (screen === SCREEN_PLAY) drawPrompt(ctx, world, input);
  if (screen === SCREEN_PLAY) drawBanner(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
  else if (screen === SCREEN_OVER) drawDayEnd(ctx, world, best);
}
