// ==================================================
// 08_stages.js
// Layout builder + the 6 vote-able boards and their gimmicks.
// Every board: ~60x60 blocks, 40-50 tiles (3x3 + 2 block paths),
// 3 free branches + 1 locked (key door) shortcut, 5-6 star spots,
// 2 shops, 1 ghost point, heights between 0 and +10.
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
  // decor: see 13_stage_art.js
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
      // sun / moon above the gazebo behind the board + floating lanterns on the moat at night
      var cx = O[0] + 28, cz = O[2] + 52, y = O[1] + 18;
      for (var dx = -1; dx <= 1; dx++) for (var dy = 0; dy <= 2; dy++) if (dx * dx + (dy - 1) * (dy - 1) < 2) cells.push([cx + dx, y + dy, cz, night ? "NE_WHITE" : "NE_YELLOW"]);
      if (night) [[16, 16], [41, 16], [16, 41], [41, 41], [22, 16], [35, 41]].forEach(function (p) { cells.push([O[0] + p[0], O[1], O[2] + p[1], "LANTERN"]); });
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
  theme: { ground: "SEA", support: "PINE_PLANKS", supportMode: "full", path: "PLANKS", door: "BROWN" },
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
  // decor: see 13_stage_art.js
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
  // decor: see 13_stage_art.js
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
  // decor: see 13_stage_art.js
  gimmick: {
    setup: function () { BP.GS().pot = 20; this.lights(-1); },
    pot: function () { return BP.GS().pot; },
    lights: function (hot) {
      var O = BP.Board.O, cells = [];
      for (var i = 0; i < 16; i++) {
        var ang = i / 16 * Math.PI * 2;
        cells.push([O[0] + Math.floor(28.5 + Math.cos(ang) * 4.6), O[1] + 5, O[2] + Math.floor(28.5 + Math.sin(ang) * 4.6), i === hot ? "GOLD" : (i % 2 ? "NE_PINK" : "NE_CYAN")]);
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
  // decor: see 13_stage_art.js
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
    var c0 = L.add(4, 5, 10);
    var cr = L.walk(c0, "N1 E2 S2 W2");
    L.link(BP.last(cr), c0);
    var w = L.walk(L.at(1, 5), "E1+2 E1+2"); L.link(BP.last(w), c0);
    var e = L.walk(L.at(6, 5), "E1-2 E1-3"); L.link(BP.last(e), L.at(9, 5));
    var so = L.walk(L.at(5, 6), "S1-3 S1-3"); L.link(BP.last(so), L.at(5, 9));
    var lk = L.walk(L.at(5, 1), "S1+1 S1+1", { lock: true }); L.link(BP.last(lk), L.at(5, 4));
    L.tagAt(1, 7, "start");
    [[9, 7], [9, 8], [9, 9], [8, 9], [7, 9], [4, 9], [3, 9], [2, 9], [1, 9], [1, 8]].forEach(function (p) { L.tagAt(p[0], p[1], "lava"); });
    L.tagAt(7, 1, "shop"); L.tagAt(1, 3, "shop"); L.tagAt(9, 6, "boo");
    [[3, 1], [9, 3], [6, 9], [1, 6], [6, 4], [8, 5]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  // decor: see 13_stage_art.js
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
      for (var y = 10; y <= 19; y++) cells.push([O[0] + 26, O[1] + y, O[2] + 26, y > 16 ? "MAGMA" : "LAVA"]);
      [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [1, -1], [-1, 1]].forEach(function (d) { cells.push([O[0] + 26 + d[0], O[1] + 17, O[2] + 26 + d[1], "LAVA"]); });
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
