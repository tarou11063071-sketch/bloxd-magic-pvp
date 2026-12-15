#!/usr/bin/env node
// Local simulator: runs dist_world_code.js against a mock Bloxd `api`
// and plays complete games (1 human + 3 CPU, and 2 humans + 2 CPU).
// Usage: node test/sim.js [turns]
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const CODE = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const TURNS = parseInt(process.argv[2] || "10", 10);

// Names the mock treats as real; anything else throws like an unknown block.
const KNOWN_BLOCKS = new Set(["Air", "Stone", "Dirt", "Grass", "Glass", "Sand", "Gravel", "Ice", "Maple Leaves", "Maple Log",
  "White Wool", "Black Wool", "Red Wool", "Blue Wool", "Lime Wool", "Green Wool", "Yellow Wool", "Purple Wool",
  "Orange Wool", "Cyan Wool", "Pink Wool", "Gray Wool", "Brown Wool", "Light Blue Wool", "Gold Block", "Smooth Stone"]);
const KNOWN_MOBS = new Set(["Wolf", "Bear", "Cave Golem", "Frost Golem", "Stag", "Deer", "Draugr Knight", "Draugr Zombie", "Draugr Skeleton", "Pig", "Cow", "Sheep"]);

function makeWorld(opts) {
  const blocks = new Map();
  const ents = new Map();
  const players = new Map();
  const log = { chat: 0, opts: 0, setBlock: 0, badBlock: 0, spawned: 0, deleted: 0 };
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
      if (!KNOWN_BLOCKS.has(name)) { log.badBlock++; throw new Error("unknown block " + name); }
      if (![x, y, z].every(Number.isInteger)) throw new Error("non-integer block coords");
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
    sendMessage: (id, msg) => { if (typeof msg !== "string") throw new Error("bad msg"); log.chat++; if (opts.verbose) console.log("  [chat " + id + "] " + msg); },
    sendFlyingMiddleMessage: (id, msg) => { if (typeof msg !== "string") throw new Error("bad msg"); },
    setClientOption: (id, name, val) => { if (!players.has(id)) throw new Error("no player"); log.opts++; },
    setCameraDirection: (id, dir) => { if (!Array.isArray(dir) || dir.some((v) => !isFinite(v))) throw new Error("bad dir"); }
  };
  return { api, blocks, ents, players, log };
}

function runGame(label, humans, opts) {
  opts = opts || {};
  const W = makeWorld(opts);
  const test = {};
  const ctx = { api: W.api, console: { log: (m) => { if (String(m).indexOf("ERROR") >= 0 || opts.verbose) console.log(m); } }, __BP_TEST__: test, Math, JSON, Date };
  vm.createContext(ctx);
  vm.runInContext(CODE, ctx, { filename: "dist_world_code.js" });
  const BP = test.BP;
  if (!BP) throw new Error("test hook missing");
  BP.CFG.DEBUG = false;

  const hids = [];
  for (let i = 0; i < humans; i++) {
    const id = "p" + i;
    hids.push(id);
    W.players.set(id, { name: "Tester" + i, pos: [100.5, 40, -50.5] });
    ctx.onPlayerJoin(id, false);
  }
  let t = 0;
  const step = (n) => { for (let i = 0; i < n; i++) { ctx.tick(50); t += 50; } };

  step(200); // build lobby + board
  if (!BP.Lobby.built || !BP.Board.ready) throw new Error(label + ": world not built");
  // humans choose characters through clicks on pedestals and chat
  const ped = BP.Lobby.peds.find((p) => p.act.t === "char" && p.act.key === "ninja");
  ctx.onPlayerClick(hids[0], false, ped.x, ped.y, ped.z, "Black Wool");
  if (BP.Lobby.picks[hids[0]] !== "ninja") throw new Error("pedestal pick failed");
  if (humans > 1) ctx.onPlayerChat(hids[1], "!char 2", "global");
  ctx.onPlayerChat(hids[0], "!lang en", "global");
  ctx.onPlayerChat(hids[0], "!turns " + TURNS, "global");
  if (BP.Lobby.turns !== TURNS) throw new Error("turn setting failed");
  ctx.onPlayerChat(hids[0], "!start", "global");
  if (BP.G.phase !== "play") throw new Error("game did not start: " + BP.G.phase);
  const used = new Set(BP.G.slots.map((s) => s.char));
  if (used.size !== 4) throw new Error("characters are not unique");

  // play: humans click randomly (left mostly, right sometimes)
  let maxEnts = 0, sawResults = false, sawMinigame = 0, lastPhase = "", guard = 0, sawBranchMenu = false;
  while (guard++ < 200000) {
    step(1);
    if (BP.G.phase !== lastPhase) { if (BP.G.phase === "minigame") sawMinigame++; lastPhase = BP.G.phase; }
    if (BP.G.phase === "results") sawResults = true;
    if (sawResults && BP.G.phase === "lobby") break;
    for (const k in BP.Menu.m) if (BP.Menu.m[k].title[0] === "menu_branch") sawBranchMenu = true;
    maxEnts = Math.max(maxEnts, W.ents.size);
    if (t % 400 === 0) {
      for (const id of hids) {
        const alt = Math.random() < 0.3;
        ctx.onPlayerClick(id, alt, undefined, undefined, undefined, undefined);
        if (alt) ctx.onPlayerAltAction(id, 0, 0, 0, "Air", null);
      }
    }
    // human leaves mid-game in the 2 player run
    if (opts.leaveAt && t === opts.leaveAt) { W.players.delete(hids[1]); ctx.onPlayerLeave(hids[1], false); }
  }
  const missing = Object.keys(BP.missingKeys);
  const result = {
    label, simulatedSeconds: Math.round(t / 1000), errors: BP.errors, missingI18n: missing,
    minigames: sawMinigame, branchMenuSeen: sawBranchMenu, entitiesPeak: maxEnts, entitiesAfter: W.ents.size,
    meshCountAfter: BP.Mesh.count, badBlockAttempts: W.log.badBlock, setBlocks: W.log.setBlock,
    resolvedBlocks: BP.World.resolved, finalPhase: BP.G.phase
  };
  const ok = sawResults && BP.G.phase === "lobby" && BP.errors === 0 && missing.length === 0 &&
    sawMinigame === TURNS && W.ents.size === (opts.expectPreview || 0);
  return { ok, result };
}

let allOk = true;
const runs = [
  ["1 human + 3 CPU", 1, { expectPreview: 1 }],
  ["2 humans + 2 CPU (one leaves)", 2, { leaveAt: 60000, expectPreview: 1 }],
  ["no mobs available (statue fallback)", 1, { noMobs: true }]
];
for (const [label, humans, opts] of runs) {
  let r;
  try { r = runGame(label, humans, opts); } catch (e) { r = { ok: false, result: { label, exception: e.stack } }; }
  console.log((r.ok ? "PASS " : "FAIL ") + JSON.stringify(r.result, null, 1));
  if (!r.ok) allOk = false;
}
process.exit(allOk ? 0 : 1);
