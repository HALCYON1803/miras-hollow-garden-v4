# MIRA'S HOLLOW V4 — 21-day season, 24 beds, 7 crops, 3 seasons, bed + can upgrades, Mochi the cat, chibi characters, lifelike plants, 4 staged shots

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/HALCYON1803/miras-hollow-garden-v4/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/HALCYON1803/miras-hollow-garden-v4/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Mira keeps the last garden in Hollow Vale. One season is 21 days, each day
about 75 real seconds, and the market fair closes at the end of day 21 — sell
before it does, or the frost takes everything. V4 counts everything out loud:
the clock in big type, the moisture as a number on every bed, the pests by
name with their answer, the whole season on one ledger page — and now the
Hollow Bank, where spare coins earn 4% a day. Mira and Pip are drawn as
chibi watercolor characters this time — big heads, huge glossy eyes, strong
blush, soft brown hair — Mira 250px tall in her own column with her basket
and watering can, Pip waving beside the beds. And the crops are LIVING
PLANTS now, not flat icons: layered veined leaves in several greens, shaded
fruit with highlights, five visibly different growth stages, each crop named
at a glance — carrot tops with orange shoulders, glossy red peppers, purple
berry clusters, big green melons, a yellow sunflower, pea pods on a vine, a
ribbed orange pumpkin.

## What changed in V4 (vs V3)

- **Fix, blind-compare round (02/12)**: all three judges picked V4 but
  flagged two regressions, both fixed here — bed labels read "CropName ·
  Stage" again (V3's format, measured to fit the 102px bed, season
  multiplier moved small to the top line), and the market finale is a fair
  rush, not a failed run: day-20 grade S, 497c in the basket (V3: 466c),
  SOIL 3/5, four beds ripe (two Ember Squash, two carrots), Mochi awake by
  Mira's feet. Coins land at 1481c (V3: 1745c) — Autumn ×0.7 caps the
  season's total wealth about one pea short of what S + 466c + 1745c jointly
  need, so the coin target is reported as a miss, not staged around.
  SELL ALL now appears in all four shots (the ledger carries its own button
  in its footer), and the seed pouch reads "sells 9c", not a bare "9c".
- **Characters**: Mira and Pip redrawn as chibi watercolor — big heads, huge
  glossy eyes, strong blush, soft brown hair. Mira stands 250px tall in her
  own column left of the beds; her face reads at a glance.
- **Plants**: crops are living plants now, not flat icons — layered veined
  leaves, shaded fruit, five growth stages, each crop named at a glance.
- **Seasons**: Spring ×1.5 / Summer ×1.0 / Autumn ×0.7, shown in the top bar,
  the calendar, every bed, and the ledger.
- **Progression**: explicit unlocks (pepper day 7, melon + berry day 14),
  a 7th crop (Ember Squash, autumn-only), bed upgrades (stars on the beds),
  a watering can that levels up to a whole-row pour.
- **Mochi the garden cat**: sleeps on an empty bed, chases one pest on her
  awake mornings, counted in the ledger and the receipt.
- **Light animations**: watering splashes, growth-pop stars, harvest
  sparkles — all deterministic from the world seed, so shots reproduce.

## How to play

- **Plant** (1–7): pick a seed from the pouch, click an empty bed. Seven
  crops, from 2-day Sprout Peas to 7-day Moonmelons: fast and cheap pays this
  week, slow and dear pays at the fair. Unlocks are explicit: Ember Pepper
  opens day 7, Moonmelon and Frostberry day 14, Ember Squash only in Autumn
  (days 15–21).
- **Water** (W): Mira's watering can is always in her hand. Soil moisture
  carries between days — a soaked bed still grows tomorrow. Every bed prints
  its moisture as a number (💧62%), not just a colour. Dry beds stall, then
  wilt. Splashes fly where the can pours.
- **Spray** (V): Pip the scarecrow spots aphids, slugs and mildew 2 days
  before they land. The bed itself says the pest, the days left, and the
  answer — "🐛 APHIDS IN 2d — SPRAY: NEEM". A pest left alone 2 days eats
  half the crop and wilts the bed. Spray costs 5 coins.
- **Harvest** (H): pick ripe crops into the basket. Ripe beds wear a gold
  frame, and every harvest bursts into sparkles.
- **Sell**: at the seed stall and the basket in the right panel. The fair on
  day 21 pays 1.5x — hold your best harvest for it. SELL ALL sells the whole
  basket at once, and the Season Ledger carries its own SELL ALL button in
  its footer (the panel's button hides while the ledger covers it).
- **Seasons**: Spring (days 1–7) grows at ×1.5, Summer (8–14) at ×1.0,
  Autumn (15–21) at ×0.7. The top bar names the season and its pace, the
  calendar wears season bands, every bed prints its × tag, and the ledger
  carries a SEASON line. Plant fast in Spring, plant squash in Autumn.
- **Upgrades**: **U** upgrades the last bed clicked — 40c to Lv1 (+25%
  growth, one gold star), 80c to Lv2 (+50%, two stars). **Y** upgrades the
  watering can — 60c to Lv2 (+70 moisture a pour), 120c to Lv3 (a whole
  3-bed row at once). The toolbar shows the can's level and the next bed
  cost; the ledger counts every upgrade.
- **Mochi the garden cat**: she sleeps curled on an empty bed — and on the
  mornings she wakes, she chases ONE pest clean off the garden. The receipt
  says so ("MOCHI CHASED 1 SLUG") and the ledger counts her chases.
- **Ledger** (L): the Season Ledger — one page with every crop planted, its
  ripe day, its fair value, its status (growing / in basket / sold), the pest
  watch, the day grades, the season, the upgrades, Mochi, and the expected
  fair value. Nothing to remember.
- **Hollow Bank** (B / X): the bank in the top bar. **B** banks 100c at a
  time, up to 500c staked; every dawn pays 4% on the stake, compounded, and
  the day's receipt says how much ("DAY 8 DONE · GRADE B · BANK +12c"). **X**
  withdraws the whole stake — but forfeits the interest still pending since
  the last dawn, and the bank pays no more. Pulling out early, before the
  day-21 fair, costs real money: the pending interest plus every dawn of
  interest up to day 21. The ledger's BANK row counts it all: staked,
  +/day, total interest, and what withdrawing now would lose.
- **N**: end the day early. Every dawn ends with a receipt in big type:
  "DAY 8 DONE · GRADE B · NEXT: HARVEST ROW 3". Rain waters every bed free.
  A crop that jumps a growth stage overnight pops a gold star on its bed.
- **Pip the scarecrow — GUARD**: stands the beds beside Mira. Crows fear him,
  and his two-day pest warning is the reason no pest is ever a surprise.

The season calendar, seed pouch, harvest basket and ledger are always on
screen, and every day dawns with new weather.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network, no library: plain static files under `game/`
(`index.html` + ES modules in `game/src/`).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/src/settings.js` — every number the garden runs on (21 days, 24 beds,
  3 seasons, upgrade costs, can levels).
- `game/src/plants.js` — the 7 crops, their schedules, unlock days, and the
  5 growth stages.
- `game/src/soil.js` — soil moisture that carries between days, scored 0–5;
  growth answers to weather × season × bed level.
- `game/src/clock.js` — the 21-day ticking clock, weather, the fair countdown,
  and the three seasons.
- `game/src/pests.js` — the 3 pests, their calendar, and the spray.
- `game/src/ledger.js` — the seed stall, selling, the plant log, day grades,
  bank summary, upgrades and Mochi counts.
- `game/src/garden.js` — the garden's state and its rules, including the
  Hollow Bank, bed + can upgrades, Mochi the cat, and the particles.
- `game/src/paint.js` — every pixel on the 1280×720 canvas: chibi Mira, Pip
  and Mochi, lifelike plants in five stages, seasons, upgrades, particles.
  The art is all original vector drawing in canvas code — no stock images,
  no tracing, no watermarks.
- `game/src/controls.js` — mouse and keyboard (U upgrades a bed, Y the can).
- `game/src/scenes.js` — the 4 screenshot scenes (`?shot=cover|ledger|harvest|market`).
- `game/src/boot.js` — the page's entry point and game loop.
- `screenshots/` — four real renders of the game's own code.

Entry for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200)
("Make the best gardening game", $100). MIT licensed.
