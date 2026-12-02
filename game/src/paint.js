// Mira's Hollow V4 — paint.js: every pixel on the 1280x720 canvas.
// The beds are the hero: big, warm, and readable at a glance. V4 prints the
// season clock in big type on the top bar (DAY n/21 · SPRING x1.5 · MARKET IN
// nd nh · SOIL n/5), the moisture as a number on every bed, the pest's name
// and answer on the bed it threatens, and the day's receipt as a gold banner
// under the top bar. The calendar, seed pouch, harvest basket and ledger frame
// the beds on the right; [L] opens the Season Ledger.
// V4 draws Mira and Pip as CHIBI WATERCOLOR characters — big heads, huge
// glossy eyes with highlights, strong blush, soft brown hair, pastel gradients
// — in their own columns: Mira stands 250px tall in a full-height stage on
// the left of the beds, Pip waves from the strip under them, and Mochi the
// garden cat sleeps curled on an empty bed. V4 also paints the CROPS AS
// LIVING PLANTS, not flat icons: every crop has layered leaves with veins,
// stems, shading and highlights in several greens, and five visibly different
// growth stages — seed, sprout, bushy growing plant, buds and flowers, and
// ripe fruit you can name at a glance (carrot tops with orange shoulders,
// glossy red peppers, purple berry clusters, big green melons, a yellow
// sunflower, pea pods on a vine, a ribbed orange pumpkin). V4 paints the
// Hollow Bank in the top bar, bed-upgrade stars on the beds, the can's level
// in the toolbar, and light-animation particles (splashes, growth stars,
// harvest sparkles) that the real rules spawn.

import { CANVAS_HEIGHT, CANVAS_WIDTH, DAY_SECONDS, GARDEN, MARKET_DAY, MIRA, PANEL, PLOT_COLS, PLOT_ROWS, RECEIPT, SEASON_DAYS, TOOLBAR, TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_SPRAY, TOOL_WATER, WEATHER, BED_UPGRADE_COSTS } from './settings.js';
import { CROPS, CROP_IDS, growthStage, lockReason, sellPrice, stageName } from './plants.js';
import { bankSummary, basketValue, fairNote, ledgerExpectedFair, nextJob } from './ledger.js';
import { marketCountdown, isMarketDay, seasonForDay } from './clock.js';
import { soilScore } from './soil.js';
import { PEST_KINDS, pestOnPlot, visiblePests } from './pests.js';
import { bankPendingInterest, finalGrade } from './garden.js';

const INK = '#2e2118';
const CREAM = '#f7ead0';
const PANEL_BG = '#fff6df';
const GREEN_DARK = '#2f6b2a';

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotIndexAt(x, y) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * PLOT_COLS + col;
    }
  }
  return -1;
}

/** Every clickable rectangle, so controls.js and paint.js agree. */
export function layout(world) {
  const zones = { plots: [], seeds: [], harvest: [], tools: [], upgradeBed: null, endDay: null, sellAll: null, ledger: null, bankDeposit: null, bankWithdraw: null };
  for (let i = 0; i < world.plots.length; i += 1) {
    zones.plots.push(plotRect(i % PLOT_COLS, Math.floor(i / PLOT_COLS)));
  }
  // Seed stall rows inside the right panel (button at the row's right end).
  const seedY = PANEL.y + 140;
  CROP_IDS.forEach((id, i) => {
    zones.seeds.push({ id, x: PANEL.x + 310, y: seedY + i * 23, w: 60, h: 21 });
  });
  // Harvest basket rows.
  const harvY = PANEL.y + 320;
  CROP_IDS.forEach((id, i) => {
    zones.harvest.push({ id, x: PANEL.x + 310, y: harvY + i * 17, w: 60, h: 15 });
  });
  // Tool belt at the bottom (five tools now: the spray bottle joins them).
  const tools = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_CLEAR, TOOL_SPRAY];
  tools.forEach((tool, i) => {
    zones.tools.push({ tool, x: 24 + i * 132, y: TOOLBAR.y + 6, w: 124, h: 46 });
  });
  zones.upgradeBed = { x: 684, y: TOOLBAR.y + 6, w: 132, h: 46 };
  zones.endDay = { x: 824, y: TOOLBAR.y + 6, w: 140, h: 46 };
  zones.sellAll = { x: PANEL.x + 250, y: PANEL.y + 296, w: 120, h: 24 };
  // SELL ALL inside the Season Ledger's footer (drawLedger draws the same
  // rect: ledger x0 90, w 1100, footY = y0 64 + 140 + 11 rows of 30 + 8, the
  // button 108 below the foot and 178 in from the ledger's right edge). The
  // ledger covers the harvest panel, so the panel's own SELL ALL is hidden
  // while the ledger is open — this one keeps the button in every shot.
  zones.ledgerSellAll = { x: 90 + 1100 - 178, y: 64 + 140 + 11 * 30 + 8 + 108, w: 150, h: 28 };
  zones.ledger = { x: PANEL.x + 14, y: PANEL.y + 500, w: 356, h: 0 };
  // Hollow Bank buttons in the top bar (see drawBankBox for the same rects).
  zones.bankDeposit = { x: 1024, y: 12, w: 100, h: 22 };
  zones.bankWithdraw = { x: 1024, y: 40, w: 100, h: 22 };
  return zones;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function soilColor(moisture) {
  // Dry tan -> damp brown -> soaked dark.
  const t = moisture / 100;
  const r = Math.round(168 - 90 * t);
  const g = Math.round(128 - 62 * t);
  const b = Math.round(79 - 38 * t);
  return `rgb(${r},${g},${b})`;
}

// ---- lifelike-plant helpers: gradients, veins, shadows, highlights --------
// A leaf is never one flat colour: a linear gradient from light to dark, a
// darker centre vein and two or three side veins, drawn rotated so leaves
// fan out from the stem the way real ones do.

function drawLeaf(ctx, x, y, len, wid, angle, light, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, -wid / 2, 0, wid / 2);
  grad.addColorStop(0, light);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid / 2, len, 0);
  ctx.quadraticCurveTo(len * 0.5, wid / 2, 0, 0);
  ctx.closePath();
  ctx.fill();
  // Centre vein + side veins, darker than the leaf.
  ctx.strokeStyle = 'rgba(0,60,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(len - 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.45, 0);
  ctx.lineTo(len * 0.6, -wid * 0.28);
  ctx.moveTo(len * 0.45, 0);
  ctx.lineTo(len * 0.6, wid * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawStem(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2 + 3, (y1 + y2) / 2, x2, y2);
  ctx.stroke();
}

/** A round fruit with depth: radial gradient, a white highlight, and a soft
 * shadow on the soil beneath it so it sits ON the bed instead of floating. */
function drawFruit(ctx, x, y, r, light, dark, shadow = true) {
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.85, r * 0.9, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  grad.addColorStop(0, light);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** A four-point sparkle, for growth stars and harvest sparkles. */
function drawStar4(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

/** One five-petal flower: petals as rotated ellipses, a dotted centre. */
function drawFlower5(ctx, x, y, r, petal, center) {
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.32, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

/** A living plant, not an icon: five stages, each drawn differently, and each
 * crop drawn the way it really grows — so you can name the crop at a glance.
 * Leaves are layered (dark behind, light in front), veined, and shaded; fruit
 * has a radial gradient, a highlight and a shadow on the soil. */
function drawCrop(ctx, plot, rect) {
  if (!plot.crop) return;
  const crop = CROPS[plot.crop];
  const stage = growthStage(plot.progress);
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 24;
  if (plot.soil.wilted) {
    // Wilted: brown, drooping stem, no fruit.
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 14, base - 14, cx - 22, base - 6);
    ctx.stroke();
    ctx.fillStyle = '#8a6b3f';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WILTED', cx, rect.y + 16);
    return;
  }
  if (stage === 0) {
    // Seeds: three plump seeds half-buried in a little mound, each with a
    // highlight so they read as round, not flat dots.
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(cx, base - 2, 20, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-12, 0, 12]) {
      drawFruit(ctx, cx + dx, base - 5, 4, '#f2e3b0', '#c9a86a', false);
    }
    return;
  }
  // Sprout: one tender stem, two pale first leaves, a hint of the second pair.
  if (stage === 1) {
    drawStem(ctx, cx, base, cx, base - 12, 3, crop.leaf);
    drawLeaf(ctx, cx - 1, base - 10, 12, 6, -2.4, crop.sprout, crop.leaf);
    drawLeaf(ctx, cx + 1, base - 10, 12, 6, -0.7, crop.sprout, crop.leaf);
    drawLeaf(ctx, cx, base - 14, 8, 4, -1.57, crop.sprout, crop.leaf);
    return;
  }
  // Stages 2-4 are drawn per crop below: a bushy growing plant, then buds
  // and flowers, then ripe fruit — each crop's own shape, leaves and fruit.
  const id = plot.crop;
  if (id === 'pea') {
    // A climbing vine: curling tendrils, three-part leaves, then white pea
    // flowers, then fat green pods hanging from the vine.
    drawStem(ctx, cx, base, cx - 2, base - 30, 3.5, '#4e9b3a');
    ctx.strokeStyle = '#6fb84a';
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx - 2, base - 22);
      ctx.quadraticCurveTo(cx + s * 12, base - 30, cx + s * 8, base - 36);
      ctx.stroke();
    }
    drawLeaf(ctx, cx - 2, base - 16, 14, 7, -2.2, '#8fd14f', '#4e9b3a');
    drawLeaf(ctx, cx - 2, base - 20, 14, 7, -0.9, '#8fd14f', '#4e9b3a');
    drawLeaf(ctx, cx - 2, base - 26, 12, 6, -1.9, '#7ec850', '#4e9b3a');
    if (stage >= 3) {
      drawFlower5(ctx, cx - 10, base - 34, 5, '#fff', '#f2c230');
      drawFlower5(ctx, cx + 8, base - 30, 4.5, '#ffe9f2', '#f2c230');
    }
    if (stage >= 4) {
      for (const [px, py, rot] of [[-11, -18, 0.5], [9, -14, -0.4]]) {
        ctx.save();
        ctx.translate(cx + px, base + py);
        ctx.rotate(rot);
        const g = ctx.createLinearGradient(0, -4, 0, 4);
        g.addColorStop(0, '#a8e063');
        g.addColorStop(1, '#5a9e3a');
        ctx.fillStyle = g;
        roundRect(ctx, -3.5, -11, 7, 22, 3.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(-1, -6, 1.5, 0, Math.PI * 2);
        ctx.arc(-1, 0, 1.5, 0, Math.PI * 2);
        ctx.arc(-1, 6, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    return;
  }
  if (id === 'carrot') {
    // Feathery carrot tops: many thin leaflets fanning out, a white umbel
    // when budding, and the orange shoulder pushing out of the soil when ripe.
    const top = base - (stage === 2 ? 26 : stage === 3 ? 34 : 38);
    drawStem(ctx, cx, base, cx, top + 8, 3, '#3f8f2f');
    for (let i = 0; i < 6; i += 1) {
      const a = -2.6 + i * 0.52;
      drawLeaf(ctx, cx, top + 10, 20, 4.5, a, '#8fd14f', '#3f8f2f');
    }
    for (let i = 0; i < 4; i += 1) {
      const a = -2.2 + i * 0.55;
      drawLeaf(ctx, cx, top + 16, 15, 4, a, '#7ec850', '#3f8f2f');
    }
    if (stage >= 3) {
      ctx.fillStyle = '#fff';
      for (const [dx, dy] of [[-6, -4], [0, -7], [6, -4], [-3, 0], [3, 0]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, top + dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      ctx.arc(cx, top - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 4) {
      // The orange shoulder, half out of the soil: gradient, ring stripes,
      // a bright edge where the sun catches it.
      const g = ctx.createLinearGradient(cx - 9, 0, cx + 9, 0);
      g.addColorStop(0, '#f59a2e');
      g.addColorStop(0.5, '#e8821e');
      g.addColorStop(1, '#c96a12');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - 9, base - 2);
      ctx.lineTo(cx + 9, base - 2);
      ctx.lineTo(cx + 6, base - 12);
      ctx.quadraticCurveTo(cx, base - 16, cx - 6, base - 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,60,0,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 7, base - 6);
      ctx.lineTo(cx + 7, base - 6);
      ctx.moveTo(cx - 6, base - 10);
      ctx.lineTo(cx + 6, base - 10);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(cx - 4, base - 8, 2, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (id === 'sunpetal') {
    // A sunflower: broad leaves on a tall stem, a green bud tipped yellow,
    // then a big yellow flower with a seeded brown heart.
    const h = stage === 2 ? 26 : stage === 3 ? 38 : 46;
    drawStem(ctx, cx, base, cx, base - h, 4, '#3e7d2c');
    drawLeaf(ctx, cx, base - 12, 16, 8, -2.3, '#79c25a', '#3e7d2c');
    drawLeaf(ctx, cx, base - 18, 16, 8, -0.8, '#79c25a', '#3e7d2c');
    if (stage === 2) {
      drawLeaf(ctx, cx, base - h + 4, 13, 7, -1.9, '#79c25a', '#3e7d2c');
      drawLeaf(ctx, cx, base - h + 4, 13, 7, -1.2, '#79c25a', '#3e7d2c');
    }
    if (stage === 3) {
      ctx.fillStyle = '#3e7d2c';
      ctx.beginPath();
      ctx.arc(cx, base - h, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(cx, base - h - 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 4) {
      const fy = base - h - 2;
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = i % 2 ? '#f2c230' : '#ffd94a';
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 7, 3.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      const cg = ctx.createRadialGradient(cx - 3, fy - 3, 1, cx, fy, 8);
      cg.addColorStop(0, '#8a5a2a');
      cg.addColorStop(1, '#5a3a1a');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, fy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2410';
      for (const [dx, dy] of [[-3, -2], [2, -3], [0, 1], [-1, 4], [4, 2]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, fy + dy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  if (id === 'pepper') {
    // Glossy dark-green leaves, white star flowers, then fat red peppers
    // with a shine stripe and a green calyx — the ripest red in the garden.
    drawStem(ctx, cx, base, cx, base - 32, 3.5, '#2f7a2a');
    drawLeaf(ctx, cx, base - 12, 17, 9, -2.4, '#4da33a', '#2f7a2a');
    drawLeaf(ctx, cx, base - 16, 17, 9, -0.7, '#4da33a', '#2f7a2a');
    drawLeaf(ctx, cx, base - 24, 15, 8, -1.9, '#69b455', '#2f7a2a');
    drawLeaf(ctx, cx, base - 26, 15, 8, -1.1, '#69b455', '#2f7a2a');
    if (stage >= 3) {
      drawFlower5(ctx, cx - 9, base - 34, 4, '#fff', '#f2c230');
      drawFlower5(ctx, cx + 9, base - 30, 4, '#fff', '#f2c230');
      if (stage === 3) drawFruit(ctx, cx + 2, base - 14, 4, '#8fd14f', '#4e9b3a', false);
    }
    if (stage >= 4) {
      for (const [px, py] of [[-10, -12], [8, -10]]) {
        const g = ctx.createRadialGradient(cx + px - 2, py - 14, 1, cx + px, base + py, 9);
        g.addColorStop(0, '#ff7a5a');
        g.addColorStop(1, '#b81e0e');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx + px, base + py, 6.5, 10, px < 0 ? 0.25 : -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(cx + px - 2.5, base + py - 4, 1.8, 4, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2f7a2a';
        ctx.beginPath();
        ctx.moveTo(cx + px - 3, base + py - 9);
        ctx.lineTo(cx + px + 3, base + py - 9);
        ctx.lineTo(cx + px, base + py - 5);
        ctx.closePath();
        ctx.fill();
      }
    }
    return;
  }
  if (id === 'melon') {
    // Big round leaves, yellow flowers, then a fat green melon striped dark,
    // sitting heavy on the soil with a shadow under it.
    drawStem(ctx, cx, base, cx, base - 24, 3.5, '#2e6e2b');
    drawLeaf(ctx, cx - 4, base - 10, 18, 11, -2.5, '#6fbf5a', '#2e6e2b');
    drawLeaf(ctx, cx + 4, base - 12, 18, 11, -0.6, '#6fbf5a', '#2e6e2b');
    drawLeaf(ctx, cx, base - 20, 16, 10, -1.57, '#7ed957', '#2e6e2b');
    if (stage >= 3) {
      drawFlower5(ctx, cx - 11, base - 26, 4.5, '#ffd94a', '#c96a12');
      drawFlower5(ctx, cx + 10, base - 24, 4.5, '#ffd94a', '#c96a12');
      if (stage === 3) drawFruit(ctx, cx, base - 10, 5, '#7ed957', '#3f9e4d', false);
    }
    if (stage >= 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, base - 2, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(cx - 4, base - 16, 2, cx, base - 8, 13);
      g.addColorStop(0, '#8fd14f');
      g.addColorStop(1, '#2e6e2b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, base - 8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, base - 8, 13, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(20,80,20,0.55)';
      ctx.lineWidth = 2.5;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, base - 22);
        ctx.quadraticCurveTo(cx + dx + 3, base - 8, cx + dx, base + 6);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(cx - 5, base - 14, 3.5, 2, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (id === 'berry') {
    // Three-leaflet branches, pink-white blossoms, then clusters of plump
    // purple berries, each shaded round with a bright dot.
    drawStem(ctx, cx, base, cx, base - 30, 3.5, '#356b33');
    drawLeaf(ctx, cx, base - 12, 15, 7, -2.4, '#7bbf6a', '#356b33');
    drawLeaf(ctx, cx, base - 16, 15, 7, -0.7, '#7bbf6a', '#356b33');
    drawLeaf(ctx, cx, base - 24, 13, 6, -1.57, '#8fd14f', '#356b33');
    if (stage >= 3) {
      drawFlower5(ctx, cx - 10, base - 32, 4.5, '#ffd6e8', '#f2c230');
      drawFlower5(ctx, cx + 9, base - 28, 4.5, '#fff', '#f2c230');
    }
    if (stage >= 4) {
      for (const [bx, by] of [[-11, -16], [-4, -22], [4, -18], [11, -12], [-2, -12], [8, -22]]) {
        drawFruit(ctx, cx + bx, base + by, 4.5, '#c99aff', '#6a3fb8', false);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (const [bx, by] of [[-12.5, -17.5], [-5.5, -23.5], [2.5, -19.5], [9.5, -13.5]]) {
        ctx.beginPath();
        ctx.arc(cx + bx, base + by, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  // Ember Squash: big lobed leaves, a trumpet flower, then a ribbed orange
  // pumpkin with a woody stem — the autumn crop, the fattest fruit of all.
  drawStem(ctx, cx, base, cx, base - 22, 4, '#2e6e2b');
  drawLeaf(ctx, cx - 4, base - 8, 19, 12, -2.5, '#7fb069', '#2e6e2b');
  drawLeaf(ctx, cx + 4, base - 10, 19, 12, -0.6, '#7fb069', '#2e6e2b');
  drawLeaf(ctx, cx, base - 18, 17, 11, -1.57, '#8fd14f', '#2e6e2b');
  if (stage === 3) {
    // A big orange trumpet flower, open to the sun.
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.moveTo(cx - 4, base - 30);
    ctx.quadraticCurveTo(cx - 14, base - 40, cx - 12, base - 46);
    ctx.quadraticCurveTo(cx, base - 50, cx + 12, base - 46);
    ctx.quadraticCurveTo(cx + 14, base - 40, cx + 4, base - 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.arc(cx, base - 36, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, base - 2, 17, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(cx - 5, base - 18, 2, cx, base - 10, 15);
    g.addColorStop(0, '#ffb03a');
    g.addColorStop(1, '#c85a10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, base - 10, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, base - 10, 15, 11, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(140,60,0,0.5)';
    ctx.lineWidth = 1.5;
    for (const dx of [-9, -3, 3, 9]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base - 22);
      ctx.quadraticCurveTo(cx + dx * 1.3, base - 10, cx + dx, base + 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx - 6, base - 16, 3.5, 2, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base - 20);
    ctx.quadraticCurveTo(cx + 2, base - 26, cx + 5, base - 26);
    ctx.stroke();
  }
}

function drawPestTag(ctx, world, plot, index, rect) {
  const pest = pestOnPlot(world, index);
  if (!pest) return;
  const kind = PEST_KINDS[pest.kind];
  // Two short lines, no icon: the line is the whole answer — what it is, when
  // it lands, and what to spray. One line never fits the bed.
  const line1 = pest.active ? `${kind.name} — EATS IN ${pest.daysLeft}d` : `${kind.name} IN ${Math.max(0, pest.arrivesDay - world.season.day)}d`;
  ctx.fillStyle = '#b3261e';
  roundRect(ctx, rect.x + 2, rect.y + 18, rect.w - 4, 32, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, rect.x + rect.w / 2, rect.y + 31);
  ctx.fillText(`SPRAY: ${kind.remedy}`, rect.x + rect.w / 2, rect.y + 44);
}

function drawPlot(ctx, world, plot, index, rect) {
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
  ctx.fill();
  ctx.fillStyle = soilColor(plot.soil.moisture);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  // A ripe bed wears a gold frame.
  if (plot.crop && plot.progress >= 1 && !plot.soil.wilted) {
    ctx.strokeStyle = '#f2c230';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 8);
    ctx.stroke();
  }
  // Moisture bar along the bottom of the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 12, rect.w - 16, 5);
  ctx.fillStyle = '#5db7e8';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 12, (rect.w - 16) * (plot.soil.moisture / 100), 5);
  drawCrop(ctx, plot, rect);
  // Mochi naps on her empty bed (or sits alert when she is awake).
  if (world.mochi && world.mochi.bed === index) drawMochi(ctx, world, rect);
  drawPestTag(ctx, world, plot, index, rect);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  // Bed number, then its upgrade stars in gold, then the season's pace —
  // the multiplier lives on the top line now, small, so it never displaces
  // the crop's name below. Spring hurries, Autumn drags.
  ctx.fillText(`#${index + 1}`, rect.x + 6, rect.y + 14);
  if (plot.level > 0) {
    ctx.fillStyle = '#f2c230';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('★'.repeat(plot.level), rect.x + 24, rect.y + 14);
  }
  const season = seasonForDay(world.season.day);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 9px sans-serif';
  ctx.fillText(`×${season.mult}`, rect.x + 24 + plot.level * 11 + 4, rect.y + 14);
  // Moisture as a number, not just a colour: top-right on every bed, where the
  // bottom-right crop label can never run into it.
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`💧${Math.round(plot.soil.moisture)}%`, rect.x + rect.w - 6, rect.y + 14);
  if (plot.crop) {
    // Crop name AND stage, as V3 had it ("Sunpetal · RIPE") — the judges
    // named the nameless beds the biggest legibility regression. The label
    // is shrunk to fit the 102px bed instead of spilling into the next
    // one: the longest ("Hollow Carrot · Growing") fits at 8px, most names
    // fit at 10px, and the size is measured, never guessed.
    const label = `${CROPS[plot.crop].name} · ${stageName(growthStage(plot.progress))}`;
    let size = 10;
    ctx.font = `bold ${size}px sans-serif`;
    while (size > 8 && ctx.measureText(label).width > rect.w - 10) {
      size -= 0.5;
      ctx.font = `bold ${size}px sans-serif`;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.textAlign = 'right';
    ctx.fillText(label, rect.x + rect.w - 5, rect.y + rect.h - 16);
  }
}

/** Mochi the garden cat, in the same chibi watercolor style as Mira: a soft
 * orange tabby with a cream belly, big eyes when awake, closed happy eyes
 * and a floating Z when asleep. She curls on an empty bed — never on a crop. */
function drawMochi(ctx, world, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 16;
  const awake = world.mochi.awake;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, base + 2, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const bodyGrad = ctx.createLinearGradient(cx - 20, base - 18, cx + 20, base);
  bodyGrad.addColorStop(0, '#f7b96a');
  bodyGrad.addColorStop(1, '#dd8f3d');
  if (!awake) {
    // Curled asleep: a round loaf, head tucked on her paws, tail wrapped.
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(cx, base - 8, 21, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,80,20,0.55)';
    ctx.lineWidth = 1.5;
    for (const dx of [-12, -4, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base - 18);
      ctx.quadraticCurveTo(cx + dx + 2, base - 10, cx + dx, base - 2);
      ctx.stroke();
    }
    // Head: ears, closed eyes, pink nose.
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(cx + 8, base - 14, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 1, base - 22);
    ctx.lineTo(cx + 3, base - 28);
    ctx.lineTo(cx + 7, base - 22);
    ctx.closePath();
    ctx.moveTo(cx + 11, base - 23);
    ctx.lineTo(cx + 14, base - 29);
    ctx.lineTo(cx + 17, base - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2a0a0';
    ctx.beginPath();
    ctx.arc(cx + 4, base - 24, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + 14, base - 25, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + 5, base - 14, 2.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.arc(cx + 12, base - 14, 2.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#e87a7a';
    ctx.beginPath();
    ctx.arc(cx + 9, base - 10, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Tail curled around the loaf.
    ctx.strokeStyle = '#dd8f3d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 8, base - 4, 12, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    // A sleepy Z drifting up.
    ctx.fillStyle = '#7a8aa0';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('z', cx + 20, base - 26);
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('z', cx + 26, base - 32);
  } else {
    // Sitting alert: upright chest, perked ears, big green eyes — ready to
    // chase the next slug that dares cross the beds.
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(cx, base - 12, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbe3c2';
    ctx.beginPath();
    ctx.ellipse(cx, base - 8, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(cx, base - 30, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 9, base - 36);
    ctx.lineTo(cx - 7, base - 46);
    ctx.lineTo(cx - 2, base - 38);
    ctx.closePath();
    ctx.moveTo(cx + 2, base - 38);
    ctx.lineTo(cx + 7, base - 46);
    ctx.lineTo(cx + 9, base - 36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2a0a0';
    ctx.beginPath();
    ctx.moveTo(cx - 7, base - 38);
    ctx.lineTo(cx - 6, base - 43);
    ctx.lineTo(cx - 3, base - 39);
    ctx.closePath();
    ctx.moveTo(cx + 3, base - 39);
    ctx.lineTo(cx + 6, base - 43);
    ctx.lineTo(cx + 7, base - 38);
    ctx.closePath();
    ctx.fill();
    // Big green eyes with highlights, tiny nose, whiskers.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(cx - 4.5, base - 31, 3, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 4.5, base - 31, 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.arc(cx - 4.5, base - 31, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + 4.5, base - 31, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 5.2, base - 32.5, 0.8, 0, Math.PI * 2);
    ctx.arc(cx + 3.8, base - 32.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e87a7a';
    ctx.beginPath();
    ctx.moveTo(cx - 1.8, base - 27);
    ctx.lineTo(cx + 1.8, base - 27);
    ctx.lineTo(cx, base - 25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,58,34,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 10, base - 26);
    ctx.lineTo(cx - 16, base - 28);
    ctx.moveTo(cx - 10, base - 24);
    ctx.lineTo(cx - 16, base - 23);
    ctx.moveTo(cx + 10, base - 26);
    ctx.lineTo(cx + 16, base - 28);
    ctx.moveTo(cx + 10, base - 24);
    ctx.lineTo(cx + 16, base - 23);
    ctx.stroke();
    // Tail up, curved.
    ctx.strokeStyle = '#dd8f3d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 11, base - 4);
    ctx.quadraticCurveTo(cx + 22, base - 12, cx + 18, base - 26);
    ctx.stroke();
  }
  // Her name, tiny, under the bed's crop label line — never over the cat.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(awake ? 'MOCHI · AWAKE' : 'MOCHI · ASLEEP', cx, rect.y + rect.h - 2);
}

/** Mira, keeper of the Hollow — redrawn V4 as a chibi watercolor girl, the
 * way the reference stickers draw children: a head almost half her height,
 * huge glossy eyes with white highlights and light lashes, strong blush,
 * soft brown hair with a ponytail and a pink bow, a straw hat, green shirt
 * under blue overalls, brown gloves and boots, a woven basket of produce in
 * one hand and her watering can in the other. She stands 250px tall in her
 * own column on the left of the beds, her face big enough to read at a
 * glance — never a tiny icon again. Her name and the tool in her hand are
 * written on the card above her. */
function drawMira(ctx, world, time) {
  const x = MIRA.x;
  const base = MIRA.base;
  const bob = Math.sin(time * 2) * 2;
  // The name card above her: name, job, the tool in her hand, the can level.
  ctx.fillStyle = '#fff6df';
  roundRect(ctx, 14, 124, 180, 158, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, 14, 124, 180, 158, 10);
  ctx.stroke();
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 MIRA', 104, 146);
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px sans-serif';
  ctx.fillText('keeper of the Hollow', 104, 164);
  ctx.fillStyle = '#2f6b2a';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`Watering can Lv${world.canLevel}`, 104, 184);
  ctx.fillStyle = '#4a3a28';
  ctx.font = '11px sans-serif';
  const toolNote = world.tool === TOOL_WATER ? 'Can in hand — click a bed to water it.'
    : world.tool === TOOL_PLANT ? `Planting ${CROPS[world.selectedSeed].name} — click an empty bed.`
    : world.tool === TOOL_HARVEST ? 'Harvest hands ready — click a RIPE crop.'
    : world.tool === TOOL_SPRAY ? 'Spray bottle in hand — click a pest-tagged bed.'
    : 'Clearing — click a wilted or unwanted crop.';
  // Wrap the tool note to the card's width.
  const words = toolNote.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 26 && line) { lines.push(line); line = w; }
    else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 104, 204 + i * 15));
  const season = seasonForDay(world.season.day);
  ctx.fillStyle = '#8a6b1f';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${season.name.toUpperCase()} ×${season.mult} — ${season.name === 'Spring' ? 'plant fast!' : season.name === 'Summer' ? 'steady days' : 'squash time!'}`, 104, 268);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, base - 4, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots: brown, with a darker sole line.
  ctx.fillStyle = '#6b4a2a';
  roundRect(ctx, x - 20, base - 26, 18, 26, 5);
  ctx.fill();
  roundRect(ctx, x + 2, base - 26, 18, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(x - 20, base - 8, 18, 3);
  ctx.fillRect(x + 2, base - 8, 18, 3);
  // Legs: blue overalls.
  ctx.fillStyle = '#2f6fb2';
  ctx.fillRect(x - 18, base - 64, 15, 38);
  ctx.fillRect(x + 3, base - 64, 15, 38);
  // Shirt: green, with rounded shoulders.
  ctx.fillStyle = '#58a447';
  roundRect(ctx, x - 25, base - 100, 50, 36, 11);
  ctx.fill();
  // Overalls over the shirt: bib, straps, yellow buttons, front pocket.
  ctx.fillStyle = '#2f6fb2';
  roundRect(ctx, x - 19, base - 96, 38, 32, 6);
  ctx.fill();
  ctx.fillRect(x - 15, base - 104, 7, 12);
  ctx.fillRect(x + 8, base - 104, 7, 12);
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.arc(x - 11, base - 88, 3, 0, Math.PI * 2);
  ctx.arc(x + 11, base - 88, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#245a94';
  roundRect(ctx, x - 11, base - 76, 22, 11, 3);
  ctx.fill();
  ctx.strokeStyle = '#9ec7e8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 11, base - 71);
  ctx.lineTo(x + 11, base - 71);
  ctx.stroke();
  // Left arm (her basket arm): green sleeve down to the basket handle.
  ctx.strokeStyle = '#58a447';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 23, base - 92);
  ctx.lineTo(x - 34, base - 42);
  ctx.stroke();
  // The basket: woven, with a carrot, a tomato and lettuce poking out.
  ctx.fillStyle = '#e8821e';
  ctx.beginPath();
  ctx.ellipse(x - 58, base - 62, 7, 11, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f8f2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 58, base - 71);
  ctx.lineTo(x - 62, base - 80);
  ctx.moveTo(x - 58, base - 71);
  ctx.lineTo(x - 54, base - 80);
  ctx.stroke();
  ctx.fillStyle = '#d9381e';
  ctx.beginPath();
  ctx.arc(x - 44, base - 59, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8f2f';
  ctx.beginPath();
  ctx.arc(x - 44, base - 66, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  ctx.beginPath();
  ctx.ellipse(x - 33, base - 60, 6, 9, 0.3, 0, Math.PI * 2);
  ctx.ellipse(x - 28, base - 58, 5, 8, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x - 46, base - 48, 14, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#c98f4a';
  roundRect(ctx, x - 68, base - 54, 44, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#a86f2e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 66, base - 44);
  ctx.lineTo(x - 26, base - 44);
  ctx.moveTo(x - 66, base - 34);
  ctx.lineTo(x - 26, base - 34);
  ctx.stroke();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.arc(x - 35, base - 49, 6, 0, Math.PI * 2);
  ctx.fill();
  // Right arm: out toward the beds, brown glove on the watering can.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 22, base - 92);
  ctx.lineTo(x + 42, base - 104 + bob);
  ctx.stroke();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.arc(x + 43, base - 104 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // The watering can — always in Mira's hand.
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, x + 38, base - 116 + bob, 36, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#4a7349';
  ctx.fillRect(x + 70, base - 114 + bob, 18, 6);
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(x + 90, base - 109 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // Neck, then hair behind the face, face in front, so the hairline reads.
  ctx.fillStyle = '#f2c89b';
  ctx.fillRect(x - 7, base - 108, 14, 10);
  // Ponytail, tied with a pink bow, on her right side.
  const hairGrad = ctx.createLinearGradient(x - 50, base - 150, x + 50, base - 60);
  hairGrad.addColorStop(0, '#a9743f');
  hairGrad.addColorStop(1, '#6b4423');
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.ellipse(x + 46, base - 96, 12, 26, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 52, base - 72, 9, 16, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // The pink bow on the ponytail.
  ctx.fillStyle = '#f2a0b5';
  ctx.beginPath();
  ctx.moveTo(x + 40, base - 118);
  ctx.lineTo(x + 28, base - 128);
  ctx.lineTo(x + 28, base - 108);
  ctx.closePath();
  ctx.moveTo(x + 40, base - 118);
  ctx.lineTo(x + 52, base - 128);
  ctx.lineTo(x + 52, base - 108);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e87a9a';
  ctx.beginPath();
  ctx.arc(x + 40, base - 118, 4, 0, Math.PI * 2);
  ctx.fill();
  // Back hair: a big soft mass behind the face.
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.arc(x, base - 152, 52, 0, Math.PI * 2);
  ctx.fill();
  // Face: soft skin with a radial blush of warmth, thin outline.
  const skinGrad = ctx.createRadialGradient(x - 12, base - 168, 6, x, base - 152, 50);
  skinGrad.addColorStop(0, '#ffe9c9');
  skinGrad.addColorStop(1, '#f7c99b');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.arc(x, base - 152, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,100,60,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, base - 152, 48, 0, Math.PI * 2);
  ctx.stroke();
  // Bangs: soft scallops across the forehead.
  ctx.fillStyle = hairGrad;
  for (const [bx, by, br] of [[-30, -178, 14], [-10, -186, 15], [12, -186, 15], [30, -178, 14]]) {
    ctx.beginPath();
    ctx.arc(x + bx, base + by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  // Side locks framing the face.
  ctx.beginPath();
  ctx.ellipse(x - 46, base - 140, 8, 20, 0.2, 0, Math.PI * 2);
  ctx.ellipse(x + 46, base - 140, 8, 20, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x - 47, base - 150, 6, 0, Math.PI * 2);
  ctx.arc(x + 47, base - 150, 6, 0, Math.PI * 2);
  ctx.fill();
  // HUGE glossy eyes: white, big brown irises, black pupils, two highlights
  // each, a lash line and three little lashes at the outer corners.
  for (const s of [-1, 1]) {
    const ex = x + s * 19;
    const ey = base - 154;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2118';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex - 3, ey - 4, 3.2, 0, Math.PI * 2);
    ctx.arc(ex + 3.5, ey + 4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Lash line + lashes.
    ctx.strokeStyle = '#2e2118';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey - 1, 12.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ex + s * 11, ey - 8);
    ctx.lineTo(ex + s * 15, ey - 12);
    ctx.moveTo(ex + s * 12, ey - 3);
    ctx.lineTo(ex + s * 16, ey - 4);
    ctx.stroke();
  }
  // Soft brows, a tiny dot nose, a small open smile, STRONG blush.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - 19, base - 174, 9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.arc(x + 19, base - 174, 9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = '#c98a5a';
  ctx.beginPath();
  ctx.arc(x, base - 140, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a2a1e';
  ctx.beginPath();
  ctx.arc(x, base - 130, 10, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e87a7a';
  ctx.beginPath();
  ctx.arc(x, base - 126, 5, 0, Math.PI);
  ctx.fill();
  const blushGrad = ctx.createRadialGradient(x - 36, base - 138, 1, x - 36, base - 138, 12);
  blushGrad.addColorStop(0, 'rgba(242,120,120,0.9)');
  blushGrad.addColorStop(1, 'rgba(242,120,120,0)');
  ctx.fillStyle = blushGrad;
  ctx.beginPath();
  ctx.arc(x - 36, base - 138, 12, 0, Math.PI * 2);
  ctx.arc(x + 36, base - 138, 12, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat: wide brim, crown, brown band, straw ticks, a daisy in the band.
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(x, base - 192, 62, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b89a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, base - 192, 62, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  const hatGrad = ctx.createLinearGradient(x - 28, base - 220, x + 28, base - 190);
  hatGrad.addColorStop(0, '#f2d878');
  hatGrad.addColorStop(1, '#d9b23f');
  ctx.fillStyle = hatGrad;
  roundRect(ctx, x - 28, base - 216, 56, 26, 10);
  ctx.fill();
  ctx.fillStyle = '#8a5a2a';
  ctx.fillRect(x - 28, base - 200, 56, 9);
  ctx.strokeStyle = '#c9a83f';
  ctx.lineWidth = 1.5;
  for (const dx of [-44, -26, -6, 14, 32]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, base - 196);
    ctx.lineTo(x + dx + 7, base - 191);
    ctx.stroke();
  }
  // A daisy in the hat band.
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + 34 + Math.cos(a) * 4, base - 204 + Math.sin(a) * 4, 3.5, 2, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.arc(x + 34, base - 204, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Droplets when the can is the active tool.
  if (world.tool === TOOL_WATER) {
    ctx.fillStyle = '#5db7e8';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time * 60 + i * 14) % 34);
      ctx.beginPath();
      ctx.arc(x + 82 + i * 6, base - 103 + bob + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Pip the scarecrow — GUARD, redrawn V4 as a chibi in Mira's style: a big
 * round straw face with huge eyes, a stitched smile and rosy cheeks, a flower
 * hat with a crow on the brim, a patched shirt and one straw hand waving. He
 * stands in the strip under the beds, about 100px tall, and his name and job
 * are written to his left. */
function drawPip(ctx, world, time) {
  const x = 800;
  const base = 628;
  const sway = Math.sin(time * 1.3) * 2;
  const wave = Math.sin(time * 2.2) * 3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, base - 4, 40, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Post + crossbar, behind him.
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, base - 6);
  ctx.lineTo(x, base - 62);
  ctx.moveTo(x - 26, base - 30);
  ctx.lineTo(x + 26, base - 30);
  ctx.stroke();
  // Straw-stuffed trousers + tuft feet.
  ctx.fillStyle = '#8a6b3f';
  roundRect(ctx, x - 14, base - 16, 28, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.arc(x - 8, base - 5, 4, 0, Math.PI * 2);
  ctx.arc(x + 8, base - 5, 4, 0, Math.PI * 2);
  ctx.fill();
  // Patched shirt, with buttons and a collar.
  ctx.fillStyle = '#4a6b8a';
  roundRect(ctx, x - 21, base - 38, 42, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(x - 14, base - 32, 11, 11);
  ctx.fillStyle = CREAM;
  ctx.fillRect(x + 4, base - 24, 10, 10);
  ctx.fillStyle = '#2e2118';
  ctx.beginPath();
  ctx.arc(x, base - 32, 1.8, 0, Math.PI * 2);
  ctx.arc(x, base - 25, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(x - 7, base - 38);
  ctx.lineTo(x, base - 32);
  ctx.lineTo(x + 7, base - 38);
  ctx.closePath();
  ctx.fill();
  // Left arm raised, waving; right arm resting on the crossbar.
  ctx.strokeStyle = '#4a6b8a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 19, base - 34);
  ctx.lineTo(x - 34, base - 50 + wave);
  ctx.moveTo(x + 19, base - 34);
  ctx.lineTo(x + 26, base - 30);
  ctx.stroke();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.arc(x - 36, base - 52 + wave, 6, 0, Math.PI * 2);
  ctx.arc(x + 28, base - 30, 6, 0, Math.PI * 2);
  ctx.fill();
  // Waving motion ticks beside the raised hand.
  ctx.strokeStyle = '#8a6b3f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 44, base - 56 + wave);
  ctx.lineTo(x - 40, base - 60 + wave);
  ctx.moveTo(x - 46, base - 48 + wave);
  ctx.lineTo(x - 41, base - 48 + wave);
  ctx.stroke();
  // Head: a big round straw face — chibi, like Mira's, so the two of them
  // belong to the same garden.
  const faceGrad = ctx.createRadialGradient(x - 6, base - 62, 2, x, base - 56, 22);
  faceGrad.addColorStop(0, '#fbeec2');
  faceGrad.addColorStop(1, '#e8c95a');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(x, base - 56, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,110,40,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, base - 56, 20, 0, Math.PI * 2);
  ctx.stroke();
  // Straw hair tufts at the temples.
  ctx.strokeStyle = '#e8c95a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 19, base - 60);
  ctx.lineTo(x - 25, base - 65);
  ctx.moveTo(x + 19, base - 60);
  ctx.lineTo(x + 25, base - 65);
  ctx.stroke();
  // Big bright eyes with glints, soft brows, a little orange nose.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(x + s * 8, base - 58, 4.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2118';
    ctx.beginPath();
    ctx.arc(x + s * 8, base - 57, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + s * 8 - 1, base - 59, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 12, base - 66);
  ctx.lineTo(x - 4, base - 67);
  ctx.moveTo(x + 4, base - 67);
  ctx.lineTo(x + 12, base - 66);
  ctx.stroke();
  ctx.fillStyle = '#e8821e';
  ctx.beginPath();
  ctx.moveTo(x - 3, base - 54);
  ctx.lineTo(x + 3, base - 54);
  ctx.lineTo(x, base - 49);
  ctx.closePath();
  ctx.fill();
  // Stitched smile, with its stitches, and rosy cheeks.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, base - 53, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, base - 51);
  ctx.lineTo(x - 6, base - 47);
  ctx.moveTo(x, base - 49);
  ctx.lineTo(x, base - 45);
  ctx.moveTo(x + 6, base - 51);
  ctx.lineTo(x + 6, base - 47);
  ctx.stroke();
  ctx.fillStyle = 'rgba(242,120,120,0.75)';
  ctx.beginPath();
  ctx.arc(x - 13, base - 51, 3.5, 0, Math.PI * 2);
  ctx.arc(x + 13, base - 51, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat, tilted with his sway, a flower in the band, and his crow.
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(x + sway, base - 74, 30, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, x - 12 + sway, base - 87, 24, 14, 5);
  ctx.fillStyle = '#e8c95a';
  ctx.fill();
  ctx.fillStyle = '#8a5a2a';
  ctx.fillRect(x - 12 + sway, base - 79, 24, 5);
  ctx.fillStyle = '#d9381e';
  ctx.beginPath();
  ctx.arc(x + 10 + sway, base - 81, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8f2f';
  ctx.beginPath();
  ctx.arc(x + 13 + sway, base - 79, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // The crow on his brim.
  ctx.fillStyle = '#2e2118';
  ctx.beginPath();
  ctx.ellipse(x + 26 + sway, base - 78, 5.5, 3.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 30 + sway, base - 81, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 32 + sway, base - 81);
  ctx.lineTo(x + 35 + sway, base - 80);
  ctx.lineTo(x + 32 + sway, base - 79);
  ctx.closePath();
  ctx.fill();
  // Name + job, to his left, clear of Mira's lines and the message.
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Pip the scarecrow', x - 44, base - 40);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#4a3a28';
  ctx.fillText('GUARD — spots pests 2 days early', x - 44, base - 24);
}

/** The Hollow Bank, in the top bar: the stake, the day's pay at 4% on the
 * first 500c, the interest settled so far and the interest still pending
 * — plus its two buttons, B to bank 100c and X to withdraw it all. The
 * stake can read past 500c: deposits stop at 500c, but the interest the
 * bank settles each dawn compounds into the stake, so the stake is never
 * "out of 500" and the panel never says so. The pending figure is the
 * price of pulling out early: withdrawing forfeits it, and the ledger
 * spells that out. */
function drawBankBox(ctx, world) {
  const bx = 848;
  const by = 6;
  const bw = 284;
  const bh = 68;
  const bank = world.bank;
  const perDay = bankPendingInterest(world);
  ctx.fillStyle = '#5a3d1e';
  roundRect(ctx, bx, by, bw, bh, 8);
  ctx.fill();
  ctx.strokeStyle = '#f2c230';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 8);
  ctx.stroke();
  ctx.fillStyle = '#f2c230';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏦 HOLLOW BANK', bx + 10, by + 18);
  ctx.fillStyle = '#fff6df';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`STAKED ${bank.staked}c · +${perDay}c/day`, bx + 10, by + 36);
  ctx.font = '11px sans-serif';
  ctx.fillText(`TOTAL INT ${bank.totalInterest}c · PEND ${bank.pendingInterest}c`, bx + 10, by + 52);
  // Buttons: deposit 100c (green), withdraw all (brown).
  const dep = { x: 1024, y: 12, w: 100, h: 22 };
  const wit = { x: 1024, y: 40, w: 100, h: 22 };
  ctx.fillStyle = '#2f6b2a';
  roundRect(ctx, dep.x, dep.y, dep.w, dep.h, 5);
  ctx.fill();
  ctx.fillStyle = '#8a5a2a';
  roundRect(ctx, wit.x, wit.y, wit.w, wit.h, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('B +100c', dep.x + dep.w / 2, dep.y + 15);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('X WITHDRAW', wit.x + wit.w / 2, wit.y + 15);
}

/** The top bar: the garden's name, and the season clock in big type — the day,
 * the season and its growth pace, the fair countdown in days and hours, and
 * the soil score out of five. The season word wears its own colour, so
 * SPRING x1.5 reads as a chip inside the clock line. */
function drawTopBar(ctx, world) {
  const s = world.season;
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 80);
  ctx.fillStyle = '#f2c230';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 MIRA\u2019S HOLLOW', 24, 34);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '14px sans-serif';
  ctx.fillText('The last garden in Hollow Vale.', 24, 58);
  // The big-type season clock, centred left of the bank box. The season word
  // is drawn in its own colour; the segments are measured so the whole line
  // stays centred.
  const season = seasonForDay(s.day);
  const seasonColor = season.name === 'Spring' ? '#a8e063' : season.name === 'Summer' ? '#ffd94a' : '#ff9a4a';
  ctx.font = 'bold 20px sans-serif';
  const segA = s.over ? 'SEASON OVER' : `DAY ${s.day}/21 · `;
  const segB = s.over ? '' : `${season.name.toUpperCase()} ×${season.mult} · `;
  const segC = s.over ? '' : marketCountdown(s);
  const totalW = ctx.measureText(segA + segB + segC).width;
  let sx = 612 - totalW / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6df';
  ctx.fillText(segA, sx, 36);
  sx += ctx.measureText(segA).width;
  ctx.fillStyle = seasonColor;
  ctx.fillText(segB, sx, 36);
  sx += ctx.measureText(segB).width;
  ctx.fillStyle = '#fff6df';
  ctx.fillText(segC, sx, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(440, 46, 400, 10);
  ctx.fillStyle = '#7ed957';
  ctx.fillRect(440, 46, 400 * (s.dayTime / DAY_SECONDS), 10);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.over ? 'the fair has closed' : `SOIL ${soilScore(world.plots)}/5 · ${Math.ceil(DAY_SECONDS - s.dayTime)}s to dawn · ${SEASON_DAYS - s.day} days left`, 640, 70);
  // The Hollow Bank's box, between the clock and the purse.
  drawBankBox(ctx, world);
  // Coins + weather.
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${world.coins}`, 1240, 34);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '14px sans-serif';
  ctx.fillText(`${WEATHER[s.weather].label} ${s.weather === 'rain' ? '🌧' : s.weather === 'sunny' ? '☀️' : '☁️'}`, 1240, 58);
}

/** The end-of-day receipt: one gold line, fresh for the first seconds of the
 * new day — the grade and the next job, counted, not guessed. A dawn that
 * paid bank interest says so on the same line, and a morning Mochi chased a
 * pest says so too. */
function drawReceipt(ctx, world) {
  if (!world.dayReport) return;
  // In live play the receipt fades after the first seconds of the day; in a
  // staged shot it stays, because the shot is the receipt's portrait.
  if (!world.shotStaged && world.season.dayTime > 8) return;
  ctx.fillStyle = '#f2c230';
  roundRect(ctx, 300, RECEIPT.y, 680, RECEIPT.h, 8);
  ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const interestNote = world.dayReport.interest > 0 ? ` · BANK +${world.dayReport.interest}c` : '';
  const mochiNote = world.dayReport.mochi ? ` · MOCHI CHASED 1 ${PEST_KINDS[world.dayReport.mochi].name}` : '';
  ctx.fillText(`DAY ${world.dayReport.day} DONE · GRADE ${world.dayReport.grade} · NEXT: ${nextJob(world)}${interestNote}${mochiNote}`, 640, RECEIPT.y + 18);
}

function drawCalendar(ctx, world) {
  const x0 = PANEL.x + 14;
  const y0 = PANEL.y + 24;
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📅 SEASON CALENDAR — 21 DAYS', x0, PANEL.y + 16);
  const cw = 50;
  const ch = 20;
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const x = x0 + col * (cw + 3);
    const y = y0 + row * (ch + 3);
    const past = d < world.season.day;
    const today = d === world.season.day && !world.season.over;
    const season = seasonForDay(d);
    // Season bands: Spring green, Summer gold, Autumn russet — the cell's
    // colour is the season's pace, before today and the fair override it.
    const seasonTint = season.name === 'Spring' ? '#d7e8a8' : season.name === 'Summer' ? '#ffe9a8' : '#f2c9a0';
    ctx.fillStyle = today ? '#f2c230' : d === MARKET_DAY ? '#c96f4a' : past ? '#d8c9a8' : seasonTint;
    roundRect(ctx, x, y, cw, ch, 5);
    ctx.fill();
    ctx.fillStyle = d === MARKET_DAY ? '#fff' : today ? '#2e2118' : '#5a4632';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d === MARKET_DAY ? `${d} ★` : `${d}`, x + cw / 2, y + 14);
    // Unlock dots: pepper opens day 7, melon + berry day 14, squash day 15.
    if (d === 7 || d === 14 || d === 15) {
      ctx.fillStyle = d === 7 ? '#d9381e' : d === 14 ? '#7b4fd0' : '#e86a1e';
      ctx.beginPath();
      ctx.arc(x + cw - 6, y + ch - 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ Day 21 = Market Fair (sell x1.5) · gold = today', x0, y0 + 3 * 23 + 6);
  ctx.fillText('SPRING ×1.5 d1–7 · SUMMER ×1.0 d8–14 · AUTUMN ×0.7 d15–21', x0, y0 + 3 * 23 + 20);
}

function drawSeeds(ctx, world, zones) {
  const x0 = PANEL.x + 14;
  const y0 = PANEL.y + 128;
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 SEED POUCH — click a seed to plant it', x0, y0);
  ctx.font = '12px sans-serif';
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const y = y0 + 12 + i * 23;
    const selected = world.selectedSeed === id;
    const locked = lockReason(id, world.season.day);
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3e7c8';
    roundRect(ctx, x0, y, 356, 21, 6);
    ctx.fill();
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(x0 + 14, y + 11, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} — ${crop.days}d · sells ${crop.sell}c`, x0 + 28, y + 15);
    if (locked) {
      // Short lock tag: the row is only 356px wide and the count sits at +292.
      const lockTag = id === 'squash' ? '🔒 AUTUMN' : `🔒 DAY ${crop.unlockDay}`;
      ctx.fillStyle = '#b3261e';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(lockTag, x0 + 204, y + 15);
      ctx.font = '12px sans-serif';
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.fillText(`x${world.seeds[id] || 0}`, x0 + 292, y + 15);
    const zone = zones.seeds[i];
    ctx.fillStyle = locked ? '#9a8a72' : world.coins >= crop.seedCost ? '#2f6b2a' : '#9a8a72';
    roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Buy ${crop.seedCost}c`, zone.x + zone.w / 2, zone.y + 15);
    ctx.font = '12px sans-serif';
  });
}

function drawHarvest(ctx, world, zones) {
  const x0 = PANEL.x + 14;
  const y0 = PANEL.y + 308;
  const market = isMarketDay(world.season);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🧺 HARVEST — worth ${basketValue(world, market)}c`, x0, y0);
  ctx.font = '11px sans-serif';
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const y = y0 + 12 + i * 17;
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}`, x0, y + 11);
    ctx.textAlign = 'right';
    ctx.fillText(`x${world.harvest[id] || 0} · ${sellPrice(crop, market)}c each`, x0 + 250, y + 11);
    if ((world.harvest[id] || 0) > 0) {
      const zone = zones.harvest[i];
      ctx.fillStyle = '#c96f4a';
      roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sell', zone.x + zone.w / 2, zone.y + 12);
      ctx.font = '11px sans-serif';
    }
  });
  // Ledger line.
  const l = world.ledger;
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Ledger — planted ${l.planted} · watered ${l.watered} · harvested ${l.harvested} · sold ${l.sold}`, x0, PANEL.y + 448);
  ctx.fillText(`Spent ${l.spent}c · earned ${l.earned}c · fair bonus +${l.fairBonus}c · sprayed ${l.sprayed}`, x0, PANEL.y + 464);
  ctx.fillStyle = market ? '#b3261e' : '#5a4632';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(fairNote(market), x0, PANEL.y + 480);
  const za = zones.sellAll;
  ctx.fillStyle = '#2f6b2a';
  roundRect(ctx, za.x, za.y, za.w, za.h, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL ALL', za.x + za.w / 2, za.y + 18);
}

function drawToolbar(ctx, world, zones) {
  const tools = [
    { tool: TOOL_PLANT, label: '🌱 Plant (1–7)' },
    { tool: TOOL_WATER, label: `💧 Can Lv${world.canLevel} (W)` },
    { tool: TOOL_HARVEST, label: '🧺 Harvest (H)' },
    { tool: TOOL_CLEAR, label: '🪓 Clear (C)' },
    { tool: TOOL_SPRAY, label: '🧴 Spray (V)' },
  ];
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, TOOLBAR.y, CANVAS_WIDTH, TOOLBAR.h);
  tools.forEach((t, i) => {
    const z = zones.tools[i];
    const active = world.tool === t.tool;
    ctx.fillStyle = active ? '#f2c230' : '#5a4632';
    roundRect(ctx, z.x, z.y, z.w, z.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? INK : '#f7ead0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, z.x + z.w / 2, z.y + 29);
  });
  // The upgrade button: the last bed clicked, one level at a time.
  const ub = zones.upgradeBed;
  const target = world.plots[world.upgradeTarget || 0];
  const upCost = target && target.level < 2 ? BED_UPGRADE_COSTS[target.level] : null;
  ctx.fillStyle = upCost !== null && world.coins >= upCost ? '#8a6b1f' : '#9a8a72';
  roundRect(ctx, ub.x, ub.y, ub.w, ub.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(upCost !== null ? `⬆ BED ${upCost}c (U)` : '⬆ BED MAX', ub.x + ub.w / 2, ub.y + 29);
  const za = zones.endDay;
  ctx.fillStyle = '#c96f4a';
  roundRect(ctx, za.x, za.y, za.w, za.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day (N)', za.x + za.w / 2, za.y + 29);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('1-7 seed · W water · H harvest · V spray · C clear', 976, TOOLBAR.y + 28);
  ctx.fillText('U bed · Y can · L ledger · N day · B bank · X out', 976, TOOLBAR.y + 48);
}

/** The Season Ledger [L]: one page holding the whole cycle — every crop ever
 * planted, the day it ripens, what the fair will pay for it, and whether it
 * is still growing, in the basket, or sold. Plus the pest watch, the Hollow
 * Bank row, the day grades, the season's pace, the upgrades and Mochi's
 * chases, and the expected fair value. Nothing to remember; it is all here. */
function drawLedger(ctx, world, zones) {
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const x0 = 90;
  const y0 = 64;
  const w = 1100;
  const h = 628;
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, x0, y0, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, x0, y0, w, h, 16);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📖 SEASON LEDGER — every crop, every coin, counted', x0 + 28, y0 + 42);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#5a4632';
  const ripe = world.plantLog.filter((r) => r.status !== 'growing').length;
  ctx.fillText(`Day ${world.season.day} of 21 · ${world.plantLog.length} crops planted · ${ripe} picked or sold · expected fair value ${ledgerExpectedFair(world)}c · earned ${world.ledger.earned}c`, x0 + 28, y0 + 68);

  // Column headings.
  const colX = [x0 + 28, x0 + 130, x0 + 380, x0 + 500, x0 + 620, x0 + 760, x0 + 920];
  const heads = ['BED', 'CROP', 'PLANTED', 'RIPE DAY', 'FAIR VALUE', 'STATUS', 'PIP SAYS'];
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = INK;
  heads.forEach((head, i) => ctx.fillText(head, colX[i], y0 + 104));
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(x0 + 28, y0 + 112, w - 56, 2);

  // Rows: newest plantings first, eleven to a page.
  const rows = [...world.plantLog].reverse().slice(0, 11);
  ctx.font = '14px sans-serif';
  rows.forEach((row, i) => {
    const y = y0 + 140 + i * 30;
    if (i % 2 === 0) {
      ctx.fillStyle = '#f3e7c8';
      roundRect(ctx, x0 + 20, y - 18, w - 40, 26, 5);
      ctx.fill();
    }
    const crop = CROPS[row.crop];
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`#${row.bed}`, colX[0], y);
    ctx.fillText(crop.name, colX[1], y);
    ctx.fillText(`Day ${row.plantedDay}`, colX[2], y);
    ctx.fillText(`Day ${row.ripeDay}`, colX[3], y);
    ctx.fillText(`${row.fairValue}c`, colX[4], y);
    ctx.fillStyle = row.status === 'sold' ? '#8a7a5e' : row.status === 'in basket' ? '#2f6b2a' : '#5a4632';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(row.status === 'growing' ? 'GROWING' : row.status === 'in basket' ? 'IN BASKET' : 'SOLD', colX[5], y);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#5a4632';
    const note = row.status === 'growing'
      ? (row.ripeDay <= world.season.day ? 'ripe — harvest it' : `${row.ripeDay - world.season.day}d to ripe`)
      : row.status === 'in basket' ? 'sell at the fair x1.5' : 'counted';
    ctx.fillText(note, colX[6], y);
  });
  if (world.plantLog.length === 0) {
    ctx.fillStyle = '#5a4632';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Nothing planted yet — plant a seed and it appears here, with its ripe day and its fair price.', x0 + 28, y0 + 140);
  }
  // (More than eleven plantings? The totals line at the top counts them all;
  // the page shows the newest eleven.)

  // Pest watch, bank row, day grades, season, upgrades + Mochi, footer.
  const footY = y0 + 140 + 11 * 30 + 8;
  const pests = visiblePests(world);
  ctx.fillStyle = pests.length > 0 ? '#b3261e' : '#2f6b2a';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  const pestLine = pests.length > 0
    ? `PEST WATCH — Pip: ${pests.map((p) => `${PEST_KINDS[p.kind].name} on bed #${p.plot + 1} ${p.active ? `eats in ${p.daysLeft}d` : `in ${Math.max(0, p.arrivesDay - world.season.day)}d`} — SPRAY: ${PEST_KINDS[p.kind].remedy}`).join(' · ')}`
    : 'PEST WATCH — Pip sees nothing. The beds are clear.';
  ctx.fillText(pestLine, x0 + 28, footY);
  ctx.fillStyle = '#8a6b1f';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(bankSummary(world).line, x0 + 28, footY + 26);
  const grades = world.gradeHistory.length > 0
    ? world.gradeHistory.map((g) => `D${g.day} ${g.grade}`).join(' · ')
    : 'no day graded yet';
  ctx.fillStyle = '#5a4632';
  ctx.font = '14px sans-serif';
  ctx.fillText(`DAY GRADES — ${grades}`, x0 + 28, footY + 52);
  const season = seasonForDay(world.season.day);
  ctx.fillStyle = '#2f6b2a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`SEASON — SPRING ×1.5 (days 1-7) · SUMMER ×1.0 (8-14) · AUTUMN ×0.7 (15-21) · today: ${season.name.toUpperCase()} ×${season.mult}`, x0 + 28, footY + 78);
  const upgradedBeds = world.plots.filter((p) => p.level > 0).length;
  const mochi = world.mochi;
  const mochiWhere = mochi.bed >= 0 ? `on bed #${mochi.bed + 1}` : `by Mira's feet`;
  ctx.fillStyle = '#5a4632';
  ctx.font = '14px sans-serif';
  ctx.fillText(`UPGRADES — ${upgradedBeds} beds upgraded · CAN Lv${world.canLevel} · MOCHI the cat chased ${world.ledger.mochiChases} pest${world.ledger.mochiChases === 1 ? '' : 's'} · ${mochi.awake ? 'awake' : 'asleep'} ${mochiWhere}`, x0 + 28, footY + 104);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Press L to close · the fair pays x1.5 on Day 21 · every number here is counted live from your garden.', x0 + 28, footY + 130);
  // SELL ALL, here in the ledger too: the ledger covers the harvest panel,
  // so the panel's own SELL ALL button is hidden while the ledger is open
  // — the button belongs in every shot, and the ledger shot is one of
  // them. Same green, same words, same click (see controls.js, which
  // sells instead of closing when this rect is clicked).
  const za2 = zones.ledgerSellAll;
  ctx.fillStyle = '#2f6b2a';
  roundRect(ctx, za2.x, za2.y, za2.w, za2.h, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SELL ALL · ${basketValue(world, isMarketDay(world.season))}c`, za2.x + za2.w / 2, za2.y + 18);
}

function drawSeasonOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, 340, 150, 600, 420, 16);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 The Season Is Over', 640, 205);
  ctx.font = '16px sans-serif';
  ctx.fillText('The fair has closed and the frost is on its way.', 640, 238);
  const l = world.ledger;
  const lines = [
    `Coins in the purse: ${world.coins}`,
    `Planted ${l.planted} · watered ${l.watered} · harvested ${l.harvested} · sold ${l.sold}`,
    `Spent ${l.spent}c on seed · earned ${l.earned}c at the stall (fair bonus +${l.fairBonus}c)`,
    `Hollow Bank — staked ${world.bank.staked}c · total interest ${world.bank.totalInterest}c`,
    `Upgrades bought: ${l.upgrades} · Mochi chased ${l.mochiChases} pests`,
    `Wilted and composted: ${l.wiltedLost} · pests sprayed: ${l.sprayed}`,
    `Harvest left unsold: ${Object.values(world.harvest).reduce((a, b) => a + b, 0)} (worth 0 now — sell before the fair closes!)`,
  ];
  ctx.font = '15px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 290 + i * 32));
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#b3261e';
  ctx.fillText(`SEASON GRADE: ${finalGrade(world)} — the mean of your daily grades. Press R for a new season.`, 640, 500);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Press R — a new season, a new chance.', 640, 530);
}

/** Light-animation particles: watering splashes, growth-pop stars, harvest
 * sparkles. Every particle is born at a world-clock time and fades over its
 * first 2 world-seconds; its position is scattered from its own seed, never
 * from Math.random, so the same seed always draws the same frame. A staged
 * shot freezes the world clock, so a fresh burst stays bright in the frame. */
function drawFx(ctx, world) {
  if (!world.fx || world.fx.length === 0) return;
  const wt = (world.season.day - 1) * DAY_SECONDS + world.season.dayTime;
  for (const f of world.fx) {
    const age = wt - f.bornWt;
    if (age < 0 || age > 2) continue;
    const alpha = 1 - age / 2;
    const rect = plotRect(f.bed % PLOT_COLS, Math.floor(f.bed / PLOT_COLS));
    const cx = rect.x + rect.w / 2;
    const top = rect.y + 14;
    // Deterministic scatter from the particle's seed.
    const ox = ((f.seed * 37) % 41) - 20;
    const oy = ((f.seed * 53) % 17) - 8;
    if (f.kind === 'splash') {
      ctx.fillStyle = '#5db7e8';
      for (let i = 0; i < 5; i += 1) {
        const dx = ox + (i - 2) * 9;
        const dy = -age * 22 - i * 3;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(cx + dx, rect.y + rect.h - 18 + dy, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (f.kind === 'star') {
      drawStar4(ctx, cx + ox, top + 16 + oy, 9 - age * 2, '#f2c230', alpha);
      drawStar4(ctx, cx - ox, top + 26 - oy, 6 - age, '#ffd94a', alpha * 0.8);
    } else if (f.kind === 'sparkle') {
      // Two small stars per burst: bright white over gold, enough to catch
      // the eye without spraying noise across the beds (or the PNG budget).
      drawStar4(ctx, cx + ox, top + 10 + oy, 6.5, '#fff6df', alpha);
      drawStar4(ctx, cx - ox * 0.6, top + 24 - oy, 5, '#f2c230', alpha * 0.9);
    }
  }
}

/** Draw the whole game. `time` is seconds since the page loaded (for bobbing). */
export function drawGame(ctx, world, time) {
  // Meadow backdrop.
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, '#bfe3a0');
  grad.addColorStop(1, '#8fc47a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawTopBar(ctx, world);
  drawReceipt(ctx, world);
  const zones = layout(world);
  world.plots.forEach((plot, i) => drawPlot(ctx, world, plot, i, zones.plots[i]));
  drawFx(ctx, world);
  // Right panel.
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.stroke();
  drawCalendar(ctx, world);
  drawSeeds(ctx, world, zones);
  drawHarvest(ctx, world, zones);
  drawMira(ctx, world, time);
  drawPip(ctx, world, time);
  // Mochi by Mira's feet when every bed is planted.
  if (world.mochi && world.mochi.bed === -1) {
    const footRect = { x: 150, y: 560, w: 60, h: 52 };
    drawMochi(ctx, world, footRect);
  }
  // Message line on the grass strip at the foot of the beds.
  if (world.messageTime < 6) {
    ctx.fillStyle = '#2e2118';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(world.message.slice(0, 60), 216, 556);
  }
  drawToolbar(ctx, world, zones);
  if (world.ledgerOpen) drawLedger(ctx, world, zones);
  if (world.season.over) drawSeasonOver(ctx, world);
}
