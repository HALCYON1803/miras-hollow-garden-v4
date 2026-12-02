// Mira's Hollow V4 — scenes.js: the screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of days, steered by a simple gardener autopilot (plant the best seed
// the days left allow, water every dry bed, harvest what is ripe, spray what
// Pip spots, sell the surplus at the fair), so the frame is what a real game
// really looks like and the same seed always gives the same frame. No scene
// is staged by hand — the touch-ups only pick states the real game reaches.
// V4's autopilot uses the new systems too: it plants Ember Squash in Autumn,
// upgrades three beds (days 5, 8 and 11) and the watering can once mid-season
// (day 10), banks spare coins at the Hollow Bank, and Mochi the cat chases a
// pest on her awake mornings — all through the real rules, so the ledger in
// the frame counts upgrades and chases that really happened.

import { CROP_IDS, CROPS, dearestRipeningCrop, plantable } from './plants.js';
import { DAY_SECONDS, SEASON_DAYS } from './settings.js';
import { addFx, dawn, depositBank, freshWorld, harvestAt, mochiForDay, plantAt, sprayAt, upgradeBed, upgradeCan, waterAt, withdrawBank } from './garden.js';
import { daysLeft, seasonForDay } from './clock.js';
import { pestOnPlot } from './pests.js';
import { logSale } from './ledger.js';

/** Make sure the pouch holds one seed of `id`, buying it when the purse allows
 * and the crop is plantable today — locked seeds are never bought early. */
function ensureSeed(world, id) {
  if ((world.seeds[id] || 0) > 0) return true;
  if (!plantable(id, world.season.day)) return false;
  if (world.coins < CROPS[id].seedCost) return false;
  world.coins -= CROPS[id].seedCost;
  world.seeds[id] = (world.seeds[id] || 0) + 1;
  world.ledger.spent += CROPS[id].seedCost;
  return true;
}

/** Sell the basket down to a display stock of 1 per crop: the fair fund.
 * Every sale is written to the plant log, so the ledger never counts a crop
 * twice — a sold row must read SOLD, not IN BASKET. */
function sellSurplus(world) {
  for (const id of CROP_IDS) {
    while ((world.harvest[id] || 0) > 1) {
      const price = CROPS[id].sell;
      world.harvest[id] -= 1;
      world.coins += price;
      world.ledger.sold += 1;
      world.ledger.earned += price;
      logSale(world, id);
    }
  }
}

/** The autopilot's upgrade plan, by day: bed #1 on day 5, bed #6 on day 8,
 * bed #12 on day 11, and the watering can on day 10 — three upgraded beds
 * and a Lv2 can by the ledger shot, bought only when the purse allows. The
 * beds are spread across the rows so the stars show in every part of the
 * frame, not bunched in one corner. */
function upgradePlan(world) {
  const day = world.season.day;
  if (day === 5) upgradeBed(world, 0);
  if (day === 8) upgradeBed(world, 5);
  if (day === 10) upgradeCan(world);
  if (day === 11) upgradeBed(world, 11);
}

/** One day of honest gardening: spray, harvest, sell the surplus, plant a
 * mix, water, upgrade, bank the spare coins, dawn. The mix plants a different
 * crop per bed, so the beds show every stage at once — and in Autumn it
 * favours Ember Squash, the season's own crop. Pass skipHarvest on the last
 * day of a harvest scene, so two cohorts stand ripe in the frame instead of
 * one. The bank takes only what the day leaves over — planting and watering
 * come first, so the stake never starves a bed. */
function gardenOneDay(world, skipHarvest = false) {
  // Spray what has LANDED — a pest left alone eats half a crop. Warned pests
  // (Pip spotted them, they have not landed yet) are left for Mochi: on her
  // awake mornings she chases one clean off the garden before it ever lands,
  // and the ledger counts her chases beside the sprays.
  for (let i = 0; i < world.plots.length; i += 1) {
    const pest = pestOnPlot(world, i);
    if (pest && pest.active) {
      world.tool = 'spray';
      sprayAt(world, i);
    }
  }
  // Harvest what is ripe first. On a harvest scene's second-to-last day,
  // leave the last two ripe beds standing and harvest the rest — so the last
  // day can harvest again, replant the freed beds with autumn squash, and
  // the frame holds ripe beds AND the fresh seeds, all five growth stages
  // at once, instead of a garden with nothing left to plant.
  if (!skipHarvest) {
    for (let i = 0; i < world.plots.length; i += 1) {
      const p = world.plots[i];
      if (p.crop && p.progress >= 1) harvestAt(world, i);
    }
  } else {
    const ripeIdx = [];
    for (let i = 0; i < world.plots.length; i += 1) {
      const p = world.plots[i];
      if (p.crop && p.progress >= 1) ripeIdx.push(i);
    }
    const keep = new Set(ripeIdx.slice(-2));
    for (const i of ripeIdx) {
      if (!keep.has(i)) harvestAt(world, i);
    }
  }
  sellSurplus(world);
  // Plant empty beds with a mix, so the beds show every stage at once:
  // each bed favours a different crop, falling back to cheaper ones the
  // purse or the days left cannot afford. In Autumn the rotation starts
  // with Ember Squash — but at most one squash a day, so the other freed
  // beds still get peas and carrots, and the frame shows every stage.
  const day = world.season.day;
  const season = seasonForDay(day);
  let squashToday = 0;
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (p.crop) continue;
    const left = daysLeft(world.season) + 1;
    const autumnFirst = season.name === 'Autumn' && squashToday < 1 ? ['squash'] : [];
    // The rotation tries three crops in turn before falling back to the
    // dearest: when one rotation crop is locked or unaffordable, the next
    // rotation crop plants instead of everything collapsing to one dearest
    // crop — so the beds show a mix, not a field of one flower.
    const rot = (i + day) % CROP_IDS.length;
    const order = [...autumnFirst, CROP_IDS[rot], CROP_IDS[(rot + 1) % CROP_IDS.length], CROP_IDS[(rot + 2) % CROP_IDS.length], dearestRipeningCrop(left, day, season.mult), 'carrot', 'pea'];
    for (const want of order) {
      if (!plantable(want, day)) continue;
      if (CROPS[want].days > Math.max(1, Math.floor(left * season.mult))) continue;
      if (!ensureSeed(world, want)) continue;
      world.selectedSeed = want;
      plantAt(world, i);
      if (want === 'squash') squashToday += 1;
      break;
    }
  }
  // Water every bed that is not soaked.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].soil.moisture < 70) waterAt(world, i);
  }
  // Upgrades, on their plan days, when the purse allows.
  upgradePlan(world);
  // Bank the day's spare coins, 100c at a time, up to the 500c cap. The
  // stake compounds at 4% a dawn — the season's quiet second income.
  while (world.bank.staked < 500 && world.coins >= 100) {
    if (depositBank(world, 100) <= 0) break;
  }
  dawn(world);
}

/**
 * Set `world` to the named scene. Scenes: cover (day 9, beds full at every
 * stage, a pest warning Pip spotted, receipt fresh), ledger (day 14, the
 * Season Ledger open over a worked garden), harvest (day 16, ripe beds
 * everywhere, receipt fresh), market (day 21, the fair, basket full).
 */
export function stageShot(name, world) {
  const seed = world.seed;
  const fresh = freshWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  const days = name === 'market' ? 20 : name === 'harvest' ? 15 : name === 'ledger' ? 13 : 8;
  for (let d = 0; d < days; d += 1) {
    // The harvest scene skips the SECOND-to-last day's harvest, so the last
    // day harvests, replants the freed beds with autumn squash, and the
    // frame holds ripe beds and fresh seeds at once — still the real rules,
    // two days played with different appetites.
    gardenOneDay(world, name === 'harvest' && d === days - 2);
  }
  // Final touch-ups so each frame shows the whole game at once.
  if (name === 'market') {
    // Day-21 dawn has settled the bank's last interest: withdraw the stake
    // (the pending interest of a dawn that will never come is forfeited, as
    // the ledger says), then harvest the ripe beds into the basket. The
    // basket stays full: the fair pays x1.5 and the shot shows it.
    withdrawBank(world);
    for (let i = 0; i < world.plots.length; i += 1) {
      const p = world.plots[i];
      if (p.crop && p.progress >= 1) harvestAt(world, i);
    }
    // The harvest freed most beds: Mochi picks a fresh empty bed for the
    // frame, the same deterministic pick dawn would make on such a morning.
    world.mochi = mochiForDay(world, world.season.day);
    world.tool = 'water';
    world.message = 'MARKET FAIR DAY — the stall pays x1.5! Sell it all!';
    world.messageTime = 0;
  } else if (name === 'harvest') {
    world.tool = 'harvest';
    world.message = 'Ripe everywhere! Harvest the ripe beds, then sell.';
    world.messageTime = 0;
  } else if (name === 'ledger') {
    // The ledger opens over the worked garden: every row counted live.
    world.tool = 'water';
    world.ledgerOpen = true;
    world.message = 'Season Ledger — every crop, ripe day and fair price.';
    world.messageTime = 0;
  } else {
    // Cover: a working garden mid-season, can in hand, a pest Pip spotted.
    world.tool = 'water';
    world.message = 'Day 9 — beds at every stage, fair in 12 days.';
    world.messageTime = 0;
  }
  // Keep the clock mid-day so the day bar reads clearly, and the receipt
  // fresh so the grade line shows in the frame.
  world.season.dayTime = DAY_SECONDS * 0.45;
  if (name === 'harvest') {
    // Fresh sparkles on every ripe bed, through the real harvest path's own
    // particle call — added AFTER the clock is set mid-day, so their birth
    // time is now and the frozen world clock keeps them bright in the frame.
    for (let i = 0; i < world.plots.length; i += 1) {
      const p = world.plots[i];
      if (p.crop && p.progress >= 1) addFx(world, 'sparkle', i, i * 11 + world.season.day);
    }
  }
  world.shotStaged = true;
  return { tool: world.tool };
}

export const SHOT_NAMES = ['cover', 'ledger', 'harvest', 'market'];
export { SEASON_DAYS };
