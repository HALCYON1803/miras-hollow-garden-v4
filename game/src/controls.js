// Mira's Hollow V4 — controls.js: mouse and keyboard.
// Click a bed with the tool in hand; click the stall to buy a seed, the basket
// to sell one, the belt to change tools. Keys mirror every click. L opens the
// Season Ledger — the one page that holds the whole cycle. The ledger carries
// its own SELL ALL button in its footer (the harvest panel's button is hidden
// while the ledger covers it); clicking it sells instead of closing, so the
// sale's new numbers show in the ledger at once.
// V4 adds the upgrades: U upgrades the last bed clicked (40c to Lv1, 80c to
// Lv2), Y upgrades the watering can (60c to Lv2, 120c to Lv3), and the
// toolbar's UPGRADE button does the bed upgrade by click. Seven crops now,
// so the number keys run 1-7. The Hollow Bank stays on B (bank 100c) and X
// (withdraw the whole stake, forfeiting the pending interest).

import { CROP_IDS } from './plants.js';
import { TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_SPRAY, TOOL_WATER } from './settings.js';
import { layout, plotIndexAt } from './paint.js';
import { buySeedFor, clearAt, depositBank, endDayNow, harvestAt, plantAt, resetWorld, sellAllFor, sellOneFor, sprayAt, upgradeBed, upgradeCan, useToolAt, waterAt, withdrawBank } from './garden.js';

function inRect(x, y, r) {
  return r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function handleClick(world, x, y) {
  const zones = layout(world);
  // The ledger covers the screen: any click closes it first — except a
  // click on the ledger's own SELL ALL button, which sells (and leaves the
  // ledger open, so the sale's new numbers show at once).
  if (world.ledgerOpen && inRect(x, y, zones.ledgerSellAll)) {
    sellAllFor(world);
    return true;
  }
  if (world.ledgerOpen) {
    world.ledgerOpen = false;
    return true;
  }
  // Hollow Bank buttons in the top bar: deposit 100c, or withdraw it all.
  if (inRect(x, y, zones.bankDeposit)) {
    depositBank(world, 100);
    return true;
  }
  if (inRect(x, y, zones.bankWithdraw)) {
    withdrawBank(world);
    return true;
  }
  // Seed stall: buying also selects that seed.
  for (const z of zones.seeds) {
    if (inRect(x, y, z)) {
      world.selectedSeed = z.id;
      world.tool = TOOL_PLANT;
      buySeedFor(world, z.id);
      return true;
    }
  }
  // Harvest basket: sell one.
  for (const z of zones.harvest) {
    if (inRect(x, y, z)) {
      sellOneFor(world, z.id);
      return true;
    }
  }
  // Sell-all button.
  if (inRect(x, y, zones.sellAll)) {
    sellAllFor(world);
    return true;
  }
  // Tool belt.
  for (const z of zones.tools) {
    if (inRect(x, y, z)) {
      world.tool = z.tool;
      return true;
    }
  }
  // Upgrade button: the last bed clicked, one level at a time. Clicking a
  // bed first picks the upgrade target (useToolAt records it), so U and the
  // button always mean "this bed" — the bed you just touched.
  if (inRect(x, y, zones.upgradeBed)) {
    upgradeBed(world, world.upgradeTarget || 0);
    return true;
  }
  // End day.
  if (inRect(x, y, zones.endDay)) {
    endDayNow(world);
    return true;
  }
  // A bed.
  const plot = plotIndexAt(x, y);
  if (plot >= 0) {
    useToolAt(world, plot);
    return true;
  }
  return false;
}

export function handleKey(world, key) {
  const k = key.toLowerCase();
  if (k === 'r') {
    resetWorld(world, (world.seed + 7) % 100000);
    return true;
  }
  if (k === 'l') {
    world.ledgerOpen = !world.ledgerOpen;
    return true;
  }
  if (world.season.over) return false;
  // Number keys 1-7 pick a seed (and the planting tool). The tools live on
  // letter keys, so no key means two things at once. Seven crops now, so
  // 7 is Ember Squash — the autumn pumpkin, locked until day 15.
  if (k >= '1' && k <= '7') {
    world.selectedSeed = CROP_IDS[Number(k) - 1];
    world.tool = TOOL_PLANT;
    return true;
  }
  if (k === 'w') { world.tool = TOOL_WATER; return true; }
  if (k === 'h') { world.tool = TOOL_HARVEST; return true; }
  if (k === 'c') { world.tool = TOOL_CLEAR; return true; }
  if (k === 'v') { world.tool = TOOL_SPRAY; return true; }
  if (k === 'n') { endDayNow(world); return true; }
  // Upgrades: U levels the last bed clicked (40c, then 80c); Y levels the
  // watering can (60c, then 120c).
  if (k === 'u') { upgradeBed(world, world.upgradeTarget || 0); return true; }
  if (k === 'y') { upgradeCan(world); return true; }
  // The Hollow Bank: B banks 100c (up to the 500c cap), X withdraws the
  // whole stake and forfeits the pending interest.
  if (k === 'b') { depositBank(world, 100); return true; }
  if (k === 'x') { withdrawBank(world); return true; }
  return false;
}

// Direct verbs, for the screenshot autopilot and for tests.
export { plantAt, waterAt, harvestAt, clearAt, sprayAt, upgradeBed, upgradeCan };
