// Mira's Hollow V4 — plants.js: the seven crops of Hollow Vale.
// Fast and cheap pays this week; slow and dear pays at the fair. Every crop
// names its own days-to-ripe, seed price and sell price, so the choice of what
// to plant now, against the days left in the season, is the whole game.
// V4 makes the unlocks explicit: Ember Pepper opens on day 7, Moonmelon and
// Frostberry on day 14, and the new 7th crop — Ember Squash, a pumpkin —
// only grows in Autumn, days 15-21. V4 also grows in five stages, not four:
// Seed -> Sprout -> Growing -> Budding -> RIPE, so a bed tells its age at a
// glance instead of jumping from bush to fruit.

export const CROP_IDS = ['pea', 'carrot', 'sunpetal', 'pepper', 'melon', 'berry', 'squash'];

export const CROPS = {
  pea: {
    id: 'pea', name: 'Sprout Pea', days: 2, seedCost: 4, sell: 9, unlockDay: 1,
    blurb: 'Quick and thrifty — ripe in 2 days.',
    sprout: '#7ec850', leaf: '#4e9b3a', fruit: '#8fd14f', ripe: '#a8e063',
  },
  carrot: {
    id: 'carrot', name: 'Hollow Carrot', days: 3, seedCost: 6, sell: 14, unlockDay: 1,
    blurb: 'Sweet roots, steady coin.',
    sprout: '#6fb84a', leaf: '#3f8f2f', fruit: '#e8821e', ripe: '#f59a2e',
  },
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', days: 4, seedCost: 10, sell: 26, unlockDay: 1,
    blurb: 'Turns its face to the sun.',
    sprout: '#79c25a', leaf: '#3e7d2c', fruit: '#f2c230', ripe: '#ffd94a',
  },
  pepper: {
    id: 'pepper', name: 'Ember Pepper', days: 5, seedCost: 14, sell: 38, unlockDay: 7,
    blurb: 'Hot as the kiln — wilts if left dry. Unlocks day 7.',
    sprout: '#69b455', leaf: '#2f7a2a', fruit: '#d9381e', ripe: '#ff5a2a',
  },
  melon: {
    id: 'melon', name: 'Moonmelon', days: 7, seedCost: 22, sell: 60, unlockDay: 14,
    blurb: 'A week of patience, a purse of coin. Unlocks day 14.',
    sprout: '#5fae52', leaf: '#2e6e2b', fruit: '#3f9e4d', ripe: '#7ed957',
  },
  berry: {
    id: 'berry', name: 'Frostberry', days: 6, seedCost: 18, sell: 52, unlockDay: 14,
    blurb: 'Fair-day favourite: sells best at the market. Unlocks day 14.',
    sprout: '#7bbf6a', leaf: '#356b33', fruit: '#7b4fd0', ripe: '#a06be8',
  },
  squash: {
    id: 'squash', name: 'Ember Squash', days: 4, seedCost: 16, sell: 44, unlockDay: 15,
    blurb: 'An autumn pumpkin — plant it only in Autumn, days 15-21.',
    sprout: '#7fb069', leaf: '#2e6e2b', fruit: '#e86a1e', ripe: '#ff8c2a',
  },
};

/** Growth stage 0..4 from progress 0..1: seed, sprout, growing, budding, ripe. */
export function growthStage(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.5) return 2;
  if (progress >= 0.25) return 1;
  return 0;
}

export function stageName(stage) {
  return ['Seed', 'Sprout', 'Growing', 'Budding', 'RIPE'][stage];
}

/** Coins a crop sells for today (market-day fair pays 1.5x, rounded down). */
export function sellPrice(crop, isMarketDay) {
  return isMarketDay ? Math.floor(crop.sell * 1.5) : crop.sell;
}

/** Can this crop be planted on this day? Peppers wait for day 7, melons and
 * berries for day 14, and Ember Squash only grows in Autumn (days 15-21):
 * plant it on day 21 and the frost takes it before it ripens. */
export function plantable(cropId, day) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  // The unlock day is the whole rule: squash unlocks on day 15, and the
  // season ends on day 21, so "autumn-only" needs no second check.
  if (day < crop.unlockDay) return false;
  return true;
}

/** Why a crop cannot be planted today, or null when it can. */
export function lockReason(cropId, day) {
  const crop = CROPS[cropId];
  if (!crop) return 'UNKNOWN';
  if (cropId === 'squash') {
    if (day < 15) return 'AUTUMN ONLY · DAYS 15-21';
    return null;
  }
  if (day < crop.unlockDay) return `UNLOCKS DAY ${crop.unlockDay}`;
  return null;
}

/** The dearest crop that still ripens before the fair, for the days left —
 * counting only crops unlocked on the given day, and only ones fast enough
 * to ripen in the days left at the current season's growth pace. */
export function dearestRipeningCrop(daysLeft, day = 1, seasonMult = 1) {
  let best = 'pea';
  for (const id of CROP_IDS) {
    if (!plantable(id, day)) continue;
    // A crop needs its days of growth; at a slow season pace it needs more
    // calendar days, so demand days <= daysLeft * season pace. At Autumn's
    // x0.7 a 4-day squash needs 6 calendar days — planting it on day 17 or
    // later wastes the seed, and the autopilot will not do it.
    if (CROPS[id].days > Math.max(1, Math.floor(daysLeft * seasonMult))) continue;
    if (CROPS[id].sell > CROPS[best].sell) best = id;
  }
  return best;
}
