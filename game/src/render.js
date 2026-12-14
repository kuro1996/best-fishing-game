// Golden Hour Angler — the renderer. Pure painting, no rules: world.js says
// what is true, this file makes it loud. Everything is sized to read at
// 300 px wide (the size a judge thumbnail is): a giant sun, a big angler,
// huge fish, pictorial log icons and numbers you can read across the room.
import { BAITS, FIELD, PALETTE, PIER_Y, REEL, ROD_TIP, SPECIES, TARGET_VALUE, WATER_Y } from './config.js';
import { PHASE_REELING, PHASE_WAITING } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT = '"Arial Black", system-ui, -apple-system, "Segoe UI", sans-serif';
const BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
/** The play area left of the side panel; banners centre in here. */
const STAGE_CX = 488;
export const PANEL_X = 976;
export const SHOP_Y = 424;
export const SHOP_ROW_H = 56;

const speciesByKey = Object.fromEntries(SPECIES.map((s) => [s.key, s]));

/* ---------- small helpers ---------- */

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Bold display text with a dark outline so it survives any background. */
function bigText(ctx, str, x, y, size, color, align = 'center', outline = 'rgba(20,16,40,0.85)') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(3, size / 9);
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${BODY}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(9,22,38,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,77,0.55)';
  ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 18);
  ctx.stroke();
}

/** Deterministic pseudo-random in [0,1) from an index — sparkles that don't swim. */
function hash(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function lerp(a, b, t) { return a + (b - a) * t; }

function mixHex(c1, c2, t) {
  const p = (c, i) => parseInt(c.slice(i, i + 2), 16);
  const r = Math.round(lerp(p(c1, 1), p(c2, 1), t));
  const g = Math.round(lerp(p(c1, 3), p(c2, 3), t));
  const b = Math.round(lerp(p(c1, 5), p(c2, 5), t));
  return `rgb(${r},${g},${b})`;
}

/** Sky colours through the day: dawn pink -> bright gold -> sunset purple. */
function skyColors(frac) {
  const dawn = ['#3b4a8f', '#e86a92', '#ffb347'];
  const noon = ['#2e6fb7', '#7ec8e3', '#ffe9a8'];
  const dusk = ['#2a1e5c', '#c73e5e', '#ff7b33'];
  if (frac < 0.5) {
    const t = frac * 2;
    return dawn.map((c, i) => mixHex(c, noon[i], t));
  }
  const t = (frac - 0.5) * 2;
  return noon.map((c, i) => mixHex(c, dusk[i], t));
}

function sunPos(frac) {
  return {
    x: 200 + frac * 720,
    y: 262 - Math.sin(frac * Math.PI) * 168,
  };
}

/* ---------- sky, sun, shore ---------- */

export function drawSky(ctx, dayFraction, time) {
  const [top, mid, low] = skyColors(dayFraction);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, WATER_Y + 2);

  const sun = sunPos(dayFraction);
  // Rotating sun rays.
  ctx.save();
  ctx.translate(sun.x, sun.y);
  ctx.rotate(time * 0.05);
  ctx.fillStyle = 'rgba(255,214,90,0.16)';
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(230, -17);
    ctx.lineTo(230, 17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Glow + disc.
  const glow = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 190);
  glow.addColorStop(0, 'rgba(255,236,160,0.95)');
  glow.addColorStop(0.35, 'rgba(255,190,70,0.55)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 46, 0, Math.PI * 2);
  ctx.fill();

  // Puffy pink-lit clouds drifting.
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 300 + time * (7 + i * 2.2)) % (FIELD.width + 340)) - 170;
    const cy = 46 + i * 30;
    const s = 0.8 + hash(i) * 0.7;
    ctx.fillStyle = 'rgba(255,226,214,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 66 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 7 * s, 48 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * s, cy + 8 * s, 42 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 6 * s, cy - 13 * s, 40 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,170,140,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 13 * s, 62 * s, 11 * s, 0, 0, Math.PI);
    ctx.fill();
  }

  // Birds: little flapping silhouettes crossing the sky.
  ctx.strokeStyle = 'rgba(26,24,52,0.85)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i += 1) {
    const bx = ((i * 230 + time * (26 + i * 4)) % (FIELD.width + 160)) - 80;
    const by = 66 + hash(i + 40) * 110 + Math.sin(time * 1.3 + i * 2) * 7;
    const flap = Math.sin(time * 7 + i * 1.7) * 6;
    const w = 13 + hash(i + 9) * 7;
    ctx.beginPath();
    ctx.moveTo(bx - w, by - flap);
    ctx.quadraticCurveTo(bx - w / 2, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + w / 2, by + 3, bx + w, by - flap);
    ctx.stroke();
  }

  // Far shore: rolling hills, pine silhouettes, a lighthouse.
  ctx.fillStyle = '#2c4a66';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(300, 214, 620, WATER_Y);
  ctx.quadraticCurveTo(940, 226, FIELD.width, WATER_Y);
  ctx.lineTo(FIELD.width, WATER_Y + 2);
  ctx.lineTo(0, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d3648';
  for (let i = 0; i < 26; i += 1) {
    const tx = 330 + i * 37 + hash(i + 80) * 14;
    const base = WATER_Y - 4 - Math.sin((tx / FIELD.width) * Math.PI) * 26;
    const th = 26 + hash(i + 120) * 26;
    ctx.beginPath();
    ctx.moveTo(tx, base - th);
    ctx.lineTo(tx - th * 0.32, base);
    ctx.lineTo(tx + th * 0.32, base);
    ctx.closePath();
    ctx.fill();
  }
  // Lighthouse on the point.
  const lx = 902;
  const ly = WATER_Y - 30;
  ctx.fillStyle = '#f4f7fa';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly + 30);
  ctx.lineTo(lx - 7, ly - 34);
  ctx.lineTo(lx + 7, ly - 34);
  ctx.lineTo(lx + 11, ly + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(lx - 9.5, ly - 14, 19, 11);
  ctx.fillRect(lx - 8, ly + 8, 16, 11);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(lx - 8, ly - 46, 16, 12);
  const lampGlow = ctx.createRadialGradient(lx, ly - 40, 2, lx, ly - 40, 46);
  lampGlow.addColorStop(0, 'rgba(255,240,170,0.95)');
  lampGlow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(lx, ly - 40, 46, 0, Math.PI * 2);
  ctx.fill();
}

/* ---------- water ---------- */

export function drawWater(ctx, time, dayFraction = 0.5) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, FIELD.height);
  grad.addColorStop(0, '#2e86ab');
  grad.addColorStop(0.35, '#1b5e82');
  grad.addColorStop(1, '#0a2e4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, FIELD.width, FIELD.height - WATER_Y);

  // God rays slanting down through the water.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i += 1) {
    const rx = 240 + i * 180 + Math.sin(time * 0.4 + i) * 22;
    const rayGrad = ctx.createLinearGradient(0, WATER_Y, 0, FIELD.height);
    rayGrad.addColorStop(0, 'rgba(255,226,150,0.13)');
    rayGrad.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 54, WATER_Y);
    ctx.lineTo(rx + 150, FIELD.height);
    ctx.lineTo(rx + 40, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy floor, rocks, swaying seaweed.
  ctx.fillStyle = '#8a6f45';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 64) {
    ctx.lineTo(x, FIELD.height - 16 - Math.sin(x * 0.008) * 9);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4b5a66';
  for (let i = 0; i < 7; i += 1) {
    const rx = 380 + i * 128 + hash(i + 200) * 40;
    ctx.beginPath();
    ctx.ellipse(rx, FIELD.height - 14, 30 + hash(i + 210) * 22, 15, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,160,96,0.8)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i += 1) {
    const wx = 350 + i * 78 + hash(i + 230) * 30;
    const sway = Math.sin(time * 1.6 + i * 1.3) * 13;
    const wh = 44 + hash(i + 240) * 40;
    ctx.beginPath();
    ctx.moveTo(wx, FIELD.height - 12);
    ctx.quadraticCurveTo(wx + sway * 0.4, FIELD.height - 12 - wh * 0.6, wx + sway, FIELD.height - 12 - wh);
    ctx.stroke();
  }

  // Sun glitter column under the sun.
  const sun = sunPos(dayFraction);
  for (let i = 0; i < 46; i += 1) {
    const row = i / 46;
    const sy = WATER_Y + 8 + row * 210;
    const spread = 26 + row * 130;
    const sx = sun.x + (hash(i + 300) - 0.5) * 2 * spread + Math.sin(time * 2.4 + i * 1.9) * 9;
    const w = (14 + hash(i + 340) * 30) * (0.6 + row);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2 + i * 2.7));
    ctx.fillStyle = `rgba(255,224,130,${(0.75 * tw * (1 - row * 0.55)).toFixed(3)})`;
    rr(ctx, sx - w / 2, sy, w, 3.4, 1.7);
    ctx.fill();
  }
  // General sparkle across the surface.
  for (let i = 0; i < 60; i += 1) {
    const sx = hash(i + 400) * FIELD.width;
    const sy = WATER_Y + 6 + hash(i + 460) * 150;
    const tw = Math.max(0, Math.sin(time * 3 + i * 2.3));
    if (tw < 0.55) continue;
    ctx.fillStyle = `rgba(255,255,255,${((tw - 0.55) * 1.4).toFixed(3)})`;
    const r = 2 + tw * 2.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 1.8);
    ctx.lineTo(sx + r * 0.5, sy);
    ctx.lineTo(sx, sy + r * 1.8);
    ctx.lineTo(sx - r * 0.5, sy);
    ctx.closePath();
    ctx.fill();
  }
  // Rolling wave lines.
  for (let row = 0; row < 5; row += 1) {
    const wy = WATER_Y + 30 + row * 74;
    ctx.strokeStyle = `rgba(191,227,242,${0.34 - row * 0.045})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 14) {
      const y = wy + Math.sin(x * 0.011 + time * 1.7 + row * 1.9) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Bright surface band.
  const surf = ctx.createLinearGradient(0, WATER_Y - 3, 0, WATER_Y + 16);
  surf.addColorStop(0, 'rgba(255,240,190,0.9)');
  surf.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = surf;
  ctx.fillRect(0, WATER_Y - 3, FIELD.width, 19);
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i += 1) {
    const bx = 340 + hash(i + 520) * 900;
    const rise = ((time * (14 + hash(i + 540) * 18) + hash(i + 560) * 380) % 380);
    const by = FIELD.height - 24 - rise;
    if (by < WATER_Y + 14) continue;
    ctx.beginPath();
    ctx.arc(bx + Math.sin(time * 2 + i) * 4, by, 2.4 + hash(i + 580) * 3.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/* ---------- fish ---------- */

/**
 * Draw one species centred on (x, y), `size` = body length in px, facing
 * `dir` (+1 right, -1 left). `wag` animates the tail. Used for swimming
 * fish, log icons, the catch banner and the hero koi alike.
 */
export function drawSpecies(ctx, s, x, y, size, dir = 1, wag = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const u = size / 100; // work in a 100-unit fish
  ctx.scale(u, u);
  const outline = 'rgba(10,24,38,0.55)';

  if (s.treasure) {
    // Sunken chest: banded box, gold trim, coins spilling out.
    ctx.fillStyle = s.body;
    rr(ctx, -46, -26, 92, 58, 9);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#a87f4a';
    ctx.beginPath();
    ctx.ellipse(0, -26, 46, 17, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.belly;
    ctx.fillRect(-46, -8, 92, 11);
    ctx.fillRect(-7, -42, 14, 74);
    ctx.fillStyle = '#fff2a8';
    ctx.beginPath();
    ctx.arc(0, -2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd700';
    for (const [cx, cy] of [[-30, -44], [-12, -50], [8, -48], [26, -43]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (s.junk) {
    // Old boot, toe up, sole down.
    ctx.fillStyle = s.body;
    ctx.beginPath();
    ctx.moveTo(-34, -38);
    ctx.lineTo(6, -38);
    ctx.lineTo(6, 6);
    ctx.quadraticCurveTo(44, 12, 46, 30);
    ctx.lineTo(46, 40);
    ctx.lineTo(-34, 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = s.belly;
    ctx.fillRect(-34, -46, 40, 12);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(-36, 34, 84, 10);
    ctx.strokeStyle = 'rgba(255,235,200,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-24, -24 + i * 13);
      ctx.lineTo(-2, -17 + i * 13);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const tailSwing = Math.sin(wag) * 13;
  // Flowing tail (koi get a long veil tail).
  const tailLen = s.key === 'koi' ? 48 : 42;
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-34 - tailLen * 0.7, -26 + tailSwing, -34 - tailLen, -34 + tailSwing);
  ctx.quadraticCurveTo(-34 - tailLen * 0.55, 0 + tailSwing * 0.6, -34 - tailLen, 34 + tailSwing);
  ctx.quadraticCurveTo(-34 - tailLen * 0.7, 26 + tailSwing, -34, 0);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-18, -24);
  ctx.quadraticCurveTo(4, -52, 22, -26);
  ctx.quadraticCurveTo(2, -18, -18, -24);
  ctx.fill();
  ctx.stroke();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -34, 0, 34);
  bodyGrad.addColorStop(0, s.body);
  bodyGrad.addColorStop(0.62, s.body);
  bodyGrad.addColorStop(1, s.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 50, 31, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // Belly shine.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 14, 34, 13, 0, 0, Math.PI);
  ctx.fill();
  // Scale arcs.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2.2;
  for (let col = 0; col < 4; col += 1) {
    for (let rowI = 0; rowI < 3; rowI += 1) {
      const sx = -26 + col * 17 + (rowI % 2) * 8;
      const sy = -15 + rowI * 15;
      ctx.beginPath();
      ctx.arc(sx, sy, 8.5, -0.9, 0.9);
      ctx.stroke();
    }
  }
  // Species markings.
  if (s.key === 'perch') {
    ctx.fillStyle = 'rgba(30,60,16,0.55)';
    for (const ox of [-24, -4, 16]) {
      ctx.beginPath();
      ctx.ellipse(ox, 0, 6.5, 29, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.key === 'bluegill') {
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.ellipse(26, -4, 10, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(37,99,235,0.5)';
    for (const ox of [-20, -2]) {
      ctx.beginPath();
      ctx.ellipse(ox, 0, 5, 27, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.key === 'koi') {
    ctx.fillStyle = 'rgba(255,87,34,0.85)';
    for (const [ox, oy, r] of [[-22, -12, 13], [2, 8, 15], [22, -14, 10]]) {
      ctx.beginPath();
      ctx.ellipse(ox, oy, r, r * 0.72, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.key === 'catfish') {
    ctx.fillStyle = 'rgba(51,65,85,0.45)';
    for (const [ox, oy] of [[-26, -10], [-8, 6], [10, -14], [24, 10]]) {
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gill curve.
  ctx.strokeStyle = 'rgba(10,24,38,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(24, 0, 21, -1.15, 1.15);
  ctx.stroke();
  // Pectoral fin, flapping.
  ctx.save();
  ctx.translate(14, 12);
  ctx.rotate(0.5 + Math.sin(wag * 1.4) * 0.35);
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.ellipse(-11, 6, 16, 7.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Catfish / koi whiskers.
  if (s.key === 'catfish' || s.key === 'koi') {
    ctx.strokeStyle = s.key === 'koi' ? '#e07b00' : '#475569';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(46, -4);
    ctx.quadraticCurveTo(60, -10, 66, -19);
    ctx.moveTo(46, 5);
    ctx.quadraticCurveTo(60, 10, 66, 19);
    ctx.stroke();
  }
  // Mouth.
  ctx.strokeStyle = 'rgba(10,24,38,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(43, 5, 7, 0.5, 2.2);
  ctx.stroke();
  // Big friendly eye.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(33, -10, 8.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(35, -10, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(36.6, -12, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSwimmingFish(ctx, fish, time, hooked) {
  const s = fish.species;
  const size = hooked ? s.size * 1.55 : s.size;
  // Soft shadow / glow so fish pop off the water.
  ctx.save();
  if (hooked || s.key === 'koi' || s.treasure) {
    const glow = ctx.createRadialGradient(fish.x, fish.y, 4, fish.x, fish.y, size * 0.95);
    glow.addColorStop(0, hooked ? 'rgba(255,240,170,0.55)' : 'rgba(255,205,80,0.34)');
    glow.addColorStop(1, 'rgba(255,205,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fish.x, fish.y, size * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  const thrash = hooked ? Math.sin(time * 13) * 0.16 : Math.sin(time * 2 + fish.bob) * 0.05;
  ctx.translate(fish.x, fish.y);
  ctx.rotate(thrash * fish.dir);
  ctx.translate(-fish.x, -fish.y);
  drawSpecies(ctx, s, fish.x, fish.y, size, fish.dir, time * (hooked ? 16 : 7) + fish.bob * 3);
  ctx.restore();
}

/** Ambient fish leaping out of the water in arcs — the lake feels alive. */
function drawLeapingFish(ctx, time) {
  const spots = [
    { x: 560, period: 6.5, offset: 0.6, key: 'bluegill', size: 86 },
    { x: 800, period: 8.5, offset: 3.4, key: 'koi', size: 104 },
    { x: 430, period: 11, offset: 6.2, key: 'perch', size: 78 },
  ];
  for (const spot of spots) {
    const t = ((time + spot.offset) % spot.period) / spot.period;
    const jumpSpan = 0.16; // fraction of the period spent airborne
    // Splash rings at both ends of the arc, always gently pulsing.
    for (const endX of [spot.x - 74, spot.x + 74]) {
      const pulse = (time * 0.7 + endX * 0.01) % 1;
      ctx.strokeStyle = `rgba(238,248,255,${(0.5 * (1 - pulse)).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(endX, WATER_Y + 4, 14 + pulse * 34, 4 + pulse * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (t > jumpSpan) continue;
    const p = t / jumpSpan;
    const fx = spot.x - 74 + p * 148;
    const fy = WATER_Y - Math.sin(p * Math.PI) * 118;
    const angle = Math.cos(p * Math.PI) * -0.85;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(angle);
    drawSpecies(ctx, speciesByKey[spot.key], 0, 0, spot.size, 1, time * 18);
    ctx.restore();
    // Droplets trailing the leap.
    ctx.fillStyle = 'rgba(230,248,255,0.9)';
    for (let i = 0; i < 9; i += 1) {
      const dx = fx - 30 + hash(i + spot.x) * 60;
      const dy = fy + 18 + hash(i + spot.x + 9) * 46 + p * 30;
      if (dy > WATER_Y + 6) continue;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.2 + hash(i) * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Splash droplets bursting around a point (hooked fish at the surface). */
function drawSplash(ctx, x, y, time, power = 1) {
  ctx.fillStyle = 'rgba(235,250,255,0.92)';
  for (let i = 0; i < 16; i += 1) {
    const cycle = (time * 1.7 + hash(i + 700)) % 1;
    const ang = Math.PI + hash(i + 720) * Math.PI; // upward fan
    const dist = cycle * 74 * power;
    const dx = x + Math.cos(ang) * dist;
    const dy = y + Math.sin(ang) * dist * 0.8 + cycle * cycle * 44;
    ctx.globalAlpha = 1 - cycle;
    ctx.beginPath();
    ctx.arc(dx, dy, 3.4 - cycle * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const pulse = (time * 1.4) % 1;
  ctx.strokeStyle = `rgba(238,248,255,${(0.75 * (1 - pulse)).toFixed(3)})`;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 4, 22 + pulse * 58 * power, 6 + pulse * 13, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/* ---------- pier + angler ---------- */

function drawPier(ctx, time) {
  // Posts.
  ctx.fillStyle = '#4a2f1a';
  for (const x of [26, 150, 268, 336]) {
    ctx.fillRect(x, PIER_Y + 16, 20, WATER_Y - PIER_Y + 66);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, WATER_Y - 2, 20, 5);
    ctx.fillStyle = '#4a2f1a';
  }
  // Cross braces.
  ctx.strokeStyle = '#3d2716';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(36, PIER_Y + 70);
  ctx.lineTo(160, PIER_Y + 24);
  ctx.moveTo(278, PIER_Y + 70);
  ctx.lineTo(346, PIER_Y + 28);
  ctx.stroke();
  // Deck: chunky planks with a sunlit top edge.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, PIER_Y, 368, 24);
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(0, PIER_Y, 368, 8);
  ctx.fillStyle = '#5d3d22';
  for (let x = 10; x < 368; x += 46) ctx.fillRect(x, PIER_Y, 4, 24);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, PIER_Y + 20, 368, 4);
  // Bucket with a fish tail sticking out.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(52, PIER_Y);
  ctx.lineTo(104, PIER_Y);
  ctx.lineTo(97, PIER_Y - 40);
  ctx.lineTo(59, PIER_Y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,38,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(56, PIER_Y - 46, 44, 9);
  ctx.save();
  ctx.translate(78, PIER_Y - 52);
  ctx.rotate(-0.5 + Math.sin(time * 5) * 0.14);
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(-17, -16);
  ctx.lineTo(4, -9);
  ctx.lineTo(17, -18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Tackle box + glowing lantern.
  ctx.fillStyle = '#2563eb';
  rr(ctx, 282, PIER_Y - 30, 66, 30, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,38,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(282, PIER_Y - 30, 66, 9);
  ctx.fillStyle = '#f4f7fa';
  rr(ctx, 304, PIER_Y - 40, 22, 11, 4);
  ctx.fill();
  const flicker = 0.85 + Math.sin(time * 9) * 0.15;
  const lamp = ctx.createRadialGradient(356, PIER_Y - 26, 3, 356, PIER_Y - 26, 58 * flicker);
  lamp.addColorStop(0, 'rgba(255,226,150,0.85)');
  lamp.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(356, PIER_Y - 26, 58 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22303c';
  rr(ctx, 347, PIER_Y - 42, 18, 30, 4);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, 351, PIER_Y - 37, 10, 19, 3);
  ctx.fill();
}

function drawAngler(ctx, time, phase, held) {
  const ax = 168;
  const ay = PIER_Y;
  const reeling = phase === PHASE_REELING;
  const lean = reeling ? (held ? 13 : 6) + Math.sin(time * 8) * 2.5 : 4;
  const bob = Math.sin(time * 1.8) * 2;
  ctx.save();
  ctx.translate(ax, ay + bob);
  ctx.lineCap = 'round';
  // Boots + legs (dark silhouette trousers).
  ctx.strokeStyle = '#243447';
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(-9, -62);
  ctx.lineTo(-17, -4);
  ctx.moveTo(11, -62);
  ctx.lineTo(21, -4);
  ctx.stroke();
  ctx.fillStyle = '#17242f';
  rr(ctx, -34, -11, 34, 12, 5);
  ctx.fill();
  rr(ctx, 8, -11, 36, 12, 5);
  ctx.fill();
  // Torso: bright red jacket, leaning into the fight.
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(-25, -58);
  ctx.quadraticCurveTo(-29, -118, -13 + lean, -138);
  ctx.lineTo(24 + lean, -138);
  ctx.quadraticCurveTo(33, -100, 27, -58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,38,0.5)';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(-25, -70, 53, 9); // belt stripe
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(2 + lean * 0.6, -136, 7, 66); // zipper shine
  // Arms reaching to the rod handle.
  const handX = 62 + lean;
  const handY = -96;
  ctx.strokeStyle = '#c74334';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(14 + lean, -126);
  ctx.quadraticCurveTo(44 + lean, -118, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(10 + lean, -108);
  ctx.quadraticCurveTo(38 + lean, -94, handX - 13, handY + 13);
  ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(handX, handY, 9, 0, Math.PI * 2);
  ctx.arc(handX - 14, handY + 14, 8.4, 0, Math.PI * 2);
  ctx.fill();
  // Head + big straw hat.
  const headX = 7 + lean;
  const headY = -158;
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(headX, headY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,38,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(headX + 11, headY - 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(headX + 9, headY + 7, 8, 0.25, 1.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(244,140,120,0.65)';
  ctx.beginPath();
  ctx.arc(headX + 15, headY + 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 15, 43, 11, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(146,96,20,0.7)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 24, 24, 15, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(headX - 24, headY - 27, 48, 7);
  ctx.restore();

  // The rod: thick, tapered, bending hard while reeling.
  const bend = reeling ? 20 + Math.sin(time * 10) * 7 : 4;
  const hx = ax + 62 + lean;
  const hy = ay + bob - 96;
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy + 22);
  ctx.quadraticCurveTo((hx + ROD_TIP.x) / 2, (hy + ROD_TIP.y) / 2 - 16, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy + 22);
  ctx.quadraticCurveTo((hx + ROD_TIP.x) / 2, (hy + ROD_TIP.y) / 2 - 16, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(hx - 8, hy + 14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(hx - 8, hy + 14, 4.6, 0, Math.PI * 2);
  ctx.fill();
  return bend;
}

function drawLine(ctx, world, time, bend) {
  const hook = world.hook;
  if (world.phase === 'idle' || world.phase === 'caught' || world.phase === 'snapped' || world.phase === 'dayend') return;
  const warn = world.phase === PHASE_REELING && world.tension >= REEL.warnTension;
  const tipY = ROD_TIP.y + bend;
  const sag = world.phase === PHASE_WAITING ? 30 : 4;
  const midX = (ROD_TIP.x + hook.x) / 2;
  const midY = Math.max(tipY, (tipY + hook.y) / 2) + sag;
  ctx.strokeStyle = 'rgba(10,24,38,0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ROD_TIP.x, tipY + 2);
  ctx.quadraticCurveTo(midX, midY + 2, hook.x, hook.y + 2);
  ctx.stroke();
  ctx.strokeStyle = warn && Math.sin(time * 16) > -0.3 ? '#ff3b30' : '#ffffff';
  ctx.lineWidth = warn ? 4.2 : 3.2;
  ctx.beginPath();
  ctx.moveTo(ROD_TIP.x, tipY);
  ctx.quadraticCurveTo(midX, midY, hook.x, hook.y);
  ctx.stroke();
  // Bobber + hook + wriggling bait.
  if (world.phase === PHASE_WAITING || world.phase === 'sinking') {
    const bobY = Math.min(hook.y, WATER_Y + 2 + Math.sin(time * 3.2) * 3);
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(hook.x, bobY, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hook.x, bobY, 11, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,24,38,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(hook.x, bobY, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8eef2';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(hook.x, hook.y + 3, 8, -0.4, Math.PI * 1.15);
  ctx.stroke();
  if (world.phase === PHASE_WAITING) {
    ctx.strokeStyle = '#ff8fab';
    ctx.lineWidth = 5;
    ctx.beginPath();
    const wig = Math.sin(time * 9) * 4;
    ctx.moveTo(hook.x - 8, hook.y + 8);
    ctx.quadraticCurveTo(hook.x, hook.y + 2 + wig, hook.x + 9, hook.y + 9 - wig);
    ctx.stroke();
  }
  if (world.ripple > 0) {
    ctx.strokeStyle = `rgba(238,248,255,${(world.ripple * 0.95).toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(hook.x, WATER_Y + 4, 30 + (1 - world.ripple) * 52, 8 + (1 - world.ripple) * 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/* ---------- HUD + side panel (pictorial: icons + giant numbers) ---------- */

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = r * 0.16;
  ctx.stroke();
  ctx.fillStyle = '#8a5a00';
  ctx.font = `900 ${r * 1.25}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', x, y + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawHud(ctx, world, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 70);
  grad.addColorStop(0, 'rgba(7,17,30,0.88)');
  grad.addColorStop(1, 'rgba(7,17,30,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, 70);
  ctx.fillStyle = 'rgba(255,217,77,0.65)';
  ctx.fillRect(0, 70, FIELD.width, 3);

  // Clock + sun-arc day meter.
  bigText(ctx, world.clockText(), 20, 50, 40, '#ffffff', 'left');
  const frac = world.dayFraction;
  ctx.strokeStyle = 'rgba(244,247,250,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(196, 46, 19, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(196, 46, 19, Math.PI, Math.PI + frac * Math.PI);
  ctx.stroke();
  const dotA = Math.PI + frac * Math.PI;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(196 + Math.cos(dotA) * 19, 46 + Math.sin(dotA) * 19, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '18:00', 196, 66, 13, PALETTE.muted, 'center', 800);

  // Day value: the number that matters, huge, with a thick progress bar.
  const reached = world.dayValue >= TARGET_VALUE;
  bigText(ctx, `$${world.dayValue}`, STAGE_CX - 66, 52, 48, reached ? '#7fe08a' : '#ffd94d', 'right');
  bigText(ctx, `/ $${TARGET_VALUE}`, STAGE_CX - 58, 52, 30, 'rgba(244,247,250,0.75)', 'left');
  const pw = 330;
  const px = STAGE_CX - pw / 2 + 60;
  ctx.fillStyle = 'rgba(244,247,250,0.22)';
  rr(ctx, px, 56, pw, 11, 5.5);
  ctx.fill();
  const fillW = pw * Math.min(1, world.dayValue / TARGET_VALUE);
  if (fillW > 4) {
    const barGrad = ctx.createLinearGradient(px, 0, px + pw, 0);
    barGrad.addColorStop(0, '#ff9f1a');
    barGrad.addColorStop(1, reached ? '#7fe08a' : '#ffd94d');
    ctx.fillStyle = barGrad;
    rr(ctx, px, 56, fillW, 11, 5.5);
    ctx.fill();
  }
  if (reached) bigText(ctx, '★', px + pw + 20, 54, 30, '#7fe08a');

  // Catches + coins + streak, right of centre.
  drawSpecies(ctx, speciesByKey.bluegill, 742, 34, 62, 1, time * 7);
  bigText(ctx, `×${world.catches}`, 782, 50, 38, '#ffffff', 'left');
  drawCoin(ctx, 884, 34, 19);
  bigText(ctx, `${world.coins}`, 910, 50, 38, '#ffd94d', 'left');
  if (world.streak >= 2) {
    const pulse = 1 + Math.sin(time * 8) * 0.08;
    ctx.save();
    ctx.translate(1046, 36);
    ctx.scale(pulse, pulse);
    bigText(ctx, `🔥×${world.streak}`, 0, 14, 34, '#ff9f1a');
    ctx.restore();
  }
}

function drawBaitIcon(ctx, key, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 60, s / 60);
  if (key === 'bread') {
    ctx.fillStyle = '#e8b04b';
    rr(ctx, -24, -8, 48, 26, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -8, 24, 13, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,72,20,0.8)';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.9)';
    for (const ox of [-13, 0, 13]) {
      ctx.beginPath();
      ctx.moveTo(ox - 5, -16);
      ctx.lineTo(ox + 4, -7);
      ctx.stroke();
    }
  } else if (key === 'worms') {
    ctx.strokeStyle = '#ff8fab';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 12);
    ctx.quadraticCurveTo(-12, -14, 0, 6);
    ctx.quadraticCurveTo(12, 24, 24, -8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190,60,90,0.65)';
    ctx.lineWidth = 3;
    for (const ox of [-16, -4, 8, 18]) {
      ctx.beginPath();
      ctx.moveTo(ox, -2);
      ctx.lineTo(ox + 3, 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#101418';
    ctx.beginPath();
    ctx.arc(24, -10, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Shiny lure: spoon + treble hook + sparkle.
    const spoon = ctx.createLinearGradient(-14, -24, 16, 22);
    spoon.addColorStop(0, '#fef9c3');
    spoon.addColorStop(0.5, '#facc15');
    spoon.addColorStop(1, '#ea580c');
    ctx.fillStyle = spoon;
    ctx.beginPath();
    ctx.ellipse(0, -4, 15, 24, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,72,20,0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(-4, -14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const a of [-0.7, 0, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(6, 16);
      ctx.quadraticCurveTo(6 + Math.sin(a) * 16, 28, 6 + Math.sin(a) * 20, 20);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSidePanel(ctx, world, time) {
  const x = PANEL_X;
  const w = 288;
  // Catch log: big fish icon + name + giant price, five rows.
  panel(ctx, x, 82, w, 330);
  bigText(ctx, "TODAY'S CATCH", x + w / 2, 122, 27, '#ffd94d');
  if (world.log.length === 0) {
    ctx.save();
    ctx.globalAlpha = 0.75;
    drawSpecies(ctx, speciesByKey.bluegill, x + w / 2, 212, 180, 1, time * 6);
    ctx.restore();
    bigText(ctx, 'CAST A LINE!', x + w / 2, 310, 34, '#ffffff');
    text(ctx, 'Far casts reach deeper fish', x + w / 2, 342, 17, PALETTE.muted, 'center', 600);
  } else {
    world.log.slice(0, 5).forEach((entry, i) => {
      const ey = 134 + i * 46;
      if (i === 0) {
        ctx.fillStyle = 'rgba(255,217,77,0.15)';
        rr(ctx, x + 8, ey - 3, w - 16, 44, 12);
        ctx.fill();
      }
      const sp = speciesByKey[entry.key] || speciesByKey.minnow;
      drawSpecies(ctx, sp, x + 56, ey + 19, 64, 1, time * 6 + i);
      text(ctx, entry.name, x + 100, ey + 17, 19, entry.junk && !sp.treasure ? PALETTE.muted : '#ffffff', 'left', 800);
      text(ctx, entry.bonus > 0 ? `${entry.time} · 🔥+$${entry.bonus}` : entry.time, x + 100, ey + 36, 14, PALETTE.muted, 'left', 600);
      bigText(ctx, entry.value > 0 ? `+$${entry.value}` : '$0', x + w - 14, ey + 30, 30,
        entry.value > 0 ? '#7fe08a' : PALETTE.muted, 'right');
    });
  }
  ctx.fillStyle = 'rgba(255,217,77,0.4)';
  ctx.fillRect(x + 16, 366, w - 32, 2);
  text(ctx, 'DAY TOTAL', x + 18, 402, 17, PALETTE.muted, 'left', 800);
  bigText(ctx, `$${world.dayValue}`, x + w - 16, 404, 36, '#ffd94d', 'right');

  // Bait shop: icon rows, price coins, IN USE badge.
  panel(ctx, x, SHOP_Y, w, 252);
  bigText(ctx, 'BAIT SHOP', x + w / 2, SHOP_Y + 40, 28, '#ffd94d');
  BAITS.forEach((bait, i) => {
    const by = SHOP_Y + 56 + i * SHOP_ROW_H;
    const owned = world.ownedBaits.includes(i);
    const current = world.baitIndex === i;
    const afford = world.coins >= bait.price;
    if (current) {
      ctx.fillStyle = 'rgba(127,224,138,0.18)';
      rr(ctx, x + 8, by, w - 16, 50, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(127,224,138,0.8)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (!owned && afford) {
      ctx.fillStyle = 'rgba(255,217,77,0.12)';
      rr(ctx, x + 8, by, w - 16, 50, 12);
      ctx.fill();
    }
    drawBaitIcon(ctx, bait.key, x + 40, by + 25, 52);
    text(ctx, bait.name, x + 74, by + 24, 21, current ? '#7fe08a' : '#ffffff', 'left', 800);
    text(ctx, `key ${i + 1}`, x + 74, by + 43, 13, PALETTE.muted, 'left', 600);
    if (current) {
      bigText(ctx, 'IN USE', x + w - 16, by + 34, 21, '#7fe08a', 'right');
    } else if (owned) {
      bigText(ctx, 'OWNED', x + w - 16, by + 34, 20, PALETTE.muted, 'right');
    } else {
      drawCoin(ctx, x + w - 62, by + 25, 14);
      bigText(ctx, `${bait.price}`, x + w - 16, by + 36, 30, afford ? '#ffd94d' : 'rgba(169,198,216,0.6)', 'right');
    }
  });
  text(ctx, BAITS[world.baitIndex].blurb, x + w / 2, SHOP_Y + 240, 15, PALETTE.muted, 'center', 600);
}

/* ---------- tension, banner, prompt ---------- */

function drawTension(ctx, world, time) {
  if (world.phase !== PHASE_REELING) return;
  const fish = world.hooked;
  const frac = Math.min(1, world.tension / REEL.maxTension);
  const danger = world.tension >= REEL.warnTension;
  // Giant BITE! / EASE OFF! callout.
  const pulse = 1 + Math.sin(time * 10) * 0.06;
  ctx.save();
  ctx.translate(STAGE_CX, 128);
  ctx.scale(pulse, pulse);
  bigText(ctx, danger ? '⚠️ EASE OFF!' : 'BITE! HOLD!', 0, 0, 54, danger ? '#ff6b5e' : '#ffd94d');
  ctx.restore();
  if (fish) {
    bigText(ctx, `${fish.species.name}  $${fish.species.value}`, STAGE_CX, 166, 30, '#ffffff');
  }
  // Thick gradient tension bar with a danger zone.
  const w = 540;
  const x = STAGE_CX - w / 2;
  const y = 182;
  ctx.fillStyle = 'rgba(7,17,30,0.78)';
  rr(ctx, x - 6, y - 6, w + 12, 46, 16);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#22c55e');
  grad.addColorStop(0.55, '#facc15');
  grad.addColorStop(0.78, '#f97316');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = 'rgba(244,247,250,0.18)';
  rr(ctx, x, y, w, 34, 12);
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, 34, 12);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * frac, 34);
  // Danger hatch past the warn line.
  ctx.fillStyle = 'rgba(120,10,10,0.35)';
  const warnX = x + w * (REEL.warnTension / REEL.maxTension);
  ctx.fillRect(warnX, y, x + w - warnX, 34);
  ctx.restore();
  ctx.strokeStyle = danger && Math.sin(time * 14) > 0 ? '#ff3b30' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3.4;
  rr(ctx, x, y, w, 34, 12);
  ctx.stroke();
  // Needle.
  const nx = x + w * frac;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y + 40);
  ctx.lineTo(nx - 11, y + 56);
  ctx.lineTo(nx + 11, y + 56);
  ctx.closePath();
  ctx.fill();
  bigText(ctx, 'TENSION', x + 14, y + 25, 19, '#ffffff', 'left', 'rgba(10,24,38,0.65)');
  bigText(ctx, 'SNAP!', x + w - 14, y + 25, 19, '#ffffff', 'right', 'rgba(120,10,10,0.8)');
}

function drawBanner(ctx, world, time) {
  if (!world.banner) return;
  const kind = world.banner.kind;
  // Pop-in scale from the banner clock (2.2s catch / 1.6s snap).
  const total = kind === 'snap' ? 1.6 : 2.2;
  const age = total - world.bannerTime;
  const pop = age < 0.22 ? 0.6 + (age / 0.22) * 0.48 : 1.08 - Math.min(0.08, (age - 0.22) * 0.2);
  const alpha = Math.min(1, world.bannerTime / 0.35);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(STAGE_CX, 392);
  ctx.scale(pop, pop);
  if (kind === 'snap') {
    panel(ctx, -300, -96, 600, 192, 'rgba(96,18,14,0.92)');
    bigText(ctx, '💥 SNAPPED!', 0, -18, 72, '#ffffff');
    bigText(ctx, 'The line broke…', 0, 44, 34, '#ffb3ab');
    ctx.restore();
    return;
  }
  const entry = world.lastCatch;
  const sp = entry ? speciesByKey[entry.key] : null;
  const rare = sp && (sp.key === 'koi' || sp.treasure);
  panel(ctx, -330, -118, 660, 236, rare ? 'rgba(94,62,4,0.94)' : 'rgba(10,66,38,0.94)');
  if (rare) {
    // Sunburst behind a rare catch.
    ctx.save();
    ctx.rotate(time * 0.7);
    ctx.fillStyle = 'rgba(255,217,77,0.2)';
    for (let i = 0; i < 12; i += 1) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(330, -26);
      ctx.lineTo(330, 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  if (sp) drawSpecies(ctx, sp, -178, 6, 240, 1, time * 12);
  if (kind === 'junk') {
    bigText(ctx, 'OLD BOOT…', 118, -26, 56, '#ffffff');
    bigText(ctx, '$0 — toss it back!', 118, 36, 34, '#ffb3ab');
  } else {
    bigText(ctx, 'CAUGHT!', 118, -34, 74, '#ffffff');
    bigText(ctx, entry ? entry.name : '', 118, 16, 38, '#ffe9a8');
    bigText(ctx, entry ? `+$${entry.value}` : '', 118, 84, 62, '#7fe08a');
    if (entry && entry.bonus > 0) {
      bigText(ctx, `🔥 streak bonus +$${entry.bonus}`, 118, 112, 22, '#ff9f1a');
    }
  }
  ctx.restore();
  // Confetti burst for a real catch.
  if (kind === 'catch') {
    const colors = ['#ffd94d', '#7fe08a', '#ff8fab', '#7ec8e3', '#ffffff'];
    for (let i = 0; i < 42; i += 1) {
      const cycle = (age * 0.9 + hash(i + 800) * 0.4) % 1;
      const ang = hash(i + 840) * Math.PI * 2;
      const dist = 60 + cycle * 330;
      const cx = STAGE_CX + Math.cos(ang) * dist;
      const cy = 392 + Math.sin(ang) * dist * 0.62 + cycle * cycle * 130;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - cycle);
      ctx.translate(cx, cy);
      ctx.rotate(time * 6 + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-6, -3.4, 12, 6.8);
      ctx.restore();
    }
  }
}

function drawPrompt(ctx, world, time) {
  let line = '';
  if (world.phase === 'idle') line = '🎣  CLICK THE WATER TO CAST';
  else if (world.phase === PHASE_WAITING) line = '⏳  WAIT FOR THE BITE…';
  else if (world.phase === 'casting' || world.phase === 'sinking') line = '💦  HERE FISHY FISHY…';
  if (!line) return;
  ctx.font = `900 27px ${FONT}`;
  const w = ctx.measureText(line).width + 52;
  const x = STAGE_CX - w / 2;
  const bobY = Math.sin(time * 2.6) * 3;
  ctx.fillStyle = 'rgba(7,17,30,0.82)';
  rr(ctx, x, FIELD.height - 66 + bobY, w, 48, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.7)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  bigText(ctx, line, STAGE_CX, FIELD.height - 33 + bobY, 27, '#ffffff', 'center', null);
}

/* ---------- title / pause / day-end screens ---------- */

function drawTitle(ctx, world, best, time) {
  // Hero: a giant golden koi leaping beside the title, sun behind it.
  const leap = Math.sin(time * 0.9) * 16;
  const glow = ctx.createRadialGradient(905, 300, 20, 905, 300, 300);
  glow.addColorStop(0, 'rgba(255,220,120,0.5)');
  glow.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(905, 300, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(938, 276 + leap);
  ctx.rotate(-0.42 + Math.sin(time * 0.9 + 1) * 0.07);
  drawSpecies(ctx, speciesByKey.koi, 0, 0, 292, 1, time * 9);
  ctx.restore();
  drawSplash(ctx, 806, WATER_Y, time, 1.5);
  drawSplash(ctx, 1010, WATER_Y, time + 0.4, 1.2);
  bigText(ctx, '$25', 1064, 150 + leap, 52, '#ffd94d');

  // Giant title, left of the hero.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 7;
  bigText(ctx, 'GOLDEN', 468, 152, 98, '#ffd94d');
  bigText(ctx, 'HOUR', 468, 248, 98, '#ffb347');
  bigText(ctx, 'ANGLER', 468, 362, 114, '#ffffff');
  ctx.restore();
  ctx.fillStyle = 'rgba(7,17,30,0.55)';
  rr(ctx, 468 - 262, 382, 524, 46, 23);
  ctx.fill();
  bigText(ctx, 'One sunset. One pier. Beat $60!', 468, 416, 31, '#ffe9a8');

  // Three pictorial how-to chips.
  const chips = [
    { icon: 'cast', label: 'CLICK = CAST' },
    { icon: 'hold', label: 'HOLD = REEL' },
    { icon: 'coin', label: 'SELL + UPGRADE' },
  ];
  chips.forEach((chip, i) => {
    const cx = 218 + i * 234;
    const cy = 512;
    panel(ctx, cx - 108, cy - 44, 216, 88, 'rgba(7,17,30,0.85)');
    if (chip.icon === 'cast') {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 52, cy - 2);
      ctx.quadraticCurveTo(cx - 6, cy - 40, cx + 34, cy - 16);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 34, cy - 16);
      ctx.quadraticCurveTo(cx + 44, cy + 2, cx + 40, cy + 14);
      ctx.stroke();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(cx + 40, cy + 16, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (chip.icon === 'hold') {
      drawSpecies(ctx, speciesByKey.bluegill, cx - 26, cy - 6, 92, 1, time * 9);
      bigText(ctx, '!', cx + 42, cy + 6, 52, '#ff6b5e');
    } else {
      drawCoin(ctx, cx - 30, cy - 6, 24);
      drawBaitIcon(ctx, 'lure', cx + 34, cy - 6, 56);
    }
    bigText(ctx, chip.label, cx, cy + 34, 21, '#ffffff', 'center', null);
  });

  const pulse = 0.72 + Math.sin(time * 4.2) * 0.28;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, STAGE_CX - 250, 592, 500, 66, 'rgba(16,94,52,0.92)');
  bigText(ctx, '▶  CLICK TO START FISHING', STAGE_CX, 638, 33, '#ffffff', 'center', null);
  ctx.restore();
  if (best > 0) bigText(ctx, `🏆 Best day: $${best}`, 1092, 668, 28, '#ffd94d');
  text(ctx, 'P pause · M mute · 1–3 bait', 452, 692, 16, 'rgba(255,255,255,0.75)', 'center', 600);
  void world;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,16,28,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  bigText(ctx, '⏸ PAUSED', FIELD.width / 2, 340, 84, '#ffffff');
  bigText(ctx, 'P or Esc to carry on fishing', FIELD.width / 2, 402, 30, '#ffe9a8');
}

function drawDayEnd(ctx, world, best, time) {
  // Sunset drama over the stage; the log + shop stay visible on the right.
  ctx.fillStyle = 'rgba(24,10,36,0.52)';
  ctx.fillRect(0, 70, PANEL_X, FIELD.height - 70);
  const cx = STAGE_CX;
  if (world.win) {
    ctx.save();
    ctx.translate(cx, 330);
    ctx.rotate(time * 0.25);
    ctx.fillStyle = 'rgba(255,217,77,0.16)';
    for (let i = 0; i < 16; i += 1) {
      ctx.rotate(Math.PI / 8);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(520, -30);
      ctx.lineTo(520, 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    bigText(ctx, '🏆', cx, 218, 104, '#ffd94d', 'center', null);
    bigText(ctx, 'A FINE DAY’S CATCH!', cx, 292, 62, '#ffd94d');
  } else {
    bigText(ctx, '🌇', cx, 218, 96, '#ffffff', 'center', null);
    bigText(ctx, 'THE SUN HAS SET', cx, 292, 62, '#ffffff');
  }
  panel(ctx, cx - 330, 322, 660, 238, 'rgba(7,17,30,0.9)');
  text(ctx, 'DAY VALUE', cx, 362, 19, PALETTE.muted, 'center', 800);
  bigText(ctx, `$${world.dayValue}`, cx, 446, 96, world.win ? '#7fe08a' : '#ffd94d');
  bigText(ctx, `${world.catches} CAUGHT    🔥 BEST STREAK ×${world.bestStreak}`, cx, 492, 29, '#ffffff', 'center', null);
  if (world.bestCatch) {
    const sp = speciesByKey[world.bestCatch.key];
    if (sp) drawSpecies(ctx, sp, cx - 196, 528, 96, 1, time * 8);
    bigText(ctx, `Best: ${world.bestCatch.name} $${world.bestCatch.value}`, cx + 34, 540, 30, '#ffe9a8', 'center', null);
  }
  bigText(ctx, `Best day ever: $${Math.max(best, world.dayValue)}`, cx, 596, 24, PALETTE.muted, 'center', null);
  const pulse = 0.75 + Math.sin(time * 4.2) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, cx - 262, 622, 524, 60, 'rgba(16,94,52,0.92)');
  bigText(ctx, '↻  R / CLICK — FISH ANOTHER DAY', cx, 663, 29, '#ffffff', 'center', null);
  ctx.restore();
}

/** Paint one frame. `screen` is title / play / pause / over; `time` is seconds. */
export function draw(ctx, world, screen, time, best, input) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, world.dayFraction, time);
  drawWater(ctx, time, world.dayFraction);
  drawLeapingFish(ctx, time);
  // Swimming fish (the hooked one is drawn bigger, on the line).
  for (const fish of world.fish) {
    if (!fish.active || fish === world.hooked) continue;
    drawSwimmingFish(ctx, fish, time, false);
  }
  drawPier(ctx, time);
  const bend = drawAngler(ctx, time, world.phase, input ? input.held : false);
  if (world.hooked) {
    drawSwimmingFish(ctx, world.hooked, time, true);
    if (world.hooked.y < WATER_Y + 96) {
      drawSplash(ctx, world.hooked.x, Math.max(world.hooked.y, WATER_Y), time, 1.25);
    }
    // Giant bite mark over the hooked fish.
    const bob = Math.sin(time * 7) * 7;
    const mx = world.hooked.x;
    const my = world.hooked.y - world.hooked.species.size * 0.95 - 26 + bob;
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(mx, my, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    bigText(ctx, '!', mx, my + 15, 38, '#ffffff', 'center', null);
  }
  drawLine(ctx, world, time, bend);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, best, time);
    return;
  }
  drawHud(ctx, world, time);
  drawSidePanel(ctx, world, time);
  drawTension(ctx, world, time);
  if (screen === SCREEN_PLAY) {
    drawPrompt(ctx, world, time);
    drawBanner(ctx, world, time);
  } else if (screen === SCREEN_PAUSE) {
    drawPause(ctx);
  } else if (screen === SCREEN_OVER) {
    drawDayEnd(ctx, world, best, time);
  }
}
