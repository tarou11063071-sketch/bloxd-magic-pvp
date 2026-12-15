// ==================================================
// 08_stages.js
// Layout builder + the 6 vote-able boards and their gimmicks.
// Every board: 80x80 blocks, about 80 tiles (sim: 50-100) (3x3 + 2 block paths),
// 4-12 free branches + 1 locked (key door) shortcut, 5-9 star spots,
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
  podium: [70, 50],
  layout: function (L) {
    // four-leaf clover: a raised fountain ring (+3) with 4 petal loops,
    // 2 stone bridges between petals and a key-door stem through the moat
    var R0 = L.add(5, 5, 3);
    var ring = L.walk(R0, "E3 S3 W3 N2"); L.link(BP.last(ring), R0);
    var A = L.walk(R0, "N1-1 N1-1 N1 N1-1 W4 S4 E1 E1+1 E1"); L.link(BP.last(A), R0);
    var va = L.walk(A[1], "W1 W1 S1"); L.link(BP.last(va), A[13]);
    var B = L.walk(ring[2], "N1-1 N1 N1+1 N1+1 E1+1 E1 E1 E1-1 S1 S1-1 S1 S1-1 W1 W1 W1"); L.link(BP.last(B), ring[2]);
    var C = L.walk(ring[5], "S1-1 S1 S1-1 S1 E4 N4 W1 W1 W1"); L.link(BP.last(C), ring[5]);
    var D = L.walk(ring[8], "S1-1 S1-1 S1 S1 W4 N4 E1 E1 E1"); L.link(BP.last(D), ring[8]);
    var ab = L.walk(A[3], "E1+1 E1+1"); L.link(BP.last(ab), B[3]);
    var cd = L.walk(C[3], "W1 W1"); L.link(BP.last(cd), D[3]);
    var stem = L.walk(ring[1], "N1 N1 N1-1", { lock: true }); L.link(BP.last(stem), ab[1]);
    L.tag(A[9], "start"); L.tag(ring[3], "nightboo");
    L.tagAt(12, 3, "shop"); L.tagAt(1, 10, "shop"); L.tagAt(10, 12, "boo");
    [[3, 1], [11, 1], [12, 10], [3, 12], [3, 3], [10, 5], [6, 8]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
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
      var cx = O[0] + 33, cz = O[2] + 70, y = O[1] + 18;
      for (var dx = -1; dx <= 1; dx++) for (var dy = 0; dy <= 2; dy++) if (dx * dx + (dy - 1) * (dy - 1) < 2) cells.push([cx + dx, y + dy, cz, night ? "NE_WHITE" : "NE_YELLOW"]);
      if (night) [[33, 13], [33, 54], [13, 33], [54, 33], [23, 33], [44, 33]].forEach(function (p) { cells.push([O[0] + p[0], O[1], O[2] + p[1], "LANTERN"]); });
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
  podium: [70, 62],
  layout: function (L) {
    // island A (start), pier, island B (hill), gangway onto the pirate ship
    // (2 decks), gangplank to island C (treasure vault = key door),
    // west pier home, low-tide sea route, rope bridge B -> C
    var a0 = L.add(2, 4, 1);
    var A = L.walk(a0, "W1 N1 N1+1 N1 E1 E1 E1-1 S1 S1 S1 W1"); L.link(BP.last(A), a0);
    var pAB = L.walk(A[6], "E1 E1 E1");
    var b0 = L.add(8, 1, 2); L.link(BP.last(pAB), b0);
    var B = L.walk(b0, "E1+1 E1+1 E1-1 S1 S1-1 S1-1 W1 W1 W1 N1+1 N1"); L.link(BP.last(B), b0);
    var sh = L.walk(B[3], "E1=3 E1=5 S1=4 S1 S1 S1 S1 S1 S1 S1");
    var low = L.walk(sh[3], "W1=3 S1 S1 S1 S1 S1 S1");
    L.link(BP.last(sh), BP.last(low));
    var c0 = L.add(10, 8, 2);
    var gang = L.walk(BP.last(low), "W1=2");
    var C = L.walk(c0, "S1 S1 S1 W1 W1+1 W1 W1-1 W1 N1 N1 N1 E1 E1 E1 E1"); L.link(BP.last(C), c0);
    L.link(gang[0], C[1]);
    var vault = L.walk(C[1], "W1 W1 W1 W1", { lock: true }); L.link(BP.last(vault), C[8]);
    var pW = L.walk(C[8], "W1=1 W1 W1 N1 N1 N1 N1 N1"); L.link(BP.last(pW), a0);
    var sea = L.walk(A[8], "E1=0 E1 S1 S1 S1 S1", { tide: true }); L.link(BP.last(sea), C[11]);
    sea.forEach(function (i) { L.tag(i, "sea blue"); });
    var rope = L.walk(B[6], "S1 S1 S1"); L.link(BP.last(rope), c0);
    sh.slice(1).concat(low).forEach(function (i) { L.tag(i, "ship"); });
    L.tag(A[1], "start"); L.tag(A[3], "cannon"); L.tagAt(7, 11, "cannon");
    L.tagAt(9, 1, "shop"); L.tagAt(5, 9, "shop"); L.tagAt(13, 7, "boo");
    [[3, 1], [11, 3], [13, 9], [12, 6], [8, 11], [2, 7], [8, 8]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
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
  podium: [56, 49],
  layout: function (L) {
    // one-way street grid (rows gz 1/4/8/11 alternate E/W, columns gx
    // 1/5/9/13 alternate N/S); row 4 is the elevated highway (+6) with
    // ramps on the crossing streets; a locked back alley
    var T = {}, H = function (gx, gz) {
      if (gz === 4) return [0, 0, 2, 4, 6, 6, 6, 6, 6, 6, 6, 4, 2, 0][gx];
      if (gx === 5 || gx === 9) return { 2: 2, 3: 4, 5: 4, 6: 2 }[gz] || 0;
      return 0;
    };
    var get = function (gx, gz) { var k = gx + "," + gz; if (T[k] === undefined) T[k] = L.add(gx, gz, H(gx, gz)); return T[k]; };
    var i, j;
    [[1, 1], [4, -1], [8, 1], [11, -1]].forEach(function (r) {
      for (i = 1; i < 13; i++) { var a = r[1] > 0 ? i : 14 - i, b = a + r[1]; L.link(get(a, r[0]), get(b, r[0])); }
    });
    [[1, -1], [5, 1], [9, -1], [13, 1]].forEach(function (c) {
      for (j = 1; j < 11; j++) { var a = c[1] > 0 ? j : 12 - j, b = a + c[1]; L.link(get(c[0], a), get(c[0], b)); }
    });
    var alley = L.walk(get(7, 8), "S1 S1", { lock: true }); L.link(BP.last(alley), get(7, 11));
    L.tag(get(1, 1), "start");
    L.tag(get(3, 1), "station stN"); L.tag(get(13, 6), "station stE"); L.tag(get(11, 11), "station stS"); L.tag(get(1, 6), "station stW");
    L.tag(get(7, 1), "shop"); L.tag(get(3, 11), "shop"); L.tag(get(11, 8), "boo");
    [[11, 1], [7, 4], [13, 9], [3, 8], [9, 10], [5, 6], [1, 3]].forEach(function (p) { L.tag(get(p[0], p[1]), "starc"); });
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
  podium: [70, 70],
  layout: function (L) {
    // carpet loop + amidakuji: 2 stage lanes (down on the left, up on the
    // right) with rungs above and below the giant roulette, side rungs
    // and a locked VIP lounge
    var s = L.add(1, 1, 0, "start");
    var top = L.walk(s, "E11");
    var right = L.walk(BP.last(top), "S1+1 S1+1 S1 S1 S1 S1 S1 S1 S1-1 S1-1");
    var bottom = L.walk(BP.last(right), "W11");
    var left = L.walk(BP.last(bottom), "N9"); L.link(BP.last(left), s);
    var lnL = L.walk(L.at(4, 1), "S1+1 S1+1 S1+1 S1 S1 S1 S1 S1-1 S1-1"); L.link(BP.last(lnL), L.at(4, 11));
    var lnR = L.walk(L.at(9, 11), "N1+1 N1+1 N1+1 N1 N1 N1 N1 N1-1 N1-1"); L.link(BP.last(lnR), L.at(9, 1));
    var r1 = L.walk(lnL[1], "E4"); L.link(BP.last(r1), lnR[7]);
    var r2 = L.walk(lnR[1], "W4"); L.link(BP.last(r2), lnL[7]);
    var r3 = L.walk(L.at(1, 7), "E1+1 E1+1"); L.link(BP.last(r3), lnL[5]);
    var r4 = L.walk(lnR[5], "E1 E1-1"); L.link(BP.last(r4), L.at(12, 5));
    var vip = L.walk(L.at(12, 3), "E1+1 S1 S1 S1 S1 S1", { lock: true }); L.link(BP.last(vip), L.at(12, 8));
    L.tagAt(6, 1, "slot"); L.tagAt(13, 6, "slot"); L.tagAt(7, 11, "slot");
    L.tagAt(10, 1, "shop"); L.tagAt(3, 11, "shop"); L.tagAt(1, 4, "boo");
    [[12, 7], [1, 9], [6, 3], [7, 9], [4, 6], [9, 7], [8, 1]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
  },
  // decor: see 13_stage_art.js
  gimmick: {
    setup: function () { BP.GS().pot = 20; this.lights(-1); },
    pot: function () { return BP.GS().pot; },
    lights: function (hot) {
      var O = BP.Board.O, cells = [];
      for (var i = 0; i < 16; i++) {
        var ang = i / 16 * Math.PI * 2;
        cells.push([O[0] + Math.floor(33.5 + Math.cos(ang) * 8.6), O[1] + 5, O[2] + Math.floor(33.5 + Math.sin(ang) * 8.6), i === hot ? "GOLD" : (i % 2 ? "NE_PINK" : "NE_CYAN")]);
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
  podium: [72, 36],
  layout: function (L) {
    // 4 corner decks (one-way 3 x 3 rings you may circle again), 4 light
    // bridges, an orbit ring (+5) above the black hole with 2 spokes in
    // (the west one is the key door) and 2 spokes out
    var deck = function (gx, gz, h, spec) {
      var e = L.add(gx, gz, h), d = L.walk(e, spec); L.link(BP.last(d), e);
      d.concat([e]).forEach(function (i) { L.tag(i, "deck"); });
      return { e: e, x: d[1] };
    };
    var NW = deck(2, 3, 2, "E1 N1 N1 W1 W1 S1 S1"), NE = deck(11, 2, 4, "S1 E1 E1 N1 N1 W1 W1");
    var SE = deck(12, 11, 6, "W1 S1 S1 E1 E1 N1 N1"), SW = deck(3, 12, 3, "N1 W1 W1 S1 S1 E1 E1");
    var bN = L.walk(NW.x, "E1 E1+1 E1 E1 E1 E1+1 E1"); L.link(BP.last(bN), NE.e);
    var bE = L.walk(NE.x, "S1 S1+1 S1 S1 S1 S1+1 S1"); L.link(BP.last(bE), SE.e);
    var bS = L.walk(SE.x, "W1 W1-1 W1 W1-1 W1 W1-1 W1"); L.link(BP.last(bS), SW.e);
    var bW = L.walk(SW.x, "N1 N1 N1 N1-1 N1 N1 N1"); L.link(BP.last(bW), NW.e);
    var o0 = L.add(7, 5, 5);
    var orb = L.walk(o0, "E2 S4 W4 N4 E1"); L.link(BP.last(orb), o0);
    var s1 = L.walk(L.at(7, 2), "S1+1 S1+1"); L.link(BP.last(s1), o0);
    var s2 = L.walk(L.at(2, 7), "E1+1 E1+1", { lock: true }); L.link(BP.last(s2), L.at(5, 7));
    var s3 = L.walk(L.at(9, 7), "E1 E1"); L.link(BP.last(s3), L.at(12, 7));
    var s4 = L.walk(L.at(7, 9), "S1 S1-1"); L.link(BP.last(s4), L.at(7, 12));
    orb.concat([o0]).forEach(function (i) { L.tag(i, "orbit"); });
    L.tagAt(1, 2, "start");
    L.tagAt(3, 1, "shop"); L.tagAt(13, 12, "shop"); L.tagAt(12, 8, "boo");
    [[1, 1], [13, 1], [13, 13], [1, 13], [9, 9], [5, 5], [10, 2]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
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
      var B = BP.Board, c = [B.O[0] + 36.5, B.O[2] + 36.5];
      BP.UI.bigAll("sp_bh", []);
      BP.Cam.focus(c[0], c[1], 44);
      var S = BP.G.slots.slice(), near = S.filter(function (s) {
        var p = B.center(s.tile), dx = p[0] - c[0], dz = p[2] - c[1];
        return Math.sqrt(dx * dx + dz * dz) <= 28;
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
// 6. VOLCANO TOWER: spiral course up to the +10 summit ring, lava sea.
//    Gimmick: 2 stars (1 real, 1 fake that explodes for -10),
//    eruption every 5 turns hits everyone on lava route tiles.
// ==================================================
BP.STAGES.volcano = {
  key: "volcano", color: "ORANGE",
  theme: { ground: "LAVA", support: "BLACK", supportMode: "full", path: "GRAY", door: "GOLD" },
  doubleStar: true,
  podium: [70, 70],
  layout: function (L) {
    // lava plain loop, terraced switchback up the front face to the
    // summit ring (+10) around the crater, 3 descents (east chute, west
    // trail, back slope), a terrace escape path and a locked gondola
    var s = L.add(1, 1, 1);
    var top = L.walk(s, "E10");
    var right = L.walk(BP.last(top), "S1 S1 S1 S1 S1 S1-1 S1 S1 S1 S1");
    var bottom = L.walk(BP.last(right), "W1 W1 W1 W1+1 W1 W1 W1-1 W1 W1 W1");
    var left = L.walk(BP.last(bottom), "N1 N1 N1 N1+1 N1 N1 N1 N1 N1"); L.link(BP.last(left), s);
    var sw = L.walk(L.at(3, 1), "S1+1 E1 E1+1 E1 E1+1 E1 E1+1 E1 S1+1 W1 W1+1 W1 W1+1 W1 W1 S1+1 E1 E1");
    var c0 = L.add(5, 5, 10);
    var ring = L.walk(c0, "E3 S3 W3 N2"); L.link(BP.last(ring), c0);
    L.link(BP.last(sw), ring[0]);
    var dE = L.walk(L.at(8, 6), "E1-3 E1-3"); L.link(BP.last(dE), L.at(11, 6));
    var dW = L.walk(L.at(5, 7), "W1-3 W1-3 W1-2"); L.link(BP.last(dW), L.at(1, 7));
    var dS = L.walk(L.at(6, 8), "S1-3 S1-3"); L.link(BP.last(dS), L.at(6, 11));
    var esc = L.walk(L.at(4, 3), "W1-3 W1-2"); L.link(BP.last(esc), L.at(1, 3));
    var gon = L.walk(L.at(1, 4), "E1+3 E1+3", { lock: true }); L.link(BP.last(gon), L.at(4, 4));
    L.tagAt(1, 10, "start");
    for (var x = 1; x <= 11; x++) L.tagAt(x, 11, "lava");
    [[11, 8], [11, 9], [11, 10]].forEach(function (p) { L.tagAt(p[0], p[1], "lava"); });
    L.tagAt(9, 1, "shop"); L.tagAt(1, 5, "shop"); L.tagAt(11, 4, "boo");
    [[6, 1], [11, 3], [8, 11], [1, 9], [8, 8], [9, 2], [3, 7]].forEach(function (p) { L.tagAt(p[0], p[1], "starc"); });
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
      for (var y = 9; y <= 20; y++) for (var q = 0; q < 4; q++) cells.push([O[0] + 33 + (q & 1), O[1] + y, O[2] + 33 + (q >> 1), y > 17 ? "MAGMA" : "LAVA"]);
      [[-2, 0], [3, 0], [0, -2], [0, 3], [-1, -1], [2, 2], [2, -1], [-1, 2]].forEach(function (d) { cells.push([O[0] + 33 + d[0], O[1] + 18, O[2] + 33 + d[1], "LAVA"]); });
      BP.Mesh.draw("eruption", cells);
      BP.UI.bigAll("vo_erupt", []);
      BP.Cam.focus(O[0] + 34, O[2] + 38, 46);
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
