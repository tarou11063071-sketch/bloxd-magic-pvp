// ==================================================
// 05_board_core.js
// Board generation (from 08_stages.js layouts), game state, camera,
// dice, movement, mini games, results and the main flow
// (lobby -> vote -> build -> rounds -> results -> lobby).
// Tile events live in 10_events.js, items in 09_items.js.
// ==================================================

// --------------------------------------------------------------------
// Board
// --------------------------------------------------------------------
BP.Board = {
  O: null, stage: null, tiles: [], links: [], outs: [], ins: [], D: [],
  stars: [], traps: {}, ready: false, startTile: 0, built: null,

  setOrigin: function (O) { this.O = O.slice(); },

  // Build the logical board for a stage (kinds are re-rolled every time).
  generate: function (stageKey) {
    var st = BP.STAGES[stageKey], L = new BP.Layout();
    st.layout(L);
    this.stage = st;
    this.tiles = L.tiles;
    this.links = L.links;
    this.outs = []; this.ins = [];
    for (var i = 0; i < this.tiles.length; i++) { this.outs.push([]); this.ins.push([]); }
    for (var k = 0; k < this.links.length; k++) {
      var lk = this.links[k];
      lk.id = k;
      this.outs[lk.a].push(lk);
      this.ins[lk.b].push(lk);
    }
    this.assignKinds();
    this.stars = [];
    this.traps = {};
    this.computeDist();
  },

  assignKinds: function () {
    var fixed = ["start", "shop", "boo", "station", "cannon", "slot", "blue"], free = [], i, k;
    for (i = 0; i < this.tiles.length; i++) {
      var t = this.tiles[i];
      t.kind = null;
      for (k = 0; k < fixed.length; k++) if (t.tags[fixed[k]]) { t.kind = fixed[k]; break; }
      if (!t.kind && t.tags.starc) t.kind = "blue";
      if (t.tags.start) this.startTile = i;
      if (!t.kind) free.push(i);
    }
    var bag = [], n = free.length;
    for (k = 1; k < BP.KIND_QUOTA.length; k++) {
      var c = Math.max(1, Math.round(n * BP.KIND_QUOTA[k][1]));
      for (var j = 0; j < c; j++) bag.push(BP.KIND_QUOTA[k][0]);
    }
    while (bag.length < n) bag.push("blue");
    bag = BP.shuffle(bag).slice(0, n);
    for (i = 0; i < free.length; i++) this.tiles[free[i]].kind = bag[i];
  },

  // Shortest distances over links that are open now (no locked doors).
  computeDist: function () {
    var n = this.tiles.length, self = this;
    this.D = [];
    for (var s = 0; s < n; s++) {
      var d = [], q = [s];
      for (var k = 0; k < n; k++) d.push(-1);
      d[s] = 0;
      while (q.length) {
        var u = q.shift();
        this.outs[u].forEach(function (lk) {
          if (lk.lock || !self.linkOpen(lk) || d[lk.b] >= 0) return;
          d[lk.b] = d[u] + 1;
          q.push(lk.b);
        });
      }
      this.D.push(d);
    }
  },
  linkOpen: function (lk) { var r = BP.gim("linkOpen", lk); return r === undefined ? true : !!r; },
  dist: function (a, b) {
    if (a < 0 || b < 0 || !this.D[a]) return 99;
    var v = this.D[a][b];
    return v < 0 ? 99 : v;
  },
  starTiles: function () { return this.stars.map(function (s) { return s.tile; }); },
  starDist: function (from) {
    var best = 99, st = this.starTiles();
    for (var i = 0; i < st.length; i++) best = Math.min(best, this.dist(from, st[i]));
    return best;
  },
  starAt: function (tile) {
    for (var i = 0; i < this.stars.length; i++) if (this.stars[i].tile === tile) return this.stars[i];
    return null;
  },
  // links a piece can take from a tile (reverse = against the arrows)
  routes: function (tile, reverse) {
    var self = this, list = reverse ? this.ins[tile] : this.outs[tile];
    return list.filter(function (lk) { return self.linkOpen(lk); }).map(function (lk) {
      return { to: reverse ? lk.a : lk.b, lock: lk.lock, link: lk };
    });
  },

  // ---- geometry ----
  corner: function (i) {
    var t = this.tiles[i], sp = BP.CFG.TILE_SPACING;
    return [this.O[0] + t.gx * sp, this.O[2] + t.gz * sp];
  },
  center: function (i) {
    var c = this.corner(i);
    return [c[0] + 1.5, this.O[1] + this.tiles[i].h + 1, c[1] + 1.5];
  },
  slotPos: function (i, s) {
    var c = this.corner(i), off = [[0.5, 0.5], [2.5, 0.5], [0.5, 2.5], [2.5, 2.5]][s % 4];
    return [c[0] + off[0], this.O[1] + this.tiles[i].h + 1.05, c[1] + off[1]];
  },
  // highest tile at the same grid cell (dice / star float above it)
  topH: function (i) {
    var t = this.tiles[i], h = t.h;
    for (var k = 0; k < this.tiles.length; k++) if (this.tiles[k].gx === t.gx && this.tiles[k].gz === t.gz) h = Math.max(h, this.tiles[k].h);
    return h;
  },
  kindAt: function (i) {
    if (!this.tiles[i]) return "blue";
    if (this.starAt(i)) return "star";
    var o = BP.gim("kindOverride", i);
    return o || this.tiles[i].kind;
  },
  isBoo: function (i) { return this.kindAt(i) === "boo" || !!BP.gim("extraBoo", i); },
  stationKey: function (i) {
    var tg = this.tiles[i].tags;
    return tg.stN ? "N" : tg.stE ? "E" : tg.stS ? "S" : "W";
  },
  dirKey: function (from, to) {
    var a = this.tiles[from], b = this.tiles[to];
    if (b.h - a.h >= 2) return "dir_up";
    if (a.h - b.h >= 2) return "dir_down";
    if (b.gx > a.gx) return "dir_e";
    if (b.gx < a.gx) return "dir_w";
    if (b.gz > a.gz) return "dir_s";
    return "dir_n";
  },

  // ---- static cells ----
  tileCells: function (i) {
    var c = this.corner(i), def = BP.TILES[this.kindAt(i)] || BP.TILES.blue, y = this.O[1] + this.tiles[i].h, out = [];
    for (var x = 0; x < 3; x++) for (var z = 0; z < 3; z++) out.push([c[0] + x, y, c[1] + z, (x === 1 && z === 1) ? def.center : def.block]);
    return out;
  },
  pathCells: function (lk) {
    var A = this.tiles[lk.a], B = this.tiles[lk.b], ca = this.corner(lk.a);
    var dx = B.gx - A.gx, dz = B.gz - A.gz, out = [];
    for (var k = 1; k <= 2; k++) {
      var h = Math.round(A.h + (B.h - A.h) * k / 3);
      out.push([ca[0] + 1 + dx * (1 + k), this.O[1] + h, ca[1] + 1 + dz * (1 + k)]);
    }
    return out;
  },
  cells: function () {
    var O = this.O, st = this.stage, th = st.theme, D = new BP.Deco(), out = [], i, k, y;
    var A0 = BP.CFG.AREA_MIN, A1 = A0 + BP.CFG.AREA - 1;
    st.decor(D);
    // keep every tile and path visible from above: no decoration above them
    var top = {}, mark = function (x, z, h) { var id = x + "," + z; if (top[id] === undefined || h > top[id]) top[id] = h; };
    for (i = 0; i < this.tiles.length; i++) {
      var tc = this.corner(i);
      for (var ax = 0; ax < 3; ax++) for (var az = 0; az < 3; az++) mark(tc[0] - O[0] + ax, tc[1] - O[2] + az, this.tiles[i].h);
    }
    for (k = 0; k < this.links.length; k++) this.pathCells(this.links[k]).forEach(function (p) { mark(p[0] - O[0], p[2] - O[2], p[1] - O[1]); });
    for (i = 0; i < D.cells.length; i++) {
      var c = D.cells[i], cx = Math.floor(c[0]), cy = Math.floor(c[1]), cz = Math.floor(c[2]), tp = top[cx + "," + cz];
      if (tp !== undefined && cy > tp) continue;
      if (cx < A0 || cx > A1 || cz < A0 || cz > A1) continue;
      out.push([O[0] + cx, O[1] + cy, O[2] + cz, c[3]]);
    }
    // supports
    if (th.supportMode !== "none" && th.support) {
      for (i = 0; i < this.tiles.length; i++) {
        var t = this.tiles[i];
        if (t.h <= 0) continue;
        var under = false;
        for (k = 0; k < this.tiles.length; k++) if (k !== i && this.tiles[k].gx === t.gx && this.tiles[k].gz === t.gz && this.tiles[k].h < t.h) under = true;
        var cr = this.corner(i);
        if (under || th.supportMode === "pillar") {
          if (!under) for (y = 0; y < t.h; y++) out.push([cr[0] + 1, O[1] + y, cr[1] + 1, th.support]);
          continue;
        }
        for (var x = 0; x < 3; x++) for (var z = 0; z < 3; z++) for (y = 0; y < t.h; y++) out.push([cr[0] + x, O[1] + y, cr[1] + z, th.support]);
      }
    }
    for (k = 0; k < this.links.length; k++) {
      var pc = this.pathCells(this.links[k]);
      for (i = 0; i < pc.length; i++) out.push([pc[i][0], pc[i][1], pc[i][2], th.path]);
    }
    for (i = 0; i < this.tiles.length; i++) out = out.concat(this.tileCells(i));
    return out;
  },
  build: function (onDone) {
    var self = this;
    this.ready = false;
    this.built = this.stage.key;
    BP.World.buildLayer("board", this.cells(), function () { self.ready = true; if (onDone) onDone(); });
  },
  paint: function (i) {
    var cells = this.tileCells(i);
    for (var k = 0; k < cells.length; k++) BP.World.setBase("board", cells[k][0], cells[k][1], cells[k][2], cells[k][3]);
  },

  // ---- doors (block mesh per locked link) ----
  drawDoors: function () {
    var self = this;
    this.links.forEach(function (lk) { if (lk.lock) self.door(lk, true); });
  },
  door: function (lk, closed) {
    var key = "door:" + lk.id;
    if (!closed) { BP.Mesh.clear(key); return; }
    var p = this.pathCells(lk)[0], A = this.tiles[lk.a], B = this.tiles[lk.b];
    var sx = B.gz !== A.gz ? 1 : 0, sz = B.gx !== A.gx ? 1 : 0, cells = [];
    for (var k = -1; k <= 1; k++) for (var y = 1; y <= 2; y++) cells.push([p[0] + sx * k, p[1] + y, p[2] + sz * k, this.stage.theme.door]);
    BP.Mesh.draw(key, cells);
  },

  // ---- stars ----
  beaconCells: function (i, fake) {
    var c = this.corner(i), x = c[0] + 1, z = c[1] + 1, y = this.O[1] + this.topH(i) + 11, out = [];
    for (var k = -2; k <= 2; k++) { out.push([x + k, y, z, "GOLD"]); if (k) out.push([x, y, z + k, "GOLD"]); }
    out.push([x, y + 1, z, "GOLD"]); out.push([x, y - 1, z, "GOLD"]); out.push([x, y + 2, z, "YELLOW"]);
    return out;
  },
  freeCandidates: function (exclude) {
    var occupied = {};
    BP.G.slots.forEach(function (s) { occupied[s.tile] = true; });
    var self = this, all = [];
    this.tiles.forEach(function (t, i) { if (t.tags.starc && exclude.indexOf(i) < 0) all.push(i); });
    var free = all.filter(function (i) { return !occupied[i]; });
    return free.length ? free : (all.length ? all : [0]);
  },
  // Place (or move) every star. Double-star stages get 1 real + 1 fake.
  placeStars: function () {
    var old = this.starTiles(), i;
    var n = this.stage.doubleStar ? 2 : 1, picks = [], pool = this.freeCandidates(old);
    for (i = 0; i < n; i++) {
      if (!pool.length) pool = this.freeCandidates(picks);
      var t = BP.pick(pool);
      picks.push(t);
      pool = pool.filter(function (x) { return x !== t; });
    }
    var fakeIdx = n === 2 ? BP.rand(0, 1) : -1;
    this.stars = picks.map(function (t, k) { return { tile: t, fake: k === fakeIdx }; });
    this.redrawStars(old);
  },
  // move one star (the fake after it exploded)
  moveStar: function (star) {
    var old = this.starTiles();
    var pool = this.freeCandidates(old);
    star.tile = BP.pick(pool);
    this.redrawStars(old);
  },
  redrawStars: function (old) {
    var i;
    for (i = 0; i < old.length; i++) this.paint(old[i]);
    this.unstar();
    for (i = 0; i < this.stars.length; i++) {
      this.paint(this.stars[i].tile);
      if (!this.starMesh(i, this.stars[i].tile)) BP.Mesh.draw("star" + i, this.beaconCells(this.stars[i].tile));
    }
    this.computeDist();
  },
  // spinning gold block + light pillar (2 mesh entities per star)
  starMesh: function (i, tile) {
    var c = this.center(tile), base = this.O[1] + this.topH(tile) + 1;
    var id = BP.Mesh.ent("star" + i, "BloxdBlock", { blockName: "Block of Gold", size: 1.6, autoRotate: true }, [c[0], base + 9, c[2]], null, "star");
    if (id === null) return false;
    BP.Mesh.entSetting(id, "nameTagInfo", {
      content: [{ str: "STAR", style: { color: "#ffd94a", fontWeight: "bold", fontSize: "30px" } }],
      backgroundColor: "rgba(60,40,0,0.7)", border: { colour: "#ffd94a", style: "glow" }
    });
    BP.Mesh.ent("beam" + i, "Box", { width: 0.45, height: 8, depth: 0.45, diffuseColor: [255, 236, 140], emissiveColor: [255, 210, 70] }, [c[0], base + 4, c[2]], null, "star");
    return true;
  },
  unstar: function () {
    BP.Mesh.clear("star0"); BP.Mesh.clear("star1");
    BP.Mesh.removeByTag("star");
  },
  clearStars: function () {
    var old = this.starTiles();
    this.stars = [];
    for (var i = 0; i < old.length; i++) this.paint(old[i]);
    this.unstar();
  },

  // ---- traps ----
  setTrap: function (tile, owner, type) {
    this.traps[tile] = { owner: owner, type: type };
    var c = this.corner(tile);
    BP.Mesh.draw("trap:" + tile, [[c[0] + 1, this.O[1] + this.tiles[tile].h + 1, c[1] + 1, type === "coin_trap" ? "RED" : "MAGENTA"]]);
  },
  takeTrap: function (tile) {
    var t = this.traps[tile];
    delete this.traps[tile];
    BP.Mesh.clear("trap:" + tile);
    return t;
  }
};

// --------------------------------------------------------------------
// Game state
// --------------------------------------------------------------------
BP.G = {
  phase: "boot", slots: [], order: [], turn: 1, maxTurns: 10, cur: 0, active: -1,
  moveLeft: 0, status: null, sub: null, progressT: 0, st: {}, voteEnd: 0, stageKey: null
};

BP.Game = {
  mark: function () { BP.G.progressT = BP.now; },
  slotOfPid: function (pid) {
    var S = BP.G.slots;
    for (var i = 0; i < S.length; i++) if (!S[i].cpu && S[i].pid === pid) return S[i];
    return null;
  },
  activeSlot: function () { var G = BP.G; return G.active >= 0 ? G.slots[G.active] : null; },
  inGame: function () { var p = BP.G.phase; return p === "play" || p === "minigame" || p === "results"; },
  isLastTurns: function () {
    var G = BP.G;
    return BP.Game.inGame() && G.turn > G.maxTurns - BP.CFG.LAST_TURNS_BONUS && G.turn <= G.maxTurns;
  },
  ranking: function () {
    var arr = BP.G.slots.slice().sort(function (a, b) { return (b.stars - a.stars) || (b.coins - a.coins) || (a.idx - b.idx); });
    return arr.map(function (s) {
      var better = arr.filter(function (o) { return o.stars > s.stars || (o.stars === s.stars && o.coins > s.coins); }).length;
      return { slot: s, rank: better + 1 };
    });
  },
  addCoins: function (slot, n) {
    var before = slot.coins;
    slot.coins = Math.max(0, slot.coins + n);
    if (slot.coins > slot.maxCoins) slot.maxCoins = slot.coins;
    return slot.coins - before;
  },
  // move coins between players, returns the amount moved
  transfer: function (from, to, n) {
    var m = Math.min(n, from.coins);
    from.coins -= m;
    BP.Game.addCoins(to, m);
    return m;
  },
  starPrice: function () { var p = BP.gim("starPrice"); return typeof p === "number" ? p : BP.CFG.STAR_PRICE; },
  label: function (slot) {
    return function (lang) { return BP.charName(lang, slot.char) + " (" + (slot.cpu ? "CPU" : BP.playerName(slot.pid)) + ")"; };
  },
  pieceKey: function (slot) { return "piece:" + slot.idx; },
  placePiece: function (slot) {
    BP.Mesh.movePiece(this.pieceKey(slot), BP.Board.slotPos(slot.tile, slot.idx));
  },
  warp: function (slot, tile) {
    slot.tile = tile;
    this.placePiece(slot);
    BP.Cam.focusTurn(slot);
  },
  rivals: function (slot) { return BP.G.slots.filter(function (s) { return s !== slot; }); },
  bigTo: function (slot, key, args) { if (!slot.cpu) BP.UI.big(slot.pid, BP.t(slot.pid, key, args)); }
};

// --------------------------------------------------------------------
// Dice: big 5x5x5 block dice floating above the active piece.
// --------------------------------------------------------------------
BP.PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

BP.Dice = {
  a: null,
  tags: {},

  begin: function (slot, onDone) {
    this.a = { slot: slot, n: 1, bonus: 0, fixed: 0, rolling: true, busy: false, frameT: 0, t0: BP.now, cpuAt: 0, itemUsed: false, onDone: onDone, wait: !slot.cpu, noMenuT: 0 };
    BP.Game.mark();
    if (slot.cursed) BP.UI.sayAll("cursed_notice", [BP.Game.label(slot)], "#c080ff");
    if (slot.cpu) {
      var plan = BP.AI.useItem(slot);
      if (plan) BP.Items.use(slot, plan.key, plan.target);
    } else {
      BP.Game.bigTo(slot, "your_turn_big");
      this.turnMenu(slot);
    }
    this.drawRolling();
  },
  // human turn menu: dice / item / map (3D panels, see BP.MeshUI)
  turnMenu: function (slot) {
    var a = this.a, self = this;
    if (!a || a.slot !== slot || !a.wait) return;
    var canItem = slot.items.length > 0 && !a.itemUsed;
    BP.Menu.open(slot, {
      title: ["menu_turn"], def: 0, kind: "turn",
      opts: [
        { v: "dice", label: ["opt_dice"] },
        { v: "item", label: [canItem ? "opt_item" : "opt_item_none", [slot.items.length]] },
        { v: "map", label: ["opt_map"] }
      ],
      cpu: function () { return "dice"; },
      onPick: function (v) {
        if (self.a !== a) return;
        a.noMenuT = BP.now;
        if (v === "item") { if (canItem) BP.Items.openMenu(slot); return; }
        if (v === "map") {
          if (!slot.cpu) BP.UI.chat(slot.pid, BP.t(slot.pid, "map_hint"), "#aaddff");
          BP.Cam.overview(BP.CFG.MAP_VIEW_MS, function () { if (self.a === a) a.noMenuT = BP.now; });
          return;
        }
        a.wait = false;
        a.t0 = BP.now;
        BP.Game.bigTo(slot, "dice_go_big");
        self.drawRolling();
      }
    });
  },
  reset: function () { this.a = null; this.hideAll(); },
  hideAll: function () { BP.Mesh.removeByTag("dice"); BP.Mesh.clear("dice"); this.tags = {}; },

  // ---- mesh dice: spinning Box entities with the number as a name tag ----
  meshDice: function (tile, nums, col, spin) {
    var B = BP.Board, c = B.center(tile), y = B.O[1] + B.topH(tile) + BP.CFG.DICE_Y + 1, k;
    for (k = 0; k < nums.length; k++) {
      var key = "dice" + k;
      var id = BP.Mesh.ent(key, "Box", {
        width: 2.2, height: 2.2, depth: 2.2, diffuseColor: col,
        emissiveColor: [Math.floor(col[0] * 0.4), Math.floor(col[1] * 0.4), Math.floor(col[2] * 0.4)], autoRotate: !!spin
      }, [c[0] + (k - (nums.length - 1) / 2) * 3, y, c[2]], null, "dice");
      if (id === null) { BP.Mesh.removeByTag("dice"); this.tags = {}; return false; }
      var str = String(nums[k]);
      if (this.tags[key] !== id + ":" + str) {
        this.tags[key] = id + ":" + str;
        BP.Mesh.entSetting(id, "nameTagInfo", {
          content: [{ str: str, style: { color: "#1a1a1a", fontWeight: "bold", fontSize: "44px" } }],
          backgroundColor: "rgba(255,255,255,0.92)", border: { colour: "#ffd94a", style: "glow" }
        });
      }
    }
    for (k = nums.length; k < 3; k++) { BP.Mesh.removeEnt("dice" + k); delete this.tags["dice" + k]; }
    BP.Mesh.clear("dice");
    return true;
  },
  colorOf: function (shell) {
    return { WHITE: [245, 245, 245], ORANGE: [255, 160, 60], PURPLE: [170, 90, 230], GOLD: [255, 215, 60] }[shell] || [245, 245, 245];
  },
  show: function (tile, nums, shell, spin) {
    if (this.meshDice(tile, nums, this.colorOf(shell), spin)) return;
    this.drawCubes(tile, nums.length, function (k) { var v = Math.max(1, Math.min(6, nums[k])); return [v, v, v, v, v]; }, shell);
  },

  // ---- block dice (fallback when mesh entities are unavailable) ----
  cubeCells: function (cx, cz, by, faces, shell) {
    var out = [];
    for (var x = 0; x < 5; x++) for (var y = 0; y < 5; y++) for (var z = 0; z < 5; z++) {
      if (!(x === 0 || x === 4 || y === 0 || y === 4 || z === 0 || z === 4)) continue;
      var v = 0, r = -1, c = -1, inX = x >= 1 && x <= 3, inY = y >= 1 && y <= 3, inZ = z >= 1 && z <= 3;
      if (y === 4 && inX && inZ) { v = faces[0]; r = z - 1; c = x - 1; }
      else if (x === 0 && inY && inZ) { v = faces[1]; r = 3 - y; c = z - 1; }
      else if (x === 4 && inY && inZ) { v = faces[2]; r = 3 - y; c = 3 - z; }
      else if (z === 0 && inX && inY) { v = faces[3]; r = 3 - y; c = 3 - x; }
      else if (z === 4 && inX && inY) { v = faces[4]; r = 3 - y; c = x - 1; }
      var pip = v > 0 && BP.PIPS[v].indexOf(r * 3 + c) >= 0;
      out.push([cx - 2 + x, by + y, cz - 2 + z, pip ? "BLACK" : shell]);
    }
    return out;
  },
  drawCubes: function (tile, n, faceFn, shell) {
    var B = BP.Board, c = B.corner(tile), by = B.O[1] + B.topH(tile) + BP.CFG.DICE_Y, cells = [];
    for (var k = 0; k < n; k++) {
      var off = Math.round((k - (n - 1) / 2) * 6);
      cells = cells.concat(this.cubeCells(c[0] + 1 + off, c[1] + 1, by, faceFn(k), shell));
    }
    BP.Mesh.draw("dice", cells);
  },

  drawRolling: function () {
    var a = this.a;
    if (!a) return;
    if (a.wait) { this.hideAll(); return; }
    if (a.fixed) { this.show(a.slot.tile, [a.fixed], "GOLD", true); return; }
    var hi = a.slot.cursed ? 3 : 6, nums = [];
    for (var k = 0; k < a.n; k++) nums.push(BP.rand(1, hi));
    this.show(a.slot.tile, nums, a.slot.cursed ? "PURPLE" : (a.bonus > 0 ? "ORANGE" : "WHITE"), true);
  },
  counter: function (slot, rem) {
    if (rem <= 0) { this.hideAll(); return; }
    this.show(slot.tile, [rem], rem > 6 ? "ORANGE" : "WHITE", false);
  },
  hit: function () {
    var a = this.a;
    if (!a || !a.rolling || a.busy || a.wait) return;
    a.rolling = false;
    var vals = [], total = a.bonus, hi = a.slot.cursed ? 3 : 6;
    if (a.fixed) { vals = [a.fixed]; total += a.fixed; }
    else for (var k = 0; k < a.n; k++) { vals.push(BP.rand(1, hi)); total += vals[k]; }
    a.slot.cursed = false;
    this.show(a.slot.tile, vals, "WHITE", false);
    var detail = vals.join("+") + (a.bonus ? "+" + a.bonus : "");
    BP.UI.sayAll("dice_result", [BP.Game.label(a.slot), total, detail], BP.SLOT_COLORS[a.slot.idx]);
    BP.Game.bigTo(a.slot, "dice_big", [total]);
    BP.Game.mark();
    var self = this, done = a.onDone, slot = a.slot;
    BP.Sched.after(1000, function () {
      if (self.a !== a) return;
      self.a = null;
      self.counter(slot, total);
      done(total);
    });
  },
  tick: function () {
    var a = this.a;
    if (!a || !a.rolling) return;
    if (BP.now - a.frameT >= BP.CFG.DICE_FRAME_MS) { a.frameT = BP.now; if (!a.wait) this.drawRolling(); }
    if (a.busy || BP.Menu.isOpen(a.slot)) { a.noMenuT = BP.now; return; }
    if (a.wait) {
      // back to the turn menu after an item menu, an item effect or the map view
      if (!BP.Cam.over && BP.now - a.noMenuT > 300) this.turnMenu(a.slot);
      return;
    }
    if (a.slot.cpu) {
      if (!a.cpuAt) a.cpuAt = BP.now + BP.rand(BP.CFG.CPU_HIT_MS[0], BP.CFG.CPU_HIT_MS[1]);
      if (BP.now >= a.cpuAt) this.hit();
    } else if (BP.now - a.t0 > BP.CFG.HUMAN_DICE_TIMEOUT) {
      this.hit();
    }
  }
};

// --------------------------------------------------------------------
// Movement (branches, key doors, tide links, reverse running)
// --------------------------------------------------------------------
BP.Move = {
  run: function (slot, steps, done) {
    var st = { slot: slot, rem: steps, done: done, reverse: !!slot.reverse };
    BP.G.moveLeft = steps;
    BP.Dice.counter(slot, steps);
    this.step(st);
  },
  step: function (st) {
    var slot = st.slot;
    BP.G.moveLeft = st.rem;
    BP.Game.mark();
    if (st.rem <= 0) { BP.Dice.counter(slot, 0); st.done(); return; }
    var routes = BP.Board.routes(slot.tile, st.reverse);
    var hasKey = slot.items.indexOf("key") >= 0;
    var choices = routes.filter(function (r) { return !r.lock || hasKey; });
    if (!choices.length) choices = routes.filter(function (r) { return !r.lock; });
    if (!choices.length) { st.rem = 0; this.step(st); return; }
    if (choices.length === 1 && !choices[0].lock) { this.hop(st, choices[0]); return; }
    var from = slot.tile;
    BP.G.status = ["st_branch", [BP.Game.label(slot)]];
    BP.Menu.open(slot, {
      title: ["menu_branch", [st.rem]],
      opts: choices.map(function (r, i) {
        return {
          v: i, label: function (lang) {
            var s = BP.tl(lang, BP.Board.dirKey(from, r.to)) + " " + BP.tl(lang, "dist_star", [BP.Board.starDist(r.to) + 1]);
            return r.lock ? BP.tl(lang, "opt_door") + " " + s : s;
          }
        };
      }),
      cpu: function () { return BP.AI.branch(slot, choices); },
      onPick: function (i) { BP.G.status = ["st_moving", [BP.Game.label(slot)]]; BP.Move.hop(st, choices[i]); }
    });
  },
  hop: function (st, route) {
    var slot = st.slot, key = BP.Game.pieceKey(slot), to = route.to;
    if (route.lock) {
      var ki = slot.items.indexOf("key");
      if (ki >= 0) slot.items.splice(ki, 1);
      slot.itemsUsed++;
      BP.UI.sayAll("door_open", [BP.Game.label(slot)], "#ffd700");
      BP.Board.door(route.link, false);
    }
    var from = BP.Mesh.piecePos(key) || BP.Board.slotPos(slot.tile, slot.idx);
    var dest = BP.Board.slotPos(to, slot.idx), n = BP.CFG.HOP_SUBSTEPS;
    var arc = BP.gim("hopArc", to) || 1.2, dt = BP.CFG.STEP_MS / n * (arc > 2 ? 1.4 : 1);
    var sub = function (k) {
      var t = k / n;
      BP.Mesh.movePiece(key, [from[0] + (dest[0] - from[0]) * t, from[1] + (dest[1] - from[1]) * t + Math.sin(Math.PI * t) * arc, from[2] + (dest[2] - from[2]) * t]);
    };
    for (var k = 1; k < n; k++) BP.Sched.after(dt * k, (function (kk) { return function () { sub(kk); }; })(k));
    BP.Sched.after(dt * n, function () {
      BP.Mesh.movePiece(key, dest);
      if (route.lock) BP.Board.door(route.link, true);
      slot.tile = to;
      slot.traveled++;
      st.rem--;
      BP.G.moveLeft = st.rem;
      BP.Dice.counter(slot, st.rem);
      BP.Cam.follow(slot);
      BP.Events.pass(slot, to, function () { BP.Move.step(st); });
    });
  }
};

// --------------------------------------------------------------------
// Roulette: spins through options in the HUD, then calls done(index).
// --------------------------------------------------------------------
BP.Roulette = {
  spin: function (titleKey, labels, done, pickIdx) {
    var G = BP.G, k = 0, frames = Math.max(8, Math.floor(BP.CFG.ROULETTE_MS / 120));
    var res = (pickIdx === undefined || pickIdx === null) ? BP.rand(0, labels.length - 1) : pickIdx;
    BP.Game.mark();
    var frame = function () {
      var cur = k < frames - 1 ? (k % labels.length) : res;
      G.sub = ["roulette", [function (l) { return BP.tl(l, titleKey); }, labels[cur]]];
      k++;
      if (k < frames) { BP.Sched.after(120, frame); return; }
      BP.Game.mark();
      BP.Sched.after(500, function () { done(res); });
    };
    frame();
  }
};

// --------------------------------------------------------------------
// Mini games (registry). After every full round, and on VS tiles.
// game: { key, start(st), tick(st), input(st, slot, alt), lower(st, lang, mine) }
// --------------------------------------------------------------------
BP.MG = {
  cur: null,
  games: {},
  pool: [],
  register: function (g, inPool) { this.games[g.key] = g; if (inPool) this.pool.push(g.key); },
  nameFn: function (key) { return function (lang) { return BP.tl(lang, "mg_" + key); }; },

  // opt.pot (VS): winner(s) take the pot instead of the normal payout
  run: function (done, opt) {
    var G = BP.G;
    G.phase = "minigame";
    G.moveLeft = 0;
    BP.Game.mark();
    var key = this.pool.length ? BP.pick(this.pool) : "bonus";
    this.cur = { g: this.games[key], key: key, st: { t0: BP.now }, done: done, over: false, pot: opt && opt.pot };
    G.status = ["st_minigame", [this.nameFn(key)]];
    BP.UI.bigAll(opt && opt.pot ? "vs_banner" : "mg_banner", [this.nameFn(key)]);
    BP.UI.sayAll("mg_rules_" + key, [], "#aaddff");
    var cur = this.cur;
    BP.Sched.after(2500, function () {
      if (BP.MG.cur !== cur) return;
      try { cur.g.start(cur.st); } catch (e) { BP.err("mg.start", e); BP.MG.finish([5, 5, 5, 5], true); }
    });
  },
  finish: function (gains, noWins) {
    var cur = this.cur;
    if (!cur || cur.over) return;
    cur.over = true;
    var S = BP.G.slots, best = 0, i;
    for (i = 0; i < S.length; i++) best = Math.max(best, gains[i] || 0);
    if (cur.pot) {
      var winners = S.filter(function (s, k) { return best > 0 && (gains[k] || 0) === best; });
      if (!winners.length) winners = S.slice();
      var share = Math.floor(cur.pot / winners.length);
      gains = S.map(function (s) { return winners.indexOf(s) >= 0 ? share : 0; });
      BP.UI.sayAll("vs_result", [function (l) { return winners.map(function (w) { return BP.Game.label(w)(l); }).join(" / "); }, share], "#ffa040");
    }
    for (i = 0; i < S.length; i++) {
      var g = gains[i] || 0;
      BP.Game.addCoins(S[i], g);
      BP.UI.sayAll("mg_gain", [BP.Game.label(S[i]), g], BP.SLOT_COLORS[i]);
    }
    if (!noWins && best > 0) {
      for (i = 0; i < S.length; i++) if ((gains[i] || 0) === Math.max.apply(null, gains)) {
        S[i].mgWins++;
        BP.UI.bigAll("mg_winner", [BP.Game.label(S[i])]);
      }
    }
    BP.Game.mark();
    BP.Sched.after(3000, function () {
      if (BP.MG.cur !== cur) return;
      BP.MG.cur = null;
      BP.G.phase = "play";
      cur.done();
    });
  },
  input: function (slot, alt) {
    var c = this.cur;
    if (c && !c.over && c.g.input) { try { c.g.input(c.st, slot, alt); } catch (e) { BP.err("mg.input", e); } }
  },
  tick: function () {
    var c = this.cur;
    if (c && !c.over && c.g.tick) { try { c.g.tick(c.st); } catch (e) { BP.err("mg.tick", e); } }
  },
  upper: function (lang) { return this.cur ? BP.tl(lang, "mg_" + this.cur.key) : ""; },
  lower: function (lang, mine) {
    var c = this.cur;
    if (!c) return "";
    if (c.g.lower) { try { return c.g.lower(c.st, lang, mine); } catch (e) { BP.err("mg.lower", e); } }
    return BP.tl(lang, "mg_rules_" + c.key);
  },
  payout: function (scores, table) {
    var gains = [];
    for (var i = 0; i < scores.length; i++) {
      var better = 0;
      for (var j = 0; j < scores.length; j++) if (scores[j] > scores[i]) better++;
      gains.push(table[better] || 0);
    }
    return gains;
  }
};

// Click Rush: click as fast as you can for 6 seconds.
BP.MG.register({
  key: "rush",
  start: function (st) {
    st.count = [0, 0, 0, 0];
    st.target = BP.G.slots.map(function (s) { return s.cpu ? BP.AI.rushTarget() : 0; });
    st.phase = "ready";
    [3, 2, 1].forEach(function (n, k) { BP.Sched.after(k * 900, function () { BP.UI.bigAll("count_n", [n]); }); });
    BP.Sched.after(2700, function () { st.phase = "go"; st.goT = BP.now; BP.UI.bigAll("count_go", []); });
    BP.Sched.after(2700 + 6000, function () { st.phase = "end"; BP.MG.finish(BP.MG.payout(st.count, [10, 5, 2, 0])); });
  },
  tick: function (st) {
    if (st.phase !== "go") return;
    var S = BP.G.slots, f = Math.min(1, (BP.now - st.goT) / 6000);
    for (var i = 0; i < S.length; i++) if (S[i].cpu) st.count[i] = Math.max(st.count[i], Math.floor(st.target[i] * f));
  },
  input: function (st, slot) { if (st.phase === "go" && !slot.cpu) st.count[slot.idx]++; },
  lower: function (st, lang) {
    if (st.phase !== "go") return BP.tl(lang, "mg_rules_rush");
    var left = Math.max(0, Math.ceil((6000 - (BP.now - st.goT)) / 1000)), parts = [];
    for (var i = 0; i < BP.G.slots.length; i++) parts.push("P" + (i + 1) + ":" + st.count[i]);
    return BP.tl(lang, "time_left", [left]) + "  " + parts.join("  ");
  }
}, true);

// Lucky Box: pick one of 4 boxes; coins hidden inside.
BP.MG.register({
  key: "boxes",
  start: function (st) {
    st.vals = BP.shuffle([10, 5, 2, 0]);
    st.picks = {};
    var S = BP.G.slots;
    var check = function () {
      if (Object.keys(st.picks).length < S.length || st.revealed) return;
      st.revealed = true;
      BP.Sched.after(800, function () {
        BP.UI.sayAll("box_reveal", [st.vals[0], st.vals[1], st.vals[2], st.vals[3]], "#ffe066");
        var gains = S.map(function (s) { return st.vals[st.picks[s.idx]]; });
        BP.Sched.after(1200, function () { BP.MG.finish(gains); });
      });
    };
    S.forEach(function (s) {
      BP.Menu.open(s, {
        title: ["menu_box"], timeout: 12000,
        opts: [0, 1, 2, 3].map(function (b) { return { v: b, label: ["box_name", ["ABCD".charAt(b)]] }; }),
        def: BP.rand(0, 3),
        cpu: function () { return BP.AI.box(); },
        onPick: function (b) { st.picks[s.idx] = b; check(); }
      });
    });
  },
  lower: function (st, lang) { return BP.tl(lang, "box_wait", [Object.keys(st.picks || {}).length, BP.G.slots.length]); }
}, true);

// Coin Bonus: fallback, everybody gets 5.
BP.MG.register({
  key: "bonus",
  start: function () { BP.Sched.after(500, function () { BP.MG.finish([5, 5, 5, 5], true); }); }
}, false);

// --------------------------------------------------------------------
// Results: 2-3 random bonus stars out of 5, ranking, winner podium.
// --------------------------------------------------------------------
BP.BONUS = [
  ["bonus_mg", function (s) { return s.mgWins; }],
  ["bonus_coin", function (s) { return s.maxCoins; }],
  ["bonus_happen", function (s) { return s.happenCount; }],
  ["bonus_item", function (s) { return s.itemsUsed; }],
  ["bonus_travel", function (s) { return s.traveled; }]
];
BP.Results = {
  run: function () {
    var G = BP.G;
    G.phase = "results";
    G.active = -1;
    G.moveLeft = 0;
    G.status = ["st_results", []];
    G.sub = null;
    BP.Menu.clear();
    BP.Dice.reset();
    BP.Game.mark();
    BP.UI.bigAll("res_banner", []);
    BP.UI.sayAll("res_banner", [], "#ffd94a");
    var picks = BP.shuffle(BP.BONUS).slice(0, BP.rand(2, 3));
    BP.UI.sayAll("bonus_count", [picks.length], "#ffe680");
    var t = 2500;
    picks.forEach(function (b) {
      BP.Sched.after(t, function () { BP.Results.giveBonus(b[0], b[1]); });
      t += 2600;
    });
    BP.Sched.after(t, function () {
      var rk = BP.Game.ranking();
      for (var i = rk.length - 1, k = 0; i >= 0; i--, k++) {
        (function (r, delay) {
          BP.Sched.after(delay, function () {
            BP.UI.sayAll("res_rank", [function (l) { return BP.rankLabel(l, r.rank); }, BP.Game.label(r.slot), r.slot.stars, r.slot.coins], BP.SLOT_COLORS[r.slot.idx]);
          });
        })(rk[i], k * 1500);
      }
      BP.Sched.after(rk.length * 1500 + 500, function () { BP.Results.crown(rk); });
    });
  },
  giveBonus: function (key, fn) {
    var S = BP.G.slots, best = 0, i;
    var nm = function (l) { return BP.tl(l, key); };
    BP.UI.bigAll("bonus_big", [nm]);
    BP.UI.sayAll("bonus_desc", [nm, function (l) { return BP.tl(l, key + "_d"); }], "#ffe680");
    for (i = 0; i < S.length; i++) best = Math.max(best, fn(S[i]));
    if (best <= 0) { BP.UI.sayAll("bonus_none", [nm], "#ffe680"); return; }
    for (i = 0; i < S.length; i++) if (fn(S[i]) === best) {
      S[i].stars++;
      BP.UI.sayAll("bonus_star", [nm, BP.Game.label(S[i])], "#ffe680");
    }
  },
  crown: function (rk) {
    var O = BP.Board.O, p = BP.Board.stage.podium, px = O[0] + p[0], pz = O[2] + p[1], cells = [];
    for (var x = -1; x <= 1; x++) for (var z = -1; z <= 1; z++) for (var y = 0; y < 3; y++) cells.push([px + x, O[1] + y, pz + z, y === 2 ? "GOLD" : "YELLOW"]);
    BP.Mesh.draw("podium", cells);
    var winners = rk.filter(function (r) { return r.rank === 1; });
    var spots = [[0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]];
    winners.forEach(function (r, i) {
      BP.Mesh.movePiece(BP.Game.pieceKey(r.slot), [px + 0.5 + spots[i][0], O[1] + 3.05, pz + 0.5 + spots[i][1]]);
    });
    BP.Cam.focus(px + 0.5, pz + 0.5, BP.CFG.CAM_MIN_H, 3);
    var names = function (l) { return winners.map(function (r) { return BP.Game.label(r.slot)(l); }).join(" / "); };
    BP.UI.bigAll("res_winner", [names]);
    BP.UI.sayAll("res_winner", [names], "#ffd94a");
    BP.G.status = ["st_winner", [names]];
    BP.Sched.after(15000, function () { BP.Flow.toLobby(); });
  }
};

// --------------------------------------------------------------------
// Flow: lobby -> vote -> build -> rounds -> mini game -> results -> lobby
// --------------------------------------------------------------------
BP.Flow = {
  fallT: 0,

  // START pressed in the lobby: open the stage vote.
  openVote: function (pid) {
    var G = BP.G;
    if (G.phase !== "lobby") return;
    if (!BP.Lobby.built || BP.World.busy()) {
      if (pid !== undefined && pid !== null) BP.UI.chat(pid, BP.t(pid, "still_building"), "#ffb060");
      return;
    }
    G.phase = "vote";
    G.voteEnd = BP.now + BP.CFG.VOTE_MS;
    BP.UI.bigAll("vote_open", [Math.round(BP.CFG.VOTE_MS / 1000)]);
    BP.UI.sayAll("vote_open_info", [], "#aaddff");
  },
  tallyVote: function () {
    var counts = {}, best = [], max = 0, k;
    var hum = BP.Lobby.activeHumans();
    hum.forEach(function (p) { var v = BP.Lobby.votes[p]; if (v) counts[v] = (counts[v] || 0) + 1; });
    for (k in counts) { if (counts[k] > max) { max = counts[k]; best = [k]; } else if (counts[k] === max) best.push(k); }
    var key = best.length ? BP.pick(best) : BP.pick(BP.STAGE_ORDER);
    BP.UI.sayAll(max ? "vote_result" : "vote_random", [function (l) { return BP.tl(l, "stage_" + key); }, max], "#ffe066");
    BP.UI.bigAll("stage_banner", [function (l) { return BP.tl(l, "stage_" + key); }]);
    this.prepare(key);
  },
  // generate + build the chosen board, then start
  prepare: function (key) {
    var G = BP.G;
    G.phase = "building";
    G.stageKey = key;
    BP.Board.clearStars();
    BP.Board.generate(key);
    BP.Board.build(function () { BP.Flow.start(); });
    BP.Game.mark();
  },

  start: function () {
    var G = BP.G, L = BP.Lobby;
    if (G.phase !== "building") return;
    var hum = L.activeHumans(), used = {}, i;
    for (i = 0; i < hum.length; i++) {
      var k = L.picks[hum[i]];
      if (k && !used[k]) used[k] = true; else delete L.picks[hum[i]];
    }
    for (i = 0; i < hum.length; i++) {
      if (L.picks[hum[i]]) continue;
      var nk = BP.AI.pickChar(used);
      L.picks[hum[i]] = nk; used[nk] = true;
      BP.UI.chat(hum[i], BP.t(hum[i], "char_auto", [function (l) { return BP.charName(l, nk); }]), "#80ff80");
    }
    BP.Mesh.removeByTag("prev");
    G.slots = [];
    for (i = 0; i < BP.CFG.SLOTS; i++) {
      var human = i < hum.length;
      var ch = human ? L.picks[hum[i]] : BP.AI.pickChar(used);
      used[ch] = true;
      G.slots.push({
        idx: i, pid: human ? hum[i] : null, cpu: !human, char: ch,
        coins: BP.CFG.START_COINS, stars: 0, items: [], tile: BP.Board.startTile,
        mgWins: 0, maxCoins: BP.CFG.START_COINS, happenCount: 0, itemsUsed: 0, traveled: 0,
        halfShop: false, cursed: false, reverse: false
      });
    }
    G.maxTurns = L.turns;
    G.turn = 1; G.cur = 0; G.active = -1; G.moveLeft = 0; G.sub = null; G.st = {};
    G.order = BP.shuffle([0, 1, 2, 3]);
    G.phase = "play";
    BP.Game.mark();
    for (i = 0; i < G.slots.length; i++) {
      var s = G.slots[i];
      BP.Mesh.piece(BP.Game.pieceKey(s), BP.charDef(s.char), BP.Board.slotPos(s.tile, i), null, "piece",
        { text: "P" + (i + 1) + " " + (s.cpu ? "CPU" : BP.playerName(s.pid)), color: BP.SLOT_COLORS[i] });
    }
    BP.Board.drawDoors();
    BP.gim("setup");
    BP.Board.placeStars();
    BP.Cam.focusTurn(G.slots[G.order[0]]);
    G.status = ["st_intro", []];
    BP.UI.bigAll("game_start", [function (l) { return BP.tl(l, "stage_" + G.stageKey); }, G.maxTurns]);
    BP.UI.sayAll("game_start", [function (l) { return BP.tl(l, "stage_" + G.stageKey); }, G.maxTurns], "#ffd94a");
    BP.UI.sayAll("gimmick_" + G.stageKey, [], "#aaddff");
    for (i = 0; i < G.order.length; i++) {
      BP.UI.sayAll("order_line", [i + 1, BP.Game.label(G.slots[G.order[i]])], BP.SLOT_COLORS[G.order[i]]);
    }
    BP.Sched.after(4000, function () { BP.Flow.round(); });
  },

  round: function () {
    var G = BP.G;
    if (G.phase !== "play") return;
    G.cur = 0;
    G.active = -1;
    BP.Game.mark();
    G.status = ["st_turn", [G.turn, G.maxTurns]];
    BP.UI.bigAll("turn_banner", [G.turn, G.maxTurns]);
    var delay = 1800;
    if (G.turn === G.maxTurns - BP.CFG.LAST_TURNS_BONUS + 1 && G.maxTurns > BP.CFG.LAST_TURNS_BONUS) {
      BP.Sched.after(1600, function () {
        BP.UI.bigAll("last_banner", [BP.CFG.LAST_TURNS_BONUS]);
        BP.UI.sayAll("last_banner", [BP.CFG.LAST_TURNS_BONUS], "#ff8060");
      });
      delay = 3600;
    }
    BP.Sched.after(delay, function () {
      BP.Game.mark();
      if (BP.Board.stage.gimmick && BP.Board.stage.gimmick.roundStart) BP.gim("roundStart", function () { BP.Flow.turnOf(); });
      else BP.Flow.turnOf();
    });
  },

  turnOf: function () {
    var G = BP.G;
    if (G.phase !== "play") return;
    var slot = G.slots[G.order[G.cur]];
    G.active = slot.idx;
    G.moveLeft = 0;
    G.sub = null;
    BP.Game.mark();
    BP.Cam.focusTurn(slot);
    G.status = ["st_rolling", [BP.Game.label(slot)]];
    BP.UI.sayAll("turn_of", [BP.Game.label(slot)], BP.SLOT_COLORS[slot.idx]);
    var go = function () { BP.Game.mark(); BP.Dice.begin(slot, function (total) { BP.Flow.move(slot, total); }); };
    if (BP.Board.stage.gimmick && BP.Board.stage.gimmick.turnStart) BP.gim("turnStart", slot, go);
    else go();
  },

  move: function (slot, total) {
    BP.G.status = ["st_moving", [BP.Game.label(slot)]];
    BP.Move.run(slot, total, function () { BP.Flow.land(slot); });
  },

  land: function (slot) {
    BP.G.moveLeft = 0;
    slot.reverse = false;
    BP.Events.land(slot, function () {
      BP.Sched.after(1200, function () { BP.Flow.endTurn(); });
    });
  },

  endTurn: function () {
    var G = BP.G;
    if (G.phase !== "play") return;
    BP.Game.mark();
    G.cur++;
    G.active = -1;
    if (G.cur < G.order.length) { BP.Sched.after(300, function () { BP.Flow.turnOf(); }); return; }
    BP.MG.run(function () { BP.Flow.endRound(); });
  },

  endRound: function () {
    var G = BP.G;
    G.sub = null;
    G.active = -1;
    BP.Game.mark();
    var next = function () {
      G.turn++;
      if (G.turn > G.maxTurns) { BP.Results.run(); return; }
      BP.Flow.round();
    };
    if (BP.Board.stage.gimmick && BP.Board.stage.gimmick.roundEnd) BP.gim("roundEnd", G.turn, next);
    else next();
  },

  // Back to the lobby: delete every mesh/entity, reset state.
  toLobby: function () {
    var G = BP.G;
    BP.Sched.clear();
    BP.Menu.clear();
    BP.Dice.reset();
    BP.MG.cur = null;
    if (BP.Board.stage) BP.gim("cleanup");
    BP.Board.clearStars();
    BP.Board.traps = {};
    BP.Cam.reset();
    BP.Mesh.removeAll();
    G.phase = "lobby"; G.slots = []; G.order = []; G.active = -1; G.status = null; G.sub = null; G.moveLeft = 0; G.st = {};
    BP.Lobby.votes = {};
    var ps = BP.online(), p = BP.Lobby.spawnPos();
    for (var i = 0; i < ps.length; i++) BP.call("setPosition", ps[i], p[0], p[1], p[2]);
    // the finished board is deleted (players are already back in the lobby)
    BP.Board.ready = false;
    BP.World.clearLayer("board");
    BP.UI.sayAll("back_lobby", [], "#aaddff");
    BP.Lobby.refreshPreviews();
  },

  // A human left: their slot becomes a CPU. Nobody left -> lobby.
  playerLeft: function (pid) {
    var G = BP.G;
    if (G.phase === "lobby" || G.phase === "boot") return;
    var s = BP.Game.slotOfPid(pid);
    if (s) { s.cpu = true; s.pid = null; BP.UI.sayAll("left_to_cpu", [BP.Game.label(s)], "#aaaaaa"); }
    var others = BP.online().filter(function (p) { return p !== pid; });
    if (!others.length) this.toLobby();
  },

  tick: function () {
    var G = BP.G;
    if (G.phase === "vote") {
      var hum = BP.Lobby.activeHumans(), all = hum.length > 0 && hum.every(function (p) { return BP.Lobby.votes[p]; });
      if (BP.now >= G.voteEnd || all) this.tallyVote();
    }
    // watchdog: never let the board freeze
    if ((G.phase === "play" || G.phase === "minigame" || G.phase === "building") && BP.now - G.progressT > BP.CFG.WATCHDOG_MS) {
      BP.err("watchdog", "no progress in phase " + G.phase + ", forcing next step");
      BP.Game.mark();
      if (G.phase === "building") { if (!BP.World.busy()) this.start(); return; }
      BP.Sched.clear(); BP.Menu.clear(); BP.Dice.reset();
      if (G.phase === "minigame") { BP.MG.cur = null; G.phase = "play"; this.endRound(); }
      else {
        var act = BP.Game.activeSlot();
        if (act) BP.Game.placePiece(act);
        G.cur = Math.max(G.cur, 0);
        this.endTurn();
      }
    }
    // fall protection
    if (BP.now - this.fallT < 300) return;
    this.fallT = BP.now;
    if (!BP.has("getPosition")) return;
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) {
      var pos = BP.call("getPosition", ps[i]);
      if (!pos) continue;
      if (!BP.Game.inGame()) {
        if (BP.Lobby.built && BP.Lobby.order.indexOf(ps[i]) >= 0 && pos[1] < BP.Lobby.L[1] - 6) {
          var sp = BP.Lobby.spawnPos();
          BP.call("setPosition", ps[i], sp[0], sp[1], sp[2]);
        }
      } else if (BP.Cam.pos && pos[1] < BP.Cam.pos[1] - 4) {
        BP.Cam.place(ps[i]);
      }
    }
  }
};
