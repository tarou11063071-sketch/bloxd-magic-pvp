// ==================================================
// 04_chars_ui.js
// Characters, lobby (character select / settings), HUD and menus.
// ==================================================

BP.charDef = function (key) {
  for (var i = 0; i < BP.CHARS.length; i++) if (BP.CHARS[i].key === key) return BP.CHARS[i];
  return null;
};

BP.online = function () {
  var ids = BP.call("getPlayerIds");
  return Array.isArray(ids) ? ids : [];
};
BP.isOnline = function (pid) { return BP.online().indexOf(pid) >= 0; };
BP.playerName = function (pid) {
  var n = BP.call("getEntityName", pid);
  return (typeof n === "string" && n.length) ? n : "Player";
};

// --------------------------------------------------------------------
// UI helpers
// --------------------------------------------------------------------
BP.UI = {
  cache: {},
  hudT: 0,

  opt: function (pid, name, val) {
    var c = this.cache[pid] || (this.cache[pid] = {});
    var s = JSON.stringify(val);
    if (c[name] === s) return;
    c[name] = s;
    BP.call("setClientOption", pid, name, val);
  },
  forget: function (pid) { delete this.cache[pid]; },

  chat: function (pid, text, color) {
    BP.call("sendMessage", pid, text, { color: color || "white" });
  },
  // key-based chat for every online player in their own language
  sayAll: function (key, args, color) {
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.chat(ps[i], BP.t(ps[i], key, args), color);
  },
  big: function (pid, text) {
    if (BP.has("sendFlyingMiddleMessage")) BP.call("sendFlyingMiddleMessage", pid, text, 1);
    else this.chat(pid, text, "#ffe066");
  },
  bigAll: function (key, args) {
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.big(ps[i], BP.t(ps[i], key, args));
  },

  line: function (arr, str, color, bold, size) {
    var st = { color: color || "white" };
    if (bold) st.fontWeight = "bold";
    if (size) st.fontSize = size;
    arr.push({ str: str, style: st });
  },
  icon: function (arr, name, color) { arr.push({ icon: "fa-solid fa-" + name, style: { color: color || "white" } }); },

  // Called every tick; redraws the HUD at most every HUD_MS.
  tick: function () {
    if (BP.now - this.hudT < BP.CFG.HUD_MS) return;
    this.hudT = BP.now;
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) {
      try { this.render(ps[i]); } catch (e) { BP.err("hud", e); }
    }
  },

  render: function (pid) {
    var G = BP.G, lang = BP.langOf(pid);
    var right = [], up = "", low = "";
    if (!BP.Game.inGame()) {
      BP.Lobby.renderHud(pid, lang, right);
      if (G.phase === "vote") {
        up = BP.tl(lang, "vote_upper", [Math.max(0, Math.ceil((G.voteEnd - BP.now) / 1000))]);
        low = BP.tl(lang, "vote_lower");
      } else if (G.phase === "building") {
        var pct = Math.floor(BP.World.progress() * 100);
        up = BP.tl(lang, "stage_building_pct", [function (l) { return BP.tl(l, "stage_" + G.stageKey); }, pct]);
        low = [{ str: BP.tl(lang, "building") + "  " }, { type: "ProgressBar", progress: pct / 100 }];
      } else {
        up = BP.tl(lang, "lobby_upper");
        low = BP.Lobby.built ? BP.tl(lang, "lobby_lower") : BP.tl(lang, "building");
      }
    } else {
      this.renderGame(pid, lang, right);
      var mine = BP.Game.slotOfPid(pid);
      var menu = mine ? BP.Menu.m[mine.idx] : null;
      if (menu) {
        up = BP.Menu.title(menu, lang);
        low = BP.Menu.optionsText(menu, lang) + "\n" + BP.tl(lang, "menu_hint");
      } else if (G.phase === "minigame" && BP.MG.cur) {
        up = BP.MG.upper(lang);
        low = BP.MG.lower(lang, mine);
      } else if (mine && BP.Dice.a && BP.Dice.a.slot === mine && BP.Dice.a.rolling) {
        up = BP.tl(lang, "your_turn");
        low = BP.tl(lang, mine.items.length && !BP.Dice.a.itemUsed ? "dice_hint_items" : "dice_hint");
      } else {
        up = G.status ? BP.tl(lang, G.status[0], G.status[1]) : "";
        low = G.sub ? BP.tl(lang, G.sub[0], G.sub[1]) : "";
      }
    }
    this.opt(pid, "RightInfoText", right);
    this.opt(pid, "middleTextUpper", up);
    this.opt(pid, "middleTextLower", low);
  },

  renderGame: function (pid, lang, out) {
    var G = BP.G, U = this;
    U.icon(out, "dice", "#ffd94a");
    U.line(out, " BLOXD PARTY\n", "#ffd94a", true, "18px");
    U.line(out, BP.tl(lang, "stage_" + G.stageKey) + "\n", "#aaddff", true);
    U.icon(out, "hourglass", BP.Game.isLastTurns() ? "#ff8060" : "white");
    var turnTxt = " TURN " + Math.min(G.turn, G.maxTurns) + "/" + G.maxTurns;
    if (BP.Game.isLastTurns()) turnTxt += "  " + BP.tl(lang, "last_turns_tag");
    U.line(out, turnTxt + "\n", BP.Game.isLastTurns() ? "#ff8060" : "white", true, "16px");
    U.line(out, "--------------------\n", "#666666");
    var rk = BP.Game.ranking();
    for (var i = 0; i < rk.length; i++) {
      var s = rk[i].slot, col = BP.SLOT_COLORS[s.idx];
      var who = s.cpu ? "CPU" : (s.pid === pid ? BP.tl(lang, "you") : BP.playerName(s.pid));
      var act = G.phase === "play" && BP.Game.activeSlot() === s;
      if (rk[i].rank === 1) U.icon(out, "crown", "#ffd94a"); else U.line(out, "  ", "white");
      U.line(out, (act ? " > " : " ") + BP.rankLabel(lang, rk[i].rank) + " " + BP.charName(lang, s.char) + " (" + who + ")\n", col, true);
      U.line(out, "     ", "white");
      U.icon(out, "star", "#ffd94a");
      U.line(out, " " + s.stars + "  ", "#ffe680", true);
      U.icon(out, "coins", "#ffcc33");
      U.line(out, " " + s.coins + "  ", "white", true);
      var inv = "";
      for (var k = 0; k < BP.CFG.MAX_ITEMS; k++) inv += "[" + (s.items[k] ? BP.Items.def(s.items[k]).abbr : "--") + "]";
      U.line(out, inv + "\n", "#cccccc");
    }
    U.line(out, "--------------------\n", "#666666");
    var cur = BP.Game.activeSlot();
    if (cur && G.phase === "play") {
      U.line(out, BP.tl(lang, "hud_now", [BP.charName(lang, cur.char)]) + "\n", BP.SLOT_COLORS[cur.idx], true);
      if (G.moveLeft > 0) U.line(out, BP.tl(lang, "hud_move", [G.moveLeft]) + "\n", "#ffe066", true, "16px");
      var tk = BP.Board.kindAt(cur.tile) || "blue";
      U.line(out, BP.tl(lang, "hud_tile", [BP.tileName(lang, tk), BP.tileDesc(lang, tk)]) + "\n", BP.TILES[tk].color);
    }
    if (cur) {
      U.icon(out, "star", "#ffd94a");
      U.line(out, " " + BP.tl(lang, "hud_star_dist", [BP.Board.starDist(cur.tile), BP.Game.starPrice()]) + "\n", "#ffe680");
    }
    var gl = BP.gim("hud", lang) || [];
    for (var g = 0; g < gl.length; g++) U.line(out, gl[g] + "\n", "#aaddff");
  }
};

BP.rankLabel = function (lang, r) {
  if (lang === "ja") return r + BP.tl(lang, "rank_suffix");
  return r + (r === 1 ? "st" : r === 2 ? "nd" : r === 3 ? "rd" : "th");
};

// --------------------------------------------------------------------
// Menus: left click = move cursor, right click = confirm.
// CPU slots resolve automatically through def.cpu().
// --------------------------------------------------------------------
BP.Menu = {
  m: {}, // slotIdx -> menu

  // def: { title:[key,args], opts:[{label:fn(lang)|[key,args], v}], cpu:fn->v, onPick:fn(v), def:index }
  open: function (slot, def) {
    def.cur = def.def || 0;
    def.t0 = BP.now;
    def.cpuAt = 0;
    def.slot = slot;
    this.m[slot.idx] = def;
    BP.Game.mark();
  },
  isOpen: function (slot) { return !!this.m[slot.idx]; },
  clear: function () { this.m = {}; },
  move: function (slot, dir) {
    var d = this.m[slot.idx];
    if (!d) return;
    d.cur = (d.cur + (dir || 1) + d.opts.length) % d.opts.length;
    d.t0 = BP.now; // interaction resets timeout
  },
  confirm: function (slot) {
    var d = this.m[slot.idx];
    if (d) this.resolve(slot, d.opts[d.cur].v);
  },
  pickIndex: function (slot, i) {
    var d = this.m[slot.idx];
    if (d && i >= 0 && i < d.opts.length) this.resolve(slot, d.opts[i].v);
  },
  resolve: function (slot, v) {
    var d = this.m[slot.idx];
    if (!d) return;
    delete this.m[slot.idx];
    BP.Game.mark();
    try { d.onPick(v); } catch (e) { BP.err("menu.onPick", e); }
  },
  tick: function () {
    for (var k in this.m) {
      var d = this.m[k], slot = d.slot;
      if (slot.cpu) {
        if (!d.cpuAt) d.cpuAt = BP.now + BP.AI.think();
        if (BP.now >= d.cpuAt) {
          var v;
          try { v = d.cpu ? d.cpu() : d.opts[0].v; } catch (e) { BP.err("menu.cpu", e); v = d.opts[0].v; }
          this.resolve(slot, v);
        }
      } else if (BP.now - d.t0 > (d.timeout || BP.CFG.MENU_TIMEOUT)) {
        this.resolve(slot, d.opts[d.def || 0].v);
      }
    }
  },
  label: function (o, lang) {
    if (typeof o.label === "function") return o.label(lang);
    return BP.tl(lang, o.label[0], o.label[1]);
  },
  title: function (d, lang) { return BP.tl(lang, d.title[0], d.title[1]); },
  optionsText: function (d, lang) {
    var parts = [];
    for (var i = 0; i < d.opts.length; i++) {
      var s = (i + 1) + "." + this.label(d.opts[i], lang);
      parts.push(i === d.cur ? "[> " + s + " <]" : "  " + s + "  ");
    }
    return parts.join(" ");
  }
};

// --------------------------------------------------------------------
// Lobby: decorated plaza, host NPC, previews; every choice is made in the B menu.
// --------------------------------------------------------------------
BP.Lobby = {
  L: null,
  built: false,
  peds: [],        // { x, y, z, act }
  picks: {},       // pid -> char key
  order: [],       // join order of pids (first 4 become players)
  votes: {},       // pid -> stage key
  turns: 10,

  setup: function (O) {
    this.L = [O[0] - 30, O[1], O[2]];
    this.turns = BP.CFG.DEFAULT_TURNS;
    var L = this.L, y = L[1], cells = [], i, x, z;
    var put = function (lx, ly, lz, k) { cells.push([L[0] + lx, y + ly, L[2] + lz, k]); };
    for (x = 0; x <= 22; x++) for (z = 0; z <= 18; z++) {
      var edge = x === 0 || z === 0 || x === 22 || z === 18;
      put(x, -1, z, edge ? "QUARTZ" : ((x + z) % 2 ? "WHITE" : "LBLUE"));
      if (edge) {
        put(x, 0, z, "LEAVES"); put(x, 1, z, "GL_WHITE");
        if ((x % 4 === 0 && (z === 0 || z === 18)) || (z % 4 === 2 && (x === 0 || x === 22))) { put(x, 1, z, "QUARTZ"); put(x, 2, z, "LANTERN"); }
      }
    }
    // red carpet from the spawn to the host
    for (z = 4; z <= 14; z++) for (x = 10; x <= 12; x++) put(x, -1, z, x === 11 ? "RED" : "GOLD");
    // stage showcase: 6 coloured neon pillars along the back wall
    for (i = 0; i < BP.STAGE_ORDER.length; i++) {
      var sx = 2 + i * 3 + (i >= 3 ? 2 : 0), col = BP.STAGES[BP.STAGE_ORDER[i]].color;
      put(sx, 0, 17, "QUARTZC"); put(sx, 1, 17, "NE_" + col); put(sx, 2, 17, "NE_" + col); put(sx, 3, 17, "QUARTZC");
    }
    // golden arch over the host
    for (x = 8; x <= 14; x++) put(x, 6, 16, x % 2 ? "GOLD" : "NE_YELLOW");
    for (var h = 0; h <= 5; h++) { put(8, h, 16, "QUARTZ"); put(14, h, 16, "QUARTZ"); }
    // preview pads (one per player)
    for (i = 0; i < 4; i++) {
      var px = 4 + i * 5;
      for (x = -1; x <= 1; x++) for (z = -1; z <= 1; z++) put(px + x, -1, 9 + z, (x || z) ? ["RED", "BLUE", "LIME", "YELLOW"][i] : "NE_WHITE");
    }
    // small fountain at the entrance
    for (x = -2; x <= 2; x++) for (z = -2; z <= 2; z++) {
      var ring = Math.abs(x) === 2 || Math.abs(z) === 2;
      put(18 + x, 0, 4 + z, ring ? "QUARTZ" : "WATER");
    }
    put(18, 1, 4, "QUARTZC"); put(18, 2, 4, "WATER");
    this.peds = [];
    var self = this;
    BP.World.buildLayer("lobby", cells, function () { self.built = true; self.welcomeAll(); self.host(); });
  },
  addPed: function () { },
  // guide NPC: name tag tells every player to press B
  host: function () {
    var L = this.L;
    var id = BP.Mesh.ent("lobby:host", "Person", { size: 1.3, pose: "standing", textures: { head: "trader" } }, [L[0] + 11.5, L[1], L[2] + 15.5], null, "lobbyhost");
    if (id === null) return;
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.hostTag(ps[i]);
  },
  hostTag: function (pid) {
    var id = BP.Mesh.entId("lobby:host");
    if (id === null) return;
    BP.Mesh.entSetting(id, "nameTagInfo", {
      content: [{ str: BP.t(pid, "host_tag"), style: { color: "#ffd94a", fontWeight: "bold", fontSize: "26px" } }],
      subtitle: [{ str: BP.t(pid, "host_sub"), style: { color: "white" } }],
      backgroundColor: "rgba(20,20,40,0.85)", border: { colour: "#ffd94a", style: "glow" }
    }, pid);
  },
  spawnPos: function () { return [this.L[0] + 11.5, this.L[1] + 0.2, this.L[2] + 3.5]; },
  padPos: function (i) { return [this.L[0] + 4.5 + i * 5, this.L[1] + 0.05, this.L[2] + 9.5]; },

  welcomeAll: function () {
    var ps = BP.online();
    for (var i = 0; i < ps.length; i++) this.welcome(ps[i]);
  },
  welcome: function (pid) {
    if (!this.L) return;
    if (this.order.indexOf(pid) < 0) this.order.push(pid);
    if (this.built) {
      var p = this.spawnPos();
      BP.call("setPosition", pid, p[0], p[1], p[2]);
      BP.UI.chat(pid, BP.t(pid, "welcome"), "#ffd94a");
      BP.UI.chat(pid, BP.t(pid, "help_short"), "#aaddff");
      BP.Cam.release(pid);
      BP.BMenu.install(pid);
      if (!BP.Mesh.entId("lobby:host")) this.host(); else this.hostTag(pid);
      this.refreshPreviews();
    }
  },
  leave: function (pid) {
    delete this.picks[pid];
    delete this.votes[pid];
    var i = this.order.indexOf(pid);
    if (i >= 0) this.order.splice(i, 1);
    BP.Mesh.removeByOwner(pid);
    this.refreshPreviews();
  },
  activeHumans: function () {
    var on = BP.online(), out = [];
    this.order = this.order.filter(function (p) { return on.indexOf(p) >= 0; });
    for (var i = 0; i < this.order.length && out.length < BP.CFG.SLOTS; i++) out.push(this.order[i]);
    return out;
  },
  takenBy: function (key) {
    for (var p in this.picks) if (this.picks[p] === key) return p;
    return null;
  },
  pick: function (pid, key) {
    if (BP.G.phase !== "lobby" && BP.G.phase !== "vote") return;
    var def = BP.charDef(key);
    if (!def) { BP.UI.chat(pid, BP.t(pid, "char_unknown"), "#ff8080"); return; }
    var who = this.takenBy(key);
    if (who !== null && String(who) !== String(pid)) { BP.UI.chat(pid, BP.t(pid, "char_taken", [function (l) { return BP.charName(l, key); }]), "#ff8080"); return; }
    this.picks[pid] = key;
    BP.UI.chat(pid, BP.t(pid, "char_picked", [function (l) { return BP.charName(l, key); }]), "#80ff80");
    this.refreshPreviews();
    BP.BMenu.syncAll();
  },
  vote: function (pid, key) {
    if (BP.G.phase !== "lobby" && BP.G.phase !== "vote") return;
    if (!BP.STAGES[key]) { BP.UI.chat(pid, BP.t(pid, "vote_unknown"), "#ff8080"); return; }
    this.votes[pid] = key;
    BP.UI.sayAll("vote_cast", [BP.playerName(pid), function (l) { return BP.tl(l, "stage_" + key); }], "#ffe066");
    BP.BMenu.syncAll();
  },
  voteCount: function (key) {
    var n = 0, hum = this.activeHumans();
    for (var i = 0; i < hum.length; i++) if (this.votes[hum[i]] === key) n++;
    return n;
  },
  setTurns: function (pid, n) {
    if (BP.G.phase !== "lobby") return;
    if (BP.CFG.TURN_OPTIONS.indexOf(n) < 0) return;
    this.turns = n;
    BP.UI.sayAll("turns_set", [n], "#ffe066");
    BP.BMenu.syncAll();
  },
  toggleLang: function (pid) {
    BP.setLang(pid, BP.langOf(pid) === "ja" ? "en" : "ja");
    BP.UI.chat(pid, BP.t(pid, "lang_set"), "#aaddff");
  },
  // Preview mobs on the pads (managed by Mesh, tag "prev").
  refreshPreviews: function () {
    if (!this.built || BP.Game.inGame()) return;
    var hum = this.activeHumans(), want = {};
    for (var i = 0; i < hum.length; i++) {
      var key = this.picks[hum[i]];
      if (!key) continue;
      var mk = "prev:" + hum[i];
      want[mk] = true;
      var cur = BP.Mesh.pieces[mk];
      var pos = this.padPos(i);
      if (!cur || cur.char.key !== key) BP.Mesh.piece(mk, BP.charDef(key), pos, hum[i], "prev", { text: "P" + (i + 1) + " " + BP.playerName(hum[i]), color: BP.SLOT_COLORS[i] });
      else BP.Mesh.movePiece(mk, pos);
    }
    BP.Mesh.removeWhere(function (p, k) { return p.tag === "prev" && !want[k]; });
  },
  // all lobby actions are in the B menu (BP.BMenu); clicks do nothing here
  click: function () { return false; },
  renderHud: function (pid, lang, out) {
    var U = BP.UI;
    U.icon(out, "dice", "#ffd94a");
    U.line(out, " BLOXD PARTY\n", "#ffd94a", true, "18px");
    U.line(out, BP.tl(lang, "lobby_title") + "\n", "white", true);
    U.line(out, "--------------------\n", "#666666");
    U.icon(out, "bars", "#80ff80");
    U.line(out, " " + BP.tl(lang, "lobby_bkey") + "\n", "#80ff80", true, "16px");
    U.line(out, "--------------------\n", "#666666");
    var hum = this.activeHumans();
    for (var h = 0; h < hum.length; h++) {
      var ck = this.picks[hum[h]];
      U.icon(out, "user", BP.SLOT_COLORS[h]);
      U.line(out, " P" + (h + 1) + " " + BP.playerName(hum[h]) + ": " + (ck ? BP.charName(lang, ck) : BP.tl(lang, "lobby_nochar")) + "\n", BP.SLOT_COLORS[h]);
    }
    for (var c = hum.length; c < BP.CFG.SLOTS; c++) {
      U.icon(out, "robot", "#aaaaaa");
      U.line(out, " P" + (c + 1) + " CPU\n", "#aaaaaa");
    }
    U.line(out, "--------------------\n", "#666666");
    U.line(out, BP.tl(lang, "lobby_stages") + "\n", "#aaddff");
    for (var s2 = 0; s2 < BP.STAGE_ORDER.length; s2++) {
      var sk = BP.STAGE_ORDER[s2], mine = this.votes[pid] === sk ? " <" + BP.tl(lang, "you") + ">" : "";
      U.line(out, " " + (s2 + 1) + ". " + BP.tl(lang, "stage_" + sk) + "  " + BP.tl(lang, "votes_n", [this.voteCount(sk)]) + mine + "\n", "white");
    }
    U.line(out, "--------------------\n", "#666666");
    U.icon(out, "hourglass", "#ffe066");
    U.line(out, " " + BP.tl(lang, "lobby_turns", [this.turns]) + "\n", "#ffe066");
  }
};
