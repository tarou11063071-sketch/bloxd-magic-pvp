// ==================================================
// 05_board_core.js
// Board generation, game state, turn flow, dice, movement,
// tile effects, items, star / shop, mini games, results, camera.
// ==================================================

// --------------------------------------------------------------------
// Board
// --------------------------------------------------------------------
BP.Board = {
  O: null, stage: null, tiles: [], nexts: [], D: [], starTile: -1, ready: false,

  load: function (stageKey, O) {
    var st = BP.STAGES[stageKey];
    this.stage = st;
    this.O = O.slice();
    this.tiles = [];
    this.nexts = [];
    for (var i = 0; i < st.tiles.length; i++) {
      this.tiles.push({ gx: st.tiles[i][0], gz: st.tiles[i][1], kind: st.tiles[i][2] });
      this.nexts.push([]);
    }
    for (var a = 0; a < st.loop; a++) this.nexts[a].push((a + 1) % st.loop);
    for (var l = 0; l < st.links.length; l++) this.nexts[st.links[l][0]].push(st.links[l][1]);
    this.computeDist();
    this.starTile = -1;
  },
  computeDist: function () {
    var n = this.tiles.length;
    this.D = [];
    for (var s = 0; s < n; s++) {
      var d = [], q = [s];
      for (var k = 0; k < n; k++) d.push(-1);
      d[s] = 0;
      while (q.length) {
        var u = q.shift(), nx = this.nexts[u];
        for (var j = 0; j < nx.length; j++) if (d[nx[j]] < 0) { d[nx[j]] = d[u] + 1; q.push(nx[j]); }
      }
      this.D.push(d);
    }
  },
  dist: function (a, b) {
    if (a < 0 || b < 0 || !this.D[a]) return 0;
    var v = this.D[a][b];
    return v < 0 ? 99 : v;
  },
  corner: function (i) {
    var t = this.tiles[i], sp = BP.CFG.TILE_SPACING;
    return [this.O[0] + t.gx * sp, this.O[2] + t.gz * sp];
  },
  center: function (i) {
    var c = this.corner(i);
    return [c[0] + 1.5, this.O[1] + 1, c[1] + 1.5];
  },
  slotPos: function (i, s) {
    var c = this.corner(i), off = [[0.5, 0.5], [2.5, 0.5], [0.5, 2.5], [2.5, 2.5]][s % 4];
    return [c[0] + off[0], this.O[1] + 1.05, c[1] + off[1]];
  },
  kindAt: function (i) {
    if (i === this.starTile) return "star";
    return this.tiles[i] ? this.tiles[i].kind : "blue";
  },
  tileCells: function (i) {
    var c = this.corner(i), def = BP.TILES[this.kindAt(i)], out = [];
    for (var x = 0; x < 3; x++) for (var z = 0; z < 3; z++) {
      out.push([c[0] + x, this.O[1], c[1] + z, (x === 1 && z === 1) ? def.center : def.block]);
    }
    return out;
  },
  paint: function (i) {
    var cells = this.tileCells(i);
    for (var k = 0; k < cells.length; k++) BP.World.set(cells[k][0], cells[k][1], cells[k][2], cells[k][3]);
  },
  buildCells: function () {
    var O = this.O, st = this.stage, sp = BP.CFG.TILE_SPACING, cells = [], x, z, i;
    var w = st.size[0] * sp + 2, h = st.size[1] * sp + 2, y = O[1];
    for (x = -4; x <= w + 1; x++) for (z = -4; z <= h + 1; z++) {
      cells.push([O[0] + x, y - 1, O[2] + z, "GRASS"]);
      if (x === -4 || z === -4 || x === w + 1 || z === h + 1) cells.push([O[0] + x, y, O[2] + z, "LEAVES"]);
    }
    for (i = 0; i < st.ponds.length; i++) {
      var p = st.ponds[i];
      for (x = p[0]; x <= p[2]; x++) for (z = p[1]; z <= p[3]; z++) cells.push([O[0] + x, y - 1, O[2] + z, "POND"]);
    }
    for (i = 0; i < st.trees.length; i++) {
      var tx = O[0] + st.trees[i][0], tz = O[2] + st.trees[i][1], k;
      for (k = 0; k < 4; k++) cells.push([tx, y + k, tz, "LOG"]);
      // max height y+4: the dice (y+5 and up) never overlaps a tree
      for (x = -1; x <= 1; x++) for (z = -1; z <= 1; z++) {
        if (x || z) cells.push([tx + x, y + 3, tz + z, "LEAVES"]);
        cells.push([tx + x, y + 4, tz + z, "LEAVES"]);
      }
    }
    // paths between connected tiles (1 wide)
    for (i = 0; i < this.tiles.length; i++) {
      for (var j = 0; j < this.nexts[i].length; j++) {
        var a = this.corner(i), b = this.corner(this.nexts[i][j]);
        var dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
        var px = a[0] + 1 + dx * 2, pz = a[1] + 1 + dz * 2;
        cells.push([px, y, pz, "PATH"]);
      }
    }
    for (i = 0; i < this.tiles.length; i++) cells = cells.concat(this.tileCells(i));
    return cells;
  },
  build: function (onDone) {
    var self = this;
    this.ready = false;
    BP.World.enqueue(this.buildCells(), function () { self.ready = true; if (onDone) onDone(); });
  },
  beaconCells: function (i) {
    var c = this.corner(i), x = c[0] + 1, z = c[1] + 1, y = this.O[1] + 12, out = [];
    for (var k = -2; k <= 2; k++) { out.push([x + k, y, z, "GOLD"]); if (k) out.push([x, y, z + k, "GOLD"]); }
    out.push([x, y + 1, z, "GOLD"]); out.push([x, y - 1, z, "GOLD"]); out.push([x, y + 2, z, "YELLOW"]);
    return out;
  },
  // Move the star to a random candidate (never the same tile, avoid pieces).
  placeStar: function () {
    var old = this.starTile, cands = this.stage.starCandidates.filter(function (t) { return t !== old; });
    var free = cands.filter(function (t) {
      for (var s = 0; s < BP.G.slots.length; s++) if (BP.G.slots[s].tile === t) return false;
      return true;
    });
    var t = BP.pick(free.length ? free : cands);
    this.starTile = t;
    if (old >= 0) this.paint(old);
    this.paint(t);
    BP.Mesh.draw("star", this.beaconCells(t));
  },
  unstar: function () {
    var old = this.starTile;
    this.starTile = -1;
    if (old >= 0) this.paint(old);
    BP.Mesh.clear("star");
  },
  // direction word key for the branch menu
  dirKey: function (from, to) {
    var a = this.tiles[from], b = this.tiles[to];
    if (b.gx > a.gx) return "dir_e";
    if (b.gx < a.gx) return "dir_w";
    if (b.gz > a.gz) return "dir_s";
    return "dir_n";
  }
};

// --------------------------------------------------------------------
// Game state
// --------------------------------------------------------------------
BP.G = {
  phase: "boot", slots: [], order: [], turn: 1, maxTurns: 10, cur: 0, active: -1,
  moveLeft: 0, status: null, sub: null, progressT: 0
};

BP.Game = {
  mark: function () { BP.G.progressT = BP.now; },
  slotOfPid: function (pid) {
    var S = BP.G.slots;
    for (var i = 0; i < S.length; i++) if (!S[i].cpu && S[i].pid === pid) return S[i];
    return null;
  },
  activeSlot: function () { var G = BP.G; return G.active >= 0 ? G.slots[G.active] : null; },
  isLastTurns: function () {
    var G = BP.G;
    return G.phase !== "lobby" && G.turn > G.maxTurns - BP.CFG.LAST_TURNS_BONUS && G.turn <= G.maxTurns;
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
  label: function (slot) {
    return function (lang) { return BP.charName(lang, slot.char) + " (" + (slot.cpu ? "CPU" : BP.playerName(slot.pid)) + ")"; };
  },
  pieceKey: function (slot) { return "piece:" + slot.idx; },
  placePiece: function (slot) {
    BP.Mesh.movePiece(this.pieceKey(slot), BP.Board.slotPos(slot.tile, slot.idx));
  },
  humanSlots: function () { return BP.G.slots.filter(function (s) { return !s.cpu; }); },
  bigTo: function (slot, key, args) { if (!slot.cpu) BP.UI.big(slot.pid, BP.t(slot.pid, key, args)); }
};

// --------------------------------------------------------------------
// Camera: a glass box above the board; every viewer stands in it
// and looks down at the action (top-down view).
// --------------------------------------------------------------------
BP.Cam = {
  pos: null, dir: [0, -1, 0.3], fx: 0, fz: 0, H: 20,

  focus: function (fx, fz, H) {
    var O = BP.Board.O;
    H = Math.round(BP.clamp(H, BP.CFG.CAM_MIN_H, BP.CFG.CAM_MAX_H));
    var back = Math.round(H * 0.45);
    var bx = Math.floor(fx), by = O[1] + H, bz = Math.floor(fz) - back, cells = [], x, z;
    this.fx = fx; this.fz = fz; this.H = H;
    for (x = -2; x <= 2; x++) for (z = -2; z <= 2; z++) {
      if (Math.abs(x) <= 1 && Math.abs(z) <= 1) cells.push([bx + x, by, bz + z, "GLASS"]);
      else { cells.push([bx + x, by + 1, bz + z, "GLASS"]); cells.push([bx + x, by + 2, bz + z, "GLASS"]); }
    }
    BP.Mesh.draw("cambox", cells);
    this.pos = [bx + 0.5, by + 1.05, bz + 0.5];
    var ex = fx - this.pos[0], ey = (O[1] + 1) - (by + 2.6), ez = fz - this.pos[2];
    var len = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1;
    this.dir = [ex / len, ey / len, ez / len];
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.place(ps[i]);
  },
  place: function (pid) {
    if (!this.pos) return;
    BP.call("setPosition", pid, this.pos[0], this.pos[1], this.pos[2]);
    BP.call("setCameraDirection", pid, this.dir);
  },
  focusTurn: function (slot) {
    var P = BP.Board.center(slot.tile);
    var S = BP.Board.starTile >= 0 ? BP.Board.center(BP.Board.starTile) : P;
    var dx = S[0] - P[0], dz = S[2] - P[2], d = Math.sqrt(dx * dx + dz * dz);
    var w = d > 26 ? 0.3 : 0.5;
    this.focus(P[0] + dx * w, P[2] + dz * w, BP.CFG.CAM_MIN_H + d * 0.45);
  },
  follow: function (slot) {
    var P = BP.Board.center(slot.tile), dx = P[0] - this.fx, dz = P[2] - this.fz;
    if (Math.sqrt(dx * dx + dz * dz) > this.H * 0.55) this.focusTurn(slot);
  },
  focusTile: function (i, H) { var c = BP.Board.center(i); this.focus(c[0], c[2], H || 20); },
  reset: function () { BP.Mesh.clear("cambox"); this.pos = null; }
};

// --------------------------------------------------------------------
// Dice: big 5x5x5 block dice floating above the active piece.
// --------------------------------------------------------------------
BP.PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

BP.Dice = {
  a: null,

  begin: function (slot, onDone) {
    this.a = { slot: slot, n: 1, bonus: 0, rolling: true, frameT: 0, t0: BP.now, cpuAt: 0, itemUsed: false, onDone: onDone };
    BP.Game.mark();
    if (slot.cpu) {
      var it = BP.AI.useItem(slot);
      if (it) BP.Items.use(slot, it);
    } else {
      BP.Game.bigTo(slot, "your_turn_big");
    }
    this.drawRolling();
  },
  reset: function () { this.a = null; BP.Mesh.clear("dice"); },

  cubeCells: function (cx, cz, faces, shell) {
    var by = BP.Board.O[1] + BP.CFG.DICE_Y, out = [];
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
  // draw n cubes over a tile; faceFn(k) -> [top, w, e, n, s]
  drawCubes: function (tile, n, faceFn, shell) {
    var c = BP.Board.corner(tile), cells = [];
    for (var k = 0; k < n; k++) {
      var off = Math.round((k - (n - 1) / 2) * 6);
      cells = cells.concat(this.cubeCells(c[0] + 1 + off, c[1] + 1, faceFn(k), shell));
    }
    BP.Mesh.draw("dice", cells);
  },
  drawRolling: function () {
    var a = this.a;
    this.drawCubes(a.slot.tile, a.n, function () {
      return [BP.rand(1, 6), BP.rand(1, 6), BP.rand(1, 6), BP.rand(1, 6), BP.rand(1, 6)];
    }, a.bonus > 0 ? "ORANGE" : "WHITE");
  },
  counter: function (slot, rem) {
    if (rem <= 0) { BP.Mesh.clear("dice"); return; }
    var v = Math.min(rem, 6);
    this.drawCubes(slot.tile, 1, function () { return [v, v, v, v, v]; }, rem > 6 ? "ORANGE" : "WHITE");
  },
  hit: function () {
    var a = this.a;
    if (!a || !a.rolling) return;
    a.rolling = false;
    var vals = [], total = a.bonus;
    for (var k = 0; k < a.n; k++) { vals.push(BP.rand(1, 6)); total += vals[k]; }
    this.drawCubes(a.slot.tile, a.n, function (k) { var v = vals[k]; return [v, v, v, v, v]; }, "WHITE");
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
    if (BP.now - a.frameT >= BP.CFG.DICE_FRAME_MS) { a.frameT = BP.now; this.drawRolling(); }
    if (a.slot.cpu) {
      if (BP.Menu.isOpen(a.slot)) return;
      if (!a.cpuAt) a.cpuAt = BP.now + BP.rand(BP.CFG.CPU_HIT_MS[0], BP.CFG.CPU_HIT_MS[1]);
      if (BP.now >= a.cpuAt) this.hit();
    } else if (BP.now - a.t0 > BP.CFG.HUMAN_DICE_TIMEOUT && !BP.Menu.isOpen(a.slot)) {
      this.hit();
    }
  }
};

// --------------------------------------------------------------------
// Items
// --------------------------------------------------------------------
BP.Items = {
  def: function (key) {
    for (var i = 0; i < BP.ITEMS.length; i++) if (BP.ITEMS[i].key === key) return BP.ITEMS[i];
    return BP.ITEMS[0];
  },
  nameFn: function (key) { return function (lang) { return BP.itemName(lang, key); }; },
  random: function () {
    var sum = 0, i;
    for (i = 0; i < BP.ITEMS.length; i++) sum += BP.ITEMS[i].weight;
    var r = Math.random() * sum;
    for (i = 0; i < BP.ITEMS.length; i++) { r -= BP.ITEMS[i].weight; if (r < 0) return BP.ITEMS[i].key; }
    return BP.ITEMS[0].key;
  },
  give: function (slot, key) {
    if (slot.items.length >= BP.CFG.MAX_ITEMS) return false;
    slot.items.push(key);
    return true;
  },
  // Use an item during the dice phase. Returns true when used.
  use: function (slot, key) {
    var a = BP.Dice.a;
    var at = slot.items.indexOf(key);
    if (!a || a.slot !== slot || !a.rolling || a.itemUsed || at < 0) return false;
    slot.items.splice(at, 1);
    a.itemUsed = true;
    BP.UI.sayAll("item_used", [BP.Game.label(slot), this.nameFn(key)], "#ffe066");
    if (key === "double") a.n = 2;
    else if (key === "triple") a.n = 3;
    else if (key === "boots") a.bonus += 3;
    else if (key === "magnet") {
      var others = BP.G.slots.filter(function (s) { return s !== slot; });
      others.sort(function (x, y) { return y.coins - x.coins; });
      var target = others[0], n = Math.min(5, target.coins);
      BP.Game.addCoins(target, -n);
      BP.Game.addCoins(slot, n);
      BP.UI.sayAll("item_magnet", [BP.Game.label(slot), BP.Game.label(target), n], "#ffe066");
    }
    BP.Game.mark();
    return true;
  },
  openMenu: function (slot) {
    var a = BP.Dice.a;
    if (!a || a.slot !== slot || a.itemUsed || !slot.items.length) return;
    var opts = slot.items.map(function (k) { return { label: BP.Items.nameFn(k), v: k }; });
    opts.push({ label: ["opt_cancel"], v: null });
    BP.Menu.open(slot, {
      title: ["menu_items"], opts: opts, def: opts.length - 1,
      cpu: function () { return BP.AI.useItem(slot); },
      onPick: function (v) { if (v) BP.Items.use(slot, v); }
    });
  }
};

// --------------------------------------------------------------------
// Movement
// --------------------------------------------------------------------
BP.Move = {
  run: function (slot, steps, done) {
    var st = { slot: slot, rem: steps, done: done };
    BP.G.moveLeft = steps;
    BP.Dice.counter(slot, steps);
    this.step(st);
  },
  step: function (st) {
    var slot = st.slot;
    BP.G.moveLeft = st.rem;
    BP.Game.mark();
    if (st.rem <= 0) { BP.Dice.counter(slot, 0); st.done(); return; }
    var nx = BP.Board.nexts[slot.tile];
    if (nx.length > 1) {
      var from = slot.tile;
      BP.G.status = ["st_branch", [BP.Game.label(slot)]];
      BP.Menu.open(slot, {
        title: ["menu_branch", [st.rem]],
        opts: nx.map(function (t) {
          return { v: t, label: function (lang) { return BP.tl(lang, BP.Board.dirKey(from, t)) + " " + BP.tl(lang, "dist_star", [BP.Board.dist(t, BP.Board.starTile) + 1]); } };
        }),
        cpu: function () { return BP.AI.branch(slot, nx); },
        onPick: function (t) { BP.G.status = ["st_moving", [BP.Game.label(slot)]]; BP.Move.hop(st, t); }
      });
      return;
    }
    this.hop(st, nx[0]);
  },
  hop: function (st, to) {
    var slot = st.slot, key = BP.Game.pieceKey(slot);
    var from = BP.Mesh.piecePos(key) || BP.Board.slotPos(slot.tile, slot.idx);
    var dest = BP.Board.slotPos(to, slot.idx), n = BP.CFG.HOP_SUBSTEPS, dt = BP.CFG.STEP_MS / n;
    var sub = function (k) {
      var t = k / n;
      BP.Mesh.movePiece(key, [from[0] + (dest[0] - from[0]) * t, from[1] + (dest[1] - from[1]) * t + Math.sin(Math.PI * t) * 1.2, from[2] + (dest[2] - from[2]) * t]);
    };
    for (var k = 1; k < n; k++) BP.Sched.after(dt * k, (function (kk) { return function () { sub(kk); }; })(k));
    BP.Sched.after(dt * n, function () {
      BP.Mesh.movePiece(key, dest);
      slot.tile = to;
      st.rem--;
      BP.G.moveLeft = st.rem;
      BP.Dice.counter(slot, st.rem);
      BP.Cam.follow(slot);
      BP.Events.pass(slot, to, function () { BP.Move.step(st); });
    });
  }
};

// --------------------------------------------------------------------
// Tile events (passing + landing), star, shop
// --------------------------------------------------------------------
BP.Events = {
  pass: function (slot, tile, cont) {
    if (tile === BP.Board.starTile) this.starOffer(slot, cont);
    else if (BP.Board.kindAt(tile) === "shop") this.shopOffer(slot, cont);
    else cont();
  },

  starOffer: function (slot, cont) {
    var price = BP.CFG.STAR_PRICE, lab = BP.Game.label(slot);
    if (slot.coins < price) {
      BP.UI.sayAll("star_short", [lab, price], "#ffb060");
      BP.Sched.after(900, cont);
      return;
    }
    BP.Menu.open(slot, {
      title: ["menu_star", [price]], opts: [{ label: ["opt_buy"], v: true }, { label: ["opt_skip"], v: false }],
      cpu: function () { return BP.AI.buyStar(slot); },
      onPick: function (yes) {
        if (!yes) { BP.Sched.after(300, cont); return; }
        BP.Game.addCoins(slot, -price);
        slot.stars++;
        BP.UI.sayAll("star_got", [lab, slot.stars], "#ffe066");
        BP.UI.bigAll("star_got_big", [lab]);
        BP.Sched.after(1400, function () {
          BP.Board.placeStar();
          BP.UI.sayAll("star_moved", [], "#ffe680");
          BP.Sched.after(1200, cont);
        });
      }
    });
  },

  shopOffer: function (slot, cont) {
    var lab = BP.Game.label(slot);
    if (slot.items.length >= BP.CFG.MAX_ITEMS) { if (!slot.cpu) BP.UI.chat(slot.pid, BP.t(slot.pid, "shop_full"), "#ffb060"); cont(); return; }
    var can = BP.ITEMS.filter(function (it) { return it.price <= slot.coins; });
    if (!can.length) { if (!slot.cpu) BP.UI.chat(slot.pid, BP.t(slot.pid, "shop_poor"), "#ffb060"); cont(); return; }
    var opts = can.map(function (it) {
      return { v: it.key, label: function (lang) { return BP.itemName(lang, it.key) + " " + it.price + BP.tl(lang, "coin_unit"); } };
    });
    opts.push({ label: ["opt_leave"], v: null });
    BP.Menu.open(slot, {
      title: ["menu_shop", [slot.coins]], opts: opts, def: opts.length - 1,
      cpu: function () { return BP.AI.shop(slot, can); },
      onPick: function (k) {
        if (k) {
          var it = BP.Items.def(k);
          if (slot.coins >= it.price && BP.Items.give(slot, k)) {
            BP.Game.addCoins(slot, -it.price);
            BP.UI.sayAll("shop_bought", [lab, BP.Items.nameFn(k)], "#80e0ff");
          }
        }
        BP.Sched.after(400, cont);
      }
    });
  },

  land: function (slot, kind, done) {
    var G = BP.G, mult = BP.Game.isLastTurns() ? 2 : 1, lab = BP.Game.label(slot), n;
    G.sub = ["sub_landed", [function (l) { return BP.tileName(l, kind); }, function (l) { return BP.tileDesc(l, kind); }]];
    if (kind === "blue" || kind === "start") {
      n = BP.Game.addCoins(slot, BP.CFG.BLUE_COINS * mult);
      BP.UI.sayAll("ev_blue", [lab, n], "#80b0ff");
      BP.Game.bigTo(slot, "coins_plus", [n]);
      done();
    } else if (kind === "red") {
      n = -BP.Game.addCoins(slot, -BP.CFG.RED_COINS * mult);
      BP.UI.sayAll("ev_red", [lab, n], "#ff8080");
      BP.Game.bigTo(slot, "coins_minus", [n]);
      done();
    } else if (kind === "item") {
      var key = BP.Items.random();
      if (BP.Items.give(slot, key)) BP.UI.sayAll("ev_item", [lab, BP.Items.nameFn(key)], "#ffe066");
      else { n = BP.Game.addCoins(slot, 3); BP.UI.sayAll("ev_item_full", [lab, n], "#ffe066"); }
      done();
    } else if (kind === "happen") {
      slot.happenCount++;
      this.happen(slot, done);
    } else if (kind === "demon") {
      this.demon(slot, done);
    } else {
      done();
    }
  },

  happen: function (slot, done) {
    var lab = BP.Game.label(slot), e = BP.pick(["breeze", "star", "swap", "gift", "warp"]);
    BP.UI.bigAll("hp_title", []);
    BP.Sched.after(1200, function () {
      var S = BP.G.slots, i;
      if (e === "breeze") {
        for (i = 0; i < S.length; i++) BP.Game.addCoins(S[i], 3);
        BP.UI.sayAll("hp_breeze", [], "#80ff80");
      } else if (e === "star") {
        BP.Board.placeStar();
        BP.UI.sayAll("hp_star", [], "#80ff80");
        BP.Cam.focusTile(BP.Board.starTile, 22);
        BP.Sched.after(1600, function () { BP.Cam.focusTurn(slot); });
      } else if (e === "swap") {
        var other = BP.pick(S.filter(function (s) { return s !== slot; }));
        var t = slot.tile; slot.tile = other.tile; other.tile = t;
        BP.Game.placePiece(slot); BP.Game.placePiece(other);
        BP.UI.sayAll("hp_swap", [lab, BP.Game.label(other)], "#80ff80");
        BP.Cam.focusTurn(slot);
      } else if (e === "gift") {
        var n = BP.Game.addCoins(slot, 6);
        BP.UI.sayAll("hp_gift", [lab, n], "#80ff80");
      } else {
        var pool = [];
        for (i = 0; i < BP.Board.tiles.length; i++) if (i !== BP.Board.starTile && i !== slot.tile) pool.push(i);
        slot.tile = BP.pick(pool);
        BP.Game.placePiece(slot);
        BP.UI.sayAll("hp_warp", [lab], "#80ff80");
        BP.Cam.focusTurn(slot);
      }
      BP.Game.mark();
      BP.Sched.after(e === "star" ? 2600 : 1500, done);
    });
  },

  demon: function (slot, done) {
    var lab = BP.Game.label(slot);
    var e = BP.pick(["tax", "tax", "share", "share", "star", "mercy"]);
    BP.UI.bigAll("dm_title", []);
    BP.Sched.after(1400, function () {
      var n;
      if (e === "tax") {
        n = -BP.Game.addCoins(slot, -10);
        BP.UI.sayAll("dm_tax", [lab, n], "#d080ff");
      } else if (e === "share") {
        var others = BP.G.slots.filter(function (s) { return s !== slot; }), total = 0;
        for (var i = 0; i < others.length; i++) {
          var give = Math.min(3, slot.coins);
          BP.Game.addCoins(slot, -give); BP.Game.addCoins(others[i], give); total += give;
        }
        BP.UI.sayAll("dm_share", [lab, total], "#d080ff");
      } else if (e === "star") {
        if (slot.stars > 0 && Math.random() < 0.5) {
          slot.stars--;
          BP.UI.sayAll("dm_star", [lab], "#d080ff");
        } else {
          n = -BP.Game.addCoins(slot, -15);
          BP.UI.sayAll("dm_tax", [lab, n], "#d080ff");
        }
      } else {
        n = BP.Game.addCoins(slot, 5);
        BP.UI.sayAll("dm_mercy", [lab, n], "#d080ff");
      }
      BP.Game.mark();
      BP.Sched.after(1500, done);
    });
  }
};

// --------------------------------------------------------------------
// Mini games (registry: 20 will live here). After every full round.
// game: { key, start(st), tick(st), input(st, slot, alt), lower(st, lang, mine) }
// --------------------------------------------------------------------
BP.MG = {
  cur: null,
  games: {},
  pool: [],
  register: function (g, inPool) { this.games[g.key] = g; if (inPool) this.pool.push(g.key); },
  nameFn: function (key) { return function (lang) { return BP.tl(lang, "mg_" + key); }; },

  run: function (done) {
    var G = BP.G;
    G.phase = "minigame";
    G.active = -1;
    G.moveLeft = 0;
    BP.Game.mark();
    var key = this.pool.length ? BP.pick(this.pool) : "bonus";
    this.cur = { g: this.games[key], key: key, st: { t0: BP.now }, done: done, over: false };
    G.status = ["st_minigame", [this.nameFn(key)]];
    BP.UI.bigAll("mg_banner", [this.nameFn(key)]);
    BP.UI.sayAll("mg_rules_" + key, [], "#aaddff");
    var cur = this.cur;
    BP.Sched.after(2500, function () {
      if (BP.MG.cur !== cur) return;
      try { cur.g.start(cur.st); } catch (e) { BP.err("mg.start", e); BP.MG.finish([5, 5, 5, 5], true); }
    });
  },
  // gains[slotIdx] = coins won. noWins = do not count as minigame wins.
  finish: function (gains, noWins) {
    var cur = this.cur;
    if (!cur || cur.over) return;
    cur.over = true;
    var S = BP.G.slots, best = 0, i;
    for (i = 0; i < S.length; i++) {
      var g = gains[i] || 0;
      if (g > best) best = g;
      BP.Game.addCoins(S[i], g);
      BP.UI.sayAll("mg_gain", [BP.Game.label(S[i]), g], BP.SLOT_COLORS[i]);
    }
    if (!noWins && best > 0) {
      for (i = 0; i < S.length; i++) if ((gains[i] || 0) === best) {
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
  // rank-based payout table (ties share the better rank)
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
    [3, 2, 1].forEach(function (n, k) {
      BP.Sched.after(k * 900, function () { BP.UI.bigAll("count_n", [n]); });
    });
    BP.Sched.after(2700, function () { st.phase = "go"; st.goT = BP.now; BP.UI.bigAll("count_go", []); });
    BP.Sched.after(2700 + 6000, function () {
      st.phase = "end";
      BP.MG.finish(BP.MG.payout(st.count, [10, 5, 2, 0]));
    });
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
});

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
  lower: function (st, lang) {
    return BP.tl(lang, "box_wait", [Object.keys(st.picks || {}).length, BP.G.slots.length]);
  }
});

// Coin Bonus: fallback, everybody gets 5.
BP.MG.register({
  key: "bonus",
  start: function () { BP.Sched.after(500, function () { BP.MG.finish([5, 5, 5, 5], true); }); }
});
BP.MG.pool = ["rush", "boxes"];

// --------------------------------------------------------------------
// Results: bonus stars, ranking, winner podium.
// --------------------------------------------------------------------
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
    var t = 2500;
    var bonus = [
      ["bonus_mg", function (s) { return s.mgWins; }],
      ["bonus_coin", function (s) { return s.maxCoins; }],
      ["bonus_happen", function (s) { return s.happenCount; }]
    ];
    bonus.forEach(function (b) {
      BP.Sched.after(t, function () { BP.Results.giveBonus(b[0], b[1]); });
      t += 2500;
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
    for (i = 0; i < S.length; i++) best = Math.max(best, fn(S[i]));
    if (best <= 0) { BP.UI.sayAll("bonus_none", [function (l) { return BP.tl(l, key); }], "#ffe680"); return; }
    for (i = 0; i < S.length; i++) if (fn(S[i]) === best) {
      S[i].stars++;
      BP.UI.sayAll("bonus_star", [function (l) { return BP.tl(l, key); }, BP.Game.label(S[i])], "#ffe680");
    }
    BP.UI.bigAll("bonus_big", [function (l) { return BP.tl(l, key); }]);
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
    BP.Cam.focus(px + 0.5, pz + 0.5, 16);
    var names = function (l) { return winners.map(function (r) { return BP.Game.label(r.slot)(l); }).join(" / "); };
    BP.UI.bigAll("res_winner", [names]);
    BP.UI.sayAll("res_winner", [names], "#ffd94a");
    BP.G.status = ["st_winner", [names]];
    BP.Sched.after(15000, function () { BP.Flow.toLobby(); });
  }
};

// --------------------------------------------------------------------
// Flow: lobby -> game -> rounds -> mini game -> results -> lobby
// --------------------------------------------------------------------
BP.Flow = {
  fallT: 0,

  start: function (pid) {
    var G = BP.G, L = BP.Lobby;
    if (G.phase !== "lobby") return;
    if (!BP.Board.ready || !L.built || BP.World.busy()) {
      if (pid !== undefined && pid !== null) BP.UI.chat(pid, BP.t(pid, "still_building"), "#ffb060");
      return;
    }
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
        coins: BP.CFG.START_COINS, stars: 0, items: [], tile: 0,
        mgWins: 0, maxCoins: BP.CFG.START_COINS, happenCount: 0
      });
    }
    G.maxTurns = L.turns;
    G.turn = 1; G.cur = 0; G.active = -1; G.moveLeft = 0; G.sub = null;
    G.order = BP.shuffle([0, 1, 2, 3]);
    G.phase = "play";
    BP.Game.mark();
    for (i = 0; i < G.slots.length; i++) {
      var s = G.slots[i];
      BP.Mesh.piece(BP.Game.pieceKey(s), BP.charDef(s.char), BP.Board.slotPos(0, i), null, "piece");
    }
    BP.Board.placeStar();
    BP.Cam.focusTurn(G.slots[G.order[0]]);
    G.status = ["st_intro", []];
    BP.UI.bigAll("game_start", [G.maxTurns]);
    BP.UI.sayAll("game_start", [G.maxTurns], "#ffd94a");
    for (i = 0; i < G.order.length; i++) {
      BP.UI.sayAll("order_line", [i + 1, BP.Game.label(G.slots[G.order[i]])], BP.SLOT_COLORS[G.order[i]]);
    }
    BP.Sched.after(4000, function () { BP.Flow.round(); });
  },

  round: function () {
    var G = BP.G;
    if (G.phase !== "play") return;
    G.cur = 0;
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
    BP.Sched.after(delay, function () { BP.Flow.turnOf(); });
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
    BP.Dice.begin(slot, function (total) { BP.Flow.move(slot, total); });
  },

  move: function (slot, total) {
    BP.G.status = ["st_moving", [BP.Game.label(slot)]];
    BP.Move.run(slot, total, function () { BP.Flow.land(slot); });
  },

  land: function (slot) {
    var G = BP.G;
    G.moveLeft = 0;
    BP.Events.land(slot, BP.Board.kindAt(slot.tile), function () {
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
    G.turn++;
    G.sub = null;
    if (G.turn > G.maxTurns) { BP.Results.run(); return; }
    BP.Flow.round();
  },

  // Back to the lobby: delete every mesh/entity, reset state.
  toLobby: function () {
    var G = BP.G;
    BP.Sched.clear();
    BP.Menu.clear();
    BP.Dice.reset();
    BP.MG.cur = null;
    BP.Board.unstar();
    BP.Cam.reset();
    BP.Mesh.removeAll();
    G.phase = "lobby"; G.slots = []; G.order = []; G.active = -1; G.status = null; G.sub = null; G.moveLeft = 0;
    var ps = BP.online(), p = BP.Lobby.spawnPos();
    for (var i = 0; i < ps.length; i++) BP.call("setPosition", ps[i], p[0], p[1], p[2]);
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
    // watchdog: never let the board freeze
    if ((G.phase === "play" || G.phase === "minigame") && BP.now - G.progressT > BP.CFG.WATCHDOG_MS) {
      BP.err("watchdog", "no progress in phase " + G.phase + ", forcing next step");
      BP.Sched.clear(); BP.Menu.clear(); BP.Dice.reset();
      BP.Game.mark();
      if (G.phase === "minigame") { BP.MG.cur = null; G.phase = "play"; this.endRound(); }
      else {
        var act = BP.Game.activeSlot();
        if (act) BP.Game.placePiece(act);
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
      if (G.phase === "lobby") {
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
