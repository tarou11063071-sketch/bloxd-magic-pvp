// ==================================================
// 01_config.js
// Global namespace, tuning constants and data tables.
// Everything else hangs off the single global "BP".
// Stages live in 08_stages.js, items in 09_items.js.
// ==================================================
var BP = {};
BP.VERSION = "step3-0.3.0";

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
  BUILD_BUDGET: 420,     // setBlock calls per tick for queued builds (stops early near the runtime limit)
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
  CAM_DIST: 27,          // tilted board camera: distance from the focus point
  CAM_ELEV: 52,          // ... and its angle above the horizon (degrees)
  CAM_FOV: 60,
  CAM_BLEND_MS: 700,
  UI_DIST: 9,            // 3D menu panels: distance in front of the camera
  MAP_VIEW_MS: 6000,
  HUD_MS: 300,
  PIN_MS: 400,
  WATCHDOG_MS: 70000,
  DEBUG: false
};

// Logical block keys -> candidate Bloxd block names (first valid one wins).
// Every name here is in the official block list (test/bloxd_block_names.txt,
// from the Bloxd code-api docs); test/sim.js fails on any other name.
// 03_mesh_mgr.js still validates at runtime and falls back in order.
BP.BLOCKS = {
  AIR: ["Air"],
  GRASS: ["Grass Block", "Dirt"],
  DIRT: ["Dirt"],
  MDIRT: ["Messy Dirt", "Dirt"],
  STONE: ["Stone"],
  SMOOTH: ["Smooth Stone", "Stone"],
  PATH: ["Smooth Stone", "Stone"],
  GRAVEL: ["Gravel", "Stone"],
  SAND: ["Sand", "Yellow Concrete"],
  SANDSTONE: ["Smooth Sandstone", "Sandstone", "Sand"],
  GLASS: ["Glass"],
  LEAVES: ["Maple Leaves", "Green Wool"],
  LOG: ["Maple Log", "Brown Wool"],
  PLANKS: ["Maple Wood Planks", "Brown Wool"],
  PINE_PLANKS: ["Pine Wood Planks", "Brown Wool"],
  PINE_LOG: ["Pine Log", "Brown Wool"],
  PINE_LEAVES: ["Pine Leaves", "Green Wool"],
  PALM_LOG: ["Palm Log", "Jungle Log", "Brown Wool"],
  PALM_LEAVES: ["Palm Leaves", "Jungle Leaves", "Lime Wool"],
  PALM_PLANKS: ["Palm Wood Planks", "Maple Wood Planks"],
  CHERRY_LOG: ["Cherry Log", "Maple Log"],
  CHERRY_LEAVES: ["Cherry Leaves", "Pink Wool"],
  CHERRY_FALLEN: ["Fallen Cherry Leaves", "Pink Carpet"],
  JUNGLE_LEAVES: ["Jungle Leaves", "Green Wool"],
  WATER: ["Water", "Light Blue Concrete"],
  POND: ["Water", "Light Blue Concrete"],
  SEA: ["Water", "Light Blue Concrete"],
  LAVA: ["Lava", "Orange Concrete"],
  MAGMA: ["Magma", "Orange Concrete"],
  OBSIDIAN: ["Obsidian", "Black Concrete"],
  DARKSTONE: ["Smooth Darkstone", "Darkstone", "Black Concrete"],
  QUARTZ: ["Block of Quartz", "White Concrete"],
  QUARTZC: ["Chiseled Block of Quartz", "Block of Quartz", "White Concrete"],
  BRICKS: ["Bricks", "Red Concrete"],
  SBRICKS: ["Stone Bricks", "Stone"],
  MOSSY: ["Mossy Stone Bricks", "Stone Bricks"],
  SSBRICKS: ["Sandstone Bricks", "Smooth Sandstone"],
  RSBRICKS: ["Red Sandstone Bricks", "Bricks"],
  DREDBRICK: ["Dark Red Brick", "Bricks"],
  GOLD: ["Block of Gold", "Yellow Concrete"],
  GOLDDEC: ["Golden Decoration", "Block of Gold"],
  DIAMOND: ["Block of Diamond", "Light Blue Concrete"],
  IRON: ["Block of Iron", "Light Gray Concrete"],
  EMERALD: ["Block of Emerald", "Lime Concrete"],
  LAPIS: ["Block of Lapis Lazuli", "Blue Concrete"],
  MOONSTONE: ["Block of Moonstone", "Purple Concrete"],
  ICE: ["Ice", "Light Blue Glass"],
  SNOW: ["Snow", "White Concrete"],
  HAY: ["Hay Bale", "Yellow Concrete"],
  CHEST: ["Chest", "Maple Wood Planks"],
  MELON: ["Watermelon", "Lime Concrete"],
  PUMPKIN: ["Pumpkin", "Orange Concrete"],
  JACKO: ["Jack o'Lantern", "Pumpkin"],
  TROPHY: ["Gold Trophy", "Block of Gold"],
  CRYSTAL: ["Crystal", "Light Blue Glass"],
  GMUSH: ["Glowing Mushroom", "Red Tulip"],
  LANTERN: ["Lantern", "Yellow Neon"],
  TORCH: ["Torch", "Yellow Torch"],
  LIGHT: ["Invisible White Light", "Yellow Neon"],
  FENCE: ["Maple Fence", "Brown Wool"],
  DFENCE: ["Spectral Fence", "Pine Fence", "Black Wool"],
  CACTUS: ["Cactus", "Green Wool"],
  TULIP_R: ["Red Tulip", "Daisy"],
  TULIP_P: ["Pink Tulip", "Daisy"],
  TULIP_W: ["White Tulip", "Daisy"],
  TULIP_O: ["Orange Tulip", "Daisy"],
  DAISY: ["Daisy", "White Tulip"],
  SLAB: ["Smooth Stone Slab", "Stone Slab"],
  QSLAB: ["White Concrete Slab", "Smooth Stone Slab"],
  ICEBRICKS: ["Ice Bricks", "Ice"]
};
// Colour families: X (concrete), W_X (wool), GL_X (glass), NE_X (neon, glows),
// PL_X (planks), CP_X (carpet), BN_X (banner), TO_X (torch).
BP.COLOR_NAMES = {
  WHITE: "White", ORANGE: "Orange", MAGENTA: "Magenta", LBLUE: "Light Blue", YELLOW: "Yellow", LIME: "Lime",
  PINK: "Pink", GRAY: "Gray", LGRAY: "Light Gray", CYAN: "Cyan", PURPLE: "Purple", BLUE: "Blue",
  BROWN: "Brown", GREEN: "Green", RED: "Red", BLACK: "Black"
};
(function () {
  for (var k in BP.COLOR_NAMES) {
    var n = BP.COLOR_NAMES[k];
    BP.BLOCKS[k] = [n + " Concrete", n + " Wool"];
    BP.BLOCKS["W_" + k] = [n + " Wool", n + " Concrete"];
    BP.BLOCKS["GL_" + k] = [n + " Glass", "Glass"];
    BP.BLOCKS["NE_" + k] = [n + " Neon", n + " Concrete"];
    BP.BLOCKS["PL_" + k] = [n + " Planks", n + " Wool"];
    BP.BLOCKS["CP_" + k] = [n + " Carpet", n + " Wool"];
    BP.BLOCKS["BN_" + k] = [n + " Banner", n + " Wool"];
    BP.BLOCKS["TO_" + k] = [n + " Torch", "Torch"];
  }
  BP.BLOCKS.DGREEN = ["Green Concrete", "Green Wool"];
})();

// Selectable characters. "person" = NPC skin for a Person mesh body,
// "mobs" = Bloxd mob types (tried in order) when there is no Person mesh.
// If neither can be created, a block statue is used.
// "icon" = item name shown in the B menu.
BP.CHARS = [
  { key: "knight", person: "general",      mobs: ["Draugr Knight"],               block: "LGRAY",  color: "#c8d0d8", icon: "Knight Sword" },
  { key: "wolf",   mobs: ["Wolf"],                                                block: "WHITE",  color: "#f0f0f0", icon: "Wolf Spawn Orb" },
  { key: "bear",   mobs: ["Bear"],                                                block: "BROWN",  color: "#c08850", icon: "Bear Spawn Orb" },
  { key: "golem",  mobs: ["Cave Golem", "Frost Golem"],                           block: "GRAY",   color: "#a0a0a0", icon: "Cave Golem Spawn Orb" },
  { key: "slime",  mobs: ["Slime", "Frost Golem"],                                block: "LIME",   color: "#70e070", icon: "Slime Spawn Orb" },
  { key: "stag",   mobs: ["Stag", "Deer"],                                        block: "ORANGE", color: "#ffa040", icon: "Stag Spawn Orb" },
  { key: "wizard", person: "wizard",       mobs: ["Draugr Skeleton"],             block: "PURPLE", color: "#c080ff", icon: "Teleportation Potion" },
  { key: "ninja",  person: "trader_black", mobs: ["Draugr Zombie"],               block: "BLACK",  color: "#808080", icon: "Iron Sword" },
  { key: "piggy",  mobs: ["Pig"],                                                 block: "PINK",   color: "#ff90c0", icon: "Pig Spawn Orb" },
  { key: "cow",    mobs: ["Cow"],                                                 block: "YELLOW", color: "#ffe070", icon: "Cow Spawn Orb" }
];

// Player slot colours (P1..P4) used in the HUD.
BP.SLOT_COLORS = ["#ff6060", "#60a0ff", "#60e060", "#ffd840"];

// Tile kinds: block = 3x3 colour, center = centre block, color = HUD colour.
// pass = event fires when a piece passes (does not use a move).
BP.TILES = {
  blue:    { block: "BLUE",   center: "LBLUE",   color: "#5a9cff" },
  red:     { block: "RED",    center: "NE_RED",  color: "#ff5a5a" },
  lucky:   { block: "LIME",   center: "WHITE",   color: "#9cff7a" },
  bad:     { block: "BLACK",  center: "NE_RED",  color: "#c05050" },
  item:    { block: "YELLOW", center: "WHITE",   color: "#ffe05a" },
  happen:  { block: "GREEN",  center: "NE_YELLOW", color: "#5ae05a" },
  demon:   { block: "PURPLE", center: "OBSIDIAN", color: "#c06aff" },
  chance:  { block: "PINK",   center: "NE_WHITE", color: "#ff9ad0" },
  vs:      { block: "ORANGE", center: "BLACK",   color: "#ffa040" },
  shop:    { block: "CYAN",   center: "NE_CYAN", color: "#5ae8e8", pass: true },
  boo:     { block: "WHITE",  center: "NE_PURPLE", color: "#e0e0ff", pass: true },
  start:   { block: "BLUE",   center: "GOLD",    color: "#5a9cff" },
  star:    { block: "WHITE",  center: "GOLD",    color: "#ffe680", pass: true },
  station: { block: "LGRAY",  center: "NE_YELLOW", color: "#d0d0d0", pass: true },
  cannon:  { block: "BLACK",  center: "IRON",    color: "#909090", pass: true },
  slot:    { block: "GOLD",   center: "NE_RED",  color: "#ffd700" },
  sea:     { block: "WATER",  center: "WATER",   color: "#80d0ff" }
};

// Kinds placed automatically on every board (share of the free tiles).
BP.KIND_QUOTA = [
  ["blue", 0.36], ["red", 0.13], ["lucky", 0.07], ["bad", 0.07], ["item", 0.09],
  ["happen", 0.11], ["demon", 0.05], ["chance", 0.06], ["vs", 0.06]
];

BP.STAGES = {};      // filled by 08_stages.js
BP.STAGE_ORDER = []; // vote order
