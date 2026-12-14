# Golden Hour Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kuro1996/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kuro1996/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

![Golden Hour Angler](screenshots/1-cover.jpg)

A fishing game for the [make.fun](https://make.fun) **best fishing game** bounty
(`best-fishing-game-20261213-1200`).

You are an angler on a wooden pier at golden hour. One day, 06:00 to 18:00,
one lake, and a simple question: how much is your day worth? Cast where the
fish are — far casts reach deeper water — wait for the bite, then reel in
bursts: hold while the line is calm, ease off when it turns red, or it snaps.
Seven kinds of catch swim below, from a $1 Minnow to a $40 Sunken Chest and
a rare Golden Koi. Sell the day's catch in the pictorial log, spend the coins
on better bait, and beat $60 before the sun sets. Land fish back-to-back to
build a hot streak — every third catch in a row pays a bonus, but one snapped
line (or one old boot) resets it to zero.

## How to play

- **Cast:** click the water (or press Space). Far casts land deeper.
- **Reel:** when a fish bites, HOLD mouse / Space to reel; let go when the
  line turns red, or it snaps and the fish is gone.
- **Shop:** keys 1–3 (or click the bait rows) buy Bread, Worms, Shiny Lure
  with coins earned from catches. Better bait, faster bites, rarer fish.
- **Pause:** P or Esc. **Mute:** M. **New day:** R on the summary screen.
- **Goal:** $60 of catch before 18:00. The day ends at sunset either way.
- **Streak:** every 3rd catch without a snap pays a bonus (half the fish's
  price, minimum $2).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: plain static files under `game/`, all sound
synthesised with WebAudio. Screenshots are real renders of the game itself,
staged deterministically with `?shot=cover|bite|catch|dayend&seed=7`.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers, species and palette
- `game/src/random.js` — seeded random (mulberry32)
- `game/src/world.js` — the rules: casting, bites, the reel minigame, the
  day clock, the catch log and the bait shop (no DOM, no canvas)
- `game/src/render.js` — canvas drawing: sky, sun, water, pier, angler,
  line, fish, HUD, log and shop
- `game/src/input.js` — mouse, touch and keyboard
- `game/src/audio.js` — WebAudio sound effects and wave ambience
- `game/src/shots.js` — the deterministic screenshot scenes + autopilot
- `game/src/main.js` — the loop and the screens

## Verification

- Logic tests + headless autopilot: `node ../fishing-logic-test.mjs`
  (72 checks; the autopilot wins 8 of 10 days, averages $85 a day with
  streak bonuses, and never snaps a line).
- Screenshots: `node ../fishing-shots-cdp.mjs` — 4 real 1280×720 renders,
  each under 256 KiB, visually checked.
- `main.ts` run twice produces a byte-identical `dossier.json`.
