#!/usr/bin/env node
// Local simulator: runs dist_world_code.js against a mock Bloxd `api`.
// 1) static checks: every block name is a real Bloxd block (official list in
//    test/bloxd_block_names.txt), icons are real items, layout rules, and a
//    camera check (no tile hidden behind scenery from the tilted camera)
// 2) plays a complete game on every board through the B key menu
//    (vote -> build -> play -> results -> lobby) and checks the cleanup
// Usage: node test/sim.js [turns]
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const CODE = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const TURNS = parseInt(process.argv[2] || "10", 10);
const readList = (f) => new Set(fs.readFileSync(path.join(__dirname, f), "utf8").split("\n").map((s) => s.trim()).filter(Boolean));

// Real names only: anything else throws like an unknown block in Bloxd.
const KNOWN_BLOCKS = readList("bloxd_block_names.txt");
KNOWN_BLOCKS.add("Air");
const KNOWN_ITEMS = readList("bloxd_item_names.txt");
const KNOWN_MOBS = new Set(["Wolf", "Bear", "Cave Golem", "Frost Golem", "Stag", "Deer", "Draugr Knight", "Draugr Zombie", "Draugr Skeleton", "Pig", "Cow", "Sheep", "Slime"]);
const MESH_TYPES = new Set(["Box", "BloxdBlock", "Person"]);
// sound names used by the minigames (all from the official SOUNDS_AND_MUSIC list)
const KNOWN_SOUNDS = new Set(["uiClick", "levelup", "hit1", "hit2", "hit3", "indicatorTick", "coinsDrop", "successfulBowHit", "whistle",
  "game_start_countdown_01", "game_start_countdown_02", "game_start_countdown_03", "game_start_countdown_final"]);
const NPC_SKINS = new Set(["chef", "farmer", "general", "wizard", "trader", "trader_black", "piggy_banker", "portal_mage"]);

function makeWorld(opts) {
  const blocks = new Map(), ents = new Map(), players = new Map(), shop = new Map();
  const log = { setBlock: 0, badBlock: 0, spawned: 0, deleted: 0, meshes: 0, apiErrors: [] };
  let nextEnt = 1000;
  const fail = (m) => { log.apiErrors.push(m); throw new Error(m); };
  const entExists = (id) => players.has(id) || ents.has(id);
  const api = {
    getPlayerIds: () => Array.from(players.keys()),
    getEntityName: (id) => (players.get(id) || {}).name || "mob",
    getPosition: (id) => {
      if (players.has(id)) return players.get(id).pos.slice();
      if (ents.has(id)) return ents.get(id).pos.slice();
      throw new Error("no entity " + id);
    },
    setPosition: (id, x, y, z) => {
      if (Array.isArray(x)) { z = x[2]; y = x[1]; x = x[0]; }
      if ([x, y, z].some((v) => typeof v !== "number" || !isFinite(v))) fail("bad position");
      const e = players.get(id) || ents.get(id);
      if (!e) throw new Error("no entity " + id);
      e.pos = [x, y, z];
    },
    blockNameToBlockId: (name, allowInvalid) => (KNOWN_BLOCKS.has(name) ? 1 : (allowInvalid ? null : fail("unknown block name " + name))),
    setBlock: (x, y, z, name) => {
      if (!KNOWN_BLOCKS.has(name)) { log.badBlock++; log.badNames = (log.badNames || {}); log.badNames[name] = 1; throw new Error("unknown block " + name); }
      if (![x, y, z].every(Number.isInteger)) fail("non-integer block coords " + [x, y, z]);
      log.setBlock++;
      if (name === "Air") blocks.delete(x + "," + y + "," + z); else blocks.set(x + "," + y + "," + z, name);
    },
    getBlock: (x, y, z) => blocks.get(x + "," + y + "," + z) || "Air",
    isNearInterrupt: () => false,
    attemptSpawnMob: (type, x, y, z) => {
      if (!KNOWN_MOBS.has(type)) throw new Error("unknown mob " + type);
      if (opts.noMobs) return null;
      const id = "mob" + nextEnt++;
      ents.set(id, { type, pos: [x, y, z], mob: true });
      log.spawned++;
      return id;
    },
    attemptCreateMeshEntity: (type, o, name) => {
      if (!MESH_TYPES.has(type)) fail("unknown mesh type " + type);
      if (!o || typeof o !== "object") fail("mesh opts missing");
      if (type === "BloxdBlock" && !KNOWN_BLOCKS.has(o.blockName)) fail("mesh block " + o.blockName);
      if (type === "Person" && o.textures && !NPC_SKINS.has(o.textures.head)) fail("npc skin " + o.textures.head);
      if (opts.noMeshEnts) return null;
      if (ents.size >= 400) return null;
      const id = "ent" + nextEnt++;
      ents.set(id, { type, pos: [0, 0, 0], mesh: true });
      log.meshes++;
      return id;
    },
    updateMeshEntity: (id, type, o) => { if (!ents.has(id)) fail("update: no entity " + id); if (!MESH_TYPES.has(type) || !o) fail("bad update"); },
    deleteEntity: (id) => { if (!ents.delete(id)) throw new Error("no entity " + id); log.deleted++; },
    setOtherEntitySetting: (pid, eid, name, value) => {
      if (!players.has(pid)) fail("setting: no player " + pid);
      if (!entExists(eid)) fail("setting: no entity " + eid);
      if (typeof name !== "string" || value === undefined) fail("setting: bad args");
    },
    setTargetedPlayerSettingForEveryone: (eid, name, value) => {
      if (!entExists(eid)) fail("setting: no entity " + eid);
      if (typeof name !== "string" || value === undefined) fail("setting: bad args");
    },
    setMobSetting: () => { },
    sendMessage: (id, msg) => { if (typeof msg !== "string") fail("bad msg"); if (opts.verbose) console.log("  [chat " + id + "] " + msg); },
    sendFlyingMiddleMessage: (id, msg) => { if (typeof msg !== "string") fail("bad msg"); },
    setClientOption: (id, name, value) => {
      if (!players.has(id)) throw new Error("no player");
      if (name === "gameCamera") {
        if (opts.noGameCam) throw new Error("unknown option gameCamera");
        if (!value || ["default", "fixed"].indexOf(value.mode) < 0) fail("bad gameCamera");
        if (value.mode === "fixed" && (![value.position, value.lookAt].every((v) => Array.isArray(v) && v.length === 3 && v.every(isFinite)))) fail("bad gameCamera vectors");
        players.get(id).cam = value;
      }
      if (name === "customButtons") {
        if (!Array.isArray(value) || value.some((b) => !b.id || b.keycode !== "KeyB")) fail("bad customButtons");
        players.get(id).buttons = value;
      }
    },
    setCameraDirection: (id, dir) => { if (!Array.isArray(dir) || dir.some((v) => !isFinite(v))) fail("bad dir"); },
    configureShopCategoryForPlayer: (pid, cat, o) => { if (!players.has(pid) || !o) fail("bad shop category"); },
    createShopItemForPlayer: (pid, cat, key, item) => {
      if (!players.has(pid)) fail("shop: no player");
      if (!item || typeof item.image !== "string") fail("shop item image missing " + key);
      if (!KNOWN_ITEMS.has(item.image) && !KNOWN_BLOCKS.has(item.image)) fail("shop image is not a real item: " + item.image);
      shop.set(pid + "|" + cat + "|" + key, item);
    },
    openShop: (pid, toggle, cat) => { if (!players.has(pid)) fail("openShop: no player"); players.get(pid).shopOpen = cat; },
    // minigame APIs
    getPlayerFacingInfo: (pid) => {
      const p = players.get(pid);
      if (!p) throw new Error("no player " + pid);
      const a = Math.random() * Math.PI * 2, e = -0.2 - Math.random() * 0.9, c = Math.cos(e);
      return { camPos: [p.pos[0], p.pos[1] + 1.6, p.pos[2]], dir: [Math.cos(a) * c, Math.sin(e), Math.sin(a) * c], angleDir: {}, moveHeading: 0 };
    },
    applyImpulse: (id, x, y, z) => { if (!entExists(id)) fail("impulse: no entity " + id); if (![x, y, z].every(isFinite)) fail("bad impulse"); },
    setVelocity: (id, x, y, z) => { if (!entExists(id)) fail("velocity: no entity " + id); },
    giveItem: (pid, name, n) => {
      if (!players.has(pid)) fail("giveItem: no player");
      if (!KNOWN_ITEMS.has(name) && !KNOWN_BLOCKS.has(name)) fail("giveItem: unknown item " + name);
      const inv = players.get(pid).inv || (players.get(pid).inv = {});
      inv[name] = (inv[name] || 0) + (n || 1);
      return n;
    },
    clearInventory: (pid) => { if (!players.has(pid)) fail("clearInventory: no player"); players.get(pid).inv = {}; },
    playSound: (pid, name, vol, rate) => {
      if (!players.has(pid)) fail("playSound: no player");
      if (!KNOWN_SOUNDS.has(name)) fail("unknown sound " + name);
      if (!(vol >= 0 && vol <= 1) || !(rate >= 0.5 && rate <= 4)) fail("bad sound volume/rate " + vol + " " + rate);
    }
  };
  return { api, blocks, ents, players, shop, log };
}

function boot(opts) {
  const W = makeWorld(opts || {});
  const test = {};
  const ctx = { api: W.api, console: { log: (m) => { if (String(m).indexOf("ERROR") >= 0 || (opts && opts.verbose)) console.log(m); } }, __BP_TEST__: test, Math, JSON, Date };
  vm.createContext(ctx);
  vm.runInContext(CODE, ctx, { filename: "dist_world_code.js" });
  return { W, ctx, BP: test.BP };
}

// ---------------------------------------------------------------- static data
function checkData() {
  const { BP } = boot({});
  const problems = [];
  for (const key in BP.BLOCKS) BP.BLOCKS[key].forEach((n) => { if (!KNOWN_BLOCKS.has(n)) problems.push("block " + key + " -> unknown name " + n); });
  BP.CHARS.forEach((c) => { if (!KNOWN_ITEMS.has(c.icon)) problems.push("char icon " + c.icon); if (c.person && !NPC_SKINS.has(c.person)) problems.push("npc skin " + c.person); });
  BP.STAGE_ORDER.forEach((k) => { if (!KNOWN_ITEMS.has(BP.STAGES[k].icon)) problems.push("stage icon " + BP.STAGES[k].icon); });
  for (const k in BP.TILES) ["block", "center"].forEach((f) => { if (!BP.BLOCKS[BP.TILES[k][f]]) problems.push("tile " + k + " uses unknown key " + BP.TILES[k][f]); });
  return problems;
}

// ---------------------------------------------------------------- camera check
// Casts rays from the turn camera (and the map overview) to the 9 top
// faces of every tile; scenery blocks in the way count as hiding it.
const SEE_THROUGH = /^(AIR|GL_|GLASS|LIGHT|WATER|SEA|POND|LAVA|FENCE|DFENCE|LANTERN|TORCH|TO_|TULIP|DAISY|CP_|CHERRY_FALLEN|SLAB|QSLAB)/;
function cameraCheck(BP) {
  const B = BP.Board, O = B.O, D = new BP.Deco(), solid = new Set();
  B.stage.decor(D);
  const top = {};
  B.tiles.forEach((t, i) => { const c = B.corner(i); for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) top[(c[0] - O[0] + x) + "," + (c[1] - O[2] + z)] = t.h; });
  B.links.forEach((l) => B.pathCells(l).forEach((p) => { const id = (p[0] - O[0]) + "," + (p[2] - O[2]); if (top[id] === undefined || p[1] - O[1] > top[id]) top[id] = p[1] - O[1]; }));
  D.cells.forEach((c) => {
    if (top[c[0] + "," + c[2]] !== undefined) return; // dropped above the route, under it never in front of a tile top
    if (!SEE_THROUGH.test(c[3])) solid.add(c[0] + "," + c[1] + "," + c[2]);
  });
  const hiddenFrom = (P, tx, ty, tz) => {
    const dx = tx - P[0], dy = ty - P[1], dz = tz - P[2], n = Math.ceil(Math.sqrt(dx * dx + dy * dy + dz * dz) * 4);
    for (let s = 1; s < n - 2; s++) {
      const f = s / n, x = Math.floor(P[0] + dx * f), y = Math.floor(P[1] + dy * f), z = Math.floor(P[2] + dz * f);
      if (solid.has(x + "," + y + "," + z)) return true;
    }
    return false;
  };
  const e = BP.CFG.CAM_ELEV * Math.PI / 180, dist = 27, worst = [];
  let hiddenTurn = 0, hiddenMap = 0;
  const ce = 62 * Math.PI / 180, c0 = BP.CFG.AREA_MIN + BP.CFG.AREA / 2;
  const MD = BP.CFG.AREA * 1.1, PM = [c0, 2 + 1 + MD * Math.sin(ce), c0 + 4 - MD * Math.cos(ce)];
  B.tiles.forEach((t, i) => {
    const c = B.corner(i), cx = c[0] - O[0] + 1.5, cz = c[1] - O[2] + 1.5;
    const P = [cx, t.h + 1 + dist * Math.sin(e), cz - dist * Math.cos(e)];
    let a = 0, b = 0;
    for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) {
      const tx = c[0] - O[0] + x + 0.5, tz = c[1] - O[2] + z + 0.5, ty = t.h + 1.01;
      if (hiddenFrom(P, tx, ty, tz)) a++;
      if (hiddenFrom(PM, tx, ty, tz)) b++;
    }
    if (a >= 4) { hiddenTurn++; worst.push(t.gx + "," + t.gz + " turn " + a + "/9"); }
    if (b >= 5) { hiddenMap++; worst.push(t.gx + "," + t.gz + " map " + b + "/9"); }
  });
  return { hiddenTurn, hiddenMap, worst };
}

// ---------------------------------------------------------------- layouts
function checkLayouts() {
  const { BP } = boot({});
  BP.Board.setOrigin([0, 50, 0]);
  const problems = [], rows = [];
  for (const key of BP.STAGE_ORDER) {
    BP.Board.generate(key);
    const B = BP.Board, T = B.tiles, err = (m) => problems.push(key + ": " + m);
    if (T.length < 50 || T.length > 100) err("tile count " + T.length);
    B.links.forEach((l) => {
      const a = T[l.a], b = T[l.b];
      if (Math.abs(a.gx - b.gx) + Math.abs(a.gz - b.gz) !== 1) err("link not adjacent " + l.a + "->" + l.b);
      if (Math.abs(a.h - b.h) > 3) err("height step > 3 at " + l.a + "->" + l.b);
    });
    const free = T.filter((t, i) => B.outs[i].filter((l) => !l.lock).length >= 2).length;
    const locked = B.links.filter((l) => l.lock).length;
    if (free < 4 || free > 12) err("free branches " + free);
    // every tile can reach every other one without the key or the tide
    T.forEach((t, i) => {
      if (!B.outs[i].some((l) => !l.lock && !l.tide)) err("dead end at " + t.gx + "," + t.gz);
      const sn = new Set([i]), qq = [i];
      while (qq.length) { const u = qq.shift(); B.outs[u].forEach((l) => { if (!l.lock && !l.tide && !sn.has(l.b)) { sn.add(l.b); qq.push(l.b); } }); }
      if (!sn.has(B.startTile) && !t.tags.sea) err("no way back to start from " + t.gx + "," + t.gz);
    });
    if (locked !== 1) err("locked shortcuts " + locked);
    const stars = T.filter((t) => t.tags.starc).length;
    if (stars < 5 || stars > 9) err("star candidates " + stars);
    const kinds = {};
    T.forEach((t) => { kinds[t.kind] = (kinds[t.kind] || 0) + 1; });
    if (kinds.shop !== 2) err("shops " + kinds.shop);
    if (kinds.boo !== 1) err("ghost points " + kinds.boo);
    ["blue", "red", "lucky", "bad", "item", "happen", "demon", "chance", "vs", "start"].forEach((k) => { if (!kinds[k]) err("missing kind " + k); });
    const hs = T.map((t) => t.h), maxH = Math.max.apply(null, hs);
    if (Math.min.apply(null, hs) < 0 || maxH > 10) err("height out of range");
    if (maxH < 2) err("no raised area");
    const seen = new Set([B.startTile]), q = [B.startTile];
    while (q.length) { const u = q.shift(); B.outs[u].forEach((l) => { if (!seen.has(l.b)) { seen.add(l.b); q.push(l.b); } }); }
    if (seen.size !== T.length) err("unreachable tiles " + (T.length - seen.size));
    T.forEach((t, i) => { if (t.tags.starc && B.dist(B.startTile, i) >= 99) err("star spot " + i + " unreachable without a key"); });
    const cells = B.cells(), A0 = BP.CFG.AREA_MIN, A1 = A0 + BP.CFG.AREA - 1;
    let outside = 0, unknown = 0, landmark = 0;
    cells.forEach((c) => {
      if (c[0] < A0 || c[0] > A1 || c[2] < A0 || c[2] > A1) outside++;
      if (!BP.BLOCKS[c[3]]) unknown++;
      landmark = Math.max(landmark, c[1] - 50);
    });
    if (outside) err(outside + " cells outside the area");
    if (unknown) err(unknown + " cells with unknown block keys");
    if (landmark < 12) err("no landmark taller than 12 (max y " + landmark + ")");
    const cam = cameraCheck(BP);
    if (cam.hiddenTurn || cam.hiddenMap) err("tiles hidden by scenery: " + cam.worst.join(" | "));
    rows.push({ stage: key, tiles: T.length, freeBranches: free, locked, starSpots: stars, maxHeight: maxH, cells: cells.length, tallest: landmark, kinds: JSON.stringify(kinds) });
  }
  return { problems: Array.from(new Set(problems)), rows };
}

// ---------------------------------------------------------------- full games
const coverage = { items: {}, kinds: {} };
function runGame(label, stageNo, humans, opts) {
  opts = opts || {};
  const { W, ctx, BP } = boot(opts);
  const hids = [];
  for (let i = 0; i < humans; i++) {
    const id = "p" + i;
    hids.push(id);
    W.players.set(id, { name: "Tester" + i, pos: [100.5, 40, -50.5] });
    ctx.onPlayerJoin(id, false);
  }
  let t = 0;
  const step = (n) => { for (let i = 0; i < n; i++) { ctx.tick(50); t += 50; } };
  const buy = (pid, cat, key) => ctx.onPlayerBoughtShopItem(pid, cat, key, W.shop.get(pid + "|" + cat + "|" + key), undefined);
  step(100);
  if (!BP.Lobby.built) throw new Error("lobby not built");
  const p0 = W.players.get(hids[0]);
  if (!p0.buttons || p0.buttons[0].id !== "bp_menu") throw new Error("B key button not installed");
  // everything through the B key menu
  ctx.onPlayerPressedButton(hids[0], "bp_menu");
  if (!p0.shopOpen) throw new Error("B menu did not open");
  if (!W.shop.has(hids[0] + "|bp_char|c_ninja")) throw new Error("B menu has no character entries");
  buy(hids[0], "bp_char", "c_ninja");
  if (BP.Lobby.picks[hids[0]] !== "ninja") throw new Error("B menu pick failed");
  if (humans > 1) { ctx.onPlayerPressedButton(hids[1], "bp_menu"); buy(hids[1], "bp_char", "c_wolf"); buy(hids[1], "bp_char", "c_ninja"); }
  if (humans > 1 && BP.Lobby.picks[hids[1]] === "ninja") throw new Error("two players got the same character");
  buy(hids[0], "bp_set", "l_en");
  if (BP.langOf(hids[0]) !== "en") throw new Error("B menu language failed");
  buy(hids[0], "bp_set", "t_" + TURNS);
  if (BP.Lobby.turns !== TURNS) throw new Error("B menu turns failed");
  buy(hids[0], "bp_start", "start");
  if (BP.G.phase !== "vote") throw new Error("vote did not open: " + BP.G.phase);
  for (let i = 0; i < humans; i++) { ctx.onPlayerPressedButton(hids[i], "bp_menu"); buy(hids[i], "bp_stage", "s_" + BP.STAGE_ORDER[stageNo]); }
  step(2);
  if (BP.G.stageKey !== BP.STAGE_ORDER[stageNo]) throw new Error("vote result wrong: " + BP.G.stageKey);
  let buildTicks = 0, sawPct = false;
  for (let i = 0; i < 4000 && (BP.G.phase === "vote" || BP.G.phase === "building"); i++) {
    step(1);
    if (BP.G.phase === "building") { buildTicks++; if (BP.World.progress() > 0.3 && BP.World.progress() < 0.9) sawPct = true; }
  }
  if (BP.G.phase === "vote" || BP.G.phase === "building" || BP.G.phase === "lobby") throw new Error("game did not start: " + BP.G.phase);
  if (!sawPct) throw new Error("build progress was never reported");
  if (new Set(BP.G.slots.map((s) => s.char)).size !== 4) throw new Error("characters are not unique");
  if (!opts.noGameCam && !p0.cam) throw new Error("tilted game camera was never set");

  const origApply = BP.Items.apply.bind(BP.Items);
  BP.Items.apply = function (slot, key, target) { coverage.items[key] = (coverage.items[key] || 0) + 1; return origApply(slot, key, target); };
  const origLand = BP.Events.landKind.bind(BP.Events);
  BP.Events.landKind = function (slot, kind, done) { coverage.kinds[kind] = (coverage.kinds[kind] || 0) + 1; return origLand(slot, kind, done); };
  const allItems = BP.ITEMS.map((i) => i.key);

  let maxEnts = 0, sawResults = false, minigames = 0, lastPhase = "", guard = 0, sawMenuPanels = false;
  const mgKeys = [], mgProblems = [];
  const origRun = BP.MG.run.bind(BP.MG);
  BP.MG.run = function (done, o) {
    const before = Object.assign({}, BP.MG.played);
    origRun(done, o);
    const c = BP.MG.cur;
    if (c.list.length > 7) mgProblems.push("roulette list > 7");
    if (Object.keys(before).length < BP.MG.pools[c.mode].length && c.list.some((k) => before[k])) mgProblems.push("roulette offered a played game");
    const sameMode = mgKeys.filter((k) => BP.MG.games[k].mode === c.mode);
    if (sameMode.indexOf(c.key) >= 0 && sameMode.length < BP.MG.pools[c.mode].length) mgProblems.push("repeated minigame " + c.key);
    mgKeys.push(c.key);
  };
  while (guard++ < 400000) {
    step(1);
    if (BP.G.phase !== lastPhase) { if (BP.G.phase === "minigame") minigames++; lastPhase = BP.G.phase; }
    if (BP.G.phase === "results") sawResults = true;
    if (sawResults && BP.G.phase === "lobby") break;
    maxEnts = Math.max(maxEnts, W.ents.size);
    if (BP.Mesh.ents["ui:p0"]) sawMenuPanels = true;
    if (t % 3000 === 0 && BP.G.phase === "play") {
      const s = BP.G.slots[Math.floor(Math.random() * 4)];
      if (s.items.length < 3) s.items.push(allItems[Math.floor(Math.random() * allItems.length)]);
      if (Math.random() < 0.3) s.coins += 30;
    }
    if (t % 400 === 0) {
      for (const id of hids) {
        if (!W.players.has(id)) continue;
        const alt = Math.random() < 0.35;
        ctx.onPlayerClick(id, alt, undefined, undefined, undefined, undefined);
        if (alt) ctx.onPlayerAltAction(id, 0, 0, 0, "Air", null);
      }
    }
    if (t % 7000 === 0) ctx.onPlayerPressedButton(hids[0], "bp_menu");
    if (opts.leaveAt && t === opts.leaveAt) { W.players.delete(hids[1]); ctx.onPlayerLeave(hids[1], false); }
  }
  // the finished board must be deleted: let the build queue drain, then count what is left in its area
  for (let i = 0; i < 6000 && BP.World.busy(); i++) { ctx.tick(50); t += 50; }
  let boardLeft = 0;
  if (BP.G.phase === "lobby") {
    const O = BP.Board.O, a0 = BP.CFG.AREA_MIN, a1 = a0 + BP.CFG.AREA - 1;
    for (const id of W.blocks.keys()) {
      const p = id.split(",").map(Number);
      if (p[0] >= O[0] + a0 && p[0] <= O[0] + a1 && p[2] >= O[2] + a0 && p[2] <= O[2] + a1 && p[1] >= O[1] - 14) boardLeft++;
    }
  }
  const arenaLeft = countArena(W, BP);
  const missing = Object.keys(BP.missingKeys);
  // after the game only lobby entities may remain (host NPC + previews), all tracked by Mesh
  const leftovers = [];
  for (const id of W.ents.keys()) if (!BP.Mesh.isOurs(id)) leftovers.push(id);
  const gameEnts = Object.keys(BP.Mesh.ents).filter((k) => BP.Mesh.ents[k].tag !== "lobbyhost").concat(
    Object.keys(BP.Mesh.pieces).filter((k) => BP.Mesh.pieces[k].tag !== "prev"));
  const blockMeshes = Object.keys(BP.Mesh.blocks).filter((k) => k.indexOf("statue:prev") !== 0);
  const result = {
    label, stage: BP.STAGE_ORDER[stageNo], simulatedSeconds: Math.round(t / 1000), buildSeconds: Math.round(buildTicks / 20), errors: BP.errors,
    apiErrors: W.log.apiErrors.slice(0, 5), missingI18n: missing,
    roundMinigames: BP.G.phase === "lobby" ? minigames : -1, entitiesPeak: maxEnts, entitiesAfter: W.ents.size, untracked: leftovers.length,
    boardBlocksAfter: boardLeft, gameEntsAfter: gameEnts, blockMeshesAfter: blockMeshes, badBlockAttempts: W.log.badBlock, badNames: Object.keys(W.log.badNames || {}),
    menuPanels: sawMenuPanels, finalPhase: BP.G.phase, minigamesPlayed: mgKeys.length, arenaBlocksAfter: arenaLeft, mgProblems
  };
  const ok = sawResults && BP.G.phase === "lobby" && BP.errors === 0 && missing.length === 0 && W.log.apiErrors.length === 0 &&
    W.log.badBlock === 0 && minigames >= TURNS && leftovers.length === 0 && boardLeft === 0 && gameEnts.length === 0 && blockMeshes.length === 0 &&
    maxEnts <= 400 && (opts.noMeshEnts || sawMenuPanels) && arenaLeft === 0 && mgProblems.length === 0;
  return { ok, result };
}

// blocks left in the minigame stage area (must be 0 after cleanup)
function countArena(W, BP) {
  const A = BP.Arena.A;
  if (!A) return 0;
  let n = 0;
  for (const id of W.blocks.keys()) {
    const q = id.split(",").map(Number);
    if (q[0] >= A[0] - 40 && q[0] <= A[0] + 40 && q[2] >= A[2] - 20 && q[2] <= A[2] + 80 && q[1] >= A[1] - 30 && q[1] <= A[1] + 70) n++;
  }
  return n;
}

// ---------------------------------------------------------------- minigame suite
// Forces every FFA minigame once (1 human with simple gravity + 3 CPUs) and
// checks: it starts, ends by itself, pays coins, and the stage is fully deleted.
function minigameSuite() {
  const problems = [], rows = [];
  const { BP } = boot({});
  ["ffa", "2v2", "1v3"].forEach((m) => BP.MG.pools[m].forEach((k) => ["ja", "en"].forEach((l) => {
    ["mg_" + k, "mg_rules_" + k].forEach((key) => { if (BP.I18N[l][key] === undefined) problems.push("text " + l + ":" + key); });
  })));
  const want = { ffa: 20, "2v2": 10, "1v3": 10 };
  for (const m in want) if (BP.MG.pools[m].length !== want[m]) problems.push(m + " pool has " + BP.MG.pools[m].length + " games");
  const all = [];
  ["ffa", "2v2", "1v3"].forEach((m) => BP.MG.pools[m].forEach((k) => all.push([m, k])));
  let n1v3 = 0;
  for (const [mode, key] of all) {
    const { W, ctx, BP } = boot({});
    W.players.set("p0", { name: "Tester", pos: [100.5, 40, -50.5] });
    ctx.onPlayerJoin("p0", false);
    let t = 0;
    const step = (n) => { for (let i = 0; i < n; i++) { ctx.tick(50); t += 50; } };
    step(100);
    const buy = (cat, k) => ctx.onPlayerBoughtShopItem("p0", cat, k, W.shop.get("p0|" + cat + "|" + k), undefined);
    ctx.onPlayerPressedButton("p0", "bp_menu");
    buy("bp_start", "start");
    buy("bp_stage", "s_" + BP.STAGE_ORDER[0]);
    for (let i = 0; i < 4000 && BP.G.phase !== "play"; i++) step(1);
    if (BP.G.phase !== "play") { problems.push(key + ": board did not start"); continue; }
    BP.Sched.clear(); BP.Menu.clear(); BP.Dice.reset();
    BP.MG.pickList = () => [key];
    // landing colours that give this format (1v3: the human is solo every other game)
    const cols = mode === "ffa" ? ["blue", "blue", "blue", "blue"] : (mode === "2v2" ? ["blue", "red", "blue", "red"] : (n1v3++ % 2 ? ["blue", "red", "red", "red"] : ["red", "blue", "red", "red"]));
    BP.G.slots.forEach((sl, i) => { sl.mgColor = cols[i]; });
    let done = false, sawGo = false, goT = 0, endT = 0, peak = 0;
    const coins0 = BP.G.slots.map((s) => s.coins);
    BP.MG.run(() => { done = true; });
    if (BP.MG.cur.mode !== mode) problems.push(key + ": format " + BP.MG.cur.mode + " instead of " + mode);
    const p0 = W.players.get("p0");
    for (let i = 0; i < 2400 && !done; i++) {
      step(1);
      const c = BP.MG.cur;
      if (c && c.phase === "go" && !sawGo) { sawGo = true; goT = t; }
      if (c && c.phase === "end" && !endT) endT = t;
      peak = Math.max(peak, W.ents.size);
      // simple gravity for the human: fall while there is no block under the feet
      const f = [Math.floor(p0.pos[0]), Math.floor(p0.pos[1] - 0.01) - 1, Math.floor(p0.pos[2])];
      if (sawGo && !W.blocks.has(f.join(",")) && !W.blocks.has([f[0], f[1] + 1, f[2]].join(","))) p0.pos[1] -= 0.6;
      if (t % 150 === 0) {
        const alt = Math.random() < 0.3;
        const c2 = BP.MG.cur, A = BP.Arena.A;
        // sometimes click the block right under the feet (engine coords)
        if (c2 && A && Math.random() < 0.4) ctx.onPlayerClick("p0", alt, Math.floor(p0.pos[0]), Math.floor(p0.pos[1]) - 1, Math.floor(p0.pos[2]), "Air", null);
        else ctx.onPlayerClick("p0", alt, undefined, undefined, undefined, undefined, null);
      }
      if (t % 400 === 0 && sawGo) { p0.pos[0] += Math.random() - 0.5; p0.pos[2] += Math.random() * 0.8 - 0.2; }
    }
    for (let i = 0; i < 4000 && (BP.World.busy() || BP.Arena.clearing); i++) step(1);
    const left = countArena(W, BP);
    const gained = BP.G.slots.map((s, i) => s.coins - coins0[i]);
    const mgEnts = Object.keys(BP.Mesh.pieces).filter((k) => k.indexOf("mg:") === 0).length + Object.keys(BP.Mesh.ents).filter((k) => k.indexOf("mg:") === 0).length;
    const secs = endT && goT ? Math.round((endT - goT) / 1000) : -1;
    const err = [];
    if (!sawGo) err.push("never started");
    if (!done) err.push("never finished");
    if (BP.errors) err.push(BP.errors + " errors");
    if (W.log.apiErrors.length) err.push("api: " + W.log.apiErrors.slice(0, 3).join("; "));
    if (W.log.badBlock) err.push("bad blocks " + Object.keys(W.log.badNames || {}).join(","));
    if (left) err.push(left + " stage blocks left");
    if (mgEnts) err.push(mgEnts + " minigame entities left");
    if (Object.keys(BP.missingKeys).length) err.push("missing text " + Object.keys(BP.missingKeys).join(","));
    if (gained.every((g) => g === 0)) err.push("nobody got coins");
    if (BP.G.phase !== "play") err.push("phase after = " + BP.G.phase);
    if (W.players.get("p0").cam && W.players.get("p0").cam.mode !== "fixed") err.push("board camera not restored");
    err.forEach((e) => problems.push(key + ": " + e));
    rows.push(mode + " " + key + " " + secs + "s " + JSON.stringify(gained) + " peakEnts=" + peak + (err.length ? " FAIL" : ""));
  }
  return { problems, rows };
}

let allOk = true;
const suite = minigameSuite();
suite.rows.forEach((r) => console.log("MINIGAME " + r));
if (suite.problems.length) { allOk = false; suite.problems.forEach((p) => console.log("FAIL minigame " + p)); }
else console.log("PASS all " + suite.rows.length + " minigames (20 FFA + 10 2v2 + 10 1v3): start, finish, pay out, stage fully deleted");
const data = checkData();
if (data.length) { allOk = false; data.forEach((p) => console.log("FAIL data " + p)); }
else console.log("PASS every block name / icon / NPC skin is a real Bloxd name");
const lay = checkLayouts();
lay.rows.forEach((r) => console.log("LAYOUT " + JSON.stringify(r)));
if (lay.problems.length) { allOk = false; lay.problems.forEach((p) => console.log("FAIL layout " + p)); }
else console.log("PASS layout + camera rules for all " + lay.rows.length + " boards");

const runs = [];
for (let s = 0; s < 6; s++) runs.push(["1 human + 3 CPU", s, 1, {}]);
runs.push(["2 humans + 2 CPU (one leaves)", 0, 2, { leaveAt: 60000 }]);
runs.push(["no mobs, no mesh entities, no gameCamera (fallbacks)", 5, 1, { noMobs: true, noMeshEnts: true, noGameCam: true }]);
for (const [label, stage, humans, opts] of runs) {
  let r;
  try { r = runGame(label, stage, humans, opts); } catch (e) { r = { ok: false, result: { label, stage, exception: e.stack } }; }
  console.log((r.ok ? "PASS " : "FAIL ") + JSON.stringify(r.result));
  if (!r.ok) allOk = false;
}
const items = Object.keys(coverage.items), kinds = Object.keys(coverage.kinds);
console.log("ITEMS used (" + items.length + "/15 usable): " + JSON.stringify(coverage.items));
console.log("LANDINGS: " + JSON.stringify(coverage.kinds));
if (items.length < 15) { console.log("FAIL not every usable item was exercised"); allOk = false; }
process.exit(allOk ? 0 : 1);
