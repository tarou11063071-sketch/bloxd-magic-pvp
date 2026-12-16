// ==================================================
// minigames/02_2v2_10.js
// The 10 tag (2 vs 2) minigames. st.team[i]: 0 = blue team, 1 = red team.
// Team results: the members of the winning team get 1, the others 0
// (BP.MG.gainsFor turns that into 10 coins for the winners, 3 on a draw).
// ==================================================
(function () {
  var M = BP.MG, R = BP.Arena, PI = Math.PI;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var ext = function (base, o) { var d = {}, k; for (k in base) d[k] = base[k]; for (k in o) d[k] = o[k]; return d; };
  var skill = function (a) { if (!a.ai.sk) a.ai.sk = rnd(0.7, 1); return a.ai.sk; };
  var cd = function (a, name, ms) { var t = a.ai["cd_" + name] || 0; if (BP.now < t) return false; a.ai["cd_" + name] = BP.now + ms; return true; };
  var tm = function (st, a) { return st.team[a.i]; };
  var sideOf = function (st, a) { return tm(st, a) === 0 ? -1 : 1; };
  // team 0 on the -x side, team 1 on the +x side, the two members spread on z
  var tspawn = function (dist, spread) { return function (st, a) { return [sideOf(st, a) * dist, 0, (M.teamIdx(st, a) - 0.5) * spread]; }; };
  var TCOL = ["BLUE", "RED"];
  var aliveTeams = function (st, lang) {
    var n = [0, 0];
    st.a.forEach(function (a) { if (a.alive) n[st.team[a.i]]++; });
    return M.teamName(st, 0, lang) + " " + n[0] + "  -  " + n[1] + " " + M.teamName(st, 1, lang);
  };
  var totals = function (st, lang) { return M.teamLine(st, lang); };

  // ---------------------------------------------------------------
  // 21. Tag paint: paint the floor in your team colour
  // ---------------------------------------------------------------
  M.register(ext(M.games.paint, {
    key: "tpaint", mode: "2v2",
    spawn: tspawn(7, 5),
    paint: function (st, a, x, z) {
      if (x < -10 || x > 9 || z < -10 || z > 9) return;
      var id = x + "," + z, t = tm(st, a);
      if (st.vars.own[id] === t) return;
      st.vars.own[id] = t;
      R.set(x, -1, z, TCOL[t]);
    },
    count: function (st) {
      var n = [0, 0], o = st.vars.own || {};
      for (var k in o) n[o[k]]++;
      st.a.forEach(function (a) { a.score = 0; });
      M.members(st, 0)[0].score = n[0]; M.members(st, 1)[0].score = n[1];
      return n;
    },
    cpu: function (st, a) {
      var ai = a.ai, own = st.vars.own, t = tm(st, a);
      if (!ai.wt || BP.now > ai.wtT || M.steer(a, ai.wt[0], ai.wt[1], 4.2) < 0.5) {
        var best = null, bd = 1e9;
        for (var k = 0; k < 14; k++) {
          var x = BP.rand(-10, 9), z = BP.rand(-10, 9), d = Math.abs(x - a.x) + Math.abs(z - a.z) + (own[x + "," + z] === t ? 30 : 0);
          if (d < bd) { bd = d; best = [x + 0.5, z + 0.5]; }
        }
        ai.wt = best; ai.wtT = BP.now + 3000;
      }
      M.steer(a, ai.wt[0], ai.wt[1], 4.2);
      if (cd(a, "spl", rnd(500, 900) / skill(a))) this.splash(st, a, Math.floor(BP.clamp(a.x + rnd(-4, 4), -10, 9)), Math.floor(BP.clamp(a.z + rnd(-4, 4), -10, 9)));
    },
    result: function (st) { this.count(st); return M.teamByTotal(st); },
    info: totals
  }));

  // ---------------------------------------------------------------
  // 22. Twin spleef: dig both rivals down
  // ---------------------------------------------------------------
  M.register(ext(M.games.spleef, {
    key: "tspleef", mode: "2v2", spawn: tspawn(5, 4),
    result: function (st) { return M.teamSurvive(st); },
    info: aliveTeams
  }));

  // ---------------------------------------------------------------
  // 23. Core battle: break the rival crystal core first
  // ---------------------------------------------------------------
  var CORE_Z = [-10, 10];
  M.register({
    key: "core", mode: "2v2", time: 45, fall: "respawn", fallY: -4, items: [["Stick", 1]], push: 7, reach: 4.5,
    build: function (st, R) {
      R.floor(-6, -13, 6, 13, "GRASS");
      R.walls(-7, -14, 7, 14, -1, 4, "GLASS");
      R.floor(-6, -13, 6, -8, "BLUE"); R.floor(-6, 8, 6, 13, "RED");
      [0, 1].forEach(function (t) { R.box(-1, 0, CORE_Z[t] - 1, 1, 2, CORE_Z[t] + 1, t === 0 ? "GL_BLUE" : "GL_RED"); });
      R.box(-3, 0, -2, -3, 1, -2, "LOG"); R.box(3, 0, 2, 3, 1, 2, "LOG");
    },
    spawn: function (st, a) { var t = tm(st, a); return [(M.teamIdx(st, a) - 0.5) * 4, 0, CORE_Z[t] + (t === 0 ? 3.5 : -3.5)]; },
    // a hit pushes hard and stops the victim from chipping for a moment
    hit: function (st, a, b) { M.push(b, a.x, a.z, 9, 4); b.ai.stunT = BP.now + 600; },
    start: function (st) { st.vars.hp = [27, 27]; },
    // remove one cell of team t's core (the clicked one, else the highest)
    chip: function (st, a, t, cell) {
      var key = t === 0 ? "GL_BLUE" : "GL_RED", z0 = CORE_Z[t];
      if (!cell || R.get(cell[0], cell[1], cell[2]) !== key) {
        cell = null;
        for (var y = 2; y >= 0 && !cell; y--) for (var x = -1; x <= 1 && !cell; x++) for (var z = z0 - 1; z <= z0 + 1 && !cell; z++) if (R.get(x, y, z) === key) cell = [x, y, z];
      }
      if (!cell) return;
      R.set(cell[0], cell[1], cell[2], "AIR");
      st.vars.hp[t]--;
      a.score++;
      M.sound("hit1", 0.5, 1.4);
      if (st.vars.hp[t] <= 0) M.finish(M.winTeam(st, 1 - t));
    },
    click: function (st, a, alt, hit) {
      var en = 1 - tm(st, a);
      if (hit.cell && Math.abs(hit.cell[2] - CORE_Z[en]) <= 1 && Math.abs(hit.cell[0]) <= 1 && !(BP.now < (a.ai.stunT || 0)) && cd(a, "chip", 250)) this.chip(st, a, en, hit.cell);
    },
    cpu: function (st, a) {
      var t = tm(st, a), en = 1 - t, ez = CORE_Z[en], oz = CORE_Z[t], b = M.foe(st, a);
      if (M.teamIdx(st, a) === 0) {
        var fz = ez + (en === 0 ? 2.6 : -2.6);
        if (a.ai.ox === undefined) a.ai.ox = rnd(-1, 1);
        var d = M.steer(a, a.ai.ox, fz, 3.6 + skill(a) * 0.7);
        if (b && M.dist(a, b) < 2 && Math.random() < 0.4 && cd(a, "hit", rnd(500, 900))) M.melee(a, b);
        if (d < 1.4 && !(BP.now < (a.ai.stunT || 0)) && cd(a, "chip", rnd(550, 900) / skill(a))) this.chip(st, a, en, null);
      } else {
        var guard = oz + (t === 0 ? 3.5 : -3.5);
        if (b && Math.abs(b.z - oz) < 6) { M.steer(a, b.x, b.z, 4); if (M.dist(a, b) < 2.2 && cd(a, "hit", rnd(450, 800) / skill(a))) M.melee(a, b); }
        else { if (a.ai.gx === undefined) a.ai.gx = rnd(-2, 2); M.steer(a, a.ai.gx, guard, 3); }
      }
    },
    result: function (st) { var h = st.vars.hp; return M.winTeam(st, h[0] > h[1] ? 0 : (h[1] > h[0] ? 1 : -1)); },
    info: function (st, lang) { var h = st.vars.hp || [27, 27]; return M.teamName(st, 0, lang) + " HP " + h[0] + "  -  HP " + h[1] + " " + M.teamName(st, 1, lang); }
  });

  // ---------------------------------------------------------------
  // 24. Tag relay: runner 2 starts when runner 1 reaches the goal
  // ---------------------------------------------------------------
  var RL_X = [-5, 5], RL_GOAL = 34;
  M.register({
    key: "relay", mode: "2v2", time: 45, fall: "respawn", fallY: -5,
    build: function (st, R) {
      RL_X.forEach(function (cx, t) {
        R.floor(cx - 2, -1, cx + 2, 36, "SMOOTH");
        R.floor(cx - 2, 8, cx + 2, 8, "AIR"); R.floor(cx - 2, 16, cx + 2, 16, "AIR"); R.floor(cx - 2, 24, cx + 2, 25, "AIR");
        R.box(cx - 2, 0, 12, cx + 2, 0, 12, "W_ORANGE"); R.box(cx - 2, 0, 20, cx + 2, 0, 20, "W_ORANGE"); R.box(cx - 2, 0, 30, cx + 2, 0, 30, "W_ORANGE");
        R.floor(cx - 2, 17, cx + 2, 17, t === 0 ? "LBLUE" : "PINK");
        R.floor(cx - 2, RL_GOAL, cx + 2, 36, "GOLD");
        // waiting cage for runner 2
        R.floor(cx - 1, -5, cx + 1, -3, TCOL[t]);
        R.walls(cx - 2, -6, cx + 2, -2, 0, 3, "GLASS");
      });
      R.floor(-8, -2, 8, 40, "WATER", -9);
    },
    spawn: function (st, a) {
      var cx = RL_X[tm(st, a)];
      if (M.teamIdx(st, a) === 0) return [cx + 0.5, 0, 0.5];
      a.ai.wait = true;
      return [cx + 0.5, 0, -3.5];
    },
    respawn: function (st, a) { return [RL_X[tm(st, a)] + 0.5, 0, (a.ai.maxz || 0) >= 17 ? 17.5 : 0.5]; },
    tick: function (st) {
      st.a.forEach(function (a) {
        if (a.done || a.ai.wait) return;
        a.ai.maxz = Math.max(a.ai.maxz || 0, a.z);
        if (a.z >= RL_GOAL && a.y > -0.5) {
          M.goal(a);
          var m = M.mates(st, a)[0];
          if (m && m.ai.wait) { m.ai.wait = false; M.place(m, [RL_X[tm(st, m)] + 0.5, 0, 0.5]); BP.UI.sayAll("mg_rl2_go", [BP.Game.label(m.slot)], BP.SLOT_COLORS[m.i]); }
          else if (m && m.done) M.finish(M.winTeam(st, tm(st, a)));
        }
      });
    },
    cpu: function (st, a) {
      if (a.ai.wait) { a.free = true; return; }
      a.free = false;
      var cx = RL_X[tm(st, a)] + 0.5;
      M.steer(a, cx + (M.teamIdx(st, a) - 0.5), a.z + 3, 3.4 + skill(a) * 0.9);
      if (a.ground && !M.floorAt(a.x, a.z + 0.9, a.y)) a.jump = true;
    },
    result: function (st) {
      var p = [0, 1].map(function (t) { return M.members(st, t).reduce(function (s, m) { return s + (m.done ? RL_GOAL : Math.max(0, m.ai.wait ? 0 : (m.ai.maxz || 0))); }, 0); });
      return M.winTeam(st, p[0] > p[1] ? 0 : (p[1] > p[0] ? 1 : -1));
    },
    info: function (st, lang) {
      var p = [0, 1].map(function (t) { return Math.floor(M.members(st, t).reduce(function (s, m) { return s + (m.done ? RL_GOAL : (m.ai.wait ? 0 : Math.max(0, m.ai.maxz || 0))); }, 0) / (RL_GOAL * 2) * 100); });
      return M.teamName(st, 0, lang) + " " + p[0] + "%  -  " + p[1] + "% " + M.teamName(st, 1, lang);
    }
  });

  // ---------------------------------------------------------------
  // 25. Pair knockback arena
  // ---------------------------------------------------------------
  M.register(ext(M.games.sumo, {
    key: "tsumo", mode: "2v2", spawn: tspawn(4, 3), push: 9,
    build: function (st, R) { R.disc(0, 0, 7.5, "ICE"); R.disc(0, 0, 1.5, "NE_PURPLE"); R.disc(0, 0, 9, "WATER", -7); },
    result: function (st) { return M.teamSurvive(st); },
    info: aliveTeams
  }));

  // ---------------------------------------------------------------
  // 26. Team coin collect: touch the gold coins
  // ---------------------------------------------------------------
  M.register({
    key: "coins", mode: "2v2", time: 35, fall: "respawn", fallY: -4,
    build: function (st, R) { R.floor(-9, -9, 9, 9, "GRASS"); R.walls(-10, -10, 10, 10, -1, 3, "GLASS"); R.box(0, 0, 0, 0, 2, 0, "LOG"); },
    spawn: tspawn(6, 4),
    newCoin: function (st, k) {
      var x, z, n = 0;
      do { x = BP.rand(-8, 8); z = BP.rand(-8, 8); n++; } while (n < 20 && (Math.abs(x) + Math.abs(z) < 2 || st.a.some(function (a) { return Math.abs(a.x - x - 0.5) + Math.abs(a.z - z - 0.5) < 3; })));
      st.vars.c[k] = [x, z];
      R.group("coin" + k, [[x, 0, z, "GOLD"]]);
    },
    start: function (st) { st.vars.c = []; for (var k = 0; k < 6; k++) this.newCoin(st, k); },
    tick: function (st) {
      var self = this;
      st.vars.c.forEach(function (c, k) {
        st.a.forEach(function (a) {
          if (!c || st.vars.c[k] !== c) return;
          var dx = a.x - c[0] - 0.5, dz = a.z - c[1] - 0.5;
          if (dx * dx + dz * dz < 1.5 * 1.5 && a.y < 1.5 && a.y > -0.5) {
            a.score++;
            if (!a.cpu) BP.call("playSound", a.pid, "coinsDrop", 0.6, 1.3);
            self.newCoin(st, k);
          }
        });
      });
    },
    cpu: function (st, a) {
      var best = null, bd = 1e9, mate = M.mates(st, a)[0];
      st.vars.c.forEach(function (c) {
        var d = Math.abs(c[0] + 0.5 - a.x) + Math.abs(c[1] + 0.5 - a.z);
        if (mate && Math.abs(c[0] + 0.5 - mate.x) + Math.abs(c[1] + 0.5 - mate.z) < d * 0.7) d += 6; // leave it to the mate
        if (d < bd) { bd = d; best = c; }
      });
      if (best) M.steer(a, best[0] + 0.5, best[1] + 0.5, 3.3 + skill(a) * 1.0);
    },
    result: function (st) { return M.teamByTotal(st); },
    info: totals
  });

  // ---------------------------------------------------------------
  // 27. Tag target shooting (team total)
  // ---------------------------------------------------------------
  M.register(ext(M.games.targets, {
    key: "ttargets", mode: "2v2",
    spawn: function (st, a) { return [(tm(st, a) * 2 + M.teamIdx(st, a) - 1.5) * 3, 0, 0]; },
    result: function (st) { return M.teamByTotal(st); },
    info: totals
  }));

  // ---------------------------------------------------------------
  // 28. Fort battle: snowball the rival snow wall, then their flag
  // ---------------------------------------------------------------
  var FW_Z = [-8, 8], FF_Z = [-12, 12];
  M.register({
    key: "fort", mode: "2v2", time: 45, fall: "respawn", fallY: -4, items: [["Snowball", 64]], reach: 40, projectile: true,
    build: function (st, R) {
      [0, 1].forEach(function (t) {
        var s = t === 0 ? -1 : 1;
        R.floor(-6, s * 3, 6, s * 13, t === 0 ? "LBLUE" : "PINK");
        R.box(-4, 0, FW_Z[t], 4, 3, FW_Z[t] + s, "SNOW");
        R.put(0, 0, FF_Z[t], "FENCE"); R.put(0, 1, FF_Z[t], t === 0 ? "W_BLUE" : "W_RED");
        R.box(-6, 0, s * 14, 6, 1, s * 14, "GLASS");
        R.box(-7, 0, s * 3, -7, 1, s * 14, "GLASS"); R.box(7, 0, s * 3, 7, 1, s * 14, "GLASS");
      });
      R.floor(-7, -2, 7, 2, "WATER", -7);
    },
    spawn: function (st, a) { var s = tm(st, a) === 0 ? -1 : 1; return [(M.teamIdx(st, a) - 0.5) * 5, 0, s * 5]; },
    flag: function (st, a, t) { M.sound("levelup", 0.8, 1); M.finish(M.winTeam(st, 1 - t)); BP.UI.bigAll("mg_fort_flag", [BP.Game.label(a.slot)]); },
    shoot: function (st, a, c) {
      if (!c) return false;
      var en = 1 - tm(st, a), k = R.get(c[0], c[1], c[2]);
      if (k === "SNOW" && (c[2] === FW_Z[en] || c[2] === FW_Z[en] + (en === 0 ? -1 : 1))) { R.set(c[0], c[1], c[2], "AIR"); a.score++; M.sound("hit1", 0.4, 1.6); return true; }
      if (c[0] === 0 && c[1] <= 1 && c[1] >= 0 && c[2] === FF_Z[en]) { this.flag(st, a, en); return true; }
      return false;
    },
    click: function (st, a, alt, hit) { if (cd(a, "shot", 280)) this.shoot(st, a, hit.cell); },
    projectile: function (st, a, p) { return this.shoot(st, a, [Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])]); },
    cpu: function (st, a) {
      var t = tm(st, a), en = 1 - t, s = t === 0 ? -1 : 1;
      M.wander(a, -5, s > 0 ? 3.5 : -7, 5, s > 0 ? 7 : -3.5, 1.8);
      if (!cd(a, "shot", rnd(1200, 1900) / skill(a))) return;
      var eye = [a.x, a.y + 1.6, a.z], fl = [0.5, 1.5, FF_Z[en] + 0.5];
      if (M.los(eye, fl) && Math.random() < 0.35) { this.flag(st, a, en); return; }
      if (Math.random() > 0.7) return;
      // the first snow cell on a line through the wall (front row first)
      var x = BP.rand(-3, 3), y = BP.rand(0, 3), rows = en === 0 ? [FW_Z[en], FW_Z[en] - 1] : [FW_Z[en], FW_Z[en] + 1];
      for (var k = 0; k < 2; k++) if (R.get(x, y, rows[k]) === "SNOW") { this.shoot(st, a, [x, y, rows[k]]); return; }
    },
    result: function (st) { return M.teamByTotal(st); },
    info: totals
  });

  // ---------------------------------------------------------------
  // 29. Twin tower: build the highest tower together
  // ---------------------------------------------------------------
  M.register({
    key: "ttower", mode: "2v2", time: 30, fall: "respawn", fallY: -4, items: [["TWOOL", 99]],
    build: function (st, R) {
      R.floor(-9, -6, 9, 6, "SMOOTH");
      R.floor(-7, -1, -3, 1, "BLUE"); R.floor(3, -1, 7, 1, "RED");
    },
    spawn: function (st, a) { return [sideOf(st, a) * 5 + (M.teamIdx(st, a) - 0.5) * 2 + 0.5, 0, 0.5]; },
    height: function (st, t) { return Math.max.apply(null, M.members(st, t).map(function (m) { return m.score; })); },
    place: function (st, a, c) {
      if (c[1] < 0 || c[1] > 40 || R.get(c[0], c[1], c[2])) return false;
      R.set(c[0], c[1], c[2], M.TWOOL[tm(st, a)]);
      a.score = Math.max(a.score, c[1] + 1);
      M.sound("hit1", 0.3, 1.5);
      return true;
    },
    click: function (st, a) {
      if (!cd(a, "pl", 200)) return;
      var fx = Math.floor(a.x), fz = Math.floor(a.z), fy = Math.floor(a.y);
      if (a.y - fy > 0.2 && !R.get(fx, fy, fz) && R.solid(fx, fy - 1, fz) && this.place(st, a, [fx, fy, fz])) M.place(a, [a.x, fy + 1, a.z]);
    },
    change: function (st, a, l, from, to) {
      if (to !== M.TWOOL_ITEM[tm(st, a)] || from !== "Air" || Math.abs(l[0] + 0.5 - a.x) > 2.5 || Math.abs(l[2] + 0.5 - a.z) > 2.5 || l[1] < 0 || l[1] > 40) return false;
      a.score = Math.max(a.score, l[1] + 1);
      return true;
    },
    cpu: function (st, a) {
      a.free = true;
      if (!cd(a, "stack", rnd(560, 980) / skill(a))) return;
      var c = [Math.floor(a.x), Math.floor(a.y), Math.floor(a.z)];
      if (this.place(st, a, c)) a.y = c[1] + 1;
    },
    result: function (st) { var h0 = this.height(st, 0), h1 = this.height(st, 1); return M.winTeam(st, h0 > h1 ? 0 : (h1 > h0 ? 1 : -1)); },
    info: function (st, lang) { return M.teamName(st, 0, lang) + " " + this.height(st, 0) + "  -  " + this.height(st, 1) + " " + M.teamName(st, 1, lang); }
  });

  // ---------------------------------------------------------------
  // 30. Tag mob hunt: hit the wandering mobs
  // ---------------------------------------------------------------
  M.register({
    key: "tmobs", mode: "2v2", time: 35, fall: "respawn", fallY: -4, items: [["Iron Sword", 1]], reach: 4,
    build: function (st, R) { R.floor(-9, -9, 9, 9, "GRASS"); R.walls(-10, -10, 10, 10, -1, 3, "GLASS"); },
    spawn: tspawn(6, 4),
    spawnMob: function (st) {
      var e = BP.rand(0, 3), x = e < 2 ? rnd(-8, 8) : (e === 2 ? -8 : 8), z = e >= 2 ? rnd(-8, 8) : (e === 0 ? -8 : 8);
      var m = M.mobAdd(st, x, z);
      m.wt = [rnd(-7, 7), rnd(-7, 7)];
    },
    start: function (st) { st.vars.mobs = []; for (var k = 0; k < 6; k++) this.spawnMob(st); },
    kill: function (st, a, m) {
      if (!m.alive) return;
      M.mobRemove(st, m);
      a.score++;
      M.sound("successfulBowHit", 0.5, 1.2);
      var self = this;
      BP.Sched.after(600, function () { if (M.cur && M.cur.st === st && !M.cur.over) self.spawnMob(st); });
    },
    tick: function (st, dt) {
      st.vars.mobs.forEach(function (m) {
        var near = M.nearest(st, { x: m.x, z: m.z }), tx = m.wt[0], tz = m.wt[1];
        if (near && M.dist(near, m) < 3) { tx = m.x + (m.x - near.x) * 2; tz = m.z + (m.z - near.z) * 2; }
        if (M.mobStep(m, tx, tz, 2.2, dt, 8.3) < 0.5 || Math.random() < 0.01) m.wt = [rnd(-7, 7), rnd(-7, 7)];
      });
    },
    hitMob: function (st, a, hit) {
      var best = null, bt = 1e9;
      st.vars.mobs.forEach(function (m) {
        var p = BP.Mesh.pieces["mg:mob:" + m.k];
        if (p && hit.eid !== undefined && hit.eid !== null && (p.ent === hit.eid || p.mob === hit.eid)) { best = m; bt = -1; return; }
        var t = hit.ray ? M.rayNear(hit.ray, [m.x, 0.9, m.z], 5, 1.0) : -1;
        if (!hit.ray) { var dx = m.x - a.x, dz = m.z - a.z; if (dx * dx + dz * dz < 4) t = Math.sqrt(dx * dx + dz * dz); }
        if (t >= 0 && t < bt) { bt = t; best = m; }
      });
      if (best) this.kill(st, a, best);
    },
    click: function (st, a, alt, hit) { if (!alt && cd(a, "hit", 250)) this.hitMob(st, a, hit); },
    entityHit: function (st, a, eid) { if (cd(a, "hit", 250)) this.hitMob(st, a, { eid: eid, ray: null }); },
    cpu: function (st, a) {
      var best = null, bd = 1e9;
      st.vars.mobs.forEach(function (m) { var d = Math.abs(m.x - a.x) + Math.abs(m.z - a.z); if (d < bd) { bd = d; best = m; } });
      if (!best) return;
      M.steer(a, best.x, best.z, 3.8 + skill(a) * 0.8);
      if (bd < 2 && cd(a, "hit", rnd(450, 800)) && Math.random() < 0.7) this.kill(st, a, best);
    },
    result: function (st) { return M.teamByTotal(st); },
    info: totals
  });

  void PI;
})();

BP.addText({
  mg_tpaint: "タッグ・陣取りペイント", mg_rules_tpaint: "2人で協力して床をチームの色に塗ろう! クリックでまとめて塗れる。塗った面積が多いチームの勝ち",
  mg_tspleef: "ツイン・スプリフ", mg_rules_tspleef: "スコップで雪を掘って相手ペアを2人とも落とせ! 最後まで残ったチームの勝ち",
  mg_core: "コア破壊バトル", mg_rules_core: "相手陣地のクリスタルコアをクリックで削れ! 棒で相手を押し返して自分のコアを守ろう",
  mg_relay: "タッグ・アスレチックリレー", mg_rules_relay: "1人目がゴールすると2人目がスタート! 穴とハードルを越えて、2人とも先にゴールしたチームの勝ち",
  mg_tsumo: "ペア・ノックバックアリーナ", mg_rules_tsumo: "棒で相手ペアを氷のリングから突き落とせ! 味方は叩けない",
  mg_coins: "協力コイン集め", mg_rules_coins: "フィールドの金ブロックに触ってコインを集めよう! チーム合計で勝負",
  mg_ttargets: "タッグ・的あて合戦", mg_rules_ttargets: "動く的を狙ってクリック(雪玉もOK)! チーム合計のヒット数で勝負",
  mg_fort: "砦防衛バトル", mg_rules_fort: "雪玉(またはクリック)で相手の雪の壁を崩し、奥の旗に当てたら勝ち!",
  mg_ttower: "ツイン・タワービルド", mg_rules_ttower: "2人でジャンプしながら足元にブロックを置いて積み上げろ! チームで一番高い塔の高さで勝負",
  mg_tmobs: "タッグ・モブ討伐ラッシュ", mg_rules_tmobs: "逃げ回るモブを剣で叩いて倒せ! チーム合計の討伐数で勝負",
  mg_rl2_go: "{0} スタート!", mg_fort_flag: "{0} が旗を撃ち落とした!"
}, {
  mg_tpaint: "Tag Paint", mg_rules_tpaint: "Paint the floor in your team colour! Click to splash. The bigger area wins",
  mg_tspleef: "Twin Spleef", mg_rules_tspleef: "Dig the snow and drop both rivals! The team still standing wins",
  mg_core: "Core Battle", mg_rules_core: "Click the rival crystal core to break it! Push them back with your stick to guard yours",
  mg_relay: "Tag Relay", mg_rules_relay: "Runner 2 starts when runner 1 reaches the goal! Jump the gaps and hurdles; both home first wins",
  mg_tsumo: "Pair Knockback", mg_rules_tsumo: "Knock both rivals off the ice ring with your stick! You cannot hit your partner",
  mg_coins: "Coin Collectors", mg_rules_coins: "Touch the gold blocks to collect coins! Team total wins",
  mg_ttargets: "Tag Targets", mg_rules_ttargets: "Aim at the moving targets and click (snowballs work too)! Team total wins",
  mg_fort: "Snow Fort Battle", mg_rules_fort: "Snowball (or click) the rival snow wall, then hit their flag to win!",
  mg_ttower: "Twin Tower", mg_rules_ttower: "Jump and place blocks under your feet together! Your team's highest tower counts",
  mg_tmobs: "Tag Mob Hunt", mg_rules_tmobs: "Hit the running mobs with your sword! Team total wins",
  mg_rl2_go: "{0} starts!", mg_fort_flag: "{0} hit the flag!"
});
