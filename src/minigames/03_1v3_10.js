// ==================================================
// minigames/03_1v3_10.js
// The 10 asymmetric (1 vs 3) minigames. st.team[i]: 0 = the solo player,
// 1 = the team of three. The solo player usually attacks from a stage of
// their own; the three survive or reach a goal.
// ==================================================
(function () {
  var M = BP.MG, R = BP.Arena, PI = Math.PI;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var skill = function (a) { if (!a.ai.sk) a.ai.sk = rnd(0.7, 1); return a.ai.sk; };
  var cd = function (a, name, ms) { var t = a.ai["cd_" + name] || 0; if (BP.now < t) return false; a.ai["cd_" + name] = BP.now + ms; return true; };
  var isSolo = function (st, a) { return st.team[a.i] === 0; };
  var trio = function (st) { return M.members(st, 1).filter(function (b) { return b.alive && !b.done; }); };
  var tIdx = function (st, a) { return M.teamIdx(st, a); };
  // the three: survive -> they win, all out -> the solo player wins
  var surviveResult = function (st) { return M.winTeam(st, M.members(st, 1).some(function (b) { return b.alive; }) ? 1 : 0); };
  // falling: the solo player comes back, one of the three is out
  var outOrBack = function (st, a) { if (isSolo(st, a)) return a.sp; M.out(a); return M.specPos(a); };
  var aliveInfo = function (st, lang) { return BP.tl(lang, "mg_alive", [trio(st).length]); };
  var GOALS = 2;
  var goalInfo = function (st, lang) { return BP.tl(lang, "mg_v_goals", [st.goals, GOALS]); };
  var goalCheck = function (st) { if (st.goals >= GOALS && !M.cur.over) M.finish(M.winTeam(st, 1)); };
  var goalResult = function (st) { return M.winTeam(st, st.goals >= GOALS ? 1 : 0); };
  // flee from danger points [[x, z, weight]] and from the walls
  var flee = function (a, pts, lim, speed) {
    var fx = 0, fz = 0;
    var tan = a.i % 2 ? 0.45 : -0.45; // run around the danger, not straight into a corner
    pts.forEach(function (p) {
      var dx = a.x - p[0], dz = a.z - p[1], d2 = dx * dx + dz * dz + 0.1, w = (p[2] || 1) / d2;
      if (d2 < 64) { fx += (dx - dz * tan) * w; fz += (dz + dx * tan) * w; }
    });
    var wall = function (v) { return v < -lim + 2.5 ? (-lim + 2.5 - v) * 0.5 : (v > lim - 2.5 ? -(v - lim + 2.5) * 0.5 : 0); };
    fx += wall(a.x); fz += wall(a.z);
    var l = Math.sqrt(fx * fx + fz * fz);
    if (l < 0.03) return false;
    a.mx = fx / l * speed + rnd(-0.4, 0.4); a.mz = fz / l * speed + rnd(-0.4, 0.4);
    return true;
  };
  // warnings a CPU has noticed (reaction time 0.35-0.8 s)
  var strikeDanger = function (st, a) {
    var react = 350 + (1 - skill(a)) * 1500;
    return (st.vars.strikes || []).filter(function (m) { return BP.now > m.t - m.ms + react; }).map(function (m) { return [m.x, m.z, 3]; });
  };
  // a high balcony for the solo player at local (x0..x1, y, z0..z1)
  var balcony = function (R, x0, z0, x1, z1, y) {
    R.box(x0, -1, z0, x0, y - 1, z0, "SBRICKS"); R.box(x1, -1, z1, x1, y - 1, z1, "SBRICKS");
    R.box(x0, -1, z1, x0, y - 1, z1, "SBRICKS"); R.box(x1, -1, z0, x1, y - 1, z0, "SBRICKS");
    R.floor(x0, z0, x1, z1, "QUARTZ", y - 1);
    R.walls(x0, z0, x1, z1, y, 1, "GLASS");
  };
  var trioSpawnCircle = function (r) { return function (st, a) { var t = tIdx(st, a) * 2 * PI / 3 + PI / 2; return [Math.cos(t) * r, 0, Math.sin(t) * r]; }; };

  // ---------------------------------------------------------------
  // 31. Giant meteor: the solo player calls meteors from above
  // ---------------------------------------------------------------
  M.register({
    key: "bigmeteor", mode: "1v3", time: 30, elim: true, fall: "respawn", fallY: -4, reach: 45,
    build: function (st, R) { R.floor(-7, -7, 7, 7, "SBRICKS"); R.walls(-8, -8, 8, 8, -1, 3, "GLASS"); balcony(R, -1, -14, 1, -12, 11); },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 11, -12.5] : trioSpawnCircle(4)(st, a); },
    respawn: outOrBack,
    drop: function (st, x, z) {
      M.strike(st, BP.clamp(x, -7, 7), BP.clamp(z, -7, 7), 1200, 2.5, function (cx, cz) {
        trio(st).forEach(function (b) { var dx = b.x - cx, dz = b.z - cz; if (dx * dx + dz * dz < 2.8 * 2.8 && b.y < 2.5) M.out(b); });
      });
    },
    click: function (st, a, alt, hit) {
      if (!isSolo(st, a) || !hit.cell || hit.cell[1] !== -1 || (st.vars.strikes || []).length >= 4 || !cd(a, "drop", 650)) return;
      this.drop(st, hit.cell[0], hit.cell[2]);
    },
    tick: function (st) { M.tickStrikes(st); },
    cpu: function (st, a) {
      if (isSolo(st, a)) {
        a.free = true;
        var t = BP.pick(trio(st));
        if (t && (st.vars.strikes || []).length < 3 && cd(a, "drop", rnd(650, 950) / skill(a))) this.drop(st, t.x + t.mx * 0.6 + rnd(-1, 1), t.z + t.mz * 0.6 + rnd(-1, 1));
        return;
      }
      if (!flee(a, strikeDanger(st, a), 7, 3.2 + skill(a) * 0.6)) M.wander(a, -6, -6, 6, 6, 2.5);
    },
    result: surviveResult, info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 32. Laser control: the solo player turns the laser around
  // ---------------------------------------------------------------
  M.register({
    key: "laserctrl", mode: "1v3", time: 35, elim: true, fall: "respawn", fallY: -4,
    build: function (st, R) { R.disc(0, 0, 7.5, "QUARTZ"); R.disc(0, 0, 1, "OBSIDIAN"); R.box(0, 0, 0, 0, 1, 0, "NE_RED"); R.disc(0, 0, 9, "LAVA", -8); balcony(R, -1, -13, 1, -11, 6); },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 6, -11.5] : trioSpawnCircle(4.5)(st, a); },
    respawn: outOrBack,
    start: function (st) { st.vars.th = 0; st.vars.w = 1.3; st.vars.dir = 1; st.vars.boost = 0; },
    beams: function (st) { return BP.now - st.t0 > 18000 ? [st.vars.th, st.vars.th + PI] : [st.vars.th]; },
    diff: function (from, to) { var d = (to - from) % (2 * PI); return d < 0 ? d + 2 * PI : d; },
    flip: function (st) { st.vars.dir = -st.vars.dir; M.sound("indicatorTick", 0.6, 0.8); },
    click: function (st, a, alt) {
      if (!isSolo(st, a)) return;
      if (alt) { if (cd(a, "boost", 4000)) { st.vars.boost = BP.now + 1500; M.sound("indicatorTick", 0.7, 1.6); } }
      else if (cd(a, "flip", 1100)) this.flip(st);
    },
    tick: function (st, dt) {
      var V = st.vars, self = this;
      V.w = Math.min(2.7, V.w + dt * 0.04);
      var w = V.w * (BP.now < V.boost ? 1.8 : 1), step = w * dt;
      V.th = ((V.th + V.dir * step) % (2 * PI) + 2 * PI) % (2 * PI);
      var cells = [];
      this.beams(st).forEach(function (b) { for (var r = 1.6; r <= 7.4; r += 0.5) cells.push([Math.floor(Math.cos(b) * r + 0.5), 0, Math.floor(Math.sin(b) * r + 0.5), "CP_RED"]); });
      R.group("beam", cells);
      trio(st).forEach(function (a) {
        var r = Math.sqrt(a.x * a.x + a.z * a.z);
        if (r < 1.2 || r > 8 || a.y > 0.45) return;
        var ang = Math.atan2(a.z, a.x), half = 0.5 / r + 0.06;
        self.beams(st).forEach(function (b) {
          var from = V.dir > 0 ? b - step - half : b - half;
          if (a.alive && self.diff(from, ang) <= step + 2 * half) M.out(a);
        });
      });
      V.wNow = w;
    },
    cpu: function (st, a) {
      var V = st.vars, self = this;
      if (isSolo(st, a)) {
        a.free = true;
        if (cd(a, "flip", rnd(2200, 4200))) this.flip(st);
        if (Math.random() < 0.004 && cd(a, "boost", 4000)) V.boost = BP.now + 1500;
        return;
      }
      var ang = Math.atan2(a.z, a.x), r = Math.sqrt(a.x * a.x + a.z * a.z);
      if (r < 3 || r > 6.2) M.steer(a, Math.cos(ang) * 4.5, Math.sin(ang) * 4.5, 2.5);
      this.beams(st).forEach(function (b) {
        var tt = (V.dir > 0 ? self.diff(b, ang) : self.diff(ang, b)) / (V.wNow || V.w);
        if (a.ai.react === undefined || tt > 0.6) { a.ai.react = rnd(0.24, 0.36); a.ai.miss = Math.random() < 0.05 * (1.6 - skill(a)); }
        if (tt < a.ai.react && a.ground && !a.ai.miss) a.jump = true;
      });
    },
    result: surviveResult, info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 33. Hunter tag: the fast hunter has to touch all three
  // ---------------------------------------------------------------
  M.register({
    key: "hunter", mode: "1v3", time: 35, elim: true, fall: "respawn", fallY: -4, reach: 3,
    opts: { speedMultiplier: function (st, a) { return isSolo(st, a) ? 1.35 : 1; } },
    build: function (st, R) {
      R.floor(-10, -10, 10, 10, "GRASS"); R.walls(-11, -11, 11, 11, -1, 4, "GLASS");
      [[-5, -5], [5, 5], [-5, 5], [5, -5], [0, 0]].forEach(function (p) { R.box(p[0], 0, p[1], p[0], 2, p[1], "LOG"); R.box(p[0] - 1, 3, p[1] - 1, p[0] + 1, 3, p[1] + 1, "LEAVES"); });
    },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 0, -2.5] : trioSpawnCircle(8)(st, a); },
    catchIt: function (st, b) { if (b.alive && !isSolo(st, b)) { BP.UI.sayAll("mg_hu_caught", [BP.Game.label(b.slot)], BP.SLOT_COLORS[b.i]); M.out(b); } },
    hit: function (st, a, b) { if (isSolo(st, a)) this.catchIt(st, b); },
    tick: function (st) {
      var h = M.solo(st), self = this;
      trio(st).forEach(function (b) { if (M.dist(h, b) < 1.0 && Math.abs(h.y - b.y) < 1.5) self.catchIt(st, b); });
    },
    cpu: function (st, a) {
      var h = M.solo(st);
      if (isSolo(st, a)) {
        var b = M.nearest(st, a, function (q) { return !isSolo(st, q); });
        if (b) M.steer(a, b.x + b.mx * 0.2, b.z + b.mz * 0.2, 3.8 + skill(a) * 0.5);
        return;
      }
      if (!flee(a, [[h.x, h.z, 3]], 10, 3.9 + skill(a) * 0.6)) M.wander(a, -9, -9, 9, 9, 2.5);
    },
    result: surviveResult, info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 34. Floor breaker: the solo player shoots the floor away
  // ---------------------------------------------------------------
  M.register({
    key: "floorbreak", mode: "1v3", time: 35, elim: true, fall: "respawn", fallY: -4, reach: 45,
    items: [["Wood Bow", 1, 0], ["Arrow", 64, 0]],
    build: function (st, R) { R.floor(-6, -6, 6, 6, "W_WHITE"); R.disc(0, 0, 9, "LAVA", -9); balcony(R, -1, -13, 1, -11, 8); },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 8, -11.5] : trioSpawnCircle(3.5)(st, a); },
    respawn: outOrBack,
    blast: function (st, x, z) {
      var cells = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
      cells.forEach(function (c) { if (R.get(x + c[0], -1, z + c[1]) === "W_WHITE") R.set(x + c[0], -1, z + c[1], "AIR"); });
      M.sound("hit1", 0.5, 0.9);
    },
    click: function (st, a, alt, hit) {
      if (isSolo(st, a) && hit.cell && hit.cell[1] === -1 && cd(a, "shot", 650)) this.blast(st, hit.cell[0], hit.cell[2]);
    },
    cpu: function (st, a) {
      if (isSolo(st, a)) {
        a.free = true;
        var t = BP.pick(trio(st));
        if (t && cd(a, "shot", rnd(1500, 2200) / skill(a))) {
          var exact = Math.random() < 0.25;
          this.blast(st, Math.floor(t.x) + (exact ? 0 : BP.rand(-2, 2)), Math.floor(t.z) + (exact ? 0 : BP.rand(-2, 2)));
        }
        return;
      }
      var ai = a.ai;
      if (ai.wt && !M.floorAt(ai.wt[0], ai.wt[1])) ai.wt = null;
      M.wander(a, -5.5, -5.5, 5.5, 5.5, 3.4);
      if (!M.floorAt(a.x + a.mx * 0.15, a.z + a.mz * 0.15)) { a.mx = -a.mx; a.mz = -a.mz; ai.wt = null; }
    },
    result: surviveResult, info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 35. Sniper: the three run for the goal behind cover
  // ---------------------------------------------------------------
  var SN_GOAL = 38;
  M.register({
    key: "sniper", mode: "1v3", time: 45, fall: "respawn", fallY: -4, reach: 60, items: [["Snowball", 64, 0]], projectile: true,
    build: function (st, R) {
      R.floor(-7, -2, 7, 41, "GRASS"); R.floor(-7, SN_GOAL, 7, 41, "GOLD");
      R.walls(-8, -3, 8, 42, 0, 1, "GLASS");
      var cov = [[-4, 6], [3, 8], [-1, 12], [5, 15], [-5, 17], [1, 20], [-3, 24], [4, 26], [0, 29], [-5, 31], [3, 33]];
      cov.forEach(function (c) { R.box(c[0], 0, c[1], c[0] + 1, 2, c[1], "SBRICKS"); });
      balcony(R, -1, 45, 1, 47, 12);
    },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 12, 45.5] : [(tIdx(st, a) - 1) * 4 + 0.5, 0, 0.5]; },
    snipe: function (st, b) {
      BP.UI.sayAll("mg_sn_hit", [BP.Game.label(b.slot)], BP.SLOT_COLORS[b.i]);
      M.sound("successfulBowHit", 0.6, 0.9);
      M.place(b, b.sp);
    },
    click: function (st, a, alt, hit) {
      if (!isSolo(st, a) || !hit.ray || !cd(a, "shot", 800)) return;
      var best = null, bt = 1e9;
      trio(st).forEach(function (b) {
        var p = [b.x, b.y + 0.9, b.z], t = M.rayNear(hit.ray, p, 60, 0.9);
        if (t >= 0 && t < bt && M.los(hit.ray.o, p)) { bt = t; best = b; }
      });
      if (best) this.snipe(st, best);
    },
    projectile: function (st, a, p) {
      if (!isSolo(st, a)) return false;
      var self = this, hit = null;
      trio(st).forEach(function (b) { var dx = b.x - p[0], dy = b.y + 0.9 - p[1], dz = b.z - p[2]; if (!hit && dx * dx + dy * dy + dz * dz < 1.1) hit = b; });
      if (hit) { self.snipe(st, hit); return true; }
      return false;
    },
    tick: function (st) {
      trio(st).forEach(function (b) { if (b.z >= SN_GOAL && b.y > -0.5) M.goal(b); });
      goalCheck(st);
    },
    cpu: function (st, a) {
      if (isSolo(st, a)) {
        a.free = true;
        if (!cd(a, "shot", rnd(1300, 2000) / skill(a))) return;
        var eye = [a.x, a.y + 1.6, a.z], vis = trio(st).filter(function (b) { return M.los(eye, [b.x, b.y + 1, b.z]); });
        if (vis.length && Math.random() < 0.45) this.snipe(st, BP.pick(vis));
        return;
      }
      var ai = a.ai;
      if (ai.waitT && BP.now < ai.waitT) return;
      if (Math.random() < 0.006) { ai.waitT = BP.now + rnd(300, 900); return; }
      if (ai.lx === undefined || Math.random() < 0.01) ai.lx = rnd(-6, 6);
      M.steer(a, ai.lx, a.z + 3, 3.4 + skill(a) * 0.8);
    },
    result: goalResult, info: goalInfo
  });

  // ---------------------------------------------------------------
  // 36. Mob summoner: the solo player calls mobs onto the three
  // ---------------------------------------------------------------
  M.register({
    key: "summoner", mode: "1v3", time: 30, elim: true, fall: "respawn", fallY: -4, reach: 45,
    build: function (st, R) { R.floor(-8, -8, 8, 8, "GRASS"); R.walls(-9, -9, 9, 9, -1, 4, "GLASS"); balcony(R, -1, -15, 1, -13, 7); },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 7, -13.5] : trioSpawnCircle(4)(st, a); },
    respawn: outOrBack,
    start: function (st) { st.vars.mobs = []; M.mobAdd(st, 0, 7); },
    summon: function (st, x, z) {
      if ((st.vars.mobs || []).length >= 6) return;
      var m = M.mobAdd(st, BP.clamp(x, -7.5, 7.5), BP.clamp(z, -7.5, 7.5));
      m.wake = BP.now + 700;
      M.sound("indicatorTick", 0.6, 0.7);
    },
    click: function (st, a, alt, hit) {
      if (isSolo(st, a) && hit.cell && hit.cell[1] === -1 && Math.abs(hit.cell[0]) <= 8 && Math.abs(hit.cell[2]) <= 8 && cd(a, "sum", 2200)) this.summon(st, hit.cell[0] + 0.5, hit.cell[2] + 0.5);
    },
    tick: function (st, dt) {
      var sp = Math.min(3.8, 2.6 + (BP.now - st.t0) / 1000 * 0.045);
      st.vars.mobs.forEach(function (m) {
        if (BP.now < (m.wake || 0)) return;
        var b = M.nearest(st, { x: m.x, z: m.z }, function (q) { return !isSolo(st, q); });
        if (!b) return;
        if (M.mobStep(m, b.x, b.z, sp, dt, 8) < 0.9 && Math.abs(b.y) < 1.5) M.out(b);
      });
    },
    cpu: function (st, a) {
      if (isSolo(st, a)) {
        a.free = true;
        var t = BP.pick(trio(st));
        if (t && cd(a, "sum", rnd(2400, 3300) / skill(a))) { var ang = rnd(0, 2 * PI), d = rnd(2.5, 4); this.summon(st, t.x + Math.cos(ang) * d, t.z + Math.sin(ang) * d); }
        return;
      }
      var pts = (st.vars.mobs || []).map(function (m) { return [m.x, m.z, 1]; });
      if (!flee(a, pts, 8, 3.4 + skill(a) * 1.0)) M.wander(a, -6, -6, 6, 6, 2.5);
    },
    result: surviveResult, info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 37. Mine road: invisible mines placed by the solo player
  // ---------------------------------------------------------------
  var MN_GOAL = 34;
  M.register({
    key: "mines", mode: "1v3", time: 45, fall: "respawn", fallY: -4, reach: 45,
    build: function (st, R) {
      R.floor(-3, -1, 3, 36, "STONE"); R.floor(-3, MN_GOAL, 3, 36, "GOLD");
      R.box(-4, 0, -1, -4, 0, 36, "GLASS"); R.box(4, 0, -1, 4, 0, 36, "GLASS");
      balcony(R, 8, 14, 10, 18, 5);
    },
    spawn: function (st, a) { return isSolo(st, a) ? [9.5, 5, 16.5] : [(tIdx(st, a) - 1) * 2 + 0.5, 0, 0.5]; },
    start: function (st) {
      st.vars.mines = [];
      for (var k = 0; k < 5; k++) this.lay(st, BP.rand(-3, 3), BP.rand(4, 31));
    },
    lay: function (st, x, z) {
      if (x < -3 || x > 3 || z < 3 || z > 32 || st.vars.mines.length >= 14) return false;
      if (trio(st).some(function (b) { return Math.abs(b.x - x - 0.5) + Math.abs(b.z - z - 0.5) < 2; })) return false;
      if (st.vars.mines.some(function (m) { return m[0] === x && m[1] === z; })) return false;
      st.vars.mines.push([x, z]);
      return true;
    },
    click: function (st, a, alt, hit) {
      if (isSolo(st, a) && hit.cell && hit.cell[1] === -1 && cd(a, "lay", 500) && this.lay(st, hit.cell[0], hit.cell[2])) BP.call("playSound", a.pid, "uiClick", 0.6, 1.4);
    },
    tick: function (st) {
      var V = st.vars;
      trio(st).forEach(function (b) {
        if (b.z >= MN_GOAL && b.y > -0.5) { M.goal(b); return; }
        if (b.y > 0.6) return;
        V.mines = V.mines.filter(function (m) {
          var dx = b.x - m[0] - 0.5, dz = b.z - m[1] - 0.5;
          if (dx * dx + dz * dz > 0.8 * 0.8 || !b.alive || b.done) return true;
          BP.UI.sayAll("mg_mn_boom", [BP.Game.label(b.slot)], BP.SLOT_COLORS[b.i]);
          M.sound("hit3", 0.7, 0.8);
          var id = "boom" + m[0] + "_" + m[1];
          R.group(id, [[m[0], 0, m[1], "CP_RED"]]);
          BP.Sched.after(1500, function () { if (M.cur && M.cur.st === st) R.group(id, []); });
          M.place(b, b.sp);
          return false;
        });
      });
      goalCheck(st);
    },
    cpu: function (st, a) {
      if (isSolo(st, a)) {
        a.free = true;
        if (!cd(a, "lay", rnd(1600, 2400) / skill(a))) return;
        var lead = trio(st).sort(function (p, q) { return q.z - p.z; })[0];
        if (lead) this.lay(st, BP.clamp(Math.floor(lead.x) + BP.rand(-1, 1), -3, 3), Math.floor(lead.z) + BP.rand(2, 5));
        return;
      }
      var ai = a.ai;
      if (ai.lx === undefined || Math.random() < 0.012) ai.lx = rnd(-2.5, 2.5);
      M.steer(a, ai.lx, a.z + 3, 2.6 + skill(a) * 0.8);
    },
    result: goalResult,
    info: function (st, lang, a) { return goalInfo(st, lang) + (a && isSolo(st, a) ? "   " + BP.tl(lang, "mg_mn_count", [st.vars.mines ? st.vars.mines.length : 0]) : ""); }
  });

  // ---------------------------------------------------------------
  // 38. Boss knockback: hold out against the huge-knockback boss
  // ---------------------------------------------------------------
  M.register({
    key: "bossknock", mode: "1v3", time: 35, elim: true, fall: "respawn", fallY: -4, reach: 3.8, items: [["Stick", 1]],
    build: function (st, R) { R.disc(0, 0, 6.5, "SMOOTH"); R.disc(0, 0, 1.2, "NE_RED"); R.disc(0, 0, 9, "LAVA", -8); },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 0, 0.5] : trioSpawnCircle(4.5)(st, a); },
    respawn: function (st, a) { if (isSolo(st, a)) return [0.5, 0, 0.5]; M.out(a); return M.specPos(a); },
    hit: function (st, a, b) {
      if (isSolo(st, a)) { M.push(b, a.x, a.z, 22, 6); M.sound("hit3", 0.6, 1.2); }
      else if (isSolo(st, b)) M.push(b, a.x, a.z, 3.5, 2);
    },
    cpu: function (st, a) {
      var boss = M.solo(st);
      if (isSolo(st, a)) {
        var b = M.nearest(st, a, function (q) { return !isSolo(st, q); });
        if (!b) return;
        M.steer(a, b.x, b.z, 4.1 + skill(a) * 0.5);
        if (M.dist(a, b) < 2.8 && cd(a, "hit", rnd(600, 950) / skill(a))) M.melee(a, b);
        return;
      }
      var r = Math.sqrt(a.x * a.x + a.z * a.z), bd = M.dist(a, boss);
      if (r > 4.8) { M.steer(a, 0, 0, 3.8); return; }
      var br = Math.sqrt(boss.x * boss.x + boss.z * boss.z);
      if (br > 4.5 && bd < 3) { M.steer(a, boss.x, boss.z, 3.8); if (bd < 2.2 && cd(a, "hit", 600)) M.melee(a, boss); return; }
      if (!flee(a, [[boss.x, boss.z, 2]], 5, 3.0 + skill(a) * 0.5)) M.wander(a, -4, -4, 4, 4, 2);
      var l = Math.sqrt(a.x * a.x + a.z * a.z);
      if (l > 4.6) { a.mx -= a.x / l * 2; a.mz -= a.z / l * 2; }
    },
    result: surviveResult, info: aliveInfo
  });

  // ---------------------------------------------------------------
  // 39. Treasure guard: steal coins from the chest, the guard hits back
  // ---------------------------------------------------------------
  var TG_NEED = 30;
  M.register({
    key: "treasure", mode: "1v3", time: 35, fall: "respawn", fallY: -4, reach: 4.2, items: [["Iron Sword", 1, 0]],
    opts: { speedMultiplier: function (st, a) { return isSolo(st, a) ? 1.15 : 1; } },
    build: function (st, R) { R.floor(-8, -8, 8, 8, "GRASS"); R.walls(-9, -9, 9, 9, -1, 4, "GLASS"); R.put(0, 0, 0, "CHEST"); R.disc(0, 0, 2.5, "GOLDDEC"); R.put(0, -1, 0, "GOLD"); },
    spawn: function (st, a) { return isSolo(st, a) ? [0.5, 0, 2.5] : trioSpawnCircle(7)(st, a); },
    start: function (st) { st.vars.loot = 0; st.vars.stun = {}; },
    steal: function (st, a) {
      if (BP.now < (st.vars.stun[a.i] || 0) || M.cur.over) return;
      st.vars.loot++;
      a.score++;
      if (!a.cpu) BP.call("playSound", a.pid, "coinsDrop", 0.5, 1.4);
      if (st.vars.loot >= TG_NEED) M.finish(M.winTeam(st, 1));
    },
    click: function (st, a, alt, hit) {
      if (isSolo(st, a) || !hit.cell || hit.cell[0] !== 0 || hit.cell[1] !== 0 || hit.cell[2] !== 0) return;
      if (Math.abs(a.x - 0.5) + Math.abs(a.z - 0.5) < 3.5 && cd(a, "steal", 500)) this.steal(st, a);
    },
    hit: function (st, a, b) {
      if (!isSolo(st, a)) return;
      M.push(b, a.x, a.z, 9, 5);
      st.vars.stun[b.i] = BP.now + 1500;
      BP.Game.bigTo(b.slot, "mg_tg_stun", []);
      M.sound("hit2", 0.6, 1);
    },
    cpu: function (st, a) {
      var g = M.solo(st);
      if (isSolo(st, a)) {
        var b = M.nearest({ a: st.a }, { x: 0.5, z: 0.5 }, function (q) { return !isSolo(st, q) && BP.now >= (st.vars.stun[q.i] || 0); }) || M.nearest(st, a, function (q) { return !isSolo(st, q); });
        if (!b) return;
        M.steer(a, b.x, b.z, 3.4 + skill(a) * 0.5);
        if (M.dist(a, b) < 2.3 && cd(a, "hit", rnd(900, 1300) / skill(a))) M.melee(a, b);
        return;
      }
      if (BP.now < (st.vars.stun[a.i] || 0)) { flee(a, [[g.x, g.z, 2]], 8, 3.5); return; }
      if (a.ai.ang === undefined) a.ai.ang = tIdx(st, a) * 2.1;
      var tx = 0.5 + Math.cos(a.ai.ang) * 1.6, tz = 0.5 + Math.sin(a.ai.ang) * 1.6;
      if (M.dist(a, g) < 2.2 && Math.random() < 0.5) { flee(a, [[g.x, g.z, 2]], 8, 3.8); return; }
      M.steer(a, tx, tz, 3.4 + skill(a) * 0.6);
      if (Math.abs(a.x - 0.5) + Math.abs(a.z - 0.5) < 2.6 && cd(a, "steal", rnd(600, 900) / skill(a))) this.steal(st, a);
    },
    result: function (st) { return M.winTeam(st, st.vars.loot >= TG_NEED ? 1 : 0); },
    info: function (st, lang) { return BP.tl(lang, "mg_tg_loot", [st.vars.loot || 0, TG_NEED]); }
  });

  // ---------------------------------------------------------------
  // 40. Bomb bridge: bombs from the side knock the three off
  // ---------------------------------------------------------------
  var BB_GOAL = 41;
  M.register({
    key: "bombbridge", mode: "1v3", time: 45, fall: "respawn", fallY: -5, reach: 45,
    build: function (st, R) {
      R.floor(-3, -4, 3, -1, "SMOOTH");
      R.floor(-1, 0, 1, 40, "PLANKS"); R.floor(-1, 20, 1, 20, "GOLD");
      R.floor(-3, BB_GOAL, 3, 44, "GOLD");
      R.floor(-8, -5, 8, 46, "WATER", -10);
      balcony(R, 9, 18, 11, 22, 4);
    },
    spawn: function (st, a) { return isSolo(st, a) ? [10.5, 4, 20.5] : [(tIdx(st, a) - 1) * 2 + 0.5, 0, -2.5]; },
    respawn: function (st, a) { return isSolo(st, a) ? a.sp : [(tIdx(st, a) - 1) * 0.8 + 0.5, 0, (a.ai.maxz || 0) >= 20.5 ? 20.5 : -2.5]; },
    bomb: function (st, x, z) {
      if ((st.vars.strikes || []).length >= 2) return;
      M.strike(st, BP.clamp(x, -1, 1), BP.clamp(z, 0, 40), 1000, 1.5, function (cx, cz) {
        trio(st).forEach(function (b) {
          var dx = b.x - cx, dz = b.z - cz;
          if (dx * dx + dz * dz < 2.2 * 2.2 && b.y < 2) M.push(b, b.x - (b.x >= 0.5 ? 1 : -1), b.z, 10, 5);
        });
        var fx = Math.floor(cx), fz = Math.floor(cz), holes = [];
        [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (c) {
          var k = R.get(fx + c[0], -1, fz + c[1]);
          if (k === "PLANKS") { R.set(fx + c[0], -1, fz + c[1], "AIR"); holes.push([fx + c[0], fz + c[1]]); }
        });
        BP.Sched.after(4000, function () { if (M.cur && M.cur.st === st) holes.forEach(function (h) { if (!R.get(h[0], -1, h[1])) R.set(h[0], -1, h[1], "PLANKS"); }); });
      });
    },
    click: function (st, a, alt, hit) {
      if (isSolo(st, a) && hit.cell && hit.cell[1] === -1 && cd(a, "bomb", 1000)) this.bomb(st, hit.cell[0], hit.cell[2]);
    },
    tick: function (st) {
      M.tickStrikes(st);
      trio(st).forEach(function (b) {
        b.ai.maxz = Math.max(b.ai.maxz || 0, b.z);
        if (b.z >= BB_GOAL && b.y > -0.5) M.goal(b);
      });
      goalCheck(st);
    },
    cpu: function (st, a) {
      if (isSolo(st, a)) {
        a.free = true;
        if (!cd(a, "bomb", rnd(1300, 1900) / skill(a))) return;
        var lead = trio(st).filter(function (b) { return b.z > 0; }).sort(function (p, q) { return q.z - p.z; })[0] || BP.pick(trio(st));
        if (lead) this.bomb(st, Math.floor(lead.x), Math.floor(lead.z + rnd(0.5, 2.5)));
        return;
      }
      var warn = false;
      for (var dz = 0.5; dz <= 2.5; dz += 0.5) if (R.get(Math.floor(a.x), 0, Math.floor(a.z + dz)) === "CP_RED") warn = true;
      var here = R.get(Math.floor(a.x), 0, Math.floor(a.z)) === "CP_RED";
      if (warn && !here) return;
      M.steer(a, a.z < 0 ? 0.5 : BP.clamp(a.x, -0.3, 1.3), a.z + 3, here ? 4.6 : 3.2 + skill(a) * 0.7);
      if (a.ground && !M.floorAt(a.x, a.z + 1.0, a.y)) a.jump = true;
    },
    result: goalResult, info: goalInfo
  });
})();

BP.addText({
  mg_bigmeteor: "巨大メテオ砲撃", mg_rules_bigmeteor: "ソロ: 高台から床をクリックして隕石を落とせ! 3人: 赤い予告から逃げて30秒生き残れ",
  mg_laserctrl: "レーザー掃射サバイバル", mg_rules_laserctrl: "ソロ: 左クリックでレーザーの向きを反転、右クリックで加速! 3人: ジャンプでかわして生き残れ",
  mg_hunter: "ハンター鬼ごっこ", mg_rules_hunter: "ソロ: 足の速いハンター! 3人全員にタッチしたら勝ち。3人: 35秒逃げ切れ",
  mg_floorbreak: "落ちる床ブレーカー", mg_rules_floorbreak: "ソロ: 離れた足場から床をクリックで撃ち抜いて3人を落とせ! 3人: 落ちずに生き残れ",
  mg_sniper: "スナイパー狙撃戦", mg_rules_sniper: "ソロ: 高台から狙ってクリック(雪玉もOK)、当たった人はスタートへ! 3人: 遮蔽物に隠れて2人ゴールしたら勝ち",
  mg_summoner: "モブ召喚マスター", mg_rules_summoner: "ソロ: 床をクリックしてモブを召喚! 3人: 捕まらずに30秒生き残れ",
  mg_mines: "地雷トラップロード", mg_rules_mines: "ソロ: 道をクリックして見えない地雷を仕掛けろ! 3人: 踏むとスタートへ。2人ゴールしたら勝ち",
  mg_bossknock: "ボス・ノックバック", mg_rules_bossknock: "ソロ: 強烈なノックバックのボスで3人を落とせ! 3人: 狭いリングで耐え切れ(落ちたら脱落)",
  mg_treasure: "お宝ガード", mg_rules_treasure: "3人: 中央の宝箱をクリックしてコインを盗め(合計30枚で勝ち)! ソロ: 剣で叩いて追い払え",
  mg_bombbridge: "爆撃ブリッジ", mg_rules_bombbridge: "ソロ: 横から橋をクリックして爆弾を投げろ! 3人: 吹き飛ばされずに渡り、2人ゴールで勝ち",
  mg_v_goals: "ゴール {0}/{1}", mg_hu_caught: "{0} がつかまった!", mg_sn_hit: "{0} が撃たれた! スタートへ",
  mg_mn_boom: "{0} が地雷を踏んだ! スタートへ", mg_mn_count: "仕掛けた地雷 {0}",
  mg_tg_stun: "叩かれた! 少しの間盗めない", mg_tg_loot: "盗んだコイン {0}/{1}"
}, {
  mg_bigmeteor: "Giant Meteor", mg_rules_bigmeteor: "Solo: click the floor from above to drop meteors! Three: run from the red rings and survive 30 s",
  mg_laserctrl: "Laser Control", mg_rules_laserctrl: "Solo: left click flips the laser, right click speeds it up! Three: jump over it and survive",
  mg_hunter: "Hunter Tag", mg_rules_hunter: "Solo: a fast hunter, touch all three to win! Three: escape for 35 s",
  mg_floorbreak: "Floor Breaker", mg_rules_floorbreak: "Solo: click the floor from your perch to blast it away! Three: do not fall",
  mg_sniper: "Sniper Run", mg_rules_sniper: "Solo: aim from the tower and click (snowballs work too); hits go back to the start! Three: use cover, 2 at the goal wins",
  mg_summoner: "Mob Summoner", mg_rules_summoner: "Solo: click the floor to summon mobs! Three: do not get caught for 30 s",
  mg_mines: "Mine Road", mg_rules_mines: "Solo: click the road to hide mines! Three: a mine sends you back; 2 at the goal wins",
  mg_bossknock: "Boss Knockback", mg_rules_bossknock: "Solo: the boss with huge knockback, push them off! Three: hold out on the small ring (falling = out)",
  mg_treasure: "Treasure Guard", mg_rules_treasure: "Three: click the chest to steal coins (30 in total wins)! Solo: hit them away with your sword",
  mg_bombbridge: "Bomb Bridge", mg_rules_bombbridge: "Solo: click the bridge to throw bombs! Three: cross without being blown off; 2 at the goal wins",
  mg_v_goals: "Goals {0}/{1}", mg_hu_caught: "{0} was caught!", mg_sn_hit: "{0} was hit! Back to the start",
  mg_mn_boom: "{0} stepped on a mine! Back to the start", mg_mn_count: "Mines placed {0}",
  mg_tg_stun: "Hit! You cannot steal for a moment", mg_tg_loot: "Coins stolen {0}/{1}"
});
