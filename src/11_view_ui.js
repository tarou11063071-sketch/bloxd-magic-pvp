// ==================================================
// 11_view_ui.js
// - BP.Cam:    tilted board camera (api "gameCamera" fixed mode, party-game
//              style: behind and above the action). Viewers' bodies wait in
//              a sealed booth under the board. Falls back to the old glass
//              camera box when gameCamera is not available.
// - BP.MeshUI: 3D menu panels (Box mesh entities + name tags) floating in
//              front of the camera, like a party game's command list.
// - BP.BMenu:  B key -> Bloxd shop UI used as the lobby menu
//              (character, board vote, turns, language, start).
// ==================================================

BP.Cam = {
  pos: null,      // where viewers' bodies stand
  P: null,        // camera position
  T: null,        // look-at point
  fx: 0, fz: 0, H: 30,
  game: null,     // true = gameCamera works, false = fallback box
  over: false,    // map overview active

  // old signature: focus point (x, z), zoom H, tile height fh
  focus: function (fx, fz, H, fh) {
    var O = BP.Board.O;
    var dist = BP.clamp((H || 30) * 0.95, 18, 48);
    this.look([fx, O[1] + (fh || 0) + 1, fz], dist);
  },
  look: function (T, dist, elev, blend) {
    var e = (elev || BP.CFG.CAM_ELEV) * Math.PI / 180;
    this.T = T.slice();
    this.P = [T[0], T[1] + dist * Math.sin(e), T[2] - dist * Math.cos(e)];
    this.fx = T[0]; this.fz = T[2]; this.H = dist;
    this.blend = blend === undefined ? BP.CFG.CAM_BLEND_MS : blend;
    if (this.game !== false) this.booth();
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.place(ps[i]);
    BP.MeshUI.dirty = true;
  },
  // Whole-board overview (map). ms = how long, then back to the turn view.
  overview: function (ms, done) {
    var O = BP.Board.O, c = BP.CFG.AREA_MIN + BP.CFG.AREA / 2;
    var prev = { T: this.T, H: this.H };
    this.over = true;
    this.look([O[0] + c, O[1] + 2, O[2] + c + 4], BP.CFG.AREA * 1.1, 62, 900);
    var self = this;
    BP.Sched.after(ms || BP.CFG.MAP_VIEW_MS, function () {
      self.over = false;
      if (prev.T) self.look(prev.T, prev.H, null, 900);
      if (done) done();
    });
  },
  // sealed booth under the board centre (bodies only matter for chunk loading)
  booth: function () {
    var O = BP.Board.O, c = BP.CFG.AREA_MIN + Math.floor(BP.CFG.AREA / 2);
    var bx = O[0] + c, by = O[1] - 6, bz = O[2] + c, cells = [];
    for (var x = -1; x <= 1; x++) for (var z = -1; z <= 1; z++) for (var y = -1; y <= 2; y++) {
      var wall = x !== 0 || z !== 0 || y === -1 || y === 2;
      if (wall) cells.push([bx + x, by + y, bz + z, "SBRICKS"]);
    }
    BP.Mesh.draw("booth", cells);
    this.pos = [bx + 0.5, by + 0.05, bz + 0.5];
  },
  place: function (pid) {
    if (!this.P) return;
    if (this.game !== false && this.setGame(pid)) {
      if (this.pos) BP.call("setPosition", pid, this.pos[0], this.pos[1], this.pos[2]);
      return;
    }
    this.boxPlace(pid);
  },
  setGame: function (pid) {
    if (!BP.has("setClientOption")) { this.game = false; return false; }
    try {
      api.setClientOption(pid, "gameCamera", {
        mode: "fixed", position: this.P, lookAt: this.T, fov: BP.CFG.CAM_FOV, blendInMs: this.blend
      });
      this.game = true;
      return true;
    } catch (e) {
      this.game = false;
      BP.Mesh.clear("booth");
      return false;
    }
  },
  // fallback: glass box at the camera point, players look at the focus
  boxPlace: function (pid) {
    var P = this.P, bx = Math.floor(P[0]), by = Math.floor(P[1]), bz = Math.floor(P[2]), cells = [];
    for (var x = -2; x <= 2; x++) for (var z = -2; z <= 2; z++) {
      if (Math.abs(x) <= 1 && Math.abs(z) <= 1) cells.push([bx + x, by, bz + z, "GLASS"]);
      else { cells.push([bx + x, by + 1, bz + z, "GLASS"]); cells.push([bx + x, by + 2, bz + z, "GLASS"]); }
    }
    BP.Mesh.draw("cambox", cells);
    this.pos = [bx + 0.5, by + 1.05, bz + 0.5];
    var ex = this.T[0] - this.pos[0], ey = this.T[1] - (by + 2.6), ez = this.T[2] - this.pos[2];
    var len = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1;
    BP.call("setPosition", pid, this.pos[0], this.pos[1], this.pos[2]);
    BP.call("setCameraDirection", pid, [ex / len, ey / len, ez / len]);
  },
  // piece + nearest star in view
  focusTurn: function (slot) {
    var B = BP.Board, P = B.center(slot.tile), S = P, best = 1e9;
    B.starTiles().forEach(function (t) {
      var c = B.center(t), d = Math.abs(c[0] - P[0]) + Math.abs(c[2] - P[2]);
      if (d < best) { best = d; S = c; }
    });
    var dx = S[0] - P[0], dz = S[2] - P[2], d = Math.sqrt(dx * dx + dz * dz);
    var w = d > 30 ? 0.25 : 0.45;
    this.focus(P[0] + dx * w, P[2] + dz * w, BP.CFG.CAM_MIN_H + d * 0.4, B.tiles[slot.tile].h);
  },
  follow: function (slot) {
    if (this.over) return;
    var P = BP.Board.center(slot.tile), dx = P[0] - this.fx, dz = P[2] - this.fz;
    if (Math.sqrt(dx * dx + dz * dz) > 7) this.focus(P[0], P[2], this.H / 0.95, BP.Board.tiles[slot.tile].h);
  },
  focusTile: function (i, H) { var c = BP.Board.center(i); this.focus(c[0], c[2], H || 30, BP.Board.tiles[i].h); },
  // back to the players' own camera
  release: function (pid) {
    if (this.game) BP.call("setClientOption", pid, "gameCamera", { mode: "default", blendInMs: 400 });
  },
  reset: function () {
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.release(ps[i]);
    BP.Mesh.clear("cambox");
    BP.Mesh.clear("booth");
    this.pos = null; this.P = null; this.T = null; this.over = false;
  }
};

// --------------------------------------------------------------------
// 3D menu: one Box mesh panel per option, stacked in front of the camera.
// The chosen panel is white, glows and slides out; the others are grey.
// Text is the entity name tag, set per viewer in their own language.
// --------------------------------------------------------------------
BP.MeshUI = {
  sig: "",
  dirty: false,
  t: 0,
  MAX: 6,

  menuNow: function () {
    var act = BP.Game.activeSlot();
    if (!act || act.cpu || BP.Cam.over || !BP.Cam.P) return null;
    return BP.Menu.m[act.idx] || null;
  },
  tick: function () {
    if (BP.now - this.t < 100) return;
    this.t = BP.now;
    var m = BP.Game.inGame() ? this.menuNow() : null;
    if (!m) { this.hide(); return; }
    var win = this.window(m);
    var sig = m.t0 + ":" + m.cur + ":" + win.join(",") + ":" + BP.Cam.P.join(",");
    if (sig === this.sig && !this.dirty) return;
    this.sig = sig;
    this.dirty = false;
    this.draw(m, win);
  },
  // indices of the visible options (scrolls with the cursor)
  window: function (m) {
    var n = m.opts.length, a = 0;
    if (n > this.MAX) a = BP.clamp(m.cur - Math.floor(this.MAX / 2), 0, n - this.MAX);
    var out = [];
    for (var i = a; i < Math.min(n, a + this.MAX); i++) out.push(i);
    return out;
  },
  basis: function () {
    var P = BP.Cam.P, T = BP.Cam.T;
    var f = [T[0] - P[0], T[1] - P[1], T[2] - P[2]], fl = Math.sqrt(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]) || 1;
    f = [f[0] / fl, f[1] / fl, f[2] / fl];
    var r = [-f[2], 0, f[0]], rl = Math.sqrt(r[0] * r[0] + r[2] * r[2]) || 1;
    r = [r[0] / rl, 0, r[2] / rl];
    var u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { f: f, r: r, u: u };
  },
  at: function (b, d, side, up) {
    var P = BP.Cam.P;
    return [P[0] + b.f[0] * d + b.r[0] * side + b.u[0] * up, P[1] + b.f[1] * d + b.r[1] * side + b.u[1] * up, P[2] + b.f[2] * d + b.r[2] * side + b.u[2] * up];
  },
  draw: function (m, win) {
    var b = this.basis(), D = BP.CFG.UI_DIST, n = win.length, ps = BP.online(), self = this, k;
    var want = {};
    // title plate
    var tid = BP.Mesh.ent("ui:title", "Box", { width: 0.1, height: 0.1, depth: 0.1, diffuseColor: [255, 255, 255] },
      this.at(b, D, 3.0, (n + 1) / 2 * 1.2 + 0.4), null, "ui");
    want["ui:title"] = true;
    if (tid !== null) {
      BP.Mesh.entSetting(tid, "opacity", 0);
      ps.forEach(function (pid) {
        var lang = BP.langOf(pid);
        BP.Mesh.entSetting(tid, "nameTagInfo", {
          content: [{ str: BP.Menu.title(m, lang), style: { color: "#ffe066", fontWeight: "bold", fontSize: "26px" } }],
          backgroundColor: "rgba(20,20,40,0.85)", border: { colour: "#ffd94a", style: "glow" }
        }, pid);
      });
    }
    for (k = 0; k < n; k++) {
      var i = win[k], sel = i === m.cur, key = "ui:p" + k;
      want[key] = true;
      var opts = sel
        ? { width: 5.2, height: 0.95, depth: 0.25, diffuseColor: [255, 255, 255], emissiveColor: [235, 235, 235] }
        : { width: 4.6, height: 0.8, depth: 0.2, diffuseColor: [110, 110, 120], emissiveColor: [55, 55, 60] };
      var id = BP.Mesh.ent(key, "Box", opts, this.at(b, D, sel ? 2.4 : 3.0, ((n - 1) / 2 - k) * 1.2), null, "ui");
      if (id === null) continue;
      BP.Mesh.entSetting(id, "zIndex", 1);
      (function (opt, idn, isSel) {
        ps.forEach(function (pid) {
          var lang = BP.langOf(pid);
          BP.Mesh.entSetting(idn, "nameTagInfo", {
            content: [{ str: (isSel ? "> " : "") + BP.Menu.label(opt, lang), style: { color: isSel ? "#202020" : "#f0f0f0", fontWeight: "bold", fontSize: isSel ? "26px" : "22px" } }],
            backgroundColor: isSel ? "rgba(255,255,255,0.95)" : "rgba(70,70,80,0.75)",
            border: isSel ? { colour: "#ffd94a", style: "glow" } : { colour: "#909090", style: "solid" }
          }, pid);
        });
      })(m.opts[i], id, sel);
    }
    BP.Mesh.removeWhere(function (e, key) { return e.tag === "ui" && !want[key]; });
  },
  hide: function () {
    if (this.sig === "" && !this.dirty) return;
    this.sig = "";
    this.dirty = false;
    BP.Mesh.removeByTag("ui");
  }
};

// --------------------------------------------------------------------
// B key menu (lobby): a custom button bound to KeyB opens the Bloxd shop
// screen with our own categories. "Buying" an entry selects it (free).
// --------------------------------------------------------------------
BP.BMenu = {
  CATS: ["bp_start", "bp_char", "bp_stage", "bp_set"],
  ready: {},     // pid -> true once the button was installed
  seen: {},      // pid -> true once the shop entries were created for them

  install: function (pid) {
    BP.call("setClientOption", pid, "customButtons", [
      { id: "bp_menu", icon: "bars", keycode: "KeyB", description: BP.t(pid, "btn_menu") }
    ]);
    this.ready[pid] = true;
  },
  forget: function (pid) { delete this.ready[pid]; delete this.seen[pid]; },
  pressed: function (pid, id) {
    if (id !== "bp_menu") return;
    this.open(pid);
  },
  open: function (pid, cat) {
    this.sync(pid);
    var G = BP.G, def = cat || (BP.Game.inGame() ? "bp_set" : (G.phase === "vote" ? "bp_stage" : (BP.Lobby.picks[pid] ? "bp_start" : "bp_char")));
    if (!BP.has("openShop")) { BP.UI.chat(pid, BP.t(pid, "bmenu_no_shop"), "#ffb060"); return; }
    BP.call("openShop", pid, false, def);
  },
  // (re)create this player's entries in their language with live state
  sync: function (pid) {
    if (!BP.has("createShopItemForPlayer")) return;
    var lang = BP.langOf(pid), L = BP.Lobby, G = BP.G, lobby = G.phase === "lobby", vote = G.phase === "vote";
    var item = function (cat, key, o) {
      var it = {
        image: o.image, cost: 0, canBuy: o.can !== false, isSelected: !!o.sel,
        customTitle: o.title, description: o.desc || "", buyButtonText: o.btn || BP.tl(lang, "bm_choose"),
        sortPriority: o.prio || 0
      };
      BP.call("createShopItemForPlayer", pid, cat, key, it);
    };
    var cats = [["bp_start", "bm_cat_start", 40], ["bp_char", "bm_cat_char", 30], ["bp_stage", "bm_cat_stage", 20], ["bp_set", "bm_cat_set", 10]];
    cats.forEach(function (c) {
      BP.call("configureShopCategoryForPlayer", pid, c[0], { customTitle: BP.tl(lang, c[1]), sortPriority: c[2] });
    });
    // start
    var hum = L.activeHumans();
    item("bp_start", "start", {
      image: "Gold Coin", title: BP.tl(lang, vote ? "bm_voting" : "bm_start"),
      desc: BP.tl(lang, "bm_start_d", [hum.length, BP.CFG.SLOTS - hum.length, L.turns]),
      can: lobby && L.built && !BP.World.busy(), btn: BP.tl(lang, "bm_go"), prio: 9
    });
    // characters
    BP.CHARS.forEach(function (c, i) {
      var who = L.takenBy(c.key), mine = who !== null && String(who) === String(pid);
      item("bp_char", "c_" + c.key, {
        image: c.icon, title: BP.charName(lang, c.key), sel: mine,
        desc: who === null ? BP.tl(lang, "bm_free") : (mine ? BP.tl(lang, "bm_you") : BP.tl(lang, "bm_taken", [BP.playerName(who)])),
        can: (lobby || vote) && (who === null || mine), prio: 100 - i
      });
    });
    // stages (vote)
    BP.STAGE_ORDER.forEach(function (sk, i) {
      item("bp_stage", "s_" + sk, {
        image: BP.STAGES[sk].icon || "Grass Block", title: BP.tl(lang, "stage_" + sk), sel: L.votes[pid] === sk,
        desc: BP.tl(lang, "votes_n", [L.voteCount(sk)]) + " - " + BP.tl(lang, "gimmick_" + sk),
        can: lobby || vote, btn: BP.tl(lang, "bm_vote"), prio: 100 - i
      });
    });
    // settings
    BP.CFG.TURN_OPTIONS.forEach(function (n, i) {
      item("bp_set", "t_" + n, { image: "Book", title: BP.tl(lang, "bm_turns", [n]), sel: L.turns === n, can: lobby, prio: 50 - i });
    });
    item("bp_set", "l_ja", { image: "Compass", title: "日本語", sel: lang === "ja", prio: 20, btn: "OK" });
    item("bp_set", "l_en", { image: "Compass", title: "English", sel: lang === "en", prio: 19, btn: "OK" });
    this.seen[pid] = true;
  },
  syncAll: function () {
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) if (this.seen[ps[i]]) this.sync(ps[i]);
  },
  bought: function (pid, cat, key) {
    if (typeof key !== "string") return;
    if (key === "start") BP.Flow.openVote(pid);
    else if (key.indexOf("c_") === 0) BP.Lobby.pick(pid, key.slice(2));
    else if (key.indexOf("s_") === 0) BP.Lobby.vote(pid, key.slice(2));
    else if (key.indexOf("t_") === 0) BP.Lobby.setTurns(pid, parseInt(key.slice(2), 10));
    else if (key === "l_ja" || key === "l_en") {
      BP.setLang(pid, key.slice(2));
      BP.UI.chat(pid, BP.t(pid, "lang_set"), "#aaddff");
      this.install(pid);
    }
    this.syncAll();
  }
};
