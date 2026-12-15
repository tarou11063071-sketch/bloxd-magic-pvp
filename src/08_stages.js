// ==================================================
// 08_stages.js
// Layout builder + the 6 vote-able boards and their gimmicks.
// Every board: ~60x60 blocks, 40-50 tiles (3x3 + 2 block paths),
// 3 free branches + 1 locked (key door) shortcut, 5-6 star spots,
// 2 shops, 1 Boo point, heights between 0 and +8.
// Grid: tile (gx, gz) occupies local x = gx*5 .. gx*5+2.
// ==================================================

// ---------------- layout builder ----------------
BP.Layout = function () { this.tiles = []; this.links = []; };
BP.Layout.prototype = {
  add: function (gx, gz, h, tags) {
    var t = { gx: gx, gz: gz, h: h, tags: {}, kind: null };
    this.tiles.push(t);
    if (tags) this.tag(this.tiles.length - 1, tags);
    return this.tiles.length - 1;
  },
  // first tile at gx,gz (lowest when several levels exist)
  at: function (gx, gz) {
    var best = -1;
    for (var i = 0; i < this.tiles.length; i++) {
      var t = this.tiles[i];
      if (t.gx === gx && t.gz === gz && (best < 0 || t.h < this.tiles[best].h)) best = i;
    }
    if (best < 0) throw new Error("layout: no tile at " + gx + "," + gz);
    return best;
  },
  tag: function (idx, tags) {
    var list = tags.split(" ");
    for (var i = 0; i < list.length; i++) if (list[i]) this.tiles[idx].tags[list[i]] = true;
    return idx;
  },
  tagAt: function (gx, gz, tags) { return this.tag(this.at(gx, gz), tags); },
  link: function (a, b, opt) { this.links.push({ a: a, b: b, lock: !!(opt && opt.lock), tide: !!(opt && opt.tide) }); },
  // walk from tile "from": tokens like "E3", "S2+1" (each step +1 height),
  // "N1-2", "W2=4" (absolute height). Links every step. Returns new indices.
  walk: function (from, spec, opt) {
    var cur = this.tiles[from], gx = cur.gx, gz = cur.gz, h = cur.h, prev = from, out = [];
    var toks = spec.split(" ");
    for (var i = 0; i < toks.length; i++) {
      if (!toks[i]) continue;
      var m = /^([NSEW])(\d*)(?:([+\-=])(\d+))?$/.exec(toks[i]);
      if (!m) throw new Error("layout: bad token " + toks[i]);
      var n = m[2] ? +m[2] : 1;
      for (var k = 0; k < n; k++) {
        if (m[1] === "E") gx++; else if (m[1] === "W") gx--; else if (m[1] === "S") gz++; else gz--;
        if (m[3] === "+") h += +m[4]; else if (m[3] === "-") h -= +m[4]; else if (m[3] === "=") h = +m[4];
        var idx = this.add(gx, gz, h);
        this.link(prev, idx, (out.length === 0 && opt) ? opt : null);
        out.push(idx);
        prev = idx;
      }
    }
    return out;
  }
};
BP.last = function (a) { return a[a.length - 1]; };

// ---------------- decoration helper (local coordinates) ----------------
BP.Deco = function () { this.cells = []; };
BP.Deco.prototype = {
  cell: function (x, y, z, k) { this.cells.push([x, y, z, k]); },
  box: function (x1, y1, z1, x2, y2, z2, k) {
    for (var x = x1; x <= x2; x++) for (var y = y1; y <= y2; y++) for (var z = z1; z <= z2; z++) this.cells.push([x, y, z, k]);
  },
  // area floor (whole AREA x AREA) at y
  floor: function (y, k) {
    var a = BP.CFG.AREA_MIN, b = BP.CFG.AREA_MIN + BP.CFG.AREA - 1;
    this.box(a, y, a, b, y, b, k);
  },
  border: function (y, k) {
    var a = BP.CFG.AREA_MIN, b = BP.CFG.AREA_MIN + BP.CFG.AREA - 1;
    for (var i = a; i <= b; i++) { this.cell(i, y, a, k); this.cell(i, y, b, k); this.cell(a, y, i, k); this.cell(b, y, i, k); }
  },
  tree: function (x, y, z) {
    this.box(x, y, z, x, y + 3, z, "LOG");
    for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
      if (dx || dz) this.cell(x + dx, y + 3, z + dz, "LEAVES");
      this.cell(x + dx, y + 4, z + dz, "LEAVES");
    }
  },
  // grid cell -> local block rect of its 3x3 tile
  gx: function (g) { return g * BP.CFG.TILE_SPACING; }
};

// ---------------- gimmick defaults ----------------
// Hooks (all optional): setup(), roundStart(done), roundEnd(turn, done),
// turnStart(slot, done), pass(slot, tile, cont) -> bool, land(slot, kind, done) -> bool,
// anyLand(slot), happen(slot, done), starPrice(), demonMult(), linkOpen(link),
// kindOverride(tile) -> kind|null, extraBoo(tile) -> bool, hopArc(tile), hud(lang) -> [lines]
BP.gim = function (hook) {
  var st = BP.Board.stage, g = st && st.gimmick;
  var args = Array.prototype.slice.call(arguments, 1);
  if (g && typeof g[hook] === "function") return g[hook].apply(g, args);
  return undefined;
};
BP.GS = function () { return BP.G.st || (BP.G.st = {}); }; // per-game gimmick state

// ==================================================
// 1. GRAND GARDEN: outer + inner loop, fountain plaza, 4 stone bridges.
//    Gimmick: day / night every 2 turns.
// ==================================================
BP.STAGES.garden = {
  key: "garden", color: "GREEN",
  theme: { ground: "GRASS", support: "STONE", supportMode: "full", path: "PATH", door: "BROWN" },
  podium: [53, 40],
  layout: function (L) {
    var s = L.add(2, 2, 0, "start");
    var top = L.walk(s, "E4 E3+1");
    var right = L.walk(BP.last(top), "S1+1 S1 S1-1 S1-1 S1-1 S1-1 S1");
    var bottom = L.walk(BP.last(right), "W7");
    var left = L.walk(BP.last(bottom), "N6");
    L.link(BP.last(left), s);
    var i0 = L.add(4, 4, 2);
    var a = L.walk(i0, "S3"), b = L.walk(BP.last(a), "E3"), c = L.walk(BP.last(b), "N3"), d = L.walk(BP.last(c), "W2");
    L.link(BP.last(d), i0);
    var b1 = L.add(3, 5, 1); L.link(L.at(2, 5), b1); L.link(b1, L.at(4, 5));
    var b2 = L.add(8, 6, 2); L.link(L.at(9, 6), b2, { lock: true }); L.link(b2, L.at(7, 6));
    var b3 = L.add(5, 3, 1); L.link(L.at(5, 4), b3); L.link(b3, L.at(5, 2));
    var b4 = L.add(6, 8, 1); L.link(L.at(6, 7), b4); L.link(b4, L.at(6, 9));
    L.tagAt(4, 2, "shop"); L.tagAt(4, 7, "shop"); L.tagAt(8, 9, "boo"); L.tagAt(7, 5, "nightboo");
    [[7, 2], [9, 4], [4, 9], [2, 7], [4, 6], [6, 4]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  decor: function (D) {
    D.floor(-1, "GRASS");
    D.border(0, "LEAVES");
    // moat between the two loops
    for (var x = 14; x <= 44; x++) for (var z = 14; z <= 44; z++) {
      if (x >= 19 && x <= 38 && z >= 19 && z <= 38) continue;
      D.cell(x, -1, z, "POND");
    }
    // raised fountain plaza
    D.box(19, 2, 19, 38, 2, 38, "SMOOTH");
    for (var i = 19; i <= 38; i++) { D.box(i, 0, 19, i, 1, 19, "STONE"); D.box(i, 0, 38, i, 1, 38, "STONE"); D.box(19, 0, i, 19, 1, i, "STONE"); D.box(38, 0, i, 38, 1, i, "STONE"); }
    D.box(26, 2, 26, 31, 2, 31, "POND");
    for (var k = 26; k <= 31; k++) { D.cell(k, 3, 26, "STONE"); D.cell(k, 3, 31, "STONE"); D.cell(26, 3, k, "STONE"); D.cell(31, 3, k, "STONE"); }
    D.box(28, 3, 28, 29, 5, 29, "STONE");
    D.box(28, 6, 28, 29, 6, 29, "LBLUE");
    D.tree(2, 0, 2); D.tree(53, 0, 2); D.tree(2, 0, 53); D.tree(53, 0, 53);
    D.tree(15, 0, 50); D.tree(50, 0, 30);
    [[6, 30, "PINK"], [7, 31, "YELLOW"], [52, 15, "RED"], [51, 16, "PINK"], [30, 52, "YELLOW"], [31, 53, "WHITE"]].forEach(function (f) { D.cell(f[0], 0, f[1], f[2]); });
  },
  gimmick: {
    night: function () { return !!BP.GS().night; },
    setup: function () { BP.GS().night = false; this.visual(); },
    roundStart: function (done) {
      var night = Math.floor((BP.G.turn - 1) / 2) % 2 === 1;
      if (night === this.night()) { done(); return; }
      this.set(night);
      BP.Sched.after(1800, done);
    },
    set: function (night) {
      BP.GS().night = night;
      this.visual();
      BP.UI.bigAll(night ? "gd_night" : "gd_day", []);
      BP.UI.sayAll(night ? "gd_night_info" : "gd_day_info", [], night ? "#9090ff" : "#ffe080");
    },
    visual: function () {
      var O = BP.Board.O, night = this.night(), cells = [];
      // moon / sun above the fountain + lanterns on the plaza at night
      var cx = O[0] + 28, cz = O[2] + 28, y = O[1] + 9;
      for (var dx = 0; dx <= 1; dx++) for (var dz = 0; dz <= 1; dz++) cells.push([cx + dx, y, cz + dz, night ? "WHITE" : "GOLD"]);
      if (night) [[24, 24], [33, 24], [24, 33], [33, 33]].forEach(function (p) { cells.push([O[0] + p[0], O[1] + 3, O[2] + p[1], "YELLOW"]); });
      BP.Mesh.draw("sky", cells);
      var ps = BP.online();
      for (var i = 0; i < ps.length; i++) BP.UI.opt(ps[i], "cameraTint", night ? [0.05, 0.05, 0.25, 0.35] : [0, 0, 0, 0]);
    },
    cleanup: function () { var ps = BP.online(); for (var i = 0; i < ps.length; i++) BP.UI.opt(ps[i], "cameraTint", [0, 0, 0, 0]); },
    starPrice: function () { return this.night() ? 10 : BP.CFG.STAR_PRICE; },
    demonMult: function () { return this.night() ? 2 : 1; },
    extraBoo: function (tile) { return this.night() && BP.Board.tiles[tile].tags.nightboo; },
    happen: function (slot, done) {
      var self = this, e = BP.pick(["clock", "clock", "fountain", "star"]);
      if (e === "clock") { BP.UI.sayAll("gd_hp_clock", [], "#80ff80"); this.set(!this.night()); }
      else if (e === "fountain") {
        BP.G.slots.forEach(function (s) { BP.Game.addCoins(s, 3); });
        BP.UI.sayAll("gd_hp_fountain", [], "#80ff80");
      } else { BP.Board.placeStars(); BP.UI.sayAll("hp_star", [], "#80ff80"); }
      BP.Sched.after(1800, done);
    },
    hud: function (lang) { return [BP.tl(lang, this.night() ? "gd_hud_night" : "gd_hud_day")]; }
  }
};

// ==================================================
// 2. PIRATE BAY: 3 islands, wooden piers, undersea shortcut.
//    Gimmick: tide every 3 turns (low tide opens the undersea route),
//    2 cannons (5 coins: fire to the other island).
// ==================================================
BP.STAGES.pirates = {
  key: "pirates", color: "BLUE",
  theme: { ground: "SEA", support: "SAND", supportMode: "full", path: "PLANKS", door: "BROWN" },
  podium: [50, 26],
  layout: function (L) {
    var a = L.add(2, 3, 2);
    var nwLong = L.walk(a, "W1 N1 N1+1 E1-1 E1 S1");
    var nwExit = BP.last(nwLong);
    var b = L.add(3, 3, 2); L.link(a, b); L.link(b, nwExit);
    var pierN = L.walk(nwExit, "E3=1");
    var ne = L.walk(BP.last(pierN), "E1=2")[0];
    var neLong = L.walk(ne, "N1 E1+1 E1+1 S1 S1-1 W1-1");
    var neExit = BP.last(neLong);
    var c = L.add(7, 3, 2); L.link(ne, c); L.link(c, neExit);
    var pierE = L.walk(neExit, "S4=1 W1");
    var sIn = L.walk(BP.last(pierE), "W1=2")[0];
    var sLong = L.walk(sIn, "S1 S1+1 W1 W1-1 N1 N1");
    var sExit = BP.last(sLong);
    var d = L.add(5, 7, 2); L.link(sIn, d, { lock: true }); L.link(d, sExit);
    var pierW = L.walk(sExit, "W1=1 W1 N1 N1 N1");
    L.link(BP.last(pierW), a);
    var sea = L.walk(b, "E1=0 E1 S1 S1 S1", { tide: true });
    L.link(BP.last(sea), d);
    sea.forEach(function (i) { L.tag(i, "sea blue"); });
    L.tagAt(1, 2, "start"); L.tagAt(1, 1, "cannon"); L.tagAt(6, 9, "cannon");
    L.tagAt(3, 1, "shop"); L.tagAt(8, 5, "shop"); L.tagAt(4, 9, "boo");
    [[2, 1], [9, 2], [8, 6], [5, 9], [2, 6], [7, 3]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  decor: function (D) {
    D.floor(-1, "SEA");
    var isl = [[4, 4, 18, 18], [34, 4, 48, 18], [19, 34, 33, 48]];
    isl.forEach(function (r) { D.box(r[0], 0, r[1], r[2], 1, r[3], "SAND"); });
    D.box(39, 2, 4, 48, 2, 13, "SAND");
    [[11, 2, 11], [41, 3, 11], [26, 2, 41]].forEach(function (p) {
      D.box(p[0], p[1], p[2], p[0], p[1] + 3, p[2], "LOG");
      for (var k = -2; k <= 2; k++) { D.cell(p[0] + k, p[1] + 4, p[2], "LEAVES"); D.cell(p[0], p[1] + 4, p[2] + k, "LEAVES"); }
    });
    // shipwreck in the open sea
    D.box(44, 0, 40, 50, 0, 43, "PLANKS"); D.box(47, 1, 41, 47, 5, 41, "LOG"); D.box(46, 4, 41, 48, 5, 41, "WHITE");
  },
  gimmick: {
    low: function () { return !!BP.GS().low; },
    setup: function () { BP.GS().low = false; this.paint(); },
    paint: function () { BP.Board.tiles.forEach(function (t, i) { if (t.tags.sea) BP.Board.paint(i); }); },
    kindOverride: function (tile) { return (BP.Board.tiles[tile].tags.sea && !this.low()) ? "sea" : null; },
    linkOpen: function (lk) { return !lk.tide || this.low(); },
    roundStart: function (done) {
      var t = BP.G.turn;
      if (t === 1 || (t - 1) % 3 !== 0) { done(); return; }
      this.toggle(done);
    },
    toggle: function (done) {
      var low = !this.low();
      BP.GS().low = low;
      this.paint();
      BP.UI.bigAll(low ? "pr_low" : "pr_high", []);
      BP.UI.sayAll(low ? "pr_low_info" : "pr_high_info", [], "#80d0ff");
      BP.Board.computeDist();
      if (!low) {
        BP.G.slots.forEach(function (s) {
          if (BP.Board.tiles[s.tile].tags.sea) {
            s.tile = BP.Board.startTile;
            BP.Game.placePiece(s);
            BP.UI.sayAll("pr_washed", [BP.Game.label(s)], "#80d0ff");
          }
        });
      }
      BP.Sched.after(1800, done);
    },
    pass: function (slot, tile, cont) {
      if (BP.Board.kindAt(tile) !== "cannon") return false;
      var other = -1;
      BP.Board.tiles.forEach(function (t, i) { if (i !== tile && t.kind === "cannon") other = i; });
      if (other < 0 || slot.coins < 5) { cont(); return true; }
      BP.Menu.open(slot, {
        title: ["menu_cannon"], opts: [{ label: ["opt_fire"], v: true }, { label: ["opt_skip"], v: false }], def: 1,
        cpu: function () { return BP.AI.warpWorth(slot, other); },
        onPick: function (yes) {
          if (!yes) { cont(); return; }
          BP.Game.addCoins(slot, -5);
          BP.UI.sayAll("pr_cannon", [BP.Game.label(slot)], "#80d0ff");
          BP.Game.warp(slot, other);
          BP.Sched.after(900, cont);
        }
      });
      return true;
    },
    happen: function (slot, done) {
      var e = BP.pick(["tide", "tide", "blast", "chest"]);
      if (e === "tide") { BP.UI.sayAll("pr_hp_tide", [], "#80ff80"); this.toggle(done); return; }
      if (e === "blast") {
        var pool = [];
        BP.Board.tiles.forEach(function (t, i) { if (!t.tags.sea && i !== slot.tile) pool.push(i); });
        BP.Game.warp(slot, BP.pick(pool));
        BP.UI.sayAll("pr_hp_blast", [BP.Game.label(slot)], "#80ff80");
      } else {
        var n = BP.Game.addCoins(slot, BP.rand(6, 10));
        BP.UI.sayAll("pr_hp_chest", [BP.Game.label(slot), n], "#80ff80");
      }
      BP.Sched.after(1500, done);
    },
    hud: function (lang) {
      var t = BP.G.turn, next = 3 - ((t - 1) % 3);
      return [BP.tl(lang, this.low() ? "pr_hud_low" : "pr_hud_high", [next])];
    }
  }
};

// ==================================================
// 3. METRO CITY: ground loop, elevated highway crossing over a street,
//    4 stations. Gimmick: trains (5 coins, ride to another station),
//    happening "timetable chaos" (next turn: reverse or random station).
// ==================================================
BP.STAGES.metro = {
  key: "metro", color: "LGRAY",
  theme: { ground: "SMOOTH", support: "LGRAY", supportMode: "pillar", path: "BLACK", door: "YELLOW" },
  podium: [53, 53],
  layout: function (L) {
    var s = L.add(1, 1, 0);
    var top = L.walk(s, "E8"), right = L.walk(BP.last(top), "S7");
    var bottom = L.walk(BP.last(right), "W8"), left = L.walk(BP.last(bottom), "N6");
    L.link(BP.last(left), s);
    var hw = L.walk(L.at(1, 4), "E1=2 E1=4 E1=6 E1 E1 E1=4 E1=2");
    L.link(BP.last(hw), L.at(9, 4));
    var st = L.walk(L.at(5, 1), "S6");
    L.link(BP.last(st), L.at(5, 8));
    var alley = L.walk(st[4], "W1 S1");
    L.link(BP.last(alley), L.at(4, 8));
    var lk = L.walk(L.at(9, 6), "W3", { lock: true });
    L.link(BP.last(lk), st[4]);
    L.tag(s, "start");
    L.tagAt(3, 1, "station stN"); L.tagAt(9, 3, "station stE"); L.tagAt(7, 8, "station stS"); L.tagAt(1, 6, "station stW");
    L.tagAt(8, 1, "shop"); L.tagAt(2, 8, "shop"); L.tag(st[1], "boo");
    L.tagAt(7, 1, "starc"); L.tagAt(9, 7, "starc"); L.tagAt(3, 8, "starc"); L.tagAt(1, 2, "starc");
    L.tag(hw[4], "starc"); L.tag(alley[1], "starc");
  },
  decor: function (D) {
    D.floor(-1, "SMOOTH");
    D.border(0, "LGRAY");
    var blds = [[3, 2, 10], [7, 2, 12], [2, 6, 8], [7, 7, 6], [8, 5, 9], [3, 6, 7]];
    blds.forEach(function (b) {
      var x0 = D.gx(b[0]), z0 = D.gx(b[1]);
      for (var y = 0; y < b[2]; y++) for (var dx = 0; dx < 3; dx++) for (var dz = 0; dz < 3; dz++) {
        var edge = dx !== 1 || dz !== 1;
        D.cell(x0 + dx, y, z0 + dz, (y % 3 === 1 && edge && !(dx !== 1 && dz !== 1)) ? "GLASS" : "GRAY");
      }
      D.box(x0, b[2], z0, x0 + 2, b[2], z0 + 2, "SMOOTH");
    });
    // station roofs
    [[3, 1], [9, 3], [7, 8], [1, 6]].forEach(function (p) {
      var x0 = D.gx(p[0]), z0 = D.gx(p[1]);
      D.box(x0 - 1, 4, z0 - 1, x0 + 3, 4, z0 + 3, "YELLOW");
      D.box(x0 - 1, 0, z0 - 1, x0 - 1, 3, z0 - 1, "LGRAY"); D.box(x0 + 3, 0, z0 + 3, x0 + 3, 3, z0 + 3, "LGRAY");
    });
  },
  gimmick: {
    setup: function () { BP.GS().chaos = {}; },
    stations: function () {
      var out = [];
      BP.Board.tiles.forEach(function (t, i) { if (t.kind === "station") out.push(i); });
      return out;
    },
    pass: function (slot, tile, cont) {
      if (BP.Board.kindAt(tile) !== "station") return false;
      if (slot.coins < 5) { cont(); return true; }
      var others = this.stations().filter(function (i) { return i !== tile; });
      var opts = others.map(function (i) { return { v: i, label: ["st_name_" + BP.Board.stationKey(i)] }; });
      opts.push({ v: -1, label: ["opt_skip"] });
      BP.Menu.open(slot, {
        title: ["menu_train"], opts: opts, def: opts.length - 1,
        cpu: function () { return BP.AI.pickWarp(slot, others); },
        onPick: function (to) {
          if (to < 0) { cont(); return; }
          BP.Game.addCoins(slot, -5);
          BP.UI.sayAll("mt_train", [BP.Game.label(slot), function (l) { return BP.tl(l, "st_name_" + BP.Board.stationKey(to)); }], "#e0e0e0");
          BP.Game.warp(slot, to);
          BP.Sched.after(900, cont);
        }
      });
      return true;
    },
    happen: function (slot, done) {
      var mode = BP.pick(["reverse", "random"]);
      BP.GS().chaos[slot.idx] = mode;
      BP.UI.sayAll("mt_hp_chaos", [BP.Game.label(slot), function (l) { return BP.tl(l, "mt_chaos_" + mode); }], "#80ff80");
      BP.Sched.after(1500, done);
    },
    // applied at the start of the affected player's next turn
    turnStart: function (slot, done) {
      var ch = BP.GS().chaos, mode = ch[slot.idx];
      if (!mode) { done(); return; }
      delete ch[slot.idx];
      if (mode === "random") {
        var to = BP.pick(this.stations());
        BP.UI.sayAll("mt_chaos_go_random", [BP.Game.label(slot)], "#ffb060");
        BP.Game.warp(slot, to);
      } else {
        slot.reverse = true;
        BP.UI.sayAll("mt_chaos_go_reverse", [BP.Game.label(slot)], "#ffb060");
      }
      BP.Sched.after(1200, done);
    },
    hud: function (lang) { return [BP.tl(lang, "mt_hud")]; }
  }
};

// ==================================================
// 4. NEON CASINO: neon corridor loop + raised roulette stage.
//    Gimmick: jackpot pot (+2 per landing, starts 20), 3 slot tiles.
// ==================================================
BP.STAGES.casino = {
  key: "casino", color: "PINK",
  theme: { ground: "BLACK", support: "PURPLE", supportMode: "full", path: "MAGENTA", door: "GOLD" },
  podium: [3, 53],
  layout: function (L) {
    var s = L.add(2, 2, 0, "start");
    var l1 = L.walk(s, "S7"), l2 = L.walk(BP.last(l1), "E7");
    var l3 = L.walk(BP.last(l2), "N1+1 N1+1 N1 N1 N1-1 N1-1 N1");
    var l4 = L.walk(BP.last(l3), "W6");
    L.link(BP.last(l4), s);
    var i0 = L.add(4, 4, 3);
    var a = L.walk(i0, "E3"), b = L.walk(BP.last(a), "S3"), c = L.walk(BP.last(b), "W3"), d = L.walk(BP.last(c), "N2");
    L.link(BP.last(d), i0);
    var sp1 = L.add(6, 3, 2); L.link(L.at(6, 2), sp1); L.link(sp1, L.at(6, 4));
    var sp2 = L.add(5, 8, 2); L.link(L.at(5, 9), sp2, { lock: true }); L.link(sp2, L.at(5, 7));
    var sp3 = L.add(3, 6, 2); L.link(L.at(4, 6), sp3); L.link(sp3, L.at(2, 6));
    var sp4 = L.add(8, 5, 2); L.link(L.at(7, 5), sp4); L.link(sp4, L.at(9, 5));
    L.tagAt(2, 5, "slot"); L.tagAt(7, 9, "slot"); L.tagAt(9, 3, "slot");
    L.tagAt(4, 2, "shop"); L.tagAt(7, 6, "shop"); L.tagAt(3, 9, "boo");
    [[2, 8], [9, 7], [5, 2], [5, 4], [6, 7], [9, 9]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  decor: function (D) {
    D.floor(-1, "BLACK");
    var neon = ["PINK", "CYAN", "YELLOW", "MAGENTA"], n = 0;
    for (var i = 2; i <= 53; i += 4) {
      [[i, 3], [i, 52], [3, i], [52, i]].forEach(function (p) { D.box(p[0], 0, p[1], p[0], 2, p[1], neon[n++ % 4]); });
    }
    D.box(19, 3, 19, 38, 3, 38, "BLACK");
    for (var k = 19; k <= 38; k++) { D.box(k, 0, 19, k, 2, 19, "PURPLE"); D.box(k, 0, 38, k, 2, 38, "PURPLE"); D.box(19, 0, k, 19, 2, k, "PURPLE"); D.box(38, 0, k, 38, 2, k, "PURPLE"); }
    // giant roulette wheel
    var cols = ["RED", "BLACK", "RED", "BLACK", "RED", "BLACK", "RED", "GREEN"];
    for (var x = 23; x <= 34; x++) for (var z = 23; z <= 34; z++) {
      var dx = x - 28.5, dz = z - 28.5, r = Math.sqrt(dx * dx + dz * dz);
      if (r > 5.6) continue;
      var sec = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * 8) % 8;
      D.cell(x, 4, z, r < 1.5 ? "GOLD" : cols[sec]);
    }
    D.box(28, 5, 28, 29, 6, 29, "GOLD");
  },
  gimmick: {
    setup: function () { BP.GS().pot = 20; this.lights(-1); },
    pot: function () { return BP.GS().pot; },
    lights: function (hot) {
      var O = BP.Board.O, cells = [];
      for (var i = 0; i < 16; i++) {
        var ang = i / 16 * Math.PI * 2;
        cells.push([O[0] + 28 + Math.round(Math.cos(ang) * 7), O[1] + 4, O[2] + 28 + Math.round(Math.sin(ang) * 7), i === hot ? "GOLD" : (i % 2 ? "PINK" : "CYAN")]);
      }
      BP.Mesh.draw("roulette", cells);
    },
    anyLand: function () { BP.GS().pot += 2; },
    land: function (slot, kind, done) {
      if (kind !== "slot") return false;
      this.spin(slot, false, done);
      return true;
    },
    spin: function (slot, free, done) {
      var self = this, k = 0;
      var win = Math.random() < 0.3;
      var sym = ["7", "BAR", "CHERRY", "BELL", "STAR"];
      var reel = win ? [sym[0], sym[0], sym[0]] : [BP.pick(sym), BP.pick(sym), BP.pick(sym)];
      if (!win && reel[0] === reel[1] && reel[1] === reel[2]) reel[2] = reel[2] === "7" ? "BAR" : "7";
      BP.UI.sayAll("cs_slot_spin", [BP.Game.label(slot)], "#ffd700");
      var spinT = function () {
        self.lights(k % 16);
        k++;
        if (k < 18) { BP.Sched.after(100, spinT); return; }
        self.lights(-1);
        BP.UI.bigAll("cs_reels", [reel[0], reel[1], reel[2]]);
        if (win) {
          var pot = BP.GS().pot;
          BP.Game.addCoins(slot, pot);
          BP.GS().pot = 20;
          BP.UI.sayAll("cs_jackpot", [BP.Game.label(slot), pot], "#ffd700");
        } else if (!free) {
          var lost = -BP.Game.addCoins(slot, -5);
          BP.GS().pot += lost;
          BP.UI.sayAll("cs_miss", [BP.Game.label(slot), lost], "#ff9090");
        } else BP.UI.sayAll("cs_miss_free", [BP.Game.label(slot)], "#ff9090");
        BP.Sched.after(1500, done);
      };
      spinT();
    },
    happen: function (slot, done) {
      if (Math.random() < 0.6) { BP.UI.sayAll("cs_hp_free", [BP.Game.label(slot)], "#80ff80"); this.spin(slot, true, done); return; }
      BP.GS().pot += 10;
      BP.UI.sayAll("cs_hp_pot", [BP.GS().pot], "#80ff80");
      BP.Sched.after(1500, done);
    },
    hud: function (lang) { return [BP.tl(lang, "cs_hud", [BP.GS().pot])]; }
  }
};

// ==================================================
// 5. SPACE STATION: 4 floating decks + light bridges + black hole.
//    Gimmick: black hole every 5 turns (shuffle positions & coins of
//    everyone close to the centre), low gravity hops on the decks.
// ==================================================
BP.STAGES.space = {
  key: "space", color: "PURPLE",
  theme: { ground: null, support: null, supportMode: "none", path: "CYAN", door: "MAGENTA" },
  podium: [26, 4],
  layout: function (L) {
    var deck = function (entry, longSpec, shortTile, h, lock) {
      var lg = L.walk(entry, longSpec);
      var sh = L.add(shortTile[0], shortTile[1], h);
      L.link(entry, sh, lock ? { lock: true } : null); L.link(sh, BP.last(lg));
      lg.concat([entry, sh]).forEach(function (i) { L.tag(i, "deck"); });
      return BP.last(lg);
    };
    var nwIn = L.add(2, 3, 2);
    var nwOut = deck(nwIn, "W1 N2 E2 S1", [3, 3], 2);
    var bN = L.walk(nwOut, "E1+1 E1 E1+1");
    var neIn = L.walk(BP.last(bN), "E1")[0];
    var neOut = deck(neIn, "N1 E2 S2 W1", [7, 3], 4);
    var bE = L.walk(neOut, "S1+1 S1 S1+1");
    var seIn = L.walk(BP.last(bE), "S1")[0];
    var seOut = deck(seIn, "E1 S2 W2 N1", [7, 7], 6);
    var bS = L.walk(seOut, "W1-1 W1-1 W1");
    var swIn = L.walk(BP.last(bS), "W1-1")[0];
    var swOut = deck(swIn, "S1 W2 N2 E1", [3, 7], 3, true);
    var bW = L.walk(swOut, "N1 N1-1 N1");
    L.link(BP.last(bW), nwIn);
    L.tagAt(1, 2, "start");
    L.tagAt(3, 1, "shop"); L.tagAt(9, 8, "shop"); L.tagAt(8, 5, "boo");
    [[1, 1], [9, 1], [9, 9], [1, 9], [5, 2], [5, 8]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  decor: function (D) {
    D.floor(-9, "BLACK");
    for (var i = 0; i < 90; i++) {
      var x = BP.CFG.AREA_MIN + ((i * 37) % 60), z = BP.CFG.AREA_MIN + ((i * 53 + 11) % 60);
      D.cell(x, -8, z, i % 5 ? "WHITE" : "YELLOW");
    }
    [[1, 1, 2], [7, 1, 4], [7, 7, 6], [1, 7, 3]].forEach(function (d) {
      var x0 = D.gx(d[0]) - 1, z0 = D.gx(d[1]) - 1;
      D.box(x0, d[2] - 1, z0, x0 + 14, d[2] - 1, z0 + 14, "LGRAY");
      for (var k = 0; k <= 14; k += 14) { D.box(x0 + k, d[2] - 1, z0, x0 + k, d[2] - 1, z0 + 14, "CYAN"); D.box(x0, d[2] - 1, z0 + k, x0 + 14, d[2] - 1, z0 + k, "CYAN"); }
    });
    // black hole
    for (var x2 = 21; x2 <= 32; x2++) for (var z2 = 21; z2 <= 32; z2++) for (var y = 0; y <= 6; y++) {
      var dx = x2 - 26.5, dy = y - 3, dz = z2 - 26.5, r = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (r <= 2.6) D.cell(x2, y, z2, "BLACK");
      else if (y === 3 && Math.sqrt(dx * dx + dz * dz) >= 4 && Math.sqrt(dx * dx + dz * dz) <= 5.4) D.cell(x2, y, z2, "PURPLE");
    }
  },
  gimmick: {
    setup: function () { BP.GS().bh = 5; },
    hopArc: function (tile) { return BP.Board.tiles[tile].tags.deck ? 3.2 : 1.6; },
    roundEnd: function (turn, done) {
      BP.GS().bh--;
      if (BP.GS().bh > 0) { done(); return; }
      BP.GS().bh = 5;
      this.blackhole(done);
    },
    blackhole: function (done) {
      var B = BP.Board, c = [B.O[0] + 26.5, B.O[2] + 26.5];
      BP.UI.bigAll("sp_bh", []);
      BP.Cam.focus(c[0], c[1], 34);
      var S = BP.G.slots.slice(), near = S.filter(function (s) {
        var p = B.center(s.tile), dx = p[0] - c[0], dz = p[2] - c[1];
        return Math.sqrt(dx * dx + dz * dz) <= 22;
      });
      if (near.length < 2) {
        near = S.slice().sort(function (a, b) {
          var pa = B.center(a.tile), pb = B.center(b.tile);
          return (Math.abs(pa[0] - c[0]) + Math.abs(pa[2] - c[1])) - (Math.abs(pb[0] - c[0]) + Math.abs(pb[2] - c[1]));
        }).slice(0, 2);
      }
      BP.Sched.after(1800, function () {
        var tiles = BP.shuffle(near.map(function (s) { return s.tile; }));
        var coins = BP.shuffle(near.map(function (s) { return s.coins; }));
        near.forEach(function (s, i) {
          s.tile = tiles[i]; s.coins = coins[i];
          if (s.coins > s.maxCoins) s.maxCoins = s.coins;
          BP.Game.placePiece(s);
          BP.UI.sayAll("sp_bh_hit", [BP.Game.label(s)], "#c080ff");
        });
        BP.Sched.after(1800, done);
      });
    },
    happen: function (slot, done) {
      if (Math.random() < 0.5) {
        BP.GS().bh = Math.max(1, BP.GS().bh - 1);
        BP.UI.sayAll("sp_hp_count", [BP.GS().bh], "#80ff80");
      } else {
        var decks = [];
        BP.Board.tiles.forEach(function (t, i) { if (t.tags.deck && i !== slot.tile) decks.push(i); });
        BP.Game.warp(slot, BP.pick(decks));
        BP.UI.sayAll("sp_hp_warp", [BP.Game.label(slot)], "#80ff80");
      }
      BP.Sched.after(1500, done);
    },
    hud: function (lang) { return [BP.tl(lang, "sp_hud", [BP.GS().bh])]; }
  }
};

// ==================================================
// 6. VOLCANO TOWER: spiral course up to +8 around a crater, lava sea.
//    Gimmick: 2 stars (1 real, 1 fake that explodes for -10),
//    eruption every 5 turns hits everyone on lava route tiles.
// ==================================================
BP.STAGES.volcano = {
  key: "volcano", color: "ORANGE",
  theme: { ground: "LAVA", support: "BLACK", supportMode: "full", path: "GRAY", door: "GOLD" },
  doubleStar: true,
  podium: [53, 53],
  layout: function (L) {
    var s = L.add(1, 1, 5);
    var top = L.walk(s, "E1 E1+1 E3 E1-1 E1 E1-1");
    var right = L.walk(BP.last(top), "S1 S1-1 S2 S1-1 S1-1 S1-1 S1");
    var bottom = L.walk(BP.last(right), "W1 W1+1 W1+1 W1 W1-1 W1-1 W2");
    var left = L.walk(BP.last(bottom), "N1+1 N1+1 N1+1 N1+1 N1 N1+1 N1");
    L.link(BP.last(left), s);
    var c0 = L.add(4, 5, 8);
    var cr = L.walk(c0, "N1 E2 S2 W2");
    L.link(BP.last(cr), c0);
    var w = L.walk(L.at(1, 5), "E1+1 E1+1"); L.link(BP.last(w), c0);
    var e = L.walk(L.at(6, 5), "E1-2 E1-2"); L.link(BP.last(e), L.at(9, 5));
    var so = L.walk(L.at(5, 6), "S1-2 S1-2"); L.link(BP.last(so), L.at(5, 9));
    var lk = L.walk(L.at(5, 1), "S1+1 S1+1", { lock: true }); L.link(BP.last(lk), L.at(5, 4));
    L.tagAt(1, 7, "start");
    [[9, 7], [9, 8], [9, 9], [8, 9], [7, 9], [4, 9], [3, 9], [2, 9], [1, 9], [1, 8]].forEach(function (p) { L.tagAt(p[0], p[1], "lava"); });
    L.tagAt(7, 1, "shop"); L.tagAt(1, 3, "shop"); L.tagAt(9, 6, "boo");
    [[3, 1], [9, 3], [6, 9], [1, 6], [6, 4], [8, 5]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  decor: function (D) {
    D.floor(-1, "LAVA");
    for (var k = 0; k <= 6; k++) {
      var hs = 15 - 2 * k, hi = hs - 2;
      for (var x = Math.floor(26.5 - hs); x <= Math.ceil(26.5 + hs) - 1; x++) for (var z = Math.floor(26.5 - hs); z <= Math.ceil(26.5 + hs) - 1; z++) {
        var inner = k < 6 && x >= 26.5 - hi && x < 26.5 + hi && z >= 26.5 - hi && z < 26.5 + hi;
        if (!inner) D.cell(x, k, z, k % 2 ? "GRAY" : "BLACK");
      }
    }
    D.box(25, 7, 25, 27, 7, 27, "LAVA");
    D.box(1, 0, 1, 3, 1, 3, "BLACK"); D.box(51, 0, 51, 54, 1, 54, "BLACK");
  },
  gimmick: {
    setup: function () { BP.GS().erupt = 5; },
    roundEnd: function (turn, done) {
      BP.GS().erupt--;
      if (BP.GS().erupt > 0) { done(); return; }
      BP.GS().erupt = 5;
      this.erupt(10, done);
    },
    erupt: function (dmg, done) {
      var O = BP.Board.O, cells = [];
      for (var y = 8; y <= 15; y++) cells.push([O[0] + 26, O[1] + y, O[2] + 26, "LAVA"]);
      [[-2, 0], [2, 0], [0, -2], [0, 2]].forEach(function (d) { cells.push([O[0] + 26 + d[0], O[1] + 13, O[2] + 26 + d[1], "LAVA"]); });
      BP.Mesh.draw("eruption", cells);
      BP.UI.bigAll("vo_erupt", []);
      BP.Cam.focus(O[0] + 26.5, O[2] + 30, 38);
      BP.Sched.after(1800, function () {
        var safe = [];
        BP.Board.tiles.forEach(function (t, i) { if (!t.tags.lava) safe.push(i); });
        var hit = 0;
        BP.G.slots.forEach(function (s) {
          if (!BP.Board.tiles[s.tile].tags.lava) return;
          hit++;
          var n = -BP.Game.addCoins(s, -dmg);
          BP.Game.warp(s, BP.pick(safe));
          BP.UI.sayAll("vo_erupt_hit", [BP.Game.label(s), n], "#ff8040");
        });
        if (!hit) BP.UI.sayAll("vo_erupt_none", [], "#ff8040");
        BP.Sched.after(1600, function () { BP.Mesh.clear("eruption"); done(); });
      });
    },
    happen: function (slot, done) {
      if (Math.random() < 0.5) { BP.UI.sayAll("vo_hp_small", [], "#80ff80"); this.erupt(5, done); return; }
      BP.Board.placeStars();
      BP.UI.sayAll("vo_hp_shuffle", [], "#80ff80");
      BP.Sched.after(1500, done);
    },
    hud: function (lang) { return [BP.tl(lang, "vo_hud", [BP.GS().erupt])]; }
  }
};

BP.STAGE_ORDER = ["garden", "pirates", "metro", "casino", "space", "volcano"];
