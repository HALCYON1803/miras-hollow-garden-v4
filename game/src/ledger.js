// Mira's Hollow V4 — ledger.js: the seed stall, the selling, and the record.
// Seeds cost coin; harvests sell for coin. The fair on day 21 pays 1.5x, so
// the last day is for selling, not planting. V2 writes every planting down in
// a plant log — the Season Ledger ([L]) reads that log and prices every crop
// at the fair before the fair happens, so no one has to remember anything.
// The same file grades each day D–S and writes the one-line receipt.
// V3 adds the Hollow Bank's one-line summary, so the ledger can print the
// BANK row: what is staked, what a day pays, what the bank has paid in all,
// and what withdrawing right now would forfeit.
// V4 counts the upgrades and Mochi's chases too, so the ledger can print the
// UPGRADES row and the MOCHI row beside the bank.

import { CROPS, sellPrice } from './plants.js';
import { MARKET_BONUS } from './settings.js';

export function freshLedger() {
  return {
    planted: 0, watered: 0, harvested: 0, sold: 0,
    spent: 0, earned: 0, wiltedLost: 0, fairBonus: 0, sprayed: 0,
    upgrades: 0, // bed + can upgrades bought this season
    mochiChases: 0, // pests Mochi the cat scared off
  };
}

/** Buy one seed of a crop: coins leave, a seed joins the pouch. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || state.coins < crop.seedCost) return false;
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.ledger.spent += crop.seedCost;
  return true;
}

/** Sell one harvested crop from the basket. Fair day pays the bonus. */
export function sellOne(state, cropId, isMarketDay) {
  const crop = CROPS[cropId];
  if (!crop || (state.harvest[cropId] || 0) <= 0) return 0;
  const price = sellPrice(crop, isMarketDay);
  state.harvest[cropId] -= 1;
  state.coins += price;
  state.ledger.sold += 1;
  state.ledger.earned += price;
  if (isMarketDay) state.ledger.fairBonus += price - crop.sell;
  return price;
}

/** Sell the whole basket at once: the fair-day button. */
export function sellAll(state, isMarketDay) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(state.harvest)) {
    while ((state.harvest[id] || 0) > 0) {
      total += sellOne(state, id, isMarketDay);
      count += 1;
    }
  }
  return { total, count };
}

/** What the basket is worth right now, at today's prices. */
export function basketValue(state, isMarketDay) {
  let total = 0;
  for (const id of Object.keys(state.harvest)) {
    total += (state.harvest[id] || 0) * sellPrice(CROPS[id], isMarketDay);
  }
  return total;
}

export function fairNote(isMarketDay) {
  return isMarketDay
    ? `MARKET FAIR TODAY — all harvests sell at x${MARKET_BONUS}!`
    : 'Fair on Day 21 pays x1.5 — hold your best harvest for it.';
}

// ---- the Hollow Bank, as one counted line for the ledger ------------------

/** The bank in numbers the ledger can print: staked, a day's pay, the total
 * interest settled so far, the pending interest a withdrawal would forfeit,
 * and the plain-English line for the BANK row. The 500c cap is on deposits
 * only: interest pays 4% a day on the first 500c staked and compounds into
 * the stake at dawn, so the stake can stand past 500c — the line says so,
 * and the deposit cap is named on it. */
export function bankSummary(world) {
  const bank = world.bank;
  const perDay = Math.floor(Math.min(bank.staked, 500) * 0.04);
  const line = bank.staked > 0
    ? `HOLLOW BANK — STAKED ${bank.staked}c · +${perDay}c/day at 4% on first 500c · DEPOSIT CAP 500c · TOTAL INTEREST ${bank.totalInterest}c · PENDING ${bank.pendingInterest}c (withdraw now: lose ${bank.pendingInterest}c)`
    : 'HOLLOW BANK — nothing staked yet. Press B to bank 100c — 4% a day on the first 500c, compounded at dawn; deposits stop at 500c.';
  return { staked: bank.staked, perDay, total: bank.totalInterest, pending: bank.pendingInterest, line };
}

// ---- the plant log: one row per crop ever planted -------------------------

/** A fresh row: bed, crop, the day it went in, the day it ripens. The ripe
 * day is nominal — the season's pace and the bed's level move the real day
 * a little either way, so the ledger's "d to ripe" is a guide, not a promise. */
export function logPlanting(world, index, cropId) {
  world.plantLog.push({
    bed: index + 1,
    crop: cropId,
    plantedDay: world.season.day,
    ripeDay: world.season.day + CROPS[cropId].days,
    status: 'growing',
    fairValue: Math.floor(CROPS[cropId].sell * MARKET_BONUS),
  });
}

/** Mark the row for the bed just picked as harvested: the row belongs to the
 * bed it was planted in, not just to its crop — six pea rows are not one pea.
 * Falls back to any growing row of the crop, for safety. */
export function logHarvest(world, bedIndex, cropId) {
  for (let i = world.plantLog.length - 1; i >= 0; i -= 1) {
    const row = world.plantLog[i];
    if (row.bed === bedIndex + 1 && row.crop === cropId && row.status === 'growing') {
      row.status = 'in basket';
      return;
    }
  }
  for (let i = world.plantLog.length - 1; i >= 0; i -= 1) {
    const row = world.plantLog[i];
    if (row.crop === cropId && row.status === 'growing') {
      row.status = 'in basket';
      return;
    }
  }
}

/** Mark the matching basket row sold. */
export function logSale(world, cropId) {
  for (let i = world.plantLog.length - 1; i >= 0; i -= 1) {
    const row = world.plantLog[i];
    if (row.crop === cropId && row.status === 'in basket') {
      row.status = 'sold';
      return;
    }
  }
}

/** What the ledger can still earn: growing + basket rows at fair prices. */
export function ledgerExpectedFair(world) {
  let total = 0;
  for (const row of world.plantLog) {
    if (row.status === 'growing' || row.status === 'in basket') total += row.fairValue;
  }
  return total;
}

// ---- the day grade: one letter, one line ---------------------------------

/** Grade the day just ended from what the gardener did in it. Bank interest
 * settled at the dawn counts through stats.earned, like a sale. Upgrades and
 * Mochi's chases do not grade the day — they pay in crops and coins, not
 * letters. */
export function gradeDay(stats) {
  const score = stats.harvested * 10 + stats.planted * 5 + stats.watered * 2
    + stats.sold * 2 + Math.min(10, Math.floor(stats.earned / 10));
  if (score >= 45) return 'S';
  if (score >= 32) return 'A';
  if (score >= 20) return 'B';
  if (score >= 10) return 'C';
  return 'D';
}

/** The next job after this dawn: the ripest row, the driest bed, or the stall.
 * On the fair day itself there is only one job left: sell everything. */
export function nextJob(world) {
  if (world.season.over || world.season.day >= 21) return 'SELL EVERYTHING BEFORE DUSK';
  let ripeRow = -1;
  let ripeCount = 0;
  for (let row = 0; row < 4; row += 1) {
    let n = 0;
    for (let col = 0; col < 6; col += 1) {
      const p = world.plots[row * 6 + col];
      if (p.crop && p.progress >= 1) n += 1;
    }
    if (n > ripeCount) { ripeCount = n; ripeRow = row; }
  }
  if (ripeCount > 0) return `HARVEST ROW ${ripeRow + 1}`;
  let driest = -1;
  let driestMoisture = 101;
  world.plots.forEach((p, i) => {
    if (p.crop && p.soil.moisture < driestMoisture) { driestMoisture = p.soil.moisture; driest = i; }
  });
  if (driest >= 0 && driestMoisture < 45) return `WATER BED #${driest + 1}`;
  const empty = world.plots.findIndex((p) => !p.crop);
  if (empty >= 0) return `PLANT BED #${empty + 1}`;
  if (Object.values(world.harvest).some((n) => n > 0)) return 'SELL AT THE STALL';
  return 'WATER THE BEDS';
}
