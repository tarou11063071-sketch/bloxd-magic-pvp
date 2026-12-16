// ==================================================
// minigames/00_mg_core.js
// Minigame engine shared by the 40 minigames.
// - BP.Arena: the minigame stage. It is generated for every minigame far
//   away from the board (never on the board itself) and deleted right after
//   the minigame: every cell it ever touched goes back to Air, checked with
//   getBlock and rewritten until it really is Air.
// - BP.MG: format decision (tile colours -> FFA / 2vs2 / 1vs3), the 7 pick
//   roulette without repeats, warp, countdown, actors (humans + CPU bodies
//   with their own simple physics), elimination, results and cleanup.
// A game is registered with BP.MG.register(def):
//   { key, mode: "ffa" | "2v2" | "1v3", time (s), fallY, fall: "out" | "respawn",
//     items: [[name, amount]], opts: { clientOption: value }, reach, push,
//     build(st, R), spawn(st, a) -> [x, y, z], start(st), tick(st, dt),
//     cpu(st, a, dt), click(st, a, alt, hit), hit(st, a, b), info(st, lang, a),
//     result(st) -> scores (higher is better), onOut(st, a), cleanup(st) }
// Local arena coordinates: players stand on y = 0, the floor is y = -1.
// ==================================================

BP.addText = function (ja, en) {
  var k;
  for (k in ja) BP.I18N.ja[k] = ja[k];
  for (k in en) BP.I18N.en[k] = en[k];
};

BP.addText({
  mg_roulette_title: "ミニゲームルーレット!",
  mg_mode_ffa: "4人バトル", mg_mode_2v2: "2vs2 タッグ", mg_mode_1v3: "1vs3",
  mg_mode_banner: "{0} のミニゲーム!",
  mg_color_line: "マスの色  青: {0}  /  赤: {1}",
  mg_team_blue: "青チーム", mg_team_red: "赤チーム", mg_nobody: "なし",
  mg_team_solo: "ソロ", mg_team_trio: "3人チーム",
  mg_teams_2v2: "青チーム: {0}  /  赤チーム: {1}", mg_teams_1v3: "ソロ: {0}  /  3人チーム: {1}",
  mg_you_team: "あなた: {0}", mg_team_win: "{0} の勝ち!",
  mg_fallback: "{0} のミニゲームは準備中なので、4人バトルで遊びます",
  mg_picks: "候補: {0}",
  mg_decided: "決定! {0}",
  mg_banner: "ミニゲーム! {0}",
  mg_warp: "ミニゲーム会場へワープ!",
  mg_prep: "会場を準備中... {0}%",
  mg_ready: "位置について...",
  mg_out: "{0} 脱落!",
  mg_goal: "{0} ゴール! ({1}位)",
  mg_rank_line: "{0}位  {1}  ({2})",
  mg_gain: "{0}: +{1} コイン",
  mg_winner: "{0} の勝ち!",
  mg_draw: "引き分け!",
  mg_spectating: "観戦中... 結果を待とう",
  mg_alive: "残り {0}人",
  mg_back: "ボードに戻ります",
  mg_bonus: "コインボーナス", mg_rules_bonus: "全員に 5 コインのボーナス!",
  mg_hint_click: "左クリック: アクション"
}, {
  mg_roulette_title: "Minigame Roulette!",
  mg_mode_ffa: "Free-for-all", mg_mode_2v2: "2 vs 2", mg_mode_1v3: "1 vs 3",
  mg_mode_banner: "{0} minigame!",
  mg_color_line: "Space colours  blue: {0}  /  red: {1}",
  mg_team_blue: "Blue team", mg_team_red: "Red team", mg_nobody: "nobody",
  mg_team_solo: "Solo", mg_team_trio: "Team of 3",
  mg_teams_2v2: "Blue team: {0}  /  Red team: {1}", mg_teams_1v3: "Solo: {0}  /  Team of 3: {1}",
  mg_you_team: "You: {0}", mg_team_win: "{0} wins!",
  mg_fallback: "{0} minigames are not ready yet: playing a free-for-all",
  mg_picks: "Picks: {0}",
  mg_decided: "It's {0}!",
  mg_banner: "Minigame! {0}",
  mg_warp: "Warping to the minigame stage!",
  mg_prep: "Preparing the stage... {0}%",
  mg_ready: "Get ready...",
  mg_out: "{0} is out!",
  mg_goal: "{0} reached the goal! (#{1})",
  mg_rank_line: "#{0}  {1}  ({2})",
  mg_gain: "{0}: +{1} coins",
  mg_winner: "{0} wins!",
  mg_draw: "Draw!",
  mg_spectating: "Spectating... wait for the result",
  mg_alive: "{0} left",
  mg_back: "Back to the board",
  mg_bonus: "Coin Bonus", mg_rules_bonus: "Everyone gets a 5 coin bonus!",
  mg_hint_click: "Left click: action"
});

// ------------------------------------------------------------------
// Arena (minigame stage)
// ------------------------------------------------------------------
BP.Arena = {
  A: null,        // world position of local [0, 0, 0]
  grid: {},       // "x,y,z" (local) -> logical block key
  groups: {},     // name -> { id: [x, y, z, key, prev] } (moving parts)
  touched: {},    // world "x,y,z" -> [x, y, z] of every cell we ever wrote
  ready: false,
  clearing: 0,
  // nothing inside these keys stops a body (CPU physics, rays)
  SOFT: /^(AIR|CP_|WATER|POND|SEA|LIGHT|TORCH|TO_|TULIP|DAISY|LAVA)/,
  SPEC: [-24, 16, -8],  // spectator box (local), outside every game area

  origin: function () {
    var O = BP.Board.O || [0, 60, 0];
    return [O[0] + BP.CFG.AREA_MIN + BP.CFG.AREA + 90, O[1] + 4, O[2] + BP.CFG.AREA_MIN + 20];
  },
  begin: function () {
    this.A = this.origin();
    this.grid = {};
    this.groups = {};
    this.ready = false;
    var S = this.SPEC, x, z;
    for (x = -3; x <= 3; x++) for (z = -3; z <= 3; z++) {
      this.put(S[0] + x, S[1] - 1, S[2] + z, Math.abs(x) === 3 || Math.abs(z) === 3 ? "QUARTZ" : "GLASS");
      if (Math.abs(x) === 3 || Math.abs(z) === 3) { this.put(S[0] + x, S[1], S[2] + z, "GLASS"); this.put(S[0] + x, S[1] + 1, S[2] + z, "GLASS"); }
    }
  },
  id: function (x, y, z) { return x + "," + y + "," + z; },
  // ---- builder (before commit) ----
  put: function (x, y, z, key) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (key === "AIR") delete this.grid[this.id(x, y, z)];
    else this.grid[this.id(x, y, z)] = key;
  },
  box: function (x0, y0, z0, x1, y1, z1, key) {
    for (var x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (var y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (var z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.put(x, y, z, key);
  },
  floor: function (x0, z0, x1, z1, key, y) { var yy = y === undefined ? -1 : y; this.box(x0, yy, z0, x1, yy, z1, key); },
  disc: function (cx, cz, r, key, y) {
    var yy = y === undefined ? -1 : y, R = Math.ceil(r);
    for (var x = -R; x <= R; x++) for (var z = -R; z <= R; z++) if (x * x + z * z <= r * r + 0.6) this.put(cx + x, yy, cz + z, key);
  },
  walls: function (x0, z0, x1, z1, y0, h, key) {
    for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) {
      if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
      for (var y = y0; y < y0 + h; y++) this.put(x, y, z, key);
    }
  },
  ringWall: function (cx, cz, r, y0, h, key) {
    var R = Math.ceil(r) + 1;
    for (var x = -R; x <= R; x++) for (var z = -R; z <= R; z++) {
      var d = Math.sqrt(x * x + z * z);
      if (d > r + 0.5 && d <= r + 1.5) for (var y = y0; y < y0 + h; y++) this.put(cx + x, y, cz + z, key);
    }
  },
  w: function (x, y, z) { return [this.A[0] + x, this.A[1] + y, this.A[2] + z]; },
  touch: function (wx, wy, wz) { this.touched[wx + "," + wy + "," + wz] = [wx, wy, wz]; },
  commit: function () {
    var cells = [], A = this.A, self = this;
    for (var id in this.grid) {
      var p = id.split(","), x = +p[0] + A[0], y = +p[1] + A[1], z = +p[2] + A[2];
      cells.push([x, y, z, this.grid[id]]);
      this.touch(x, y, z);
    }
    // spectator box first: it is where everybody lands
    var sy = A[1] + this.SPEC[1] - 1;
    cells.sort(function (a, b) { return (a[1] === sy ? 0 : 1) - (b[1] === sy ? 0 : 1); });
    BP.World.buildLayer("mg", cells, function () { self.ready = true; });
  },
  // ---- during the game ----
  get: function (x, y, z) { return this.grid[this.id(Math.floor(x), Math.floor(y), Math.floor(z))] || null; },
  solid: function (x, y, z) { var k = this.get(x, y, z); return !!k && !this.SOFT.test(k); },
  set: function (x, y, z, key) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    var id = this.id(x, y, z), cur = this.grid[id] || "AIR";
    if (cur === key) return;
    if (key === "AIR") delete this.grid[id]; else this.grid[id] = key;
    var w = this.w(x, y, z);
    this.touch(w[0], w[1], w[2]);
    BP.World.setBase("mg", w[0], w[1], w[2], key);
  },
  // moving part: cells [[x, y, z, key]]; cells it leaves get back what was there
  group: function (name, cells) {
    var old = this.groups[name] || {}, nw = {}, i, id;
    for (i = 0; i < cells.length; i++) {
      var c = cells[i];
      id = this.id(Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2]));
      var prev = old[id] ? old[id][4] : (this.grid[id] || "AIR");
      nw[id] = [Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2]), c[3], prev];
    }
    for (id in old) if (!nw[id]) this.set(old[id][0], old[id][1], old[id][2], old[id][4]);
    for (id in nw) this.set(nw[id][0], nw[id][1], nw[id][2], nw[id][3]);
    this.groups[name] = nw;
  },
  // Delete the stage: every touched cell -> Air (build queue), then check with
  // getBlock and repeat for anything left (unloaded chunk, player block...).
  clear: function (onDone) {
    var self = this, tries = 0;
    this.grid = {}; this.groups = {}; this.ready = false;
    var L = BP.World.layers.mg || {};
    for (var id in L) delete BP.World.base[id];
    BP.World.layers.mg = {};
    var pass = function () {
      var work = [], left = 0;
      for (var k in self.touched) {
        var c = self.touched[k];
        if (tries > 0 && BP.has("getBlock")) {
          var b = BP.call("getBlock", c[0], c[1], c[2]);
          if (b === "Air" || b === undefined || b === null) { delete self.touched[k]; continue; }
        }
        work.push([c[0], c[1], c[2], "AIR"]);
        left++;
      }
      tries++;
      if (!left || tries > 4) {
        if (tries > 1) self.touched = {};
        self.clearing--;
        if (onDone) onDone();
        return;
      }
      BP.World.enqueue(work, pass);
    };
    this.clearing++;
    pass();
  },
  // a player-made change inside the arena (allowed by a game)
  track: function (wx, wy, wz, name) {
    var x = wx - this.A[0], y = wy - this.A[1], z = wz - this.A[2], id = this.id(x, y, z);
    this.touch(wx, wy, wz);
    if (name === "Air") { delete this.grid[id]; BP.World.setBase("mg", wx, wy, wz, "AIR"); }
    else { this.grid[id] = name; var L = BP.World.layers.mg || (BP.World.layers.mg = {}); L[wx + "," + wy + "," + wz] = [wx, wy, wz, name]; BP.World.base[wx + "," + wy + "," + wz] = name; }
  },
  // runtime box fill (during the game)
  fill: function (x0, y0, z0, x1, y1, z1, key) {
    for (var x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (var y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (var z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, key);
  },
  // first cell that stops a body along a ray (water, carpets, air pass)
  raySolid: function (o, d, len) {
    for (var t = 0.2; t <= len; t += 0.2) {
      var x = Math.floor(o[0] + d[0] * t), y = Math.floor(o[1] + d[1] * t), z = Math.floor(o[2] + d[2] * t);
      if (this.solid(x, y, z)) return [x, y, z];
    }
    return null;
  },
  // first solid cell along a ray (local origin / direction), up to len blocks
  ray: function (o, d, len) {
    for (var t = 0.2; t <= len; t += 0.15) {
      var x = Math.floor(o[0] + d[0] * t), y = Math.floor(o[1] + d[1] * t), z = Math.floor(o[2] + d[2] * t);
      if (this.get(x, y, z)) return [x, y, z];
    }
    return null;
  }
};

// ------------------------------------------------------------------
// Minigame manager
// ------------------------------------------------------------------
BP.MG = {
  cur: null,
  games: {},
  pools: { ffa: [], "2v2": [], "1v3": [] },
  played: {},
  PAY: [10, 6, 3, 0],
  WOOL: ["W_RED", "W_BLUE", "W_LIME", "W_YELLOW"],
  WOOL_ITEM: ["Red Wool", "Blue Wool", "Lime Wool", "Yellow Wool"],
  TWOOL: ["W_BLUE", "W_RED"],
  TWOOL_ITEM: ["Blue Wool", "Red Wool"],

  register: function (g, inPool) {
    g.mode = g.mode || "ffa";
    this.games[g.key] = g;
    if (inPool !== false && this.pools[g.mode]) this.pools[g.mode].push(g.key);
  },
  nameFn: function (key) { return function (lang) { return BP.tl(lang, "mg_" + key); }; },
  sound: function (name, vol, rate) {
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) BP.call("playSound", ps[i], name, vol || 0.6, rate || 1);
  },
  // blue-ish / red-ish spaces; anything else is decided at random
  colorOf: function (kind) {
    if (kind === "blue" || kind === "lucky" || kind === "item" || kind === "start" || kind === "star" || kind === "shop") return "blue";
    if (kind === "red" || kind === "bad" || kind === "demon") return "red";
    return null;
  },
  decide: function () {
    var S = BP.G.slots, col = S.map(function (s) { return s.mgColor || (Math.random() < 0.5 ? "blue" : "red"); });
    var blues = col.filter(function (c) { return c === "blue"; }).length, mode = "ffa", team = [0, 0, 0, 0];
    if (blues === 2) { mode = "2v2"; team = col.map(function (c) { return c === "blue" ? 0 : 1; }); }
    else if (blues === 1 || blues === 3) {
      mode = "1v3";
      var solo = blues === 1 ? "blue" : "red";
      team = col.map(function (c) { return c === solo ? 0 : 1; }); // team 0 = the solo player
    }
    return { mode: mode, colors: col, team: team };
  },
  // up to 7 games of the mode that were not played yet in this match
  pickList: function (mode) {
    var self = this, pool = this.pools[mode] || [];
    var left = pool.filter(function (k) { return !self.played[k]; });
    if (!left.length) { pool.forEach(function (k) { delete self.played[k]; }); left = pool.slice(); }
    return BP.shuffle(left).slice(0, 7);
  },

  // opt.pot (VS space): winner(s) take the pot; always a free-for-all
  run: function (done, opt) {
    var G = BP.G, self = this;
    G.phase = "minigame";
    G.moveLeft = 0;
    G.sub = null;
    BP.Game.mark();
    var info = opt && opt.pot ? { mode: "ffa", colors: null, team: [0, 0, 0, 0] } : this.decide();
    G.slots.forEach(function (s) { s.mgColor = null; });
    var want = info.mode;
    if (!this.pools[want] || !this.pools[want].length) { info.mode = "ffa"; info.team = [0, 0, 0, 0]; }
    var list = this.pickList(info.mode);
    if (!list.length) list = ["bonus"];
    var key = BP.pick(list);
    this.played[key] = true;
    var cur = this.cur = { key: key, g: this.games[key], list: list, idx: 0, mode: info.mode, team: info.team,
      done: done, pot: opt && opt.pot, over: false, phase: "roulette", st: null, t0: BP.now };
    if (info.colors) {
      var who = function (c) { return function (l) { var n = []; info.colors.forEach(function (x, i) { if (x === c) n.push("P" + (i + 1)); }); return n.length ? n.join(", ") : BP.tl(l, "mg_nobody"); }; };
      BP.UI.sayAll("mg_color_line", [who("blue"), who("red")], "#aaddff");
    }
    var modeFn = function (m) { return function (l) { return BP.tl(l, "mg_mode_" + m); }; };
    if (want !== info.mode) BP.UI.sayAll("mg_fallback", [modeFn(want)], "#ffb060");
    BP.UI.bigAll(opt && opt.pot ? "vs_title" : "mg_mode_banner", [modeFn(info.mode)]);
    if (info.mode !== "ffa") {
      var mem = function (t) { return function (l) { var n = []; G.slots.forEach(function (s, i) { if (info.team[i] === t) n.push(BP.Game.label(s)(l)); }); return n.join(", "); }; };
      BP.UI.sayAll("mg_teams_" + info.mode, [mem(0), mem(1)], "#ffe066");
    }
    BP.UI.sayAll("mg_picks", [function (l) { return list.map(function (k) { return BP.tl(l, "mg_" + k); }).join(" / "); }], "#dddddd");
    // build the stage while the roulette spins (far away from the board)
    BP.Arena.begin();
    cur.st = this.newState(cur);
    if (cur.g.build) { try { cur.g.build(cur.st, BP.Arena); } catch (e) { BP.err("mg.build", e); } }
    BP.Arena.commit();
    // roulette: about 2.5 s, slowing down, lands on the chosen game
    var delays = [70, 70, 70, 80, 80, 90, 100, 110, 130, 150, 180, 220, 270, 330, 420];
    var n = delays.length, ki = list.indexOf(key);
    cur.idx = ((ki - n) % list.length + list.length) % list.length;
    var k = 0;
    var frame = function () {
      if (self.cur !== cur) return;
      cur.idx = (cur.idx + 1) % list.length;
      self.sound("uiClick", 0.5, 1 + k * 0.05);
      k++;
      if (k < n) { BP.Sched.after(delays[k], frame); return; }
      self.sound("levelup", 0.7, 1);
      BP.UI.bigAll(cur.pot ? "vs_banner" : "mg_banner", [self.nameFn(key)]);
      BP.UI.sayAll("mg_decided", [self.nameFn(key)], "#ffe066");
      BP.UI.sayAll("mg_rules_" + key, [], "#aaddff");
      cur.phase = "rules";
      BP.Game.mark();
      BP.Sched.after(2000, function () { if (self.cur === cur) self.warp(cur); });
    };
    BP.Sched.after(delays[0], frame);
  },

  newState: function (cur) {
    var st = { key: cur.key, mode: cur.mode, team: cur.team.slice(), a: [], outOrder: [], goals: 0, t0: 0, endT: 0, vars: {} };
    BP.G.slots.forEach(function (s, i) {
      st.a.push({ i: i, slot: s, cpu: s.cpu, pid: s.pid, x: 0, y: 0, z: 0, mx: 0, mz: 0, vy: 0, kx: 0, kz: 0,
        ground: true, jump: false, alive: true, score: 0, done: false, free: false, hitT: -1e9, bodyT: 0, sp: [0, 0, 0], ai: {} });
    });
    return st;
  },

  // ---- warp everybody to the stage ----
  warp: function (cur) {
    var self = this, st = cur.st, g = cur.g;
    cur.phase = "warp";
    BP.Game.mark();
    BP.UI.sayAll("mg_warp", [], "#aaddff");
    BP.Menu.clear();
    st.a.forEach(function (a) {
      a.sp = g.spawn ? g.spawn(st, a) : [a.i * 3 - 4.5, 0, 0];
      self.place(a, a.sp);
      if (a.cpu) self.body(a);
      else self.equip(a);
    });
    // spectators (players without a slot) watch from the spectator box
    BP.online().forEach(function (pid) {
      if (BP.Game.slotOfPid(pid)) return;
      BP.Cam.release(pid);
      var w = BP.Arena.w(BP.Arena.SPEC[0] + 0.5, BP.Arena.SPEC[1] + 0.05, BP.Arena.SPEC[2] + 0.5);
      BP.call("setPosition", pid, w[0], w[1], w[2]);
    });
    cur.warpT = BP.now;
  },
  equip: function (a) {
    var g = this.cur.g, pid = a.pid;
    BP.Cam.release(pid);
    BP.call("clearInventory", pid);
    (g.items || []).forEach(function (it) {
      var name = it[0] === "WOOL" ? BP.MG.WOOL_ITEM[a.i] : (it[0] === "TWOOL" ? BP.MG.TWOOL_ITEM[BP.MG.cur.st.team[a.i]] : it[0]);
      if (it[2] !== undefined && BP.MG.cur.st.team[a.i] !== it[2]) return; // item for one team only
      BP.call("giveItem", pid, name, it[1] || 1);
    });
    var o = g.opts || {};
    for (var k in o) BP.call("setClientOption", pid, k, typeof o[k] === "function" ? o[k](this.cur.st, a) : o[k]);
  },
  unequip: function (pid) {
    BP.call("clearInventory", pid);
    BP.call("setClientOption", pid, "speedMultiplier", 1);
    BP.call("setClientOption", pid, "jumpAmount", 8);
  },
  body: function (a) {
    var s = a.slot, w = BP.Arena.w(a.x, a.y, a.z);
    BP.Mesh.piece("mg:cpu:" + a.i, BP.charDef(s.char), w, null, "mg", { text: "P" + (a.i + 1) + " CPU", color: BP.SLOT_COLORS[a.i] });
  },
  // teleport an actor (local coordinates)
  place: function (a, p) {
    a.x = p[0]; a.y = p[1]; a.z = p[2]; a.vy = 0; a.kx = 0; a.kz = 0; a.mx = 0; a.mz = 0;
    if (a.cpu) { BP.Mesh.movePiece("mg:cpu:" + a.i, BP.Arena.w(a.x, a.y, a.z)); return; }
    var w = BP.Arena.w(p[0], p[1] + 0.05, p[2]);
    BP.call("setPosition", a.pid, w[0], w[1], w[2]);
  },

  // ---- per tick ----
  tick: function () {
    var c = this.cur;
    if (!c || c.over) return;
    BP.Game.mark();
    try {
      if (c.phase === "warp") this.tickWarp(c);
      else if (c.phase === "count") this.tickCount(c);
      else if (c.phase === "go") this.tickGo(c);
    } catch (e) { BP.err("mg.tick " + c.key, e); if (c.phase === "go") this.finish(null); }
  },
  readHumans: function (st) {
    for (var i = 0; i < st.a.length; i++) {
      var a = st.a[i];
      if (!a.cpu && a.slot.cpu) { a.cpu = true; a.pid = null; this.body(a); } // the player left
      if (a.cpu) continue;
      var p = BP.call("getPosition", a.pid);
      if (p && p.length >= 3) { a.x = p[0] - BP.Arena.A[0]; a.y = p[1] - BP.Arena.A[1]; a.z = p[2] - BP.Arena.A[2]; }
    }
  },
  tickWarp: function (c) {
    var st = c.st, self = this;
    this.readHumans(st);
    // keep players on their spawn until the stage stands
    if (BP.now - (c.pinT || 0) > 300) {
      c.pinT = BP.now;
      st.a.forEach(function (a) { if (!a.cpu && a.y < a.sp[1] - 1.5) self.place(a, a.sp); });
    }
    if ((BP.Arena.ready && BP.now - c.warpT > 600) || BP.now - c.warpT > 12000) {
      c.phase = "count";
      c.countT = BP.now;
      st.a.forEach(function (a) { self.place(a, a.sp); });
      [3, 2, 1].forEach(function (n, k) {
        BP.Sched.after(k * 800, function () {
          if (self.cur !== c) return;
          BP.UI.bigAll("count_n", [n]);
          self.sound("game_start_countdown_0" + (k + 1), 0.6, 1);
        });
      });
    }
  },
  tickCount: function (c) {
    var st = c.st, self = this;
    this.readHumans(st);
    if (BP.now - (c.pinT || 0) > 250) {
      c.pinT = BP.now;
      st.a.forEach(function (a) {
        var dx = a.x - a.sp[0], dz = a.z - a.sp[2];
        if (!a.cpu && (dx * dx + dz * dz > 2.5 || a.y < a.sp[1] - 1.5)) self.place(a, a.sp);
      });
    }
    if (BP.now - c.countT < 2400) return;
    c.phase = "go";
    st.t0 = BP.now;
    st.endT = BP.now + (c.g.time || 35) * 1000;
    st.lastT = BP.now;
    BP.UI.bigAll("count_go", []);
    this.sound("game_start_countdown_final", 0.7, 1);
    if (c.g.start) c.g.start(st);
  },
  tickGo: function (c) {
    var st = c.st, g = c.g, i, a;
    var dt = BP.clamp((BP.now - st.lastT) / 1000, 0.01, 0.2);
    st.lastT = BP.now;
    this.readHumans(st);
    for (i = 0; i < st.a.length; i++) {
      a = st.a[i];
      if (!a.cpu || !a.alive) continue;
      a.mx = 0; a.mz = 0; a.jump = false;
      if (g.cpu && !(BP.now < (a.ai.kbT || 0))) g.cpu(st, a, dt); // staggered right after a hit
      if (!a.free) this.physics(a, dt, g);
    }
    if (c.over) return;
    var fy = g.fallY === undefined ? -4 : g.fallY;
    for (i = 0; i < st.a.length; i++) {
      a = st.a[i];
      if (!a.alive || a.done) continue;
      if (a.y < fy) {
        if (g.fall === "out") this.out(a);
        else this.respawn(st, a);
      }
    }
    if (g.projectile) this.tickProjectiles(st);
    if (g.tick) g.tick(st, dt);
    if (c.over) return;
    this.bodies(st);
    var alive = st.a.filter(function (x) { return x.alive && !x.done; }).length;
    if (g.fall === "out" || g.elim) {
      var need = st.mode === "ffa" ? 1 : 0;
      if (alive <= need) { this.finish(null); return; }
      if (st.mode !== "ffa" && this.teamLeft(st) <= 1) { this.finish(null); return; }
    }
    if (g.race && alive === 0) { this.finish(null); return; }
    if (BP.now >= st.endT) this.finish(null);
  },
  teamLeft: function (st) {
    var t = {};
    st.a.forEach(function (a) { if (a.alive && !a.done) t[st.team[a.i]] = 1; });
    return Object.keys(t).length;
  },
  respawn: function (st, a) {
    var g = this.cur.g, p = g.respawn ? g.respawn(st, a) : a.sp;
    this.place(a, p);
  },
  bodies: function (st) {
    for (var i = 0; i < st.a.length; i++) {
      var a = st.a[i];
      if (!a.cpu || BP.now - a.bodyT < 100) continue;
      a.bodyT = BP.now;
      BP.Mesh.movePiece("mg:cpu:" + a.i, BP.Arena.w(a.x, a.y, a.z));
    }
  },

  // ---- simple body physics for CPUs (and minigame mobs) ----
  physics: function (a, dt, g) {
    var R = BP.Arena, fr = a.ice ? 2.0 : 6;
    a.kx *= Math.exp(-fr * dt); a.kz *= Math.exp(-fr * dt);
    var vx = a.mx + a.kx, vz = a.mz + a.kz;
    var fy = Math.floor(a.y + 0.01);
    var blocked = function (x, z) { return R.solid(x, fy, z) || R.solid(x, fy + 1, z); };
    var climb = function (x, z) { return (a.ground || a.y - fy > 0.25) && R.solid(x, fy, z) && !R.solid(x, fy + 1, z) && !R.solid(x, fy + 2, z); };
    var nx = a.x + vx * dt;
    if (blocked(nx, a.z)) { if (climb(nx, a.z)) { a.y = fy + 1; a.x = nx; } else a.kx = 0; } else a.x = nx;
    var nz = a.z + vz * dt;
    if (blocked(a.x, nz)) { if (climb(a.x, nz)) { a.y = fy + 1; a.z = nz; } else a.kz = 0; } else a.z = nz;
    if (a.jump && a.ground) { a.vy = a.jumpV || 8.2; a.ground = false; }
    a.vy = Math.max(a.vy - 25 * dt, -40);
    var ny = a.y + a.vy * dt;
    if (a.vy <= 0) {
      var landed = false;
      for (var cy = Math.ceil(a.y) - 1; cy >= Math.floor(ny); cy--) if (R.solid(a.x, cy, a.z)) { a.y = cy + 1; landed = true; break; }
      if (landed) { a.vy = 0; a.ground = true; } else { a.y = ny; a.ground = false; }
    } else {
      if (R.solid(a.x, Math.floor(ny + 1.8), a.z)) a.vy = 0;
      else a.y = ny;
      a.ground = false;
    }
    if (a.ground) a.ice = /ICE/.test(R.get(a.x, a.y - 1, a.z) || "");
  },

  // ---- helpers for games ----
  // ---- teams ----
  teamName: function (st, t, lang) {
    if (st.mode === "1v3") return BP.tl(lang, t === 0 ? "mg_team_solo" : "mg_team_trio");
    return BP.tl(lang, t === 0 ? "mg_team_blue" : "mg_team_red");
  },
  // nearest opponent (anyone in FFA, the other team otherwise)
  foe: function (st, a) { return this.nearest(st, a, function (b) { return st.mode === "ffa" || st.team[b.i] !== st.team[a.i]; }); },
  specPos: function (a) { var S = BP.Arena.SPEC; return [S[0] + 0.5 + (a.i - 1.5), S[1] + 0.05, S[2] + 0.5]; },
  enemies: function (st, a) { return st.a.filter(function (b) { return b.alive && !b.done && st.team[b.i] !== st.team[a.i]; }); },
  mates: function (st, a) { return st.a.filter(function (b) { return b !== a && st.team[b.i] === st.team[a.i]; }); },
  members: function (st, t) { return st.a.filter(function (b) { return st.team[b.i] === t; }); },
  // place inside the team: 0, 1 (2v2) or 0..2 (trio)
  teamIdx: function (st, a) { return this.members(st, st.team[a.i]).indexOf(a); },
  solo: function (st) { return this.members(st, 0)[0]; },
  // scores that make team t win (-1 = draw)
  winTeam: function (st, t) {
    if (t >= 0) BP.UI.bigAll("mg_team_win", [function (l) { return BP.MG.teamName(st, t, l); }]);
    return st.a.map(function (a) { return t < 0 ? 0 : (st.team[a.i] === t ? 1 : 0); });
  },
  // team with more players still in (draw on a tie)
  teamSurvive: function (st) {
    var n = [0, 0];
    st.a.forEach(function (a) { if (a.alive) n[st.team[a.i]]++; });
    return this.winTeam(st, n[0] > n[1] ? 0 : (n[1] > n[0] ? 1 : -1));
  },
  // team totals of a.score -> winner
  teamTotals: function (st) {
    var n = [0, 0];
    st.a.forEach(function (a) { n[st.team[a.i]] += a.score; });
    return n;
  },
  teamByTotal: function (st) { var n = this.teamTotals(st); return this.winTeam(st, n[0] > n[1] ? 0 : (n[1] > n[0] ? 1 : -1)); },
  teamLine: function (st, lang) {
    var n = this.teamTotals(st);
    return this.teamName(st, 0, lang) + " " + n[0] + "  -  " + n[1] + " " + this.teamName(st, 1, lang);
  },
  // ---- minigame mobs (simulated chasers with a mob / statue body) ----
  MOB: { key: "mgmob", mobs: ["Draugr Zombie", "Draugr Skeleton", "Wolf"], block: "GREEN", color: "#60c060" },
  mobAdd: function (st, x, z, y) {
    var V = st.vars, m = { k: (V.mobN = (V.mobN || 0) + 1), x: x, y: y || 0, z: z, t: 0, alive: true };
    (V.mobs || (V.mobs = [])).push(m);
    BP.Mesh.piece("mg:mob:" + m.k, this.MOB, BP.Arena.w(m.x, m.y, m.z), null, "mg", { text: "!", color: "#ff5050" });
    return m;
  },
  mobRemove: function (st, m) {
    m.alive = false;
    BP.Mesh.remove("mg:mob:" + m.k);
    st.vars.mobs = st.vars.mobs.filter(function (q) { return q !== m; });
  },
  mobStep: function (m, tx, tz, sp, dt, lim) {
    var dx = tx - m.x, dz = tz - m.z, d = Math.sqrt(dx * dx + dz * dz) || 1, s = Math.min(d, sp * dt);
    m.x = BP.clamp(m.x + dx / d * s, -lim, lim); m.z = BP.clamp(m.z + dz / d * s, -lim, lim);
    if (BP.now - m.t > 100) { m.t = BP.now; BP.Mesh.movePiece("mg:mob:" + m.k, BP.Arena.w(m.x, m.y, m.z)); }
    return d;
  },
  // ray (local) passes close to a point?
  rayNear: function (ray, p, len, r) {
    var o = ray.o, d = ray.d, px = p[0] - o[0], py = p[1] - o[1], pz = p[2] - o[2];
    var t = px * d[0] + py * d[1] + pz * d[2];
    if (t < 0 || t > len) return -1;
    var qx = px - d[0] * t, qy = py - d[1] * t, qz = pz - d[2] * t;
    return qx * qx + qy * qy + qz * qz < r * r ? t : -1;
  },
  // nothing solid between two local points
  los: function (p, q) {
    var dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var hit = BP.Arena.raySolid(p, [dx / L, dy / L, dz / L], L - 0.6);
    return !hit;
  },
  // warning ring + falling rock, then boom(x, z) (meteor style)
  strike: function (st, x, z, ms, r, boom) {
    var V = st.vars, id = (V.stN = (V.stN || 0) + 1), cells = [], R = BP.Arena, cx = Math.floor(x), cz = Math.floor(z), Rr = Math.ceil(r);
    for (var dx = -Rr; dx <= Rr; dx++) for (var dz = -Rr; dz <= Rr; dz++) if (dx * dx + dz * dz <= r * r + 0.5 && R.solid(cx + dx, -1, cz + dz)) cells.push([cx + dx, 0, cz + dz, "CP_RED"]);
    R.group("warn" + id, cells);
    (V.strikes || (V.strikes = [])).push({ id: id, x: cx + 0.5, z: cz + 0.5, t: BP.now + ms, ms: ms, boom: boom });
  },
  tickStrikes: function (st) {
    var V = st.vars, R = BP.Arena;
    if (!V.strikes) return;
    V.strikes = V.strikes.filter(function (m) {
      var left = m.t - BP.now, cx = Math.floor(m.x), cz = Math.floor(m.z);
      if (left > 0) {
        var h = Math.max(1, Math.floor(left / m.ms * 14));
        R.group("rock" + m.id, left < m.ms * 0.55 ? [[cx, h, cz, "MAGMA"], [cx - 1, h, cz, "MAGMA"], [cx, h, cz - 1, "MAGMA"], [cx - 1, h, cz - 1, "MAGMA"]] : []);
        return true;
      }
      R.group("rock" + m.id, []); R.group("warn" + m.id, []);
      BP.MG.sound("hit3", 0.6, 0.7);
      m.boom(m.x, m.z);
      return false;
    });
  },
  others: function (st, a) { return st.a.filter(function (b) { return b !== a && b.alive && !b.done; }); },
  dist: function (a, b) { var dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); },
  nearest: function (st, a, filter) {
    var best = null, bd = 1e9;
    st.a.forEach(function (b) {
      if (b === a || !b.alive || b.done || (filter && !filter(b))) return;
      var d = BP.MG.dist(a, b);
      if (d < bd) { bd = d; best = b; }
    });
    return best;
  },
  steer: function (a, tx, tz, speed) {
    var dx = tx - a.x, dz = tz - a.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.25) { a.mx = 0; a.mz = 0; return d; }
    var s = Math.min(speed, d * 6);
    a.mx = dx / d * s; a.mz = dz / d * s;
    return d;
  },
  // is there floor under (x, z) at height y?
  floorAt: function (x, z, y) { return BP.Arena.solid(x, (y === undefined ? 0 : y) - 1, z); },
  // random wander target inside a box that has floor under it
  wander: function (a, x0, z0, x1, z1, speed, y) {
    var ai = a.ai;
    if (!ai.wt || BP.now > ai.wtT || this.steer(a, ai.wt[0], ai.wt[1], speed) < 0.4) {
      for (var k = 0; k < 12; k++) {
        var x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0);
        if (this.floorAt(x, z, y)) { ai.wt = [x, z]; break; }
      }
      ai.wtT = BP.now + 2500;
    }
    if (ai.wt) this.steer(a, ai.wt[0], ai.wt[1], speed);
  },
  // knock an actor away from (fx, fz)
  push: function (b, fx, fz, power, up) {
    var dx = b.x - fx, dz = b.z - fz, d = Math.sqrt(dx * dx + dz * dz) || 1;
    dx /= d; dz /= d;
    if (b.cpu) { b.ai.kbT = BP.now + 300; b.kx = dx * power * 0.9; b.kz = dz * power * 0.9; if (b.ground) { b.vy = up || 4; b.ground = false; } return; }
    var ok = BP.has("applyImpulse") && BP.call("applyImpulse", b.pid, dx * power, up || 4, dz * power) !== undefined;
    if (!ok && BP.has("setVelocity")) ok = BP.call("setVelocity", b.pid, dx * power, up || 4, dz * power) !== undefined;
    if (!ok && !BP.has("applyImpulse") && !BP.has("setVelocity")) {
      var w = BP.Arena.w(b.x + dx * 1.5, b.y + 0.2, b.z + dz * 1.5);
      BP.call("setPosition", b.pid, w[0], w[1], w[2]);
    }
  },
  out: function (a) {
    var st = this.cur.st;
    if (!a.alive) return;
    a.alive = false;
    st.outOrder.push(a.i);
    BP.UI.sayAll("mg_out", [BP.Game.label(a.slot)], BP.SLOT_COLORS[a.i]);
    this.sound("hit2", 0.6, 1);
    if (this.cur.g.onOut) this.cur.g.onOut(st, a);
    var S = BP.Arena.SPEC;
    this.place(a, [S[0] + 0.5 + (a.i - 1.5), S[1] + 0.05, S[2] + 0.5]);
  },
  // race finish
  goal: function (a) {
    var st = this.cur.st;
    if (a.done) return;
    a.done = true;
    st.goals++;
    a.score = 1000 - st.goals * 10;
    BP.UI.sayAll("mg_goal", [BP.Game.label(a.slot), st.goals], BP.SLOT_COLORS[a.i]);
    this.sound("levelup", 0.5, 1.2);
    var S = BP.Arena.SPEC;
    this.place(a, [S[0] + 0.5 + (a.i - 1.5), S[1] + 0.05, S[2] + 0.5]);
  },
  // survival scores: survivors best, then the latest eliminated
  elimScores: function (st) {
    return st.a.map(function (a) { var k = st.outOrder.indexOf(a.i); return k < 0 ? 100 : k + 1; });
  },
  timeLeft: function (st) { return Math.max(0, Math.ceil((st.endT - BP.now) / 1000)); },
  scoreLine: function (st, fn) {
    return st.a.map(function (a) { return "P" + (a.i + 1) + ":" + (fn ? fn(a) : a.score); }).join("  ");
  },

  // ---- input from callbacks ----
  input: function (slot, alt, x, y, z, eid) {
    var c = this.cur;
    if (!c || c.over || c.phase !== "go") return;
    var st = c.st, a = st.a[slot.idx], g = c.g;
    if (!a || !a.alive || a.done || a.cpu) return;
    var hit = this.aim(st, a, x, y, z, eid, g.reach || 5);
    try { if (g.click) g.click(st, a, alt, hit); } catch (e) { BP.err("mg.click", e); }
    if (!alt && hit.actor) this.melee(a, hit.actor);
  },
  aim: function (st, a, x, y, z, eid, reach) {
    var R = BP.Arena, hit = { cell: null, actor: null, ray: null, eid: eid };
    var f = BP.call("getPlayerFacingInfo", a.pid);
    if (f && f.camPos && f.dir) hit.ray = { o: [f.camPos[0] - R.A[0], f.camPos[1] - R.A[1], f.camPos[2] - R.A[2]], d: f.dir };
    if (typeof x === "number" && typeof y === "number" && typeof z === "number" && isFinite(x)) {
      var lx = Math.floor(x) - R.A[0], ly = Math.floor(y) - R.A[1], lz = Math.floor(z) - R.A[2];
      if (R.get(lx, ly, lz)) hit.cell = [lx, ly, lz];
    }
    if (!hit.cell && hit.ray) hit.cell = R.ray(hit.ray.o, hit.ray.d, reach);
    if (hit.cell) {
      var dx = hit.cell[0] + 0.5 - a.x, dy = hit.cell[1] + 0.5 - (a.y + 1.5), dz = hit.cell[2] + 0.5 - a.z;
      if (dx * dx + dy * dy + dz * dz > (reach + 1.5) * (reach + 1.5)) hit.cell = null;
    }
    // who was hit: entity id, else along the view ray, else the nearest within 2.5
    var others = this.others(st, a);
    if (eid !== undefined && eid !== null) others.forEach(function (b) {
      if (b.cpu) { var p = BP.Mesh.pieces["mg:cpu:" + b.i]; if (p && (p.ent === eid || p.mob === eid)) hit.actor = b; }
      else if (b.pid === eid) hit.actor = b;
    });
    if (!hit.actor && hit.ray) {
      var best = 3.6;
      others.forEach(function (b) {
        var o = hit.ray.o, d = hit.ray.d, px = b.x - o[0], py = b.y + 0.9 - o[1], pz = b.z - o[2];
        var t = px * d[0] + py * d[1] + pz * d[2];
        if (t < 0 || t > best) return;
        var qx = px - d[0] * t, qy = py - d[1] * t, qz = pz - d[2] * t;
        if (qx * qx + qy * qy * 0.4 + qz * qz < 0.8) { best = t; hit.actor = b; }
      });
    }
    if (!hit.actor && !hit.ray) {
      var nb = this.nearest(st, a);
      if (nb && this.dist(a, nb) < 2.5) hit.actor = nb;
    }
    return hit;
  },
  // a melee hit (click on a body, or a player damaging another player)
  melee: function (a, b) {
    var c = this.cur;
    if (!c || c.phase !== "go" || !a || !b || a === b || !a.alive || !b.alive || a.done || b.done) return;
    if (BP.now - a.hitT < 320) return;
    if (this.dist(a, b) > (c.g.reach || 3.6)) return;
    if (c.st.mode !== "ffa" && c.st.team[a.i] === c.st.team[b.i] && !c.g.teamHit) return;
    a.hitT = BP.now;
    if (c.g.hit) c.g.hit(c.st, a, b);
    else if (c.g.push) this.push(b, a.x, a.z, c.g.push, 4);
  },
  playerHit: function (attPid, vicPid) {
    var c = this.cur;
    if (!c || c.phase !== "go") return;
    var sa = BP.Game.slotOfPid(attPid), sb = BP.Game.slotOfPid(vicPid);
    if (sa && sb) this.melee(c.st.a[sa.idx], c.st.a[sb.idx]);
  },
  entityHit: function (pid, eid) {
    var c = this.cur;
    if (!c || c.phase !== "go") return;
    var sa = BP.Game.slotOfPid(pid);
    if (!sa) return;
    var a = c.st.a[sa.idx];
    c.st.a.forEach(function (b) {
      if (!b.cpu) return;
      var p = BP.Mesh.pieces["mg:cpu:" + b.i];
      if (p && (p.ent === eid || p.mob === eid)) BP.MG.melee(a, b);
    });
    if (c.g.entityHit) c.g.entityHit(c.st, a, eid);
  },
  // block placed / broken by a player inside the arena; true = allowed
  changeBlock: function (pid, x, y, z, from, to) {
    var c = this.cur;
    if (!c || c.phase !== "go" || !c.g.change) return false;
    var s = BP.Game.slotOfPid(pid);
    if (!s) return false;
    var R = BP.Arena, l = [x - R.A[0], y - R.A[1], z - R.A[2]];
    var r = false;
    try { r = c.g.change(c.st, c.st.a[s.idx], l, from, to); } catch (e) { BP.err("mg.change", e); }
    if (r === true) R.track(x, y, z, to);
    return r === true;
  },
  thrown: function (pid, eid) {
    var c = this.cur;
    if (!c || c.phase !== "go" || !c.g.projectile) return;
    var s = BP.Game.slotOfPid(pid);
    if (!s) return;
    var st = c.st;
    (st.proj || (st.proj = [])).push({ eid: eid, a: st.a[s.idx], t: BP.now });
  },
  // projectiles (snowballs) are followed every tick: g.projectile(st, a, localPos) -> true = consumed
  tickProjectiles: function (st) {
    if (!st.proj || !st.proj.length) return;
    var g = this.cur.g, R = BP.Arena, keep = [];
    for (var i = 0; i < st.proj.length; i++) {
      var p = st.proj[i], pos = BP.call("getPosition", p.eid);
      if (!pos || BP.now - p.t > 4000) continue;
      if (!g.projectile(st, p.a, [pos[0] - R.A[0], pos[1] - R.A[1], pos[2] - R.A[2]])) keep.push(p);
    }
    st.proj = keep;
  },

  // ---- end ----
  finish: function (scores) {
    var c = this.cur, self = this;
    if (!c || c.over) return;
    c.over = true;
    c.phase = "end";
    var st = c.st, g = c.g;
    if (!scores) {
      try { scores = g.result ? g.result(st) : (g.fall === "out" || g.elim ? this.elimScores(st) : st.a.map(function (a) { return a.score; })); }
      catch (e) { BP.err("mg.result", e); scores = [0, 0, 0, 0]; }
    }
    c.scores = scores;
    var gains = g.flat ? scores.slice() : this.gainsFor(st, scores);
    var S = BP.G.slots, i, best = Math.max.apply(null, gains);
    if (c.pot) {
      var winners = S.filter(function (s, k) { return best > 0 && gains[k] === best; });
      if (!winners.length) winners = S.slice();
      var share = Math.floor(c.pot / winners.length);
      gains = S.map(function (s) { return winners.indexOf(s) >= 0 ? share : 0; });
      BP.UI.sayAll("vs_result", [function (l) { return winners.map(function (w) { return BP.Game.label(w)(l); }).join(" / "); }, share], "#ffa040");
    }
    var order = S.slice().sort(function (p, q) { return (scores[q.idx] || 0) - (scores[p.idx] || 0); });
    order.forEach(function (s) {
      var rank = 1 + S.filter(function (o) { return (scores[o.idx] || 0) > (scores[s.idx] || 0); }).length;
      BP.UI.sayAll("mg_rank_line", [rank, BP.Game.label(s), "+" + gains[s.idx]], BP.SLOT_COLORS[s.idx]);
    });
    for (i = 0; i < S.length; i++) BP.Game.addCoins(S[i], gains[i] || 0);
    best = Math.max.apply(null, gains);
    if (best > 0 && !g.noWins) {
      var names = [];
      for (i = 0; i < S.length; i++) if (gains[i] === best) { S[i].mgWins++; names.push(S[i]); }
      if (names.length === S.length) BP.UI.bigAll("mg_draw", []);
      else BP.UI.bigAll("mg_winner", [function (l) { return names.map(function (s) { return BP.Game.label(s)(l); }).join(" / "); }]);
    }
    this.sound("levelup", 0.7, 0.9);
    BP.Game.mark();
    BP.Sched.after(3200, function () {
      if (self.cur !== c) return;
      BP.UI.sayAll("mg_back", [], "#aaddff");
      self.teardown();
      self.cur = null;
      BP.G.phase = "play";
      BP.Sched.after(600, function () { c.done(); });
    });
  },
  // coins per slot: FFA ranks 10/6/3/0, teams: winners 10, others 0
  gainsFor: function (st, scores) {
    if (st.mode === "ffa") return this.payout(scores, this.PAY);
    var t = [0, 0], cnt = [0, 0];
    st.a.forEach(function (a) { t[st.team[a.i]] += scores[a.i] || 0; cnt[st.team[a.i]]++; });
    var v = [cnt[0] ? t[0] / cnt[0] : 0, cnt[1] ? t[1] / cnt[1] : 0];
    return st.a.map(function (a) { var me = st.team[a.i]; return v[me] > v[1 - me] ? 10 : (v[me] === v[1 - me] ? 3 : 0); });
  },
  payout: function (scores, table) {
    var gains = [];
    for (var i = 0; i < scores.length; i++) {
      var better = 0;
      for (var j = 0; j < scores.length; j++) if ((scores[j] || 0) > (scores[i] || 0)) better++;
      gains.push(table[better] || 0);
    }
    return gains;
  },
  // players back to the board, every minigame entity / block removed
  teardown: function () {
    var c = this.cur;
    if (c && c.g.cleanup && c.st) { try { c.g.cleanup(c.st); } catch (e) { BP.err("mg.cleanup", e); } }
    var ps = BP.online(), self = this;
    ps.forEach(function (pid) { self.unequip(pid); BP.Cam.place(pid); });
    BP.Mesh.removeByTag("mg");
    Object.keys(BP.Mesh.blocks).forEach(function (k) { if (k.indexOf("mg:") === 0) BP.Mesh.clear(k); });
    if (BP.Arena.A) BP.Arena.clear();
  },
  abort: function () {
    if (!this.cur) return;
    try { this.teardown(); } catch (e) { BP.err("mg.abort", e); }
    this.cur = null;
  },

  // ---- HUD ----
  upper: function (lang) {
    var c = this.cur;
    if (!c) return "";
    if (c.phase === "roulette") return BP.tl(lang, "mg_roulette_title");
    return BP.tl(lang, "mg_" + c.key);
  },
  lower: function (lang, slot) {
    var c = this.cur;
    if (!c) return "";
    if (c.phase === "roulette") {
      var out = [];
      c.list.forEach(function (k, i) {
        var on = i === c.idx;
        out.push({ str: (i ? "  " : "") + (on ? "> " : "") + BP.tl(lang, "mg_" + k) + (on ? " <" : ""), style: { color: on ? "#ffe066" : "#999999", fontWeight: on ? "bold" : "normal" } });
      });
      return out;
    }
    if (c.phase === "rules") return BP.tl(lang, "mg_rules_" + c.key);
    if (c.phase === "warp") {
      var pct = Math.floor(BP.World.progress() * 100);
      return BP.Arena.ready ? BP.tl(lang, "mg_ready") : [{ str: BP.tl(lang, "mg_prep", [pct]) + "  " }, { type: "ProgressBar", progress: pct / 100 }];
    }
    if (c.phase === "count") return BP.tl(lang, "mg_rules_" + c.key);
    var st = c.st, a = slot ? st.a[slot.idx] : null, s = "";
    if (a && st.mode !== "ffa") s += BP.tl(lang, "mg_you_team", [this.teamName(st, st.team[a.i], lang)]) + "   ";
    if (c.phase === "go") s += BP.tl(lang, "time_left", [this.timeLeft(st)]) + "   ";
    if (a && !a.alive) s += BP.tl(lang, "mg_spectating") + "   ";
    if (c.g.info) { try { s += c.g.info(st, lang, a); } catch (e) { BP.err("mg.info", e); } }
    return s;
  }
};

// Coin Bonus: used only when a pool is empty.
BP.MG.register({
  key: "bonus", noWins: true, flat: true, time: 1,
  build: function () { },
  start: function () { BP.MG.finish([5, 5, 5, 5]); }
}, false);
