// Mira's Hollow V4 — settings.js: every number the garden runs on.
// One season is 21 days; each day is 75 real seconds. The market fair closes
// at the end of day 21, so everything unsold by then is worth nothing. V4
// splits the season into three real seasons — Spring days 1-7 grow at x1.5,
// Summer days 8-14 at x1.0, Autumn days 15-21 at x0.7 — and adds bed upgrades
// (level 0-2, +25% growth a level) and a watering can that upgrades from
// Lv1 (+45 moisture) to Lv2 (+70) to Lv3 (a whole 3-bed row at once).

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const SEASON_DAYS = 21;
export const DAY_SECONDS = 75;
export const MARKET_DAY = 21;
export const MARKET_BONUS = 1.5;

export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

// The beds are the hero; the panels frame them. A thin strip between the top
// bar and the beds carries the end-of-day receipt when one is fresh. V4 moves
// the beds right (x 208) and shrinks them a little, so Mira gets her own
// full-height column on the left — a chibi farmer needs room to be cute —
// and the strip under the beds (y 512-632) holds Pip and the message line.
// The six columns end at x 860, twelve clear pixels before the right panel.
export const GARDEN = { x: 208, y: 112, plotW: 102, plotH: 94, gapX: 8, gapY: 8 };
export const PANEL = { x: 872, y: 112, w: 384, h: 504 };
export const TOPBAR = { h: 80 };
export const RECEIPT = { y: 82, h: 26 };
export const TOOLBAR = { y: 632, h: 72 };

// Mira's stage: her own column on the left of the beds.
export const MIRA = { x: 104, base: 612 };

export const START_COINS = 150;
export const START_SEEDS = { pea: 6, carrot: 4, sunpetal: 2, pepper: 0, melon: 0, berry: 0, squash: 0 };

// Moisture model: a bed dries a little every day; watering refills it.
export const WATER_ADD = 45;
export const WATER_ADD_LV2 = 70;
export const WATER_MAX = 100;
export const GROWTH_MOISTURE_MIN = 30;
export const WILT_MOISTURE = 15;
export const WILT_DAYS = 2;

// Bed upgrades: level 0 -> 1 costs 40c (+25% growth), 1 -> 2 costs 80c
// (+50% growth in all). The stars on a bed are its level.
export const BED_UPGRADE_COSTS = [40, 80];
export const BED_LEVEL_GROWTH = [1, 1.25, 1.5];

// Watering-can upgrades: Lv1 -> Lv2 costs 60c (+70 moisture a pour),
// Lv2 -> Lv3 costs 120c (waters a whole 3-bed row at +70 each). Lv3 pours
// at the Lv2 rate — the upgrade buys the row, not a stronger pour.
export const CAN_UPGRADE_COSTS = [60, 120];
export const CAN_LEVELS = [1, 2, 3];

// Tools Mira can hold. The watering can is always in her hand; the spray
// bottle answers the pests Pip spots.
export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_CLEAR = 'clear';
export const TOOL_SPRAY = 'spray';

export const SPRAY_COST = 5;

export const WEATHER = {
  sunny: { label: 'Sunny', dry: 34, growth: 1.0, color: '#f2b705' },
  cloudy: { label: 'Cloudy', dry: 20, growth: 0.85, color: '#8fa3b8' },
  rain: { label: 'Rain', dry: -60, growth: 0.7, color: '#4a90d9' },
  wind: { label: 'Windy', dry: 28, growth: 0.9, color: '#7fb069' },
};
export const WEATHER_ORDER = ['sunny', 'cloudy', 'rain', 'wind'];
