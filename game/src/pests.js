// Mira's Hollow V2 — pests.js: the three pests of Hollow Vale.
// Aphids, slugs and mildew arrive on fixed days of the season, announced by
// Pip the scarecrow two days early. Each pest names its own answer on the bed
// itself: spray it with neem, ring it with salt, or prune it into the sun. A
// pest left alone for 2 days eats half the crop's growth and wilts the bed.

import { SPRAY_COST } from './settings.js';

export const PEST_KINDS = {
  aphids: { name: 'APHIDS', remedy: 'NEEM', icon: '🐛', daysToEat: 2 },
  slugs: { name: 'SLUGS', remedy: 'SALT RING', icon: '🐌', daysToEat: 2 },
  mildew: { name: 'MILDEW', remedy: 'PRUNE', icon: '🍂', daysToEat: 2 },
};
export const PEST_IDS = ['aphids', 'slugs', 'mildew'];

/** The season's pest calendar, fixed by the run's seed: which bed, which pest,
 * which day it lands. Pip spots each one 2 days before it lands. */
export function rollPestCalendar(seed) {
  let s = ((seed ^ 0x9e3779b9) * 2654435761) >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const kinds = [...PEST_IDS];
  const days = [6, 11, 16];
  const plots = [4, 13, 19];
  return days.map((day, i) => {
    const kind = kinds[Math.floor(next() * kinds.length)];
    kinds.splice(kinds.indexOf(kind), 1);
    return { plot: plots[i], kind, arrivesDay: day, warnedDay: day - 2, active: false, daysLeft: 0, sprayed: false };
  });
}

/** Pests the player can already see: warned (arriving soon) or active. Pip's
 * two-day warning is the whole point of keeping a scarecrow. */
export function visiblePests(world) {
  return world.pestCalendar.filter((p) => !p.sprayed && world.season.day >= p.warnedDay);
}

/** The pest on a bed right now, warned or active, or null. */
export function pestOnPlot(world, index) {
  for (const p of world.pestCalendar) {
    if (p.plot === index && !p.sprayed && world.season.day >= p.warnedDay) return p;
  }
  return null;
}

/** One dawn: pests land, count down, and eat what nobody sprayed. */
export function dawnPests(world) {
  for (const p of world.pestCalendar) {
    if (p.sprayed) continue;
    if (world.season.day === p.arrivesDay) {
      p.active = true;
      p.daysLeft = PEST_KINDS[p.kind].daysToEat;
    } else if (p.active) {
      p.daysLeft -= 1;
      if (p.daysLeft <= 0) {
        const plot = world.plots[p.plot];
        if (plot && plot.crop) {
          plot.progress = Math.max(0, plot.progress - 0.5);
          plot.soil.wilted = true;
          world.ledger.wiltedLost += 1;
        }
        p.sprayed = true; // eaten its fill; it moves on
      }
    }
  }
}

/** Spray a bed: the pest is gone, the crop is safe. Costs coin. */
export function sprayPlot(world, index) {
  const pest = pestOnPlot(world, index);
  if (!pest) return false;
  if (world.coins < SPRAY_COST) return false;
  world.coins -= SPRAY_COST;
  world.ledger.spent += SPRAY_COST;
  world.ledger.sprayed += 1;
  pest.sprayed = true;
  pest.active = false;
  return true;
}
