// ==================================================
// minigames/01_ffa_20.js
// The 20 free-for-all (4 player) minigames. Action first; only two
// (balloon, drill) are click-mashing games. 30-45 seconds each.
// Every game builds its own stage with the BP.Arena builder (local
// coordinates, floor y = -1) and gives CPUs an AI in cpu(st, a, dt).
// ==================================================
BP.BLOCKS.COAL_ORE = ["Coal Ore", "Stone"];
BP.BLOCKS.IRON_ORE = ["Iron Ore", "Stone"];
BP.BLOCKS.GOLD_ORE = ["Gold Ore", "Yellow Concrete"];
BP.BLOCKS.DIAMOND_ORE = ["Diamond Ore", "Light Blue Concrete"];

(function () {
  var M = BP.MG, R = BP.Arena, PI = Math.PI;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var PAINT = ["RED", "BLUE", "LIME", "YELLOW"];
  var circle = function (a, r) { var t = a.i * PI / 2 + PI / 4; return [Math.cos(t) * r, 0, Math.sin(t) * r]; };
  var row = function (a, gap, z, y) { return [(a.i - 1.5) * gap, y || 0, z || 0]; };
  var skill = function (a) { if (!a.ai.sk) a.ai.sk = rnd(0.7, 1); return a.ai.sk; };
  var aliveInfo = function (st, lang) { return BP.tl(lang, "mg_alive", [M.others(st, {}).length]); };
  var ptsInfo = function (key) { return function (st, lang) { return BP.tl(lang, key, [M.scoreLine(st)]); }; };
  var cd = function (a, name, ms) { var t = a.ai["cd_" + name] || 0; if (BP.now < t) return false; a.ai["cd_" + name] = BP.now + ms; return true; };

  // ---------------------------------------------------------------
  // 1. Spleef: dig the snow under the others
  // ---------------------------------------------------------------
  M.register({
    key: "spleef", time: 40, fall: "out", fallY: -5, items: [["Wood Spade", 1]], reach: 5,
    build: function (st, R) { R.disc(0, 0, 9, "SNOW"); R.disc(0, 0, 11, "LAVA", -9); },
    spawn: function (st, a) { return circle(a, 5); },
    dig: function (c) { if (c && R.get(c[0], c[1], c[2]) === "SNOW") { R.set(c[0], c[1], c[2], "AIR"); M.sound("hit1", 0.4, 1.3); return true; } return false; },
    click: function (st, a, alt, hit) { this.dig(hit.cell); },
    change: function (st, a, l, from, to) { if (to === "Air") this.dig(l); return false; },
    cpu: function (st, a, dt) {
      var b = M.nearest(st, a), ai = a.ai;
      if (!ai.wt || !M.floorAt(ai.wt[0], ai.wt[1])) ai.wt = null;
      M.wander(a, -8, -8, 8, 8, 3.6);
      if (b && M.dist(a, b) < 4.5 && cd(a, "dig", rnd(600, 1100) / skill(a))) {
        var exact = Math.random() < 0.35, ox = exact ? 0 : BP.rand(-1, 1), oz = exact ? 0 : BP.rand(-1, 1);
        this.dig([Math.floor(b.x) + ox, -1, Math.floor(b.z) + oz]);
      }
      // step back from holes
      if (!M.floorAt(a.x + a.mx * 0.15, a.z + a.mz * 0.15)) { a.mx = -a.mx; a.mz = -a.mz; ai.wt = null; }
    },
    info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 2. Knockback sumo on an ice ring (the ring melts after 20 s)
  // ---------------------------------------------------------------
  M.register({
    key: "sumo", time: 40, fall: "out", fallY: -4, items: [["Stick", 1]], push: 7, reach: 3.6,
    build: function (st, R) { R.disc(0, 0, 6.5, "ICE"); R.disc(0, 0, 1.2, "NE_CYAN"); R.disc(0, 0, 8, "WATER", -7); },
    spawn: function (st, a) { return circle(a, 4); },
    tick: function (st) {
      if (!st.vars.melt && BP.now - st.t0 > 20000) {
        st.vars.melt = true;
        for (var x = -7; x <= 7; x++) for (var z = -7; z <= 7; z++) if (x * x + z * z > 4.6 * 4.6 && R.get(x, -1, z) === "ICE") R.set(x, -1, z, "AIR");
        M.sound("hit3", 0.5, 0.8);
      }
    },
    cpu: function (st, a) {
      var b = M.nearest(st, a), d0 = Math.sqrt(a.x * a.x + a.z * a.z), lim = st.vars.melt ? 3 : 4.6;
      if (d0 > lim) { M.steer(a, 0, 0, 4.2); return; }
      if (!b) return;
      M.steer(a, b.x, b.z, 3.4 + skill(a));
      if (M.dist(a, b) < 2.2 && cd(a, "hit", rnd(500, 900) / skill(a))) M.melee(a, b);
    },
    info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 3. Obstacle race: hurdles, ice gaps, moving walls, stones, jump pad
  // ---------------------------------------------------------------
  var RACE_CP = [0, 14, 22, 34, 44, 52];
  M.register({
    key: "race", time: 45, fall: "respawn", fallY: -5, race: true,
    build: function (st, R) {
      R.floor(-3, -2, 3, 13, "SMOOTH");
      R.box(-3, 0, 7, 3, 0, 7, "W_ORANGE"); R.box(-3, 0, 10, 3, 0, 10, "W_ORANGE");
      R.floor(-3, 14, 3, 21, "ICE"); R.floor(-3, 16, 3, 16, "AIR"); R.floor(-3, 19, 3, 19, "AIR");
      R.floor(-3, 22, 3, 33, "SMOOTH");
      R.floor(-1, 35, 0, 36, "LIME"); R.floor(1, 38, 2, 39, "LIME", 0); R.floor(-2, 41, -1, 42, "LIME");
      R.floor(-3, 44, 3, 46, "SMOOTH"); R.floor(-1, 45, 1, 46, "NE_LIME");
      R.box(-3, 0, 47, 3, 0, 47, "GL_WHITE");
      R.floor(-3, 48, 3, 52, "SMOOTH", 1);
      R.floor(-3, 53, 3, 54, "SMOOTH", 0); R.floor(-3, 55, 3, 58, "SMOOTH", -1);
      R.floor(-3, 59, 3, 64, "GOLD");
      R.box(-3, 0, 64, 3, 3, 64, "GL_YELLOW");
      R.disc(0, 30, 14, "WATER", -9);
    },
    spawn: function (st, a) { return row(a, 1.6, 0); },
    respawn: function (st, a) { var cp = 0; RACE_CP.forEach(function (z) { if ((a.ai.maxz || 0) >= z) cp = z; }); return [(a.i - 1.5) * 1.5, cp === 52 ? 2 : 0, cp + 0.5]; },
    walls: function (st) {
      var t = (BP.now - st.t0) / 1000, cells = [];
      [[25, 0], [30, PI]].forEach(function (w) {
        var cx = Math.round(Math.sin(t * 2.1 + w[1]) * 3);
        for (var x = cx - 1; x <= cx + 1; x++) for (var y = 0; y <= 1; y++) cells.push([x, y, w[0], "NE_RED"]);
      });
      R.group("walls", cells);
    },
    tick: function (st) {
      if (BP.now - (st.vars.wt || 0) > 150) { st.vars.wt = BP.now; this.walls(st); }
      st.a.forEach(function (a) {
        if (!a.alive || a.done) return;
        a.ai.maxz = Math.max(a.ai.maxz || 0, a.z);
        if (a.z >= 59.5 && a.y > -0.5) { M.goal(a); return; }
        var k = R.get(Math.floor(a.x), Math.floor(a.y + 0.02) - 1, Math.floor(a.z));
        if (k === "NE_LIME" && cd(a, "pad", 900)) {
          M.sound("hit1", 0.5, 1.6);
          if (a.cpu) { a.vy = 11; a.ground = false; }
          else if (BP.has("applyImpulse")) BP.call("applyImpulse", a.pid, 0, 15, 3);
          else M.place(a, [a.x, 2, 48.5]);
        }
      });
    },
    cpu: function (st, a) {
      var ai = a.ai, sp = 3.4 + skill(a) * 0.9, z = a.z, tx = (a.i - 1.5) * 1.5;
      if (ai.stopT && BP.now < ai.stopT) return;
      if (Math.random() < 0.002) { ai.stopT = BP.now + 600; return; }
      var wp = null;
      if (z > 33 && z < 44) [[-0.5, 35.5], [1.5, 38.5], [-1.5, 41.5], [0, 44.8]].forEach(function (w) { if (!wp && w[1] > z + 0.35) wp = w; });
      if (wp) M.steer(a, wp[0], wp[1], sp);
      else if (z > 43.5 && z < 47 && a.y < 0.8) M.steer(a, 0, 45.8, sp);
      else M.steer(a, tx, z + 3, sp);
      // wait for the moving walls
      var wall = false;
      for (var dz = 0.6; dz <= 2.2; dz += 0.8) if (R.solid(a.x, 0, a.z + dz) && R.get(a.x, 0, a.z + dz) === "NE_RED") wall = true;
      if (wall) { a.mx = 0; a.mz = 0; return; }
      var sl = Math.sqrt(a.mx * a.mx + a.mz * a.mz) || 1;
      if (a.ground && !M.floorAt(a.x + a.mx / sl * 0.8, a.z + a.mz / sl * 0.8, a.y)) a.jump = true;
    },
    result: function (st) { return st.a.map(function (a) { return a.done ? a.score : Math.floor(a.ai.maxz || 0); }); },
    info: function (st, lang, a) { return a ? BP.tl(lang, "mg_i_prog", [Math.min(100, Math.floor((a.ai.maxz || 0) / 59.5 * 100))]) : ""; }
  });

  // ---------------------------------------------------------------
  // 4. Meteor survival: dodge the red warning rings
  // ---------------------------------------------------------------
  M.register({
    key: "meteor", time: 40, elim: true, fallY: -4, fall: "out",
    build: function (st, R) { R.floor(-8, -8, 8, 8, "SBRICKS"); R.walls(-9, -9, 9, 9, -1, 4, "GLASS"); },
    spawn: function (st, a) { return circle(a, 4); },
    start: function (st) { st.vars.met = []; st.vars.nextT = BP.now + 800; st.vars.n = 0; },
    tick: function (st) {
      var V = st.vars, el = (BP.now - st.t0) / 1000;
      if (BP.now >= V.nextT) {
        V.nextT = BP.now + Math.max(450, 1300 - el * 25);
        var cnt = el > 25 ? 3 : (el > 12 ? 2 : 1);
        for (var k = 0; k < cnt; k++) {
          var tgt = Math.random() < 0.5 ? BP.pick(M.others(st, {})) : null;
          var cx = tgt ? BP.clamp(tgt.x + rnd(-1, 1), -7, 7) : rnd(-7, 7), cz = tgt ? BP.clamp(tgt.z + rnd(-1, 1), -7, 7) : rnd(-7, 7);
          var id = V.n++, cells = [];
          for (var x = -2; x <= 2; x++) for (var z = -2; z <= 2; z++) if (x * x + z * z <= 4.5) cells.push([cx + x, 0, cz + z, "CP_RED"]);
          R.group("warn" + id, cells);
          V.met.push({ id: id, x: cx, z: cz, t: BP.now + 1700 });
        }
      }
      V.met = V.met.filter(function (m) {
        var left = m.t - BP.now, cx = Math.floor(m.x), cz = Math.floor(m.z);
        if (left > 0) {
          var h = Math.max(1, Math.floor(left / 1700 * 14));
          R.group("rock" + m.id, left < 900 ? [[cx, h, cz, "MAGMA"], [cx + 1, h, cz, "MAGMA"], [cx, h, cz + 1, "MAGMA"], [cx + 1, h, cz + 1, "MAGMA"]] : []);
          return true;
        }
        R.group("rock" + m.id, []); R.group("warn" + m.id, []);
        M.sound("hit3", 0.6, 0.7);
        st.a.forEach(function (a) {
          var dx = a.x - (m.x + 0.5), dz = a.z - (m.z + 0.5);
          if (a.alive && dx * dx + dz * dz < 2.3 * 2.3 && a.y < 2.5) M.out(a);
        });
        return false;
      });
    },
    cpu: function (st, a) {
      var danger = null, ai = a.ai;
      (st.vars.met || []).forEach(function (m) {
        var dx = a.x - (m.x + 0.5), dz = a.z - (m.z + 0.5);
        if (dx * dx + dz * dz < 2.9 * 2.9 && m.t - BP.now < 1700 - (1 - skill(a)) * 1500 - 150) danger = m;
      });
      if (danger) {
        var dx = a.x - danger.x - 0.5, dz = a.z - danger.z - 0.5, d = Math.sqrt(dx * dx + dz * dz) || 1;
        ai.wt = [BP.clamp(a.x + dx / d * 4, -7.5, 7.5), BP.clamp(a.z + dz / d * 4, -7.5, 7.5)];
        ai.wtT = BP.now + 900;
        M.steer(a, ai.wt[0], ai.wt[1], 4.4);
      } else M.wander(a, -7, -7, 7, 7, 3);
    },
    info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 5. Colour match dash: stand on the called colour in time
  // ---------------------------------------------------------------
  var CM = ["RED", "BLUE", "LIME", "YELLOW", "PURPLE", "ORANGE"];
  M.register({
    key: "colormatch", time: 45, fall: "out", fallY: -4,
    paint: function (st) {
      var V = st.vars;
      V.cols = [];
      for (var t = 0; t < 16; t++) V.cols.push(BP.pick(CM));
      V.want = BP.pick(CM);
      var have = V.cols.filter(function (c) { return c === V.want; }).length;
      while (have < 2) { V.cols[BP.rand(0, 15)] = V.want; have = V.cols.filter(function (c) { return c === V.want; }).length; }
      for (var x = -8; x < 8; x++) for (var z = -8; z < 8; z++) R.set(x, -1, z, V.cols[Math.floor((x + 8) / 4) + 4 * Math.floor((z + 8) / 4)]);
      var sign = [];
      for (var sx = -2; sx <= 2; sx++) for (var sy = 2; sy <= 5; sy++) sign.push([sx, sy, 11, V.want]);
      R.group("sign", sign);
    },
    build: function (st, R) {
      for (var x = -8; x < 8; x++) for (var z = -8; z < 8; z++) R.put(x, -1, z, "WHITE");
      R.box(-3, 1, 12, 3, 6, 12, "QUARTZ");
    },
    spawn: function (st, a) { return circle(a, 3); },
    round: function (st) {
      var V = st.vars, wait = Math.max(1800, 3200 - V.round * 180);
      V.round++;
      this.paint(st);
      V.phase = "call"; V.dropT = BP.now + wait; V.callT = BP.now;
      BP.UI.bigAll("mg_cm_call", [function (l) { return BP.tl(l, "mg_col_" + V.want); }]);
      M.sound("indicatorTick", 0.6, 1);
      st.a.forEach(function (a) { a.ai.tile = null; });
    },
    start: function (st) { st.vars.round = 0; this.round(st); },
    tick: function (st) {
      var V = st.vars;
      if (V.phase === "call" && BP.now >= V.dropT) {
        V.phase = "drop"; V.backT = BP.now + 1500;
        for (var x = -8; x < 8; x++) for (var z = -8; z < 8; z++) if (R.get(x, -1, z) !== V.want) R.set(x, -1, z, "AIR");
        M.sound("hit3", 0.5, 1);
      } else if (V.phase === "drop" && BP.now >= V.backT) this.round(st);
    },
    cpu: function (st, a) {
      var V = st.vars, ai = a.ai;
      if (V.phase !== "call") return;
      if (!ai.tile && BP.now - V.callT > rnd(250, 900) * (1.6 - skill(a))) {
        var best = null, bd = 1e9;
        V.cols.forEach(function (c, t) {
          var cx = -8 + (t % 4) * 4 + 2, cz = -8 + Math.floor(t / 4) * 4 + 2, d = Math.abs(cx - a.x) + Math.abs(cz - a.z);
          if (c === V.want && d < bd) { bd = d; best = [cx + rnd(-1, 1), cz + rnd(-1, 1)]; }
        });
        if (Math.random() < 0.07 * (1.5 - skill(a))) best = [rnd(-7, 7), rnd(-7, 7)];
        ai.tile = best;
      }
      if (ai.tile) M.steer(a, ai.tile[0], ai.tile[1], 4.3);
    },
    info: function (st, lang) {
      var V = st.vars;
      return (V.want ? BP.tl(lang, "mg_cm_call", [BP.tl(lang, "mg_col_" + V.want)]) + "   " : "") + aliveInfo(st, lang);
    }
  });

  // ---------------------------------------------------------------
  // 6. Bomb tag: pass the bomb by touching, it explodes at 0
  // ---------------------------------------------------------------
  M.register({
    key: "bombtag", time: 45, elim: true, fall: "respawn", fallY: -4, reach: 3,
    build: function (st, R) { R.floor(-9, -9, 9, 9, "GRASS"); R.walls(-10, -10, 10, 10, -1, 4, "GLASS"); R.box(-3, 0, -3, -3, 1, -3, "LOG"); R.box(3, 0, 3, 3, 1, 3, "LOG"); },
    spawn: function (st, a) { return circle(a, 6); },
    give: function (st, a) {
      var V = st.vars;
      V.holder = a; V.passT = BP.now;
      if (!V.boomT) V.boomT = BP.now + rnd(7000, 11000);
      M.sound("indicatorTick", 0.6, 1.4);
    },
    newBomb: function (st) {
      var left = M.others(st, {});
      if (left.length < 2) return;
      st.vars.boomT = 0;
      this.give(st, BP.pick(left));
      BP.UI.sayAll("mg_bt_new", [BP.Game.label(st.vars.holder.slot)], BP.SLOT_COLORS[st.vars.holder.i]);
    },
    start: function (st) { this.newBomb(st); },
    hit: function (st, a, b) { if (st.vars.holder === a && BP.now - st.vars.passT > 600) { this.give(st, b); M.push(b, a.x, a.z, 4, 3); } },
    tick: function (st) {
      var V = st.vars, h = V.holder;
      if (!h) return;
      if (BP.now >= V.boomT) {
        V.holder = null;
        BP.UI.bigAll("mg_bt_boom", [BP.Game.label(h.slot)]);
        R.group("bomb", []);
        M.out(h);
        var self = this;
        BP.Sched.after(1500, function () { if (M.cur && M.cur.st === st && !M.cur.over) self.newBomb(st); });
        return;
      }
      if (BP.now - V.passT > 700) M.others(st, h).forEach(function (b) { if (V.holder === h && M.dist(h, b) < 1.3 && Math.abs(h.y - b.y) < 1.5) { V.passT = BP.now; V.holder = b; M.sound("indicatorTick", 0.6, 1.4); } });
      R.group("bomb", [[V.holder.x, V.holder.y + 2.6, V.holder.z, "NE_RED"]]);
    },
    cpu: function (st, a) {
      var V = st.vars, h = V.holder;
      if (!h) { M.wander(a, -8, -8, 8, 8, 3); return; }
      if (h === a) {
        var b = M.nearest(st, a);
        if (b) { M.steer(a, b.x, b.z, 4.2 + skill(a) * 0.6); if (M.dist(a, b) < 2.2) M.melee(a, b); }
      } else {
        var dx = a.x - h.x, dz = a.z - h.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
        if (d < 6) M.steer(a, BP.clamp(a.x + dx / d * 4 + (a.x > 0 ? -1 : 1) * (Math.abs(a.x) > 7 ? 3 : 0), -8, 8), BP.clamp(a.z + dz / d * 4 + (a.z > 0 ? -1 : 1) * (Math.abs(a.z) > 7 ? 3 : 0), -8, 8), 3.8 + skill(a) * 0.5);
        else M.wander(a, -8, -8, 8, 8, 2.5);
      }
    },
    info: function (st, lang) {
      var h = st.vars.holder;
      return (h ? BP.tl(lang, "mg_bt_hold", ["P" + (h.i + 1), Math.max(0, Math.ceil((st.vars.boomT - BP.now) / 1000))]) + "   " : "") + aliveInfo(st, lang);
    }
  });

  // ---------------------------------------------------------------
  // 7. 30 second speed tower: stack blocks under your feet
  // ---------------------------------------------------------------
  M.register({
    key: "tower", time: 30, fall: "respawn", fallY: -4, items: [["WOOL", 99]],
    build: function (st, R) {
      R.floor(-8, -8, 8, 8, "SMOOTH");
      for (var i = 0; i < 4; i++) { var p = circle({ i: i }, 5.5); R.floor(Math.floor(p[0]) - 1, Math.floor(p[2]) - 1, Math.floor(p[0]) + 1, Math.floor(p[2]) + 1, M.WOOL[i]); }
    },
    spawn: function (st, a) { var p = circle(a, 5.5); return [Math.floor(p[0]) + 0.5, 0, Math.floor(p[2]) + 0.5]; },
    place: function (st, a, c) {
      if (c[1] < 0 || c[1] > 40 || R.get(c[0], c[1], c[2])) return false;
      R.set(c[0], c[1], c[2], M.WOOL[a.i]);
      a.score = Math.max(a.score, c[1] + 1);
      M.sound("hit1", 0.3, 1.5);
      return true;
    },
    click: function (st, a) {
      // jump + click: a block appears under your feet
      if (!cd(a, "pl", 200)) return;
      var fx = Math.floor(a.x), fz = Math.floor(a.z), fy = Math.floor(a.y);
      if (a.y - fy > 0.2 && !R.get(fx, fy, fz) && R.solid(fx, fy - 1, fz) && this.place(st, a, [fx, fy, fz])) M.place(a, [a.x, fy + 1, a.z]);
    },
    change: function (st, a, l, from, to) {
      if (to !== M.WOOL_ITEM[a.i] || from !== "Air" || Math.abs(l[0] + 0.5 - a.x) > 2.5 || Math.abs(l[2] + 0.5 - a.z) > 2.5 || l[1] < 0 || l[1] > 40) return false;
      a.score = Math.max(a.score, l[1] + 1);
      return true;
    },
    cpu: function (st, a) {
      a.free = true;
      if (!cd(a, "stack", rnd(520, 950) / skill(a))) return;
      var c = [Math.floor(a.x), Math.floor(a.y), Math.floor(a.z)];
      if (this.place(st, a, c)) a.y = c[1] + 1;
    },
    info: ptsInfo("mg_i_height")
  });

  // ---------------------------------------------------------------
  // 8. Paint battle: walk on (or click) the floor to paint it
  // ---------------------------------------------------------------
  M.register({
    key: "paint", time: 35, fall: "respawn", fallY: -4, reach: 8,
    build: function (st, R) { R.floor(-10, -10, 9, 9, "WHITE"); R.walls(-11, -11, 10, 10, -1, 3, "GLASS"); },
    spawn: function (st, a) { return circle(a, 7); },
    start: function (st) { st.vars.own = {}; },
    paint: function (st, a, x, z) {
      if (x < -10 || x > 9 || z < -10 || z > 9) return;
      var id = x + "," + z;
      if (st.vars.own[id] === a.i) return;
      st.vars.own[id] = a.i;
      R.set(x, -1, z, PAINT[a.i]);
    },
    count: function (st) {
      var n = [0, 0, 0, 0], o = st.vars.own || {};
      for (var k in o) n[o[k]]++;
      st.a.forEach(function (a) { a.score = n[a.i]; });
      return n;
    },
    tick: function (st) {
      var self = this;
      st.a.forEach(function (a) { if (a.y > -0.5 && a.y < 1.2) self.paint(st, a, Math.floor(a.x), Math.floor(a.z)); });
      if (BP.now - (st.vars.cT || 0) > 500) { st.vars.cT = BP.now; this.count(st); }
    },
    splash: function (st, a, cx, cz) { for (var x = -1; x <= 1; x++) for (var z = -1; z <= 1; z++) this.paint(st, a, cx + x, cz + z); },
    click: function (st, a, alt, hit) {
      if (hit.cell && hit.cell[1] === -1 && cd(a, "spl", 350)) { this.splash(st, a, hit.cell[0], hit.cell[2]); M.sound("hit1", 0.3, 1.8); }
    },
    cpu: function (st, a) {
      var ai = a.ai, own = st.vars.own;
      if (!ai.wt || BP.now > ai.wtT || M.steer(a, ai.wt[0], ai.wt[1], 4.2) < 0.5) {
        var best = null, bd = 1e9;
        for (var k = 0; k < 14; k++) {
          var x = BP.rand(-10, 9), z = BP.rand(-10, 9), d = Math.abs(x - a.x) + Math.abs(z - a.z) + (own[x + "," + z] === a.i ? 30 : 0);
          if (d < bd) { bd = d; best = [x + 0.5, z + 0.5]; }
        }
        ai.wt = best; ai.wtT = BP.now + 3000;
      }
      M.steer(a, ai.wt[0], ai.wt[1], 4.2);
      if (cd(a, "spl", rnd(500, 900) / skill(a))) this.splash(st, a, Math.floor(BP.clamp(a.x + rnd(-4, 4), -10, 9)), Math.floor(BP.clamp(a.z + rnd(-4, 4), -10, 9)));
    },
    result: function (st) { return this.count(st); },
    info: ptsInfo("mg_i_pts")
  });

  // ---------------------------------------------------------------
  // 9. Mob survival: run from the monsters in a small arena
  // ---------------------------------------------------------------
  var MOB = { key: "mgmob", mobs: ["Draugr Zombie", "Draugr Skeleton", "Wolf"], block: "GREEN", color: "#60c060" };
  M.register({
    key: "mobs", time: 40, elim: true, fall: "respawn", fallY: -4,
    build: function (st, R) { R.floor(-8, -8, 8, 8, "GRASS"); R.walls(-9, -9, 9, 9, -1, 4, "GLASS"); R.box(0, 0, 0, 0, 1, 0, "LOG"); },
    spawn: function (st, a) { return circle(a, 3); },
    addMob: function (st) {
      var V = st.vars, k = V.mobs.length, c = [[-7.5, -7.5], [7.5, 7.5], [-7.5, 7.5], [7.5, -7.5]][k % 4];
      var m = { k: k, x: c[0], y: 0, z: c[1] };
      V.mobs.push(m);
      BP.Mesh.piece("mg:mob:" + k, MOB, R.w(m.x, 0, m.z), null, "mg", { text: "!", color: "#ff5050" });
    },
    start: function (st) { st.vars.mobs = []; this.addMob(st); this.addMob(st); st.vars.addT = BP.now + 5000; },
    tick: function (st, dt) {
      var V = st.vars, el = (BP.now - st.t0) / 1000, sp = Math.min(4.4, 2.5 + el * 0.06);
      if (BP.now >= V.addT && V.mobs.length < 7) { V.addT = BP.now + 5000; this.addMob(st); }
      V.mobs.forEach(function (m) {
        var b = M.nearest(st, { x: m.x, z: m.z });
        if (!b) return;
        var dx = b.x - m.x, dz = b.z - m.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
        m.x = BP.clamp(m.x + dx / d * sp * dt, -8, 8); m.z = BP.clamp(m.z + dz / d * sp * dt, -8, 8);
        if (d < 0.9 && Math.abs(b.y) < 1.5) M.out(b);
        if (BP.now - (m.t || 0) > 100) { m.t = BP.now; BP.Mesh.movePiece("mg:mob:" + m.k, R.w(m.x, 0, m.z)); }
      });
    },
    cpu: function (st, a) {
      var fx = 0, fz = 0;
      (st.vars.mobs || []).forEach(function (m) {
        var dx = a.x - m.x, dz = a.z - m.z, d2 = dx * dx + dz * dz + 0.1;
        if (d2 < 49) { fx += dx / d2; fz += dz / d2; }
      });
      fx += (a.x < -6 ? 0.3 : 0) - (a.x > 6 ? 0.3 : 0); fz += (a.z < -6 ? 0.3 : 0) - (a.z > 6 ? 0.3 : 0);
      var l = Math.sqrt(fx * fx + fz * fz);
      if (l < 0.02) { M.wander(a, -6, -6, 6, 6, 2.5); return; }
      var s = 3.4 + skill(a) * 1.1;
      a.mx = fx / l * s + rnd(-0.4, 0.4); a.mz = fz / l * s + rnd(-0.4, 0.4);
    },
    info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 10. Target shooting: aim at the moving targets and click
  //     (snowballs that touch a target count too)
  // ---------------------------------------------------------------
  M.register({
    key: "targets", time: 35, fall: "respawn", fallY: -4, items: [["Snowball", 64]], reach: 30, projectile: true,
    build: function (st, R) { R.floor(-7, -3, 7, 2, "PLANKS"); R.box(-7, 0, 3, 7, 0, 3, "GLASS"); R.walls(-8, -4, 8, 3, 0, 2, "GLASS"); R.box(-12, -1, 24, 12, 12, 24, "SBRICKS"); },
    spawn: function (st, a) { return row(a, 3, 0); },
    start: function (st) {
      st.vars.t = [];
      for (var k = 0; k < 6; k++) st.vars.t.push({ k: k, cx: rnd(-6, 6), amp: rnd(3, 8), w: rnd(0.6, 1.5), ph: rnd(0, 6), y: BP.rand(2, 9), z: 11 + k * 2, x: 0 });
    },
    move: function (st) {
      var t = (BP.now - st.t0) / 1000;
      st.vars.t.forEach(function (g) {
        g.x = Math.round(g.cx + Math.sin(t * g.w + g.ph) * g.amp);
        var key = BP.now < (g.flash || 0) ? "GOLD" : "NE_RED";
        R.group("tg" + g.k, [[g.x, g.y, g.z, key], [g.x + 1, g.y, g.z, "NE_WHITE"], [g.x, g.y + 1, g.z, "NE_WHITE"], [g.x + 1, g.y + 1, g.z, key]]);
      });
    },
    score: function (st, a, g) {
      a.score++;
      g.flash = BP.now + 300;
      M.sound("successfulBowHit", 0.5, 1);
      BP.Sched.after(320, function () { if (M.cur && M.cur.st === st) { g.y = BP.rand(2, 9); g.cx = rnd(-6, 6); g.ph = rnd(0, 6); } });
    },
    tick: function (st) { if (BP.now - (st.vars.mT || 0) > 150) { st.vars.mT = BP.now; this.move(st); } },
    click: function (st, a, alt, hit) {
      if (!hit.ray || !cd(a, "shot", 300)) return;
      var o = hit.ray.o, d = hit.ray.d, best = null, bt = 1e9;
      st.vars.t.forEach(function (g) {
        if (Math.abs(d[2]) < 0.01) return;
        var t = (g.z + 0.5 - o[2]) / d[2];
        if (t <= 0 || t > 40) return;
        var px = o[0] + d[0] * t, py = o[1] + d[1] * t;
        if (px > g.x - 0.3 && px < g.x + 2.3 && py > g.y - 0.3 && py < g.y + 2.3 && t < bt) { bt = t; best = g; }
      });
      if (best && !(BP.now < (best.flash || 0))) this.score(st, a, best);
    },
    projectile: function (st, a, p) {
      var self = this, hit = null;
      st.vars.t.forEach(function (g) { if (!hit && p[0] > g.x - 0.6 && p[0] < g.x + 2.6 && p[1] > g.y - 0.6 && p[1] < g.y + 2.6 && Math.abs(p[2] - g.z - 0.5) < 1.2) hit = g; });
      if (hit && !(BP.now < (hit.flash || 0))) { self.score(st, a, hit); return true; }
      return false;
    },
    cpu: function (st, a) {
      M.wander(a, -6, -2, 6, 1.5, 1.5);
      if (cd(a, "shot", rnd(800, 1500)) && Math.random() < 0.42 + skill(a) * 0.2) {
        var g = BP.pick(st.vars.t);
        if (!(BP.now < (g.flash || 0))) this.score(st, a, g);
      }
    },
    info: ptsInfo("mg_i_pts")
  });

  // ---------------------------------------------------------------
  // 11. Laser jump rope: jump over the rotating laser
  // ---------------------------------------------------------------
  M.register({
    key: "laser", time: 40, elim: true, fall: "out", fallY: -4,
    build: function (st, R) { R.disc(0, 0, 7.5, "QUARTZ"); R.disc(0, 0, 1, "OBSIDIAN"); R.box(0, 0, 0, 0, 1, 0, "NE_RED"); R.disc(0, 0, 9, "LAVA", -8); },
    spawn: function (st, a) { return circle(a, 4.5); },
    start: function (st) { st.vars.th = 0; st.vars.w = 1.3; },
    beams: function (st) { return BP.now - st.t0 > 20000 ? [st.vars.th, st.vars.th + PI] : [st.vars.th]; },
    angle: function (a) { return Math.atan2(a.z, a.x); },
    diff: function (from, to) { var d = (to - from) % (2 * PI); return d < 0 ? d + 2 * PI : d; },
    tick: function (st, dt) {
      var V = st.vars, self = this;
      V.w = Math.min(3.4, V.w + dt * 0.05);
      V.th = (V.th + V.w * dt) % (2 * PI);
      var step = V.w * dt;
      var cells = [];
      this.beams(st).forEach(function (b) {
        for (var r = 1.6; r <= 7.4; r += 0.5) cells.push([Math.floor(Math.cos(b) * r + 0.5), 0, Math.floor(Math.sin(b) * r + 0.5), "CP_RED"]);
      });
      R.group("beam", cells);
      st.a.forEach(function (a) {
        if (!a.alive) return;
        var r = Math.sqrt(a.x * a.x + a.z * a.z);
        if (r < 1.2 || r > 8 || a.y > 0.45) return;
        var ang = self.angle(a), half = 0.5 / r + 0.06;
        self.beams(st).forEach(function (b) {
          if (a.alive && self.diff(b - step - half, ang) <= step + 2 * half) M.out(a);
        });
      });
    },
    cpu: function (st, a) {
      var V = st.vars, self = this, ang = this.angle(a), r = Math.sqrt(a.x * a.x + a.z * a.z);
      if (r < 3 || r > 6.2) M.steer(a, Math.cos(ang) * 4.5, Math.sin(ang) * 4.5, 2.5);
      this.beams(st).forEach(function (b) {
        var tt = self.diff(b, ang) / V.w;
        if (a.ai.react === undefined || tt > 0.6) {
          a.ai.react = rnd(0.24, 0.36);
          a.ai.miss = Math.random() < (0.04 + (BP.now - st.t0) / 1000 * 0.006) * (1.6 - skill(a));
        }
        if (tt < a.ai.react && a.ground && !a.ai.miss) a.jump = true;
      });
    },
    info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 12. Coin skydive: fall through the coin rings
  // ---------------------------------------------------------------
  var DIVE_TOP = 58;
  M.register({
    key: "skydive", time: 40, fall: "respawn", fallY: -4,
    build: function (st, R) {
      R.floor(-11, -11, 11, 11, "STONE", -2);
      R.floor(-10, -10, 10, 10, "WATER", -1);
      R.walls(-11, -11, 11, 11, -1, 1, "QUARTZ");
      for (var i = 0; i < 4; i++) R.put(Math.floor((i - 1.5) * 2.5), DIVE_TOP - 1, 0, "GLASS");
      st.vars.rings = [];
      for (var y = 50; y >= 6; y -= 5) {
        var cx = BP.rand(-6, 6), cz = BP.rand(-6, 6);
        st.vars.rings.push({ x: cx + 0.5, y: y, z: cz + 0.5 });
        for (var x = -3; x <= 3; x++) for (var z = -3; z <= 3; z++) { var d = Math.sqrt(x * x + z * z); if (d > 1.7 && d <= 2.7) R.put(cx + x, y, cz + z, "GOLD"); }
      }
    },
    spawn: function (st, a) { return [(a.i - 1.5) * 2.5, DIVE_TOP, 0]; },
    respawn: function (st, a) { a.ai.got = {}; a.ai.py = DIVE_TOP; return [rnd(-3, 3), DIVE_TOP, rnd(-3, 3)]; },
    start: function (st) { for (var i = 0; i < 4; i++) R.set(Math.floor((i - 1.5) * 2.5), DIVE_TOP - 1, 0, "AIR"); },
    tick: function (st) {
      st.a.forEach(function (a) {
        if (!a.alive) return;
        var got = a.ai.got || (a.ai.got = {}), py = a.ai.py === undefined ? a.y : a.ai.py;
        st.vars.rings.forEach(function (r, k) {
          if (got[k] || !(py >= r.y + 0.5 && a.y < r.y + 0.5)) return;
          var dx = a.x - r.x, dz = a.z - r.z;
          if (dx * dx + dz * dz < 2.0 * 2.0) { got[k] = true; a.score++; if (!a.cpu) BP.call("playSound", a.pid, "coinsDrop", 0.6, 1.2); }
        });
        a.ai.py = a.y;
        // landed in the pool (or stuck on a ring): back to the top
        var still = Math.abs(a.y - (a.ai.sy || 0)) < 0.05;
        if (!still) { a.ai.sy = a.y; a.ai.sT = BP.now; }
        if (a.y < 0.3 || (still && a.y > 1 && BP.now - (a.ai.sT || BP.now) > 1500)) { a.ai.sT = BP.now; M.respawn(st, a); }
      });
    },
    cpu: function (st, a, dt) {
      a.free = true;
      var next = null;
      st.vars.rings.forEach(function (r, k) { if (!next && r.y < a.y - 0.3 && !(a.ai.got || {})[k]) next = r; });
      if (next) {
        var dx = next.x - a.x, dz = next.z - a.z, d = Math.sqrt(dx * dx + dz * dz) || 1, s = Math.min(d, (2.6 + skill(a) * 1.6) * dt);
        a.x += dx / d * s; a.z += dz / d * s;
      }
      a.y -= 13 * dt;
    },
    info: ptsInfo("mg_i_coins")
  });

  // ---------------------------------------------------------------
  // 13. Ice curling battle: stay on the target, bump the others off
  // ---------------------------------------------------------------
  M.register({
    key: "curling", time: 35, fall: "respawn", fallY: -4, items: [["Stick", 1]], push: 6, reach: 3.6,
    build: function (st, R) {
      R.floor(-8, -8, 8, 8, "ICE");
      R.disc(0, 0, 4, "BLUE"); R.disc(0, 0, 2.6, "WHITE"); R.disc(0, 0, 1.2, "NE_RED");
      R.disc(0, 0, 11, "WATER", -7);
    },
    spawn: function (st, a) { return circle(a, 7); },
    respawn: function (st, a) { return circle(a, 7); },
    tick: function (st) {
      if (BP.now - (st.vars.pT || st.t0) < 500) return;
      st.vars.pT = BP.now;
      st.a.forEach(function (a) {
        var r = Math.sqrt(a.x * a.x + a.z * a.z);
        if (a.y < -0.5 || a.y > 1.5) return;
        a.score += r <= 1.3 ? 3 : (r <= 2.7 ? 2 : (r <= 4.1 ? 1 : 0));
      });
    },
    cpu: function (st, a) {
      var b = M.nearest(st, a), ai = a.ai;
      if (!ai.off) ai.off = [rnd(-0.8, 0.8), rnd(-0.8, 0.8)];
      if (b && M.dist(a, b) < 2.3 && Math.sqrt(b.x * b.x + b.z * b.z) < 4) { M.steer(a, b.x, b.z, 3.8); if (cd(a, "hit", rnd(500, 900) / skill(a))) M.melee(a, b); }
      else M.steer(a, ai.off[0], ai.off[1], 2.6 + skill(a));
    },
    info: ptsInfo("mg_i_pts")
  });

  // ---------------------------------------------------------------
  // 14. Speed climb: parkour up your own spiral tower
  // ---------------------------------------------------------------
  var CLIMB_N = 24, CLIMB_X = [-18, -6, 6, 18];
  var CLIMB_P = [[2, 0], [2, 2], [0, 2], [-2, 2], [-2, 0], [-2, -2], [0, -2], [2, -2]];
  M.register({
    key: "climb", time: 45, fall: "respawn", fallY: -4, race: true,
    build: function (st, R) {
      CLIMB_X.forEach(function (tx, i) {
        R.floor(tx - 3, -3, tx + 3, 3, "SMOOTH");
        R.box(tx, 0, 0, tx, CLIMB_N - 1, 0, "QUARTZ");
        for (var k = 0; k < CLIMB_N; k++) R.put(tx + CLIMB_P[k % 8][0], k, CLIMB_P[k % 8][1], k % 4 === 3 ? PAINT[i] : "PL_WHITE");
        R.floor(tx - 1, -1, tx + 1, 1, "GOLD", CLIMB_N);
      });
    },
    spawn: function (st, a) { return [CLIMB_X[a.i] + 0.5, 0, -2.5]; },
    tick: function (st) {
      st.a.forEach(function (a) {
        if (!a.alive || a.done) return;
        if (a.cpu) return;
        a.ai.best = Math.max(a.ai.best || 0, Math.floor(a.y));
        if (a.y >= CLIMB_N + 0.5 && R.get(a.x, Math.floor(a.y + 0.02) - 1, a.z) === "GOLD") M.goal(a);
      });
    },
    cpu: function (st, a) {
      var ai = a.ai, tx = CLIMB_X[a.i];
      a.free = true;
      if (ai.k === undefined) ai.k = -1;
      if (!cd(a, "hop", rnd(420, 800) / skill(a))) return;
      if (Math.random() < 0.08 * (1.3 - skill(a))) ai.k = Math.max(-1, ai.k - 3);
      else ai.k++;
      ai.best = Math.max(ai.best || 0, ai.k + 1);
      if (ai.k >= CLIMB_N) { a.x = tx + 0.5; a.y = CLIMB_N + 1; a.z = 0.5; M.goal(a); return; }
      if (ai.k < 0) { a.x = tx + 0.5; a.y = 0; a.z = -2.5; return; }
      var p = CLIMB_P[ai.k % 8];
      a.x = tx + p[0] + 0.5; a.y = ai.k + 1; a.z = p[1] + 0.5;
    },
    result: function (st) { return st.a.map(function (a) { return a.done ? a.score : (a.ai.best || 0); }); },
    info: function (st, lang, a) { return a ? BP.tl(lang, "mg_i_height", [Math.max(0, Math.floor(a.y)) + " / " + (CLIMB_N + 1)]) : ""; }
  });

  // ---------------------------------------------------------------
  // 15. Treasure dig: dig the sand, find hidden diamonds
  // ---------------------------------------------------------------
  M.register({
    key: "dig", time: 35, fall: "respawn", fallY: -6, items: [["Wood Spade", 1]], reach: 5,
    build: function (st, R) {
      R.floor(-8, -8, 8, 8, "STONE", -4);
      R.box(-7, -3, -7, 7, -1, 7, "SAND");
      R.walls(-8, -8, 8, 8, -3, 6, "GLASS");
      st.vars.gems = {};
      for (var n = 0; n < 42; n++) st.vars.gems[BP.rand(-7, 7) + "," + BP.rand(-3, -1) + "," + BP.rand(-7, 7)] = true;
    },
    spawn: function (st, a) { return circle(a, 5); },
    dig: function (st, a, c) {
      if (!c || R.get(c[0], c[1], c[2]) !== "SAND") return false;
      R.set(c[0], c[1], c[2], "AIR");
      var id = c[0] + "," + c[1] + "," + c[2];
      if (st.vars.gems[id]) {
        delete st.vars.gems[id];
        a.score++;
        M.sound("coinsDrop", 0.6, 1.3);
        BP.Game.bigTo(a.slot, "mg_dig_found", [a.score]);
      } else if (!a.cpu) BP.call("playSound", a.pid, "hit1", 0.3, 1.2);
      return true;
    },
    click: function (st, a, alt, hit) { this.dig(st, a, hit.cell); },
    change: function (st, a, l, from, to) { if (to === "Air") this.dig(st, a, l); return false; },
    cpu: function (st, a) {
      M.wander(a, -6.5, -6.5, 6.5, 6.5, 2.6, a.y);
      if (!cd(a, "dig", rnd(450, 800) / skill(a))) return;
      var x = Math.floor(a.x) + BP.rand(-2, 2), z = Math.floor(a.z) + BP.rand(-2, 2);
      for (var y = -1; y >= -3; y--) if (R.get(x, y, z) === "SAND") { this.dig(st, a, [x, y, z]); break; }
    },
    info: ptsInfo("mg_i_gems")
  });

  // ---------------------------------------------------------------
  // 16. Glass bridge: one of the two panes of each row breaks
  // ---------------------------------------------------------------
  var GB_X = [-9, -3, 3, 9], GB_ROWS = 8, GB_GOAL = 26;
  M.register({
    key: "glassbridge", time: 45, fall: "respawn", fallY: -5, race: true,
    build: function (st, R) {
      st.vars.fake = [];
      GB_X.forEach(function (cx, i) {
        R.floor(cx - 2, -3, cx + 2, 0, "SMOOTH");
        var f = [];
        for (var k = 0; k < GB_ROWS; k++) {
          f.push(Math.random() < 0.5 ? 0 : 1);
          var z0 = 2 + k * 3;
          R.floor(cx - 2, z0, cx - 1, z0 + 1, "GLASS"); R.floor(cx + 1, z0, cx + 2, z0 + 1, "GLASS");
        }
        st.vars.fake.push(f);
      });
      R.floor(-12, GB_GOAL, 12, GB_GOAL + 4, "GOLD");
      R.floor(-13, -4, 13, 31, "WATER", -9);
    },
    spawn: function (st, a) { return [GB_X[a.i] + 0.5, 0, -1.5]; },
    respawn: function (st, a) { a.ai.k = -1; a.ai.falling = false; a.free = a.cpu; return [GB_X[a.i] + 0.5, 0, -1.5]; },
    pane: function (x, z) {
      // which lane / row / side is under (x, z)?
      for (var i = 0; i < 4; i++) {
        var cx = GB_X[i], side = x >= cx - 2 && x < cx ? 0 : (x >= cx + 1 && x < cx + 3 ? 1 : -1);
        if (side < 0) continue;
        var k = Math.floor((z - 2) / 3);
        if (k >= 0 && k < GB_ROWS && z - 2 - k * 3 < 2) return { lane: i, k: k, side: side };
      }
      return null;
    },
    breakPane: function (p) {
      var cx = GB_X[p.lane], x0 = p.side === 0 ? cx - 2 : cx + 1, z0 = 2 + p.k * 3;
      for (var x = x0; x <= x0 + 1; x++) for (var z = z0; z <= z0 + 1; z++) R.set(x, -1, z, "AIR");
      M.sound("hit3", 0.5, 1.6);
    },
    tick: function (st) {
      var self = this;
      st.a.forEach(function (a) {
        if (!a.alive || a.done) return;
        a.ai.best = Math.max(a.ai.best || 0, a.z);
        if (a.z >= GB_GOAL && a.y > -0.5) { M.goal(a); return; }
        if (a.y > 0.4 || a.y < -0.5) return;
        var p = self.pane(a.x, a.z);
        if (p && st.vars.fake[p.lane][p.k] === p.side && R.get(GB_X[p.lane] + (p.side ? 1 : -2), -1, 2 + p.k * 3)) {
          self.breakPane(p);
          if (a.cpu) { a.free = false; a.ground = false; a.ai.falling = true; }
        }
      });
    },
    cpu: function (st, a) {
      var ai = a.ai, cx = GB_X[a.i];
      if (ai.falling) return; // physics lets it drop, then it respawns
      a.free = true;
      if (ai.k === undefined) ai.k = -1;
      if (!cd(a, "hop", rnd(800, 1400) / skill(a))) return;
      ai.k++;
      if (ai.k >= GB_ROWS) { a.x = cx + 0.5; a.y = 0; a.z = GB_GOAL + 1.5; return; }
      var z0 = 2 + ai.k * 3, left = R.get(cx - 2, -1, z0), right = R.get(cx + 1, -1, z0);
      var side = !left ? 1 : (!right ? 0 : (Math.random() < 0.5 ? 0 : 1));
      a.x = side === 0 ? cx - 1 : cx + 2; a.y = 0; a.z = z0 + 1;
    },
    result: function (st) { return st.a.map(function (a) { return a.done ? a.score : Math.floor(a.ai.best || 0); }); },
    info: function (st, lang, a) { return a ? BP.tl(lang, "mg_i_prog", [Math.min(100, Math.floor(Math.max(0, a.ai.best || 0) / GB_GOAL * 100))]) : ""; }
  });

  // ---------------------------------------------------------------
  // 17. Red light, green light: do not move while the doll watches
  // ---------------------------------------------------------------
  var RL_GOAL = 42;
  M.register({
    key: "redlight", time: 45, fall: "respawn", fallY: -4, race: true,
    build: function (st, R) {
      R.floor(-8, -2, 7, 41, "GRASS"); R.floor(-8, -2, 7, 1, "SMOOTH"); R.floor(-8, RL_GOAL, 7, 45, "GOLD");
      R.walls(-9, -3, 8, 46, 0, 2, "GLASS");
      R.box(-2, 0, 49, 1, 4, 50, "ORANGE"); R.box(-2, 5, 48, 1, 8, 50, "BLACK");
      R.box(-3, 2, 49, -3, 4, 49, "ORANGE"); R.box(2, 2, 49, 2, 4, 49, "ORANGE");
    },
    spawn: function (st, a) { return [(a.i - 1.5) * 3.5, 0, -0.5]; },
    face: function (watching) {
      var c = [];
      for (var x = -2; x <= 1; x++) for (var y = 5; y <= 8; y++) c.push([x, y, 47, watching ? (y === 7 && (x === -2 || x === 1) ? "NE_RED" : (y === 5 && x > -2 && x < 1 ? "NE_RED" : "SANDSTONE")) : "BLACK"]);
      R.group("face", c);
    },
    green: function (st) {
      var V = st.vars;
      V.ph = "green"; V.until = BP.now + rnd(1600, 4200);
      this.face(false);
      BP.UI.bigAll("mg_rl_go", []);
    },
    start: function (st) { this.green(st); },
    tick: function (st) {
      var V = st.vars, self = this;
      st.a.forEach(function (a) { if (a.alive && !a.done) { a.ai.best = Math.max(a.ai.best || 0, a.z); if (a.z >= RL_GOAL) M.goal(a); } });
      if (V.ph === "green" && BP.now >= V.until) {
        V.ph = "red"; V.until = BP.now + rnd(1800, 3200); V.watchT = BP.now + 380; V.snap = null;
        this.face(true);
        BP.UI.bigAll("mg_rl_stop", []);
        M.sound("whistle", 0.7, 1);
      } else if (V.ph === "red") {
        if (BP.now >= V.watchT && !V.snap) V.snap = st.a.map(function (a) { return [a.x, a.z]; });
        if (V.snap) st.a.forEach(function (a, i) {
          if (!a.alive || a.done) return;
          var dx = a.x - V.snap[i][0], dz = a.z - V.snap[i][1];
          if (dx * dx + dz * dz > 0.45 * 0.45) {
            BP.UI.sayAll("mg_rl_caught", [BP.Game.label(a.slot)], BP.SLOT_COLORS[a.i]);
            M.place(a, a.sp);
            V.snap[i] = [a.sp[0], a.sp[2]];
            M.sound("hit2", 0.5, 1);
          }
        });
        if (BP.now >= V.until) self.green(st);
      }
    },
    cpu: function (st, a) {
      var V = st.vars, ai = a.ai;
      if (V.ph === "red") {
        if (!ai.stopAt) ai.stopAt = BP.now + rnd(90, 520) * (1.3 - skill(a) * 0.4);
        if (BP.now < ai.stopAt) M.steer(a, a.x, a.z + 3, 3.9);
        return;
      }
      ai.stopAt = 0;
      M.steer(a, BP.clamp(a.x + rnd(-0.6, 0.6), -7, 6), a.z + 3, 3.2 + skill(a) * 1.0);
    },
    result: function (st) { return st.a.map(function (a) { return a.done ? a.score : Math.floor(a.ai.best || 0); }); },
    info: function (st, lang, a) { return BP.tl(lang, st.vars.ph === "red" ? "mg_rl_stop" : "mg_rl_go_s") + (a ? "   " + BP.tl(lang, "mg_i_prog", [Math.min(100, Math.floor(Math.max(0, a.ai.best || 0) / RL_GOAL * 100))]) : ""); }
  });

  // ---------------------------------------------------------------
  // 18. Find the fake block: hit the one block that is different
  // ---------------------------------------------------------------
  var OB_PAIRS = [["SBRICKS", "MOSSY"], ["STONE", "SMOOTH"], ["PLANKS", "PINE_PLANKS"], ["SSBRICKS", "SANDSTONE"],
    ["QUARTZ", "QUARTZC"], ["BRICKS", "DREDBRICK"], ["LEAVES", "JUNGLE_LEAVES"], ["W_WHITE", "WHITE"], ["ICE", "ICEBRICKS"]];
  M.register({
    key: "oddblock", time: 40, fall: "respawn", fallY: -4, reach: 10,
    build: function (st, R) { R.floor(-6, -4, 6, 2, "SMOOTH"); R.walls(-7, -5, 7, 3, 0, 1, "GLASS"); R.box(-6, -1, 4, 6, -1, 4, "SMOOTH"); },
    spawn: function (st, a) { return row(a, 2.5, -2); },
    deal: function (st) {
      var V = st.vars, p = BP.pick(OB_PAIRS), cells = [];
      V.odd = [BP.rand(-5, 5), BP.rand(0, 5), 4];
      for (var x = -5; x <= 5; x++) for (var y = 0; y <= 5; y++) cells.push([x, y, 4, x === V.odd[0] && y === V.odd[1] ? p[1] : p[0]]);
      R.group("wall", cells);
      V.on = true; V.dealT = BP.now;
      st.a.forEach(function (a) { a.ai.findT = BP.now + rnd(2600, 7500) / skill(a); });
    },
    start: function (st) { st.vars.lock = {}; this.deal(st); },
    found: function (st, a) {
      var V = st.vars, self = this;
      V.on = false;
      a.score++;
      BP.UI.sayAll("mg_ob_found", [BP.Game.label(a.slot), a.score], BP.SLOT_COLORS[a.i]);
      M.sound("levelup", 0.5, 1.4);
      R.set(V.odd[0], V.odd[1], 4, "GOLD");
      if (a.score >= 3) { BP.Sched.after(600, function () { if (M.cur && M.cur.st === st) M.finish(null); }); return; }
      BP.Sched.after(900, function () { if (M.cur && M.cur.st === st && !M.cur.over) self.deal(st); });
    },
    click: function (st, a, alt, hit) {
      var V = st.vars;
      if (!V.on || !hit.cell || hit.cell[2] !== 4 || BP.now < (V.lock[a.i] || 0)) return;
      if (hit.cell[0] === V.odd[0] && hit.cell[1] === V.odd[1]) this.found(st, a);
      else { V.lock[a.i] = BP.now + 1200; BP.Game.bigTo(a.slot, "mg_ob_wrong", []); BP.call("playSound", a.pid, "hit2", 0.5, 0.8); }
    },
    cpu: function (st, a) { if (st.vars.on && BP.now >= a.ai.findT) this.found(st, a); },
    info: ptsInfo("mg_i_pts")
  });

  // ---------------------------------------------------------------
  // 19. [Mash 1] Balloon pump: click to blow up your balloon first
  // ---------------------------------------------------------------
  var BAL_X = [-9, -3, 3, 9], BAL_N = 140;
  M.register({
    key: "balloon", time: 25, fall: "respawn", fallY: -4,
    build: function (st, R) {
      R.floor(-12, -3, 12, 2, "SMOOTH");
      BAL_X.forEach(function (bx, i) { R.box(bx, 0, 3, bx, 1, 3, "IRON"); R.put(bx, 0, 1, PAINT[i]); });
    },
    spawn: function (st, a) { return [BAL_X[a.i] + 0.5, 0, 0.5]; },
    draw: function (st, a) {
      var f = Math.min(1, a.score / BAL_N), r = 0.6 + 2.6 * f, lv = Math.round(r * 4);
      if (a.ai.lv === lv) return;
      a.ai.lv = lv;
      var cells = [], R0 = Math.ceil(r), cy = 3 + R0, bx = BAL_X[a.i];
      for (var x = -R0; x <= R0; x++) for (var y = -R0; y <= R0; y++) for (var z = -R0; z <= R0; z++)
        if (x * x + y * y + z * z <= r * r) cells.push([bx + x, cy + y, 6 + z, M.WOOL[a.i]]);
      R.group("bal" + a.i, cells);
    },
    pump: function (st, a, n) {
      if (M.cur.over) return;
      a.score = Math.min(BAL_N, a.score + n);
      this.draw(st, a);
      if (a.score >= BAL_N) {
        R.group("bal" + a.i, []);
        M.sound("hit3", 0.8, 0.8);
        BP.UI.bigAll("mg_bal_pop", [BP.Game.label(a.slot)]);
        a.score += 10;
        M.finish(null);
      }
    },
    start: function (st) { var self = this; st.a.forEach(function (a) { self.draw(st, a); }); },
    click: function (st, a) { if (cd(a, "c", 55)) this.pump(st, a, 1); },
    cpu: function (st, a, dt) {
      a.ai.acc = (a.ai.acc || 0) + dt * rnd(5.5, 9) * skill(a);
      if (a.ai.acc >= 1) { var n = Math.floor(a.ai.acc); a.ai.acc -= n; this.pump(st, a, n); }
    },
    info: function (st) { return M.scoreLine(st, function (a) { return Math.floor(Math.min(a.score, BAL_N) / BAL_N * 100) + "%"; }); }
  });

  // ---------------------------------------------------------------
  // 20. [Mash 2] Magma mining rush: dig down to the diamond layer
  // ---------------------------------------------------------------
  var DR_X = [-9, -3, 3, 9], DR_L = 10;
  var drLayer = function (k) { return k === DR_L - 1 ? "DIAMOND_ORE" : (k >= 7 ? "GOLD_ORE" : (k >= 4 ? "IRON_ORE" : (k >= 2 ? "COAL_ORE" : "STONE"))); };
  var drNeed = function (k) { return 9 + k * 2; };
  M.register({
    key: "drill", time: 30, fall: "respawn", fallY: -16,
    build: function (st, R) {
      DR_X.forEach(function (cx, i) {
        R.walls(cx - 2, -2, cx + 2, 2, -DR_L - 1, DR_L + 3, "GL_ORANGE");
        R.floor(cx - 1, -1, cx + 1, 1, "MAGMA", -DR_L - 1);
        for (var k = 0; k < DR_L; k++) R.floor(cx - 1, -1, cx + 1, 1, drLayer(k), -1 - k);
        R.put(cx, 2, -2, PAINT[i]);
      });
    },
    spawn: function (st, a) { return [DR_X[a.i] + 0.5, 0, 0.5]; },
    respawn: function (st, a) { return [DR_X[a.i] + 0.5, -(a.ai.k || 0), 0.5]; },
    hitOre: function (st, a, n) {
      if (M.cur.over) return;
      var ai = a.ai;
      if (ai.k === undefined) { ai.k = 0; ai.c = 0; }
      ai.c += n;
      while (ai.c >= drNeed(ai.k) && ai.k < DR_L) {
        ai.c -= drNeed(ai.k);
        R.fill(DR_X[a.i] - 1, -1 - ai.k, -1, DR_X[a.i] + 1, -1 - ai.k, 1, "AIR");
        ai.k++;
        if (a.cpu) a.y = -ai.k;
        if (!a.cpu) BP.call("playSound", a.pid, "hit1", 0.5, 1);
      }
      a.score = ai.k * 100 + ai.c;
      if (ai.k >= DR_L) { BP.UI.bigAll("mg_dr_done", [BP.Game.label(a.slot)]); M.finish(null); }
    },
    click: function (st, a) { if (cd(a, "c", 55)) this.hitOre(st, a, 1); },
    cpu: function (st, a, dt) {
      a.free = true;
      a.ai.acc = (a.ai.acc || 0) + dt * rnd(5.5, 9) * skill(a);
      if (a.ai.acc >= 1) { var n = Math.floor(a.ai.acc); a.ai.acc -= n; this.hitOre(st, a, n); }
    },
    info: function (st) { return M.scoreLine(st, function (a) { return (a.ai.k || 0) + "/" + DR_L; }); }
  });

})();

BP.addText({
  mg_spleef: "落ちる床スプリフ", mg_rules_spleef: "スコップで雪をクリックして掘ろう! 相手の足元を掘って落とし、最後まで残れば勝ち",
  mg_sumo: "ノックバック相撲", mg_rules_sumo: "棒で叩いて相手を氷のリングから突き落とせ! 20秒でリングが小さくなる",
  mg_race: "障害物アスレチックレース", mg_rules_race: "ハードル・氷の穴・動く壁・ジャンプ台を越えて金のゴールへ! 落ちたらチェックポイントから",
  mg_meteor: "メテオ回避サバイバル", mg_rules_meteor: "赤い着弾予告から逃げろ! 隕石に当たると脱落",
  mg_colormatch: "色合わせダッシュ", mg_rules_colormatch: "呼ばれた色の床に乗れ! 時間になると他の色の床が消える",
  mg_bombtag: "爆弾押し付け鬼ごっこ", mg_rules_bombtag: "爆弾を持っていたら相手にタッチして押し付けろ! 0秒で爆発して脱落",
  mg_tower: "30秒スピードタワー", mg_rules_tower: "ジャンプしながら足元にブロックを置いて(右クリック/左クリック)一番高く積み上げろ!",
  mg_paint: "陣取りペイント", mg_rules_paint: "歩いた床が自分の色に! 床をクリックすると周りもまとめて塗れる。塗った面積で勝負",
  mg_mobs: "モブ逃げ切りサバイバル", mg_rules_mobs: "どんどん増えるモブから最後まで逃げ切れ! 捕まると脱落",
  mg_targets: "動く的あてシュート", mg_rules_targets: "動く的を狙ってクリック(雪玉を投げてもOK)! 当てた数で勝負",
  mg_laser: "レーザー・ジャンプロープ", mg_rules_laser: "回ってくる赤いレーザーをジャンプでかわせ! だんだん速くなる",
  mg_skydive: "コイン・スカイダイブ", mg_rules_skydive: "落ちながら金のリングをくぐってコインを集めろ! 着水したらもう一度上から",
  mg_curling: "氷上カーリング・バトル", mg_rules_curling: "氷のリンクの真ん中の的に乗り続けろ! 中心ほど高得点。棒で相手を押し出せ",
  mg_climb: "スピード・クライム", mg_rules_climb: "自分の塔のらせん足場をジャンプで登って、てっぺんの金ブロックを目指せ!",
  mg_dig: "お宝砂掘りディグ", mg_rules_dig: "砂をクリックして掘ろう! 隠されたダイヤを一番多く見つけた人の勝ち",
  mg_glassbridge: "運試し・ガラスの橋", mg_rules_glassbridge: "左右どちらかのガラスは割れる! 運と記憶で向こう岸の金の床へ渡れ",
  mg_redlight: "だるまさんがころんだ", mg_rules_redlight: "鬼が向いている間に動くとスタートに戻される! 金のゴールを目指せ",
  mg_oddblock: "偽物ブロック探し", mg_rules_oddblock: "壁の中に1つだけ違うブロックがある! 見つけてクリック(3点先取)。ハズレは1秒ストップ",
  mg_balloon: "連打! 爆弾風船", mg_rules_balloon: "クリック連打で風船を膨らませろ! 最初に破裂させた人の勝ち",
  mg_drill: "マグマ採掘ラッシュ", mg_rules_drill: "クリック連打で足元の鉱石を掘り進め! 一番下のダイヤ層を最初に掘り抜けば勝ち",
  mg_alive: "残り {0}人",
  mg_i_pts: "スコア  {0}", mg_i_height: "高さ  {0}", mg_i_coins: "コイン  {0}", mg_i_gems: "ダイヤ  {0}", mg_i_prog: "進み具合 {0}%",
  mg_cm_call: "{0} に乗れ!",
  mg_col_RED: "赤", mg_col_BLUE: "青", mg_col_LIME: "黄緑", mg_col_YELLOW: "黄色", mg_col_PURPLE: "紫", mg_col_ORANGE: "オレンジ",
  mg_bt_hold: "爆弾: {0} (あと {1}秒)", mg_bt_new: "{0} に爆弾が渡された!", mg_bt_boom: "ドカーン! {0} が爆発!",
  mg_rl_go: "だるまさんが... (動いてOK)", mg_rl_go_s: "動いてOK", mg_rl_stop: "ころんだ! 止まれ!", mg_rl_caught: "{0} が動いた! スタートへ戻る",
  mg_ob_found: "{0} が見つけた! ({1}点)", mg_ob_wrong: "ハズレ! 少しストップ",
  mg_dig_found: "ダイヤ発見! ({0}個)",
  mg_bal_pop: "パーン! {0} の風船が破裂!", mg_dr_done: "{0} がダイヤ層を掘り抜いた!"
}, {
  mg_spleef: "Spleef", mg_rules_spleef: "Click snow with your spade to dig it! Dig under the others; the last one standing wins",
  mg_sumo: "Knockback Sumo", mg_rules_sumo: "Hit the others off the ice ring with your stick! The ring shrinks after 20 s",
  mg_race: "Obstacle Race", mg_rules_race: "Hurdles, ice gaps, moving walls and a jump pad: reach the gold goal! Falling sends you to a checkpoint",
  mg_meteor: "Meteor Dodge", mg_rules_meteor: "Run out of the red warning rings! A meteor hit puts you out",
  mg_colormatch: "Colour Dash", mg_rules_colormatch: "Stand on the called colour! When time is up the other colours vanish",
  mg_bombtag: "Bomb Tag", mg_rules_bombtag: "Holding the bomb? Touch someone to pass it! It explodes at 0",
  mg_tower: "30s Speed Tower", mg_rules_tower: "Jump and place blocks under your feet (right or left click) to build the highest tower!",
  mg_paint: "Paint Battle", mg_rules_paint: "Floors you walk on take your colour! Click the floor to splash paint. Most area wins",
  mg_mobs: "Mob Escape", mg_rules_mobs: "Run from the growing crowd of mobs until the end! Caught = out",
  mg_targets: "Moving Targets", mg_rules_targets: "Aim at the moving targets and click (snowballs work too)! Most hits wins",
  mg_laser: "Laser Jump Rope", mg_rules_laser: "Jump over the spinning red laser! It keeps getting faster",
  mg_skydive: "Coin Skydive", mg_rules_skydive: "Fall through the gold rings to collect coins! Land in the water to dive again",
  mg_curling: "Ice Curling Battle", mg_rules_curling: "Stay on the target in the middle of the ice! The centre scores most. Push the others off",
  mg_climb: "Speed Climb", mg_rules_climb: "Jump up the spiral steps of your own tower to the gold top!",
  mg_dig: "Treasure Dig", mg_rules_dig: "Click the sand to dig! Find the most hidden diamonds",
  mg_glassbridge: "Glass Bridge", mg_rules_glassbridge: "One pane of each row breaks! Cross to the gold floor with luck and memory",
  mg_redlight: "Red Light, Green Light", mg_rules_redlight: "Move only while the doll looks away! Moving while it watches sends you back",
  mg_oddblock: "Find the Fake", mg_rules_oddblock: "One block in the wall is different! Click it (first to 3). A miss freezes you",
  mg_balloon: "Balloon Pump", mg_rules_balloon: "Click as fast as you can to blow up your balloon! First to pop it wins",
  mg_drill: "Magma Mining Rush", mg_rules_drill: "Click fast to dig through the ore under you! First to break the diamond layer wins",
  mg_alive: "{0} left",
  mg_i_pts: "Score  {0}", mg_i_height: "Height  {0}", mg_i_coins: "Coins  {0}", mg_i_gems: "Diamonds  {0}", mg_i_prog: "Progress {0}%",
  mg_cm_call: "Stand on {0}!",
  mg_col_RED: "red", mg_col_BLUE: "blue", mg_col_LIME: "lime", mg_col_YELLOW: "yellow", mg_col_PURPLE: "purple", mg_col_ORANGE: "orange",
  mg_bt_hold: "Bomb: {0} ({1}s left)", mg_bt_new: "{0} got the bomb!", mg_bt_boom: "BOOM! {0} exploded!",
  mg_rl_go: "Green light! Move!", mg_rl_go_s: "Move!", mg_rl_stop: "Red light! Freeze!", mg_rl_caught: "{0} moved! Back to the start",
  mg_ob_found: "{0} found it! ({1} pts)", mg_ob_wrong: "Wrong! Frozen for a moment",
  mg_dig_found: "Diamond found! ({0})",
  mg_bal_pop: "POP! {0}'s balloon burst!", mg_dr_done: "{0} broke through the diamond layer!"
});
