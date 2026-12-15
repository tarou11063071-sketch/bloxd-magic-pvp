// ==================================================
// 03_mesh_mgr.js
// Safe API wrapper, block placement (validated names + build queue)
// and the single owner of every mesh/entity this world code creates.
// Rule: nothing outside this file spawns or deletes entities.
// ==================================================

BP.now = 0;
BP.errors = 0;

BP.log = function (m) {
  if (!BP.CFG.DEBUG) return;
  try { console.log("[BP] " + m); } catch (e) { }
};
BP.err = function (where, e) {
  BP.errors++;
  try { console.log("[BP ERROR] " + where + ": " + (e && e.stack ? e.stack : e)); } catch (x) { }
};

// --- safe API access -------------------------------------------------
BP.has = function (name) {
  return typeof api !== "undefined" && api !== null && typeof api[name] === "function";
};
// Call api[name](...args). Missing function or thrown error -> undefined.
BP.call = function (name) {
  if (!BP.has(name)) return undefined;
  var args = Array.prototype.slice.call(arguments, 1);
  try { return api[name].apply(api, args); } catch (e) { BP.log("api." + name + " failed: " + e); return undefined; }
};

// --- small utils -------------------------------------------------------
BP.rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
BP.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
BP.shuffle = function (arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
};
BP.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

// --- scheduler (all delayed game logic goes through here) --------------
BP.Sched = {
  list: [],
  after: function (ms, fn) { this.list.push({ t: BP.now + ms, fn: fn }); },
  clear: function () { this.list = []; },
  tick: function () {
    if (!this.list.length) return;
    var due = [], keep = [];
    for (var i = 0; i < this.list.length; i++) (this.list[i].t <= BP.now ? due : keep).push(this.list[i]);
    this.list = keep;
    for (var k = 0; k < due.length; k++) {
      try { due[k].fn(); } catch (e) { BP.err("sched", e); }
    }
  }
};

// --- world blocks -------------------------------------------------------
BP.World = {
  base: {},       // "x,y,z" -> logical key of static world cells we built (board, lobby)
  resolved: {},   // logical key -> working block name
  bad: {},        // block name -> true when it failed
  validator: null,
  jobs: [],

  initValidator: function () {
    this.validator = false;
    if (!BP.has("blockNameToBlockId")) return;
    try {
      var a = api.blockNameToBlockId("Stone"), b = api.blockNameToBlockId("Glass");
      if (a !== null && a !== undefined && b !== null && b !== undefined) this.validator = true;
    } catch (e) { }
  },
  validName: function (n) {
    if (this.validator === null) this.initValidator();
    if (!this.validator || n === "Air") return true;
    try { var id = api.blockNameToBlockId(n); return id !== null && id !== undefined; } catch (e) { return false; }
  },
  loaded: function (x, y, z) {
    if (!BP.has("isBlockInLoadedChunk")) return true;
    try { return api.isBlockInLoadedChunk(x, y, z) !== false; } catch (e) { return true; }
  },
  candidates: function (key) {
    if (key === "AIR") return ["Air"];
    var list = [];
    if (this.resolved[key]) list.push(this.resolved[key]);
    var c = BP.BLOCKS[key] || [key];
    for (var i = 0; i < c.length; i++) list.push(c[i]);
    list.push("Stone");
    return list;
  },
  // returns 1 = placed, 0 = chunk not loaded (retry later), -1 = failed
  set: function (x, y, z, key) {
    if (!BP.has("setBlock")) return -1;
    if (!this.loaded(x, y, z)) return 0;
    var list = this.candidates(key);
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (this.bad[n]) continue;
      if (!this.validName(n)) { this.bad[n] = true; continue; }
      try {
        api.setBlock(x, y, z, n);
        this.resolved[key] = n;
        return 1;
      } catch (e) {
        if (n === "Air") return -1;
        this.bad[n] = true;
        if (this.resolved[key] === n) delete this.resolved[key];
      }
    }
    return -1;
  },
  // cells: [[x, y, z, key], ...] built over several ticks
  enqueue: function (cells, onDone) {
    this.jobs.push({ cells: cells, i: 0, defer: [], passes: 0, onDone: onDone });
  },
  busy: function () { return this.jobs.length > 0; },
  // Replace the static cells of a "layer" (lobby, board) with a new set.
  // Only differences are written; removed cells become air.
  layers: {},
  buildLayer: function (name, cells, onDone) {
    var old = this.layers[name] || {}, nw = {}, work = [], i, id;
    for (i = 0; i < cells.length; i++) {
      var c = cells[i];
      id = c[0] + "," + c[1] + "," + c[2];
      nw[id] = c;
    }
    for (id in nw) {
      if (!old[id] || old[id][3] !== nw[id][3]) work.push(nw[id]);
      this.base[id] = nw[id][3];
    }
    for (id in old) if (!nw[id]) { work.push([old[id][0], old[id][1], old[id][2], "AIR"]); delete this.base[id]; }
    this.layers[name] = nw;
    this.enqueue(work, onDone);
    return work.length;
  },
  // change one static cell of a layer (tile repaint, tide, door)
  setBase: function (name, x, y, z, key) {
    var id = x + "," + y + "," + z, L = this.layers[name] || (this.layers[name] = {});
    if (key === "AIR") { delete L[id]; delete this.base[id]; } else { L[id] = [x, y, z, key]; this.base[id] = key; }
    for (var k in BP.Mesh.blocks) if (BP.Mesh.blocks[k][id]) return; // a mesh covers it right now
    this.set(x, y, z, key);
  },
  tick: function () {
    var budget = BP.CFG.BUILD_BUDGET;
    while (budget > 0 && this.jobs.length) {
      var j = this.jobs[0];
      if (j.i < j.cells.length) {
        var c = j.cells[j.i++];
        budget--;
        if (this.set(c[0], c[1], c[2], c[3]) === 0) j.defer.push(c);
        continue;
      }
      if (j.defer.length && j.passes < BP.CFG.BUILD_RETRY_PASSES) {
        j.passes++; j.cells = j.defer; j.defer = []; j.i = 0;
        break; // retry unloaded chunks next tick
      }
      this.jobs.shift();
      if (j.onDone) { try { j.onDone(); } catch (e) { BP.err("build.onDone", e); } }
    }
  }
};

// --- mesh / entity manager ---------------------------------------------
BP.Mesh = {
  pieces: {},     // key -> { mob, char, pos, owner, tag, deadT }
  count: 0,       // live entities created by us
  blocks: {},     // key -> { "x,y,z": [x,y,z,blockKey] }
  pinT: 0,

  isOurs: function (eid) {
    for (var k in this.pieces) if (this.pieces[k].mob === eid) return true;
    return false;
  },

  spawnMob: function (cands, pos) {
    if (this.count >= BP.CFG.MESH_LIMIT) return null;
    var fns = ["attemptSpawnMob", "spawnMob"];
    for (var f = 0; f < fns.length; f++) {
      if (!BP.has(fns[f])) continue;
      for (var i = 0; i < cands.length; i++) {
        try {
          var id = api[fns[f]](cands[i], pos[0], pos[1], pos[2]);
          if (id !== null && id !== undefined && id !== false) {
            this.count++;
            this.tame(id);
            return id;
          }
        } catch (e) { BP.log("spawn " + cands[i] + " failed: " + e); }
      }
    }
    return null;
  },
  tame: function (id) {
    // Optional settings; ignored when the API does not know them.
    BP.call("setMobSetting", id, "attackDamage", 0);
  },
  kill: function (id) {
    if (id === null || id === undefined) return;
    var fns = ["deleteEntity", "despawnMob", "killLifeform"];
    for (var i = 0; i < fns.length; i++) {
      if (!BP.has(fns[i])) continue;
      try { api[fns[i]](id); break; } catch (e) { }
    }
    this.count = Math.max(0, this.count - 1);
  },

  // A board piece / preview character: mob body, or block statue fallback.
  piece: function (key, charDef, pos, owner, tag) {
    this.remove(key);
    var p = { mob: null, char: charDef, pos: pos.slice(), owner: owner, tag: tag || "", deadT: 0 };
    p.mob = this.spawnMob(charDef.mobs, pos);
    this.pieces[key] = p;
    if (p.mob === null) this.drawStatue(key);
    else BP.call("setPosition", p.mob, pos[0], pos[1], pos[2]);
    return p;
  },
  movePiece: function (key, pos) {
    var p = this.pieces[key];
    if (!p) return;
    p.pos = pos.slice();
    if (p.mob !== null) BP.call("setPosition", p.mob, pos[0], pos[1], pos[2]);
    else this.drawStatue(key);
  },
  piecePos: function (key) { var p = this.pieces[key]; return p ? p.pos.slice() : null; },
  drawStatue: function (key) {
    var p = this.pieces[key];
    var x = Math.floor(p.pos[0]), y = Math.floor(p.pos[1]), z = Math.floor(p.pos[2]);
    this.draw("statue:" + key, [[x, y, z, p.char.block], [x, y + 1, z, p.char.block]]);
  },
  remove: function (key) {
    var p = this.pieces[key];
    if (!p) return;
    if (p.mob !== null) this.kill(p.mob);
    this.clear("statue:" + key);
    delete this.pieces[key];
  },
  removeWhere: function (fn) {
    var keys = Object.keys(this.pieces);
    for (var i = 0; i < keys.length; i++) if (fn(this.pieces[keys[i]], keys[i])) this.remove(keys[i]);
  },
  removeByOwner: function (owner) { this.removeWhere(function (p) { return p.owner === owner; }); },
  removeByTag: function (tag) { this.removeWhere(function (p) { return p.tag === tag; }); },

  // Keep mobs on their anchor and respawn bodies that despawned.
  tick: function () {
    if (BP.now - this.pinT < BP.CFG.PIN_MS) return;
    this.pinT = BP.now;
    if (!BP.has("getPosition")) return;
    for (var k in this.pieces) {
      var p = this.pieces[k];
      if (p.mob === null) continue;
      var pos;
      try { pos = api.getPosition(p.mob); } catch (e) { pos = null; }
      if (!pos || pos.length < 3) {
        if (BP.now - p.deadT < 3000) continue;
        p.deadT = BP.now;
        this.count = Math.max(0, this.count - 1);
        p.mob = this.spawnMob(p.char.mobs, p.pos);
        if (p.mob === null) this.drawStatue(k);
        continue;
      }
      var dx = pos[0] - p.pos[0], dy = pos[1] - p.pos[1], dz = pos[2] - p.pos[2];
      if (dx * dx + dy * dy + dz * dz > 0.12) BP.call("setPosition", p.mob, p.pos[0], p.pos[1], p.pos[2]);
    }
  },

  // Block-built meshes (dice, star beacon, camera box, podium...).
  // draw() diffs against the previous cells so only changes hit the world.
  draw: function (key, cells) {
    var old = this.blocks[key] || {}, nw = {};
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], id = c[0] + "," + c[1] + "," + c[2];
      nw[id] = c;
      if (!old[id] || old[id][3] !== c[3]) BP.World.set(c[0], c[1], c[2], c[3]);
    }
    this.blocks[key] = nw;
    for (var o in old) if (!nw[o]) BP.World.set(old[o][0], old[o][1], old[o][2], this.under(o, key));
  },
  // What should be visible at a cell when mesh "except" leaves it:
  // another block mesh, else the static board / lobby cell, else air.
  under: function (id, except) {
    for (var k in this.blocks) if (k !== except && this.blocks[k][id]) return this.blocks[k][id][3];
    var b = BP.World.base[id];
    return b || "AIR";
  },
  clear: function (key) {
    if (!this.blocks[key]) return;
    this.draw(key, []);
    delete this.blocks[key];
  },

  // Full cleanup: every entity + every block mesh.
  removeAll: function () {
    var keys = Object.keys(this.pieces);
    for (var i = 0; i < keys.length; i++) this.remove(keys[i]);
    var bk = Object.keys(this.blocks);
    for (var j = 0; j < bk.length; j++) this.clear(bk[j]);
    this.count = 0;
  },
  stats: function () { return { entities: this.count, pieces: Object.keys(this.pieces).length, blockMeshes: Object.keys(this.blocks).length }; }
};
