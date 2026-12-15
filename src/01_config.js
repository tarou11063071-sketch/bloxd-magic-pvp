// ==================================================
// 01_config.js
// Global namespace, tuning constants and data tables.
// Everything else hangs off the single global "BP".
// ==================================================
var BP = {};
BP.VERSION = "step1-0.1.0";

BP.CFG = {
  // Board origin [x, y, z]. null = auto (above the first player who joins).
  ORIGIN: null,
  AUTO_HEIGHT: 24,       // how far above the first player the sky garden is built
  SLOTS: 4,              // always a 4 player game (CPU fills empty slots)
  TURN_OPTIONS: [10, 15, 20],
  DEFAULT_TURNS: 10,
  LAST_TURNS_BONUS: 3,   // last N turns: blue / red coins x2
  START_COINS: 10,
  STAR_PRICE: 20,
  BLUE_COINS: 3,
  RED_COINS: 3,
  MAX_ITEMS: 3,
  MESH_LIMIT: 400,       // hard cap for entities created by this world code
  BUILD_BUDGET: 240,     // setBlock calls per tick for queued builds
  BUILD_RETRY_PASSES: 200,
  TILE_SPACING: 4,       // 3x3 tile + 1 gap
  STEP_MS: 440,          // time for one hop between tiles
  HOP_SUBSTEPS: 4,
  DICE_FRAME_MS: 150,
  DICE_Y: 5,             // dice cube bottom, relative to board surface
  HUMAN_DICE_TIMEOUT: 25000,
  MENU_TIMEOUT: 20000,
  CPU_THINK_MS: [700, 1400],
  CPU_HIT_MS: [1100, 1900],
  CAM_MIN_H: 16,
  CAM_MAX_H: 34,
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
  GLASS: ["Glass"],
  LEAVES: ["Maple Leaves", "Pine Leaves", "Green Wool", "Dirt"],
  LOG: ["Maple Log", "Pine Log", "Brown Wool", "Dirt"],
  POND: ["Ice", "Light Blue Wool", "Glass"],
  WHITE: ["White Wool", "White Concrete", "Snow"],
  BLACK: ["Black Wool", "Black Concrete", "Stone"],
  RED: ["Red Wool", "Red Concrete"],
  BLUE: ["Blue Wool", "Blue Concrete"],
  GREEN: ["Lime Wool", "Green Wool", "Lime Concrete"],
  YELLOW: ["Yellow Wool", "Yellow Concrete"],
  PURPLE: ["Purple Wool", "Purple Concrete", "Magenta Wool"],
  ORANGE: ["Orange Wool", "Orange Concrete"],
  CYAN: ["Cyan Wool", "Light Blue Wool", "Blue Wool"],
  PINK: ["Pink Wool", "Magenta Wool", "Red Wool"],
  GRAY: ["Gray Wool", "Light Gray Wool", "Stone"],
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
BP.TILES = {
  blue:   { block: "BLUE",   center: "BLUE",   color: "#5a9cff" },
  red:    { block: "RED",    center: "RED",    color: "#ff5a5a" },
  happen: { block: "GREEN",  center: "GREEN",  color: "#5ae05a" },
  item:   { block: "YELLOW", center: "YELLOW", color: "#ffe05a" },
  demon:  { block: "PURPLE", center: "BLACK",  color: "#c06aff" },
  shop:   { block: "CYAN",   center: "ORANGE", color: "#5ae8e8" },
  start:  { block: "BLUE",   center: "WHITE",  color: "#5a9cff" },
  star:   { block: "WHITE",  center: "GOLD",   color: "#ffe680" }
};

// Items. Step 1 ships 4; the table is ready for 16.
// timing "pre" = used before hitting the dice.
BP.ITEMS = [
  { key: "double", price: 5,  abbr: "2D", weight: 4, timing: "pre" },
  { key: "triple", price: 10, abbr: "3D", weight: 2, timing: "pre" },
  { key: "boots",  price: 3,  abbr: "+3", weight: 4, timing: "pre" },
  { key: "magnet", price: 6,  abbr: "MG", weight: 3, timing: "pre" }
];

// Stages. Step 1 ships the test garden; 6 stages will be added here.
// tiles: [gx, gz, kind]. next[] is built from "loop" + "links".
BP.STAGES = {
  garden: {
    key: "garden",
    tiles: [
      // main loop (clockwise) 0..27
      [0, 0, "start"], [1, 0, "blue"], [2, 0, "item"], [3, 0, "blue"], [4, 0, "blue"],
      [5, 0, "red"], [6, 0, "blue"], [7, 0, "happen"], [8, 0, "blue"],
      [8, 1, "blue"], [8, 2, "shop"], [8, 3, "red"], [8, 4, "blue"], [8, 5, "item"], [8, 6, "blue"],
      [7, 6, "happen"], [6, 6, "blue"], [5, 6, "demon"], [4, 6, "blue"], [3, 6, "blue"],
      [2, 6, "red"], [1, 6, "item"], [0, 6, "blue"],
      [0, 5, "happen"], [0, 4, "blue"], [0, 3, "shop"], [0, 2, "red"], [0, 1, "blue"],
      // shortcut 28..32 (branch at tile 4, rejoins at tile 18)
      [4, 1, "red"], [4, 2, "happen"], [4, 3, "blue"], [4, 4, "demon"], [4, 5, "blue"]
    ],
    loop: 28,                       // tiles 0..loop-1 form a cycle
    links: [[4, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 18]],
    starCandidates: [8, 14, 22, 30, 12, 24],
    size: [9, 7],                   // grid size in tiles
    podium: [26, 13],               // local x/z of the winner podium
    trees: [[9, 6], [27, 20]],
    ponds: [[6, 17, 12, 21], [23, 5, 29, 9]]
  }
};
BP.STAGE_ORDER = ["garden"];
