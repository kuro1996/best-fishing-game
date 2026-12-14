// Golden Hour Angler — the world: pure rules, no canvas, no DOM, no sound.
// main.js renders this state and turns its events into audio; the headless
// playtest imports this file in Node and drives it with intents.
import {
  BAITS, DAY_SECONDS, FIELD, FISH_COUNT, HOOK, MAX_WAIT_SECONDS, POOL_SIZE,
  REEL, ROD_TIP, SPECIES, TARGET_VALUE, WATER_Y,
} from './config.js';
import { createRandom, pickWeighted } from './random.js';

export const EVENT_CAST = 1;
export const EVENT_SPLASH = 2;
export const EVENT_BITE = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_SNAPPED = 16;
export const EVENT_DAYEND = 32;
export const EVENT_BUY = 64;
export const EVENT_DENIED = 128;

/** Phases the angler can be in. */
export const PHASE_IDLE = 'idle';
export const PHASE_CASTING = 'casting';
export const PHASE_SINKING = 'sinking';
export const PHASE_WAITING = 'waiting';
export const PHASE_REELING = 'reeling';
export const PHASE_CAUGHT = 'caught';
export const PHASE_SNAPPED = 'snapped';
export const PHASE_DAYEND = 'dayend';

const CAST_FLIGHT = 0.45;

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = createRandom(seed);
    this.reset();
  }

  reset() {
    this.random = createRandom(this.seed);
    this.phase = PHASE_IDLE;
    this.elapsed = 0;
    this.dayValue = 0;
    this.coins = 0;
    this.catches = 0;
    this.bestCatch = null;
    this.log = [];
    this.baitIndex = 0;
    this.ownedBaits = [0];
    this.hook = { x: ROD_TIP.x, y: ROD_TIP.y, targetX: ROD_TIP.x, targetDepth: 0, flight: 0 };
    this.waitTime = 0;
    this.tension = 0;
    this.lineLength = 0;
    this.hooked = null;
    this.fightTimer = 0;
    this.fighting = false;
    this.banner = null;
    this.bannerTime = 0;
    this.win = false;
    // Hot streak: catches in a row without a snap. Every 3rd catch in a
    // streak pays a bonus, so careful reeling is worth real money.
    this.streak = 0;
    this.bestStreak = 0;
    this.lastCatch = null;
    this.fish = [];
    for (let i = 0; i < POOL_SIZE; i += 1) this.fish.push(this._spawnFish(i < FISH_COUNT));
    this.ripple = 0;
  }

  _spawnFish(active) {
    const bait = BAITS[this.baitIndex];
    const species = pickWeighted(this.random, SPECIES, (s) => s.weight);
    const [dMin, dMax] = species.depth;
    const depth = dMin + this.random() * (dMax - dMin);
    return {
      active,
      species,
      x: 300 + this.random() * (FIELD.width - 340),
      y: WATER_Y + depth,
      baseY: WATER_Y + depth,
      dir: this.random() < 0.5 ? -1 : 1,
      speed: species.speed * (0.8 + this.random() * 0.4),
      bob: this.random() * Math.PI * 2,
      interest: 0,
      biteThreshold: 1.4 + this.random() * 0.9,
      // Rare fish notice good bait sooner.
      baitBoost: species.value >= 25 ? 0.5 + bait.rare * 0.5 : 1,
    };
  }

  _respawn(fish) {
    const fresh = this._spawnFish(true);
    // New fish enter from an edge so the player sees them arrive.
    fresh.x = fresh.dir > 0 ? 280 : FIELD.width - 20;
    Object.assign(fish, fresh);
  }

  get bait() { return BAITS[this.baitIndex]; }

  get clockHours() { return 6 + (this.elapsed / DAY_SECONDS) * 12; }

  clockText() {
    const hours = this.clockHours;
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  get dayFraction() { return Math.min(1, this.elapsed / DAY_SECONDS); }

  /** Buy (or select) bait tier `index`. Returns true when it worked. */
  buyBait(index) {
    if (index < 0 || index >= BAITS.length) return EVENT_DENIED;
    if (this.ownedBaits.includes(index)) {
      this.baitIndex = index;
      return EVENT_BUY;
    }
    if (this.coins < BAITS[index].price) return EVENT_DENIED;
    this.coins -= BAITS[index].price;
    this.ownedBaits.push(index);
    this.baitIndex = index;
    return EVENT_BUY;
  }

  /**
   * One fixed step. `intent` carries the frame's player wishes:
   * `{ cast: bool, castX: number, held: bool, buy: number | null }`.
   * Returns a bitmask of events for sound and banners.
   */
  step(dt, intent = {}) {
    if (this.phase === PHASE_DAYEND) return 0;
    let events = 0;
    this.elapsed += dt;
    if (this.elapsed >= DAY_SECONDS) {
      this.elapsed = DAY_SECONDS;
      this.phase = PHASE_DAYEND;
      this.win = this.dayValue >= TARGET_VALUE;
      return EVENT_DAYEND;
    }
    if (intent.buy !== null && intent.buy !== undefined) {
      events |= this.buyBait(intent.buy);
    }
    this._swimFish(dt);
    this.ripple = Math.max(0, this.ripple - dt * 2);

    if (this.phase === PHASE_IDLE) {
      if (intent.cast) {
        const x = Math.max(300, Math.min(FIELD.width - 30, intent.castX ?? 700));
        this.hook.targetX = x;
        // Far casts land deeper: the cast distance sets the rest depth.
        const reach = (x - 300) / (FIELD.width - 330);
        this.hook.targetDepth = HOOK.minDepth + reach * (HOOK.maxDepth - HOOK.minDepth);
        this.hook.flight = 0;
        this.phase = PHASE_CASTING;
        events |= EVENT_CAST;
      }
    } else if (this.phase === PHASE_CASTING) {
      this.hook.flight += dt / CAST_FLIGHT;
      const t = Math.min(1, this.hook.flight);
      this.hook.x = ROD_TIP.x + (this.hook.targetX - ROD_TIP.x) * t;
      // A little arc over the water, then down to the surface.
      this.hook.y = ROD_TIP.y + (WATER_Y - ROD_TIP.y) * t - Math.sin(t * Math.PI) * 46;
      if (t >= 1) {
        this.phase = PHASE_SINKING;
        this.ripple = 1;
        events |= EVENT_SPLASH;
      }
    } else if (this.phase === PHASE_SINKING) {
      this.hook.y += HOOK.sinkSpeed * dt;
      if (this.hook.y >= WATER_Y + this.hook.targetDepth) {
        this.hook.y = WATER_Y + this.hook.targetDepth;
        this.phase = PHASE_WAITING;
        this.waitTime = 0;
      }
    } else if (this.phase === PHASE_WAITING) {
      this.waitTime += dt;
      const bait = this.bait;
      for (const fish of this.fish) {
        if (!fish.active || fish === this.hooked) continue;
        const dx = fish.x - this.hook.x;
        const dy = fish.y - this.hook.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120) {
          const closeness = 1 - dist / 160;
          fish.interest += fish.species.interest * bait.bite * fish.baitBoost * closeness * dt;
          if (fish.interest >= fish.biteThreshold) {
            this.hooked = fish;
            this.phase = PHASE_REELING;
            this.lineLength = Math.hypot(fish.x - ROD_TIP.x, fish.y - ROD_TIP.y);
            this.tension = 12;
            this.fighting = true;
            this.fightTimer = 0.8 + this.random() * 0.6;
            events |= EVENT_BITE;
            break;
          }
        } else {
          fish.interest = Math.max(0, fish.interest - dt * 0.25);
        }
      }
      if (this.phase === PHASE_WAITING && this.waitTime >= MAX_WAIT_SECONDS) {
        this.phase = PHASE_IDLE;
        this.hook.x = ROD_TIP.x;
        this.hook.y = ROD_TIP.y;
        for (const fish of this.fish) fish.interest = 0;
      }
    } else if (this.phase === PHASE_REELING) {
      const fish = this.hooked;
      // The fight comes in bursts: the fish pulls, then tires.
      this.fightTimer -= dt;
      if (this.fightTimer <= 0) {
        this.fighting = !this.fighting;
        this.fightTimer = this.fighting
          ? 0.6 + this.random() * 0.8
          : 0.5 + this.random() * 0.7;
      }
      const fight = fish.species.fight;
      if (intent.held) {
        this.lineLength -= REEL.reelSpeed * dt;
        this.tension += REEL.tensionPerSecond * dt;
      } else {
        this.tension -= REEL.relaxPerSecond * dt;
        if (this.fighting) this.lineLength += fight * 0.55 * dt;
      }
      if (this.fighting) {
        this.tension += (REEL.fightTensionPerSecond * fight) / 50 * dt;
        this.lineLength += fight * 0.35 * dt;
        fish.x += fish.dir * fish.speed * 1.6 * dt;
        if (fish.x < 300) { fish.x = 300; fish.dir = 1; }
        if (fish.x > FIELD.width - 20) { fish.x = FIELD.width - 20; fish.dir = -1; }
      }
      // The fish is dragged toward the rod as the line shortens.
      const pull = Math.max(0, 1 - this.lineLength / 420);
      fish.y += ((WATER_Y + 26) - fish.y) * pull * dt * 2.2;
      this.hook.x = fish.x;
      this.hook.y = fish.y;
      this.tension = Math.max(0, this.tension);
      if (this.tension >= REEL.maxTension) {
        this.phase = PHASE_SNAPPED;
        this.streak = 0;
        this.banner = { kind: 'snap', text: 'SNAPPED! The line broke…' };
        this.bannerTime = 1.6;
        this.hooked = null;
        events |= EVENT_SNAPPED;
      } else if (this.lineLength <= 46) {
        this._landCatch(fish);
        events |= EVENT_CAUGHT;
      }
    } else if (this.phase === PHASE_CAUGHT || this.phase === PHASE_SNAPPED) {
      this.bannerTime -= dt;
      if (this.bannerTime <= 0) {
        this.phase = PHASE_IDLE;
        this.hook.x = ROD_TIP.x;
        this.hook.y = ROD_TIP.y;
        this.banner = null;
      }
    }
    return events;
  }

  _landCatch(fish) {
    const species = fish.species;
    this.catches += 1;
    // Junk breaks the streak; real fish build it. Every 3rd fish in a row
    // pays a streak bonus on top of its price.
    this.streak = species.junk && !species.treasure ? 0 : this.streak + 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const bonus = this.streak > 0 && this.streak % 3 === 0 ? Math.max(2, Math.round(species.value / 2)) : 0;
    const total = species.value + bonus;
    this.dayValue += total;
    this.coins += total;
    const entry = {
      key: species.key, name: species.name, value: total, base: species.value,
      bonus, time: this.clockText(), junk: !!species.junk,
    };
    this.log.unshift(entry);
    if (this.log.length > 8) this.log.length = 8;
    this.lastCatch = entry;
    if (!this.bestCatch || total > this.bestCatch.value) {
      this.bestCatch = { key: species.key, name: species.name, value: total };
    }
    this.banner = {
      kind: species.junk && !species.treasure ? 'junk' : 'catch',
      text: species.junk && !species.treasure
        ? `${species.name}… worth $0. Toss it back!`
        : `CAUGHT! ${species.name}  +$${total}`,
    };
    this.bannerTime = 2.2;
    this.phase = PHASE_CAUGHT;
    this.hooked = null;
    this._respawn(fish);
  }

  _swimFish(dt) {
    for (const fish of this.fish) {
      if (!fish.active || fish === this.hooked) continue;
      fish.x += fish.dir * fish.speed * dt;
      if (fish.x < 290) { fish.x = 290; fish.dir = 1; }
      if (fish.x > FIELD.width - 10) { fish.x = FIELD.width - 10; fish.dir = -1; }
      fish.bob += dt * 2;
      fish.y = fish.baseY + Math.sin(fish.bob) * 7;
    }
  }
}
