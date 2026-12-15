#!/usr/bin/env node
// Local simulator: runs dist_world_code.js against a mock Bloxd `api`.
// 1) validates the layout rules of all 6 boards
// 2) plays a complete game on every board (vote -> build -> play -> results -> lobby)
// Usage: node test/sim.js [turns]
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const CODE = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const TURNS = parseInt(process.argv[2] || "10", 10);

// Names the mock treats as real; anything else throws like an unknown block.
const KNOWN_BLOCKS = new Set(["Air", "Stone", "Dirt", "Grass", "Glass", "Sand", "Gravel", "Ice", "Maple Leaves", "Maple Log", "Maple Planks",
  "White Wool", "Black Wool", "Red Wool", "Blue Wool", "Lime Wool", "Green Wool", "Yellow Wool", "Purple Wool", "Magenta Wool",
  "Orange Wool", "Cyan Wool", "Pink Wool", "Gray Wool", "Light Gray Wool", "Brown Wool", "Light Blue Wool", "Gold Block", "Smooth Stone"]);
const KNOWN_MOBS = new Set(["Wolf", "Bear", "Cave Golem", "Frost Golem", "Stag", "Deer", "Draugr Knight", "Draugr Zombie", "Draugr Skeleton", "Pig", "Cow", "Sheep"]);

function makeWorld(opts) {
  const blocks = new Map(), ents = new Map(), players = new Map();
  const log = { setBlock: 0, badBlock: 0, spawned: 0, deleted: 0 };
  let nextEnt = 1000;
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
      if ([x, y, z].some((v) => typeof v !== "number" || !isFinite(v))) throw new Error("bad position");
      const e = players.get(id) || ents.get(id);
      if (!e) throw new Error("no entity " + id);
      e.pos = [x, y, z];
    },
    setBlock: (x, y, z, name) => {
      if (!KNOWN_BLOCKS.has(name)) { log.badBlock++; log.badNames = (log.badNames || {}); log.badNames[name] = 1; throw new Error("unknown block " + name); }
      if (![x, y, z].every(Number.isInteger)) throw new Error("non-integer block coords " + [x, y, z]);
      log.setBlock++;
      if (name === "Air") blocks.delete(x + "," + y + "," + z); else blocks.set(x + "," + y + "," + z, name);
    },
    getBlock: (x, y, z) => blocks.get(x + "," + y + "," + z) || "Air",
    attemptSpawnMob: (type, x, y, z) => {
      if (!KNOWN_MOBS.has(type)) throw new Error("unknown mob " + type);
      if (opts.noMobs) return null;
      const id = "mob" + nextEnt++;
      ents.set(id, { type, pos: [x, y, z] });
      log.spawned++;
      return id;
    },
    deleteEntity: (id) => { if (!ents.delete(id)) throw new Error("no entity " + id); log.deleted++; },
    setMobSetting: () => { },
    sendMessage: (id, msg) => { if (typeof msg !== "string") throw new Error("bad msg"); if (opts.verbose) console.log("  [chat " + id + "] " + msg); },
    sendFlyingMiddleMessage: (id, msg) => { if (typeof msg !== "string") throw new Error("bad msg"); },
    setClientOption: (id, name) => { if (!players.has(id)) throw new Error("no player"); if (name === "cameraTint") throw new Error("unknown option"); },
    setCameraDirection: (id, dir) => { if (!Array.isArray(dir) || dir.some((v) => !isFinite(v))) throw new Error("bad dir"); }
  };
  return { api, blocks, ents, players, log };
}

function boot(opts) {
  const W = makeWorld(opts || {});
  const test = {};
  const ctx = { api: W.api, console: { log: (m) => { if (String(m).indexOf("ERROR") >= 0 || (opts && opts.verbose)) console.log(m); } }, __BP_TEST__: test, Math, JSON, Date };
  vm.createContext(ctx);
  vm.runInContext(CODE, ctx, { filename: "dist_world_code.js" });
  return { W, ctx, BP: test.BP };
}

// ---------------------------------------------------------------- layouts
function checkLayouts() {
  const { BP } = boot({});
  BP.Board.setOrigin([0, 50, 0]);
  const problems = [], rows = [];
  for (const key of BP.STAGE_ORDER) {
    BP.Board.generate(key);
    const B = BP.Board, T = B.tiles, err = (m) => problems.push(key + ": " + m);
    if (T.length < 40 || T.length > 50) err("tile count " + T.length);
    B.links.forEach((l) => {
      const a = T[l.a], b = T[l.b];
      if (Math.abs(a.gx - b.gx) + Math.abs(a.gz - b.gz) !== 1) err("link not adjacent " + l.a + "->" + l.b);
      if (Math.abs(a.h - b.h) > 2) err("height step > 2 at " + l.a + "->" + l.b);
    });
    const free = T.filter((t, i) => B.outs[i].filter((l) => !l.lock).length >= 2).length;
    const locked = B.links.filter((l) => l.lock).length;
    if (free < 3 || free > 4) err("free branches " + free);
    if (locked !== 1) err("locked shortcuts " + locked);
    const stars = T.filter((t) => t.tags.starc).length;
    if (stars < 5 || stars > 6) err("star candidates " + stars);
    const kinds = {};
    T.forEach((t) => { kinds[t.kind] = (kinds[t.kind] || 0) + 1; });
    if (kinds.shop !== 2) err("shops " + kinds.shop);
    if (kinds.boo !== 1) err("ghost points " + kinds.boo);
    ["blue", "red", "lucky", "bad", "item", "happen", "demon", "chance", "vs", "start"].forEach((k) => { if (!kinds[k]) err("missing kind " + k); });
    const hs = T.map((t) => t.h), maxH = Math.max.apply(null, hs);
    if (Math.min.apply(null, hs) < 0 || maxH > 8) err("height out of range");
    if (maxH < 2) err("no raised area");
    // reachability over all links from the start, and of star spots without doors
    const seen = new Set([B.startTile]), q = [B.startTile];
    while (q.length) { const u = q.shift(); B.outs[u].forEach((l) => { if (!seen.has(l.b)) { seen.add(l.b); q.push(l.b); } }); }
    if (seen.size !== T.length) err("unreachable tiles " + (T.length - seen.size));
    T.forEach((t, i) => { if (t.tags.starc && B.dist(B.startTile, i) >= 99) err("star spot " + i + " unreachable without a key"); });
    // everything inside the 60x60 area
    const cells = B.cells(), A0 = BP.CFG.AREA_MIN, A1 = A0 + BP.CFG.AREA - 1;
    cells.forEach((c) => { if (c[0] < A0 || c[0] > A1 || c[2] < A0 || c[2] > A1) { err("cell outside area " + c); } });
    rows.push({ stage: key, tiles: T.length, freeBranches: free, locked, starSpots: stars, maxHeight: maxH, cells: cells.length, kinds: JSON.stringify(kinds) });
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
  step(100);
  if (!BP.Lobby.built) throw new Error("lobby not built");
  const ped = BP.Lobby.peds.find((p) => p.act.t === "char" && p.act.key === "ninja");
  ctx.onPlayerClick(hids[0], false, ped.x, ped.y, ped.z, "Black Wool");
  if (BP.Lobby.picks[hids[0]] !== "ninja") throw new Error("pedestal pick failed");
  if (humans > 1) ctx.onPlayerChat(hids[1], "!char 2", "global");
  ctx.onPlayerChat(hids[0], "!lang en", "global");
  ctx.onPlayerChat(hids[0], "!turns " + TURNS, "global");
  ctx.onPlayerChat(hids[0], "!start", "global");
  if (BP.G.phase !== "vote") throw new Error("vote did not open: " + BP.G.phase);
  // vote: first human with the stage pedestal, others by chat
  const sp = BP.Lobby.peds.find((p) => p.act.t === "stage" && p.act.key === BP.STAGE_ORDER[stageNo]);
  ctx.onPlayerClick(hids[0], false, sp.x, sp.y, sp.z, "x");
  for (let i = 1; i < humans; i++) ctx.onPlayerChat(hids[i], "!vote " + (stageNo + 1), "global");
  step(2);
  if (BP.G.stageKey !== BP.STAGE_ORDER[stageNo]) throw new Error("vote result wrong: " + BP.G.stageKey);
  for (let i = 0; i < 2000 && (BP.G.phase === "vote" || BP.G.phase === "building"); i++) step(1);
  if (BP.G.phase === "vote" || BP.G.phase === "building" || BP.G.phase === "lobby") throw new Error("game did not start: " + BP.G.phase);
  if (new Set(BP.G.slots.map((s) => s.char)).size !== 4) throw new Error("characters are not unique");

  // record item use + landings
  const origApply = BP.Items.apply.bind(BP.Items);
  BP.Items.apply = function (slot, key, target) { coverage.items[key] = (coverage.items[key] || 0) + 1; return origApply(slot, key, target); };
  const origLand = BP.Events.landKind.bind(BP.Events);
  BP.Events.landKind = function (slot, kind, done) { coverage.kinds[kind] = (coverage.kinds[kind] || 0) + 1; return origLand(slot, kind, done); };
  // give everybody random items now and then so all 16 get exercised
  const allItems = BP.ITEMS.map((i) => i.key);

  let maxEnts = 0, sawResults = false, minigames = 0, lastPhase = "", guard = 0;
  while (guard++ < 400000) {
    step(1);
    if (BP.G.phase !== lastPhase) { if (BP.G.phase === "minigame") minigames++; lastPhase = BP.G.phase; }
    if (BP.G.phase === "results") sawResults = true;
    if (sawResults && BP.G.phase === "lobby") break;
    maxEnts = Math.max(maxEnts, W.ents.size);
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
    if (opts.leaveAt && t === opts.leaveAt) { W.players.delete(hids[1]); ctx.onPlayerLeave(hids[1], false); }
  }
  const missing = Object.keys(BP.missingKeys);
  const result = {
    label, stage: BP.STAGE_ORDER[stageNo], simulatedSeconds: Math.round(t / 1000), errors: BP.errors, missingI18n: missing,
    roundMinigames: BP.G.phase === "lobby" ? minigames : -1, entitiesPeak: maxEnts, entitiesAfter: W.ents.size,
    blockMeshesAfter: Object.keys(BP.Mesh.blocks).length, badBlockAttempts: W.log.badBlock, badNames: Object.keys(W.log.badNames || {}), meshKeys: Object.keys(BP.Mesh.blocks), finalPhase: BP.G.phase
  };
  const ok = sawResults && BP.G.phase === "lobby" && BP.errors === 0 && missing.length === 0 &&
    minigames >= TURNS && W.ents.size === (opts.expectPreview || 0) && result.blockMeshesAfter === (opts.noMobs ? 1 : 0);
  return { ok, result };
}

let allOk = true;
const lay = checkLayouts();
lay.rows.forEach((r) => console.log("LAYOUT " + JSON.stringify(r)));
if (lay.problems.length) { allOk = false; lay.problems.forEach((p) => console.log("FAIL layout " + p)); }
else console.log("PASS layout rules for all " + lay.rows.length + " boards");

const runs = [];
for (let s = 0; s < 6; s++) runs.push(["1 human + 3 CPU", s, 1, { expectPreview: 1 }]);
runs.push(["2 humans + 2 CPU (one leaves)", 0, 2, { leaveAt: 60000, expectPreview: 1 }]);
runs.push(["no mobs (statue fallback)", 5, 1, { noMobs: true }]);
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
