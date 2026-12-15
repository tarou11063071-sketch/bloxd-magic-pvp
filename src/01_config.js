// ==================================================
// 01_config.js
// Global namespace, tuning constants and data tables.
// Everything else hangs off the single global "BP".
// Stages live in 08_stages.js, items in 09_items.js.
// ==================================================
var BP = {};
BP.VERSION = "step2-0.2.0";

BP.CFG = {
  // Board origin [x, y, z]. null = auto (above the first player who joins).
  ORIGIN: null,
  AUTO_HEIGHT: 24,       // how far above the first player the sky boards are built
  SLOTS: 4,              // always a 4 player game (CPU fills empty slots)
  TURN_OPTIONS: [10, 15, 20],
  DEFAULT_TURNS: 10,
  LAST_TURNS_BONUS: 3,   // last N turns: blue / red coins x2
  START_COINS: 10,
  STAR_PRICE: 20,
  BOO_STAR_PRICE: 50,
  BLUE_COINS: 3,
  RED_COINS: 3,
  MAX_ITEMS: 3,
  SHOP_STOCK: 5,         // items offered per shop visit
  MESH_LIMIT: 400,       // hard cap for entities created by this world code
  BUILD_BUDGET: 260,     // setBlock calls per tick for queued builds
  BUILD_RETRY_PASSES: 200,
  AREA: 60,              // every board fits in AREA x AREA blocks
  AREA_MIN: -3,          // local x/z of the first block of the area
  TILE_SPACING: 5,       // 3x3 tile + 2 block path
  STEP_MS: 440,          // time for one hop between tiles
  HOP_SUBSTEPS: 4,
  DICE_FRAME_MS: 150,
  DICE_Y: 5,             // dice cube bottom, relative to the tile
  HUMAN_DICE_TIMEOUT: 25000,
  MENU_TIMEOUT: 20000,
  VOTE_MS: 12000,
  ROULETTE_MS: 1800,
  CPU_THINK_MS: [700, 1400],
  CPU_HIT_MS: [1100, 1900],
  CAM_MIN_H: 26,
  CAM_MAX_H: 44,
  HUD_MS: 300,
  PIN_MS: 400,
  WATCHDOG_MS: 70000,
  DEBUG: false
};

// Logical block keys -> candidate Bloxd block names (first valid one wins).
// 03_mesh_mgr.js validates the names at runtime and falls back in order,
// so a renamed block never throws an error at the players.
BP.BLOCKS = {
  AIR: ["Air"],
  GRASS: ["Grass Block", "Grass", "Dirt"],
  DIRT: ["Dirt"],
  STONE: ["Stone"],
  SMOOTH: ["Smooth Stone", "Stone"],
  PATH: ["Gravel", "Sand", "Stone"],
  SAND: ["Sand", "Yellow Wool"],
  GLASS: ["Glass"],
  LEAVES: ["Maple Leaves", "Pine Leaves", "Green Wool", "Dirt"],
  LOG: ["Maple Log", "Pine Log", "Brown Wool", "Dirt"],
  PLANKS: ["Maple Planks", "Pine Planks", "Brown Wool", "Dirt"],
  POND: ["Light Blue Wool", "Ice", "Glass"],
  SEA: ["Light Blue Wool", "Cyan Wool", "Ice"],
  LAVA: ["Orange Wool", "Red Wool"],
  WHITE: ["White Wool", "White Concrete", "Snow"],
  BLACK: ["Black Wool", "Black Concrete", "Stone"],
  RED: ["Red Wool", "Red Concrete"],
  BLUE: ["Blue Wool", "Blue Concrete"],
  GREEN: ["Lime Wool", "Green Wool", "Lime Concrete"],
  DGREEN: ["Green Wool", "Lime Wool"],
  YELLOW: ["Yellow Wool", "Yellow Concrete"],
  PURPLE: ["Purple Wool", "Purple Concrete", "Magenta Wool"],
  MAGENTA: ["Magenta Wool", "Purple Wool"],
  ORANGE: ["Orange Wool", "Orange Concrete"],
  CYAN: ["Cyan Wool", "Light Blue Wool", "Blue Wool"],
  LBLUE: ["Light Blue Wool", "Cyan Wool"],
  PINK: ["Pink Wool", "Magenta Wool", "Red Wool"],
  GRAY: ["Gray Wool", "Light Gray Wool", "Stone"],
  LGRAY: ["Light Gray Wool", "Gray Wool", "Stone"],
  BROWN: ["Brown Wool", "Dirt"],
  GOLD: ["Gold Block", "Yellow Wool"]
};

// Selectable characters. "mobs" = Bloxd mob types used as the 3D body
// (tried in order). If no mob can be spawned, a block statue is used.
BP.CHARS = [
  { key: "knight", mobs: ["Draugr Knight", "Draugr Zombie"], block: "GRAY",   color: "#c8d0d8" },
  { key: "wolf",   mobs: ["Wolf"],                           block: "WHITE",  color: "#f0f0f0" },
  { key: "bear",   mobs: ["Bear"],                           block: "BROWN",  color: "#c08850" },
  { key: "golem",  mobs: ["Cave Golem", "Frost Golem"],      block: "STONE",  color: "#a0a0a0" },
  { key: "slime",  mobs: ["Frost Golem", "Sheep"],           block: "GREEN",  color: "#70e070" },
  { key: "stag",   mobs: ["Stag", "Deer"],                   block: "ORANGE", color: "#ffa040" },
  { key: "wizard", mobs: ["Draugr Skeleton"],                block: "PURPLE", color: "#c080ff" },
  { key: "ninja",  mobs: ["Draugr Zombie"],                  block: "BLACK",  color: "#808080" },
  { key: "piggy",  mobs: ["Pig"],                            block: "PINK",   color: "#ff90c0" },
  { key: "cow",    mobs: ["Cow"],                            block: "YELLOW", color: "#ffe070" }
];

// Player slot colours (P1..P4) used in the HUD.
BP.SLOT_COLORS = ["#ff6060", "#60a0ff", "#60e060", "#ffd840"];

// Tile kinds: block = 3x3 colour, center = centre block, color = HUD colour.
// pass = event fires when a piece passes (does not use a move).
BP.TILES = {
  blue:    { block: "BLUE",   center: "BLUE",    color: "#5a9cff" },
  red:     { block: "RED",    center: "RED",     color: "#ff5a5a" },
  lucky:   { block: "GREEN",  center: "WHITE",   color: "#9cff7a" },
  bad:     { block: "BLACK",  center: "RED",     color: "#c05050" },
  item:    { block: "YELLOW", center: "YELLOW",  color: "#ffe05a" },
  happen:  { block: "DGREEN", center: "YELLOW",  color: "#5ae05a" },
  demon:   { block: "PURPLE", center: "BLACK",   color: "#c06aff" },
  chance:  { block: "PINK",   center: "WHITE",   color: "#ff9ad0" },
  vs:      { block: "ORANGE", center: "BLACK",   color: "#ffa040" },
  shop:    { block: "CYAN",   center: "WHITE",   color: "#5ae8e8", pass: true },
  boo:     { block: "WHITE",  center: "GRAY",    color: "#e0e0ff", pass: true },
  start:   { block: "BLUE",   center: "WHITE",   color: "#5a9cff" },
  star:    { block: "WHITE",  center: "GOLD",    color: "#ffe680", pass: true },
  station: { block: "LGRAY",  center: "YELLOW",  color: "#d0d0d0", pass: true },
  cannon:  { block: "BLACK",  center: "LGRAY",   color: "#909090", pass: true },
  slot:    { block: "GOLD",   center: "RED",     color: "#ffd700" },
  sea:     { block: "SEA",    center: "SEA",     color: "#80d0ff" }
};

// Kinds placed automatically on every board (share of the free tiles).
BP.KIND_QUOTA = [
  ["blue", 0.36], ["red", 0.13], ["lucky", 0.07], ["bad", 0.07], ["item", 0.09],
  ["happen", 0.11], ["demon", 0.05], ["chance", 0.06], ["vs", 0.06]
];

BP.STAGES = {};      // filled by 08_stages.js
BP.STAGE_ORDER = []; // vote order
