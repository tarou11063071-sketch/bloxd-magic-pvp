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

  line: function (arr, str, color, bold) {
    var st = { color: color || "white" };
    if (bold) st.fontWeight = "bold";
    arr.push({ str: str, style: st });
  },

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
        up = BP.tl(lang, "stage_building", [function (l) { return BP.tl(l, "stage_" + G.stageKey); }]);
        low = BP.tl(lang, "building");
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
    var G = BP.G;
    this.line(out, "BLOXD PARTY - " + BP.tl(lang, "stage_" + G.stageKey) + "\n", "#ffd94a", true);
    var turnTxt = "TURN " + Math.min(G.turn, G.maxTurns) + "/" + G.maxTurns;
    if (BP.Game.isLastTurns()) turnTxt += "  " + BP.tl(lang, "last_turns_tag");
    this.line(out, turnTxt + "\n", BP.Game.isLastTurns() ? "#ff8060" : "white", true);
    this.line(out, "--------------------\n", "#888888");
    var rk = BP.Game.ranking();
    for (var i = 0; i < rk.length; i++) {
      var s = rk[i].slot;
      var who = s.cpu ? "CPU" : (s.pid === pid ? BP.tl(lang, "you") : BP.playerName(s.pid));
      var mark = (G.phase === "play" && BP.Game.activeSlot() === s) ? "> " : "  ";
      this.line(out, mark + BP.rankLabel(lang, rk[i].rank) + " " + BP.charName(lang, s.char) + " (" + who + ")\n", BP.SLOT_COLORS[s.idx], true);
      var inv = "";
      for (var k = 0; k < BP.CFG.MAX_ITEMS; k++) inv += "[" + (s.items[k] ? BP.Items.def(s.items[k]).abbr : "--") + "]";
      this.line(out, "    " + BP.tl(lang, "hud_stats", [s.stars, s.coins]) + " " + inv + "\n", "white");
    }
    this.line(out, "--------------------\n", "#888888");
    var act = BP.Game.activeSlot();
    if (act && G.phase === "play") {
      this.line(out, BP.tl(lang, "hud_now", [BP.charName(lang, act.char)]) + "\n", BP.SLOT_COLORS[act.idx]);
      if (G.moveLeft > 0) this.line(out, BP.tl(lang, "hud_move", [G.moveLeft]) + "\n", "#ffe066", true);
      var tk = BP.Board.kindAt(act.tile) || "blue";
      this.line(out, BP.tl(lang, "hud_tile", [BP.tileName(lang, tk), BP.tileDesc(lang, tk)]) + "\n", BP.TILES[tk].color);
    }
    if (act) this.line(out, BP.tl(lang, "hud_star_dist", [BP.Board.starDist(act.tile), BP.Game.starPrice()]) + "\n", "#ffe680");
    var gl = BP.gim("hud", lang) || [];
    for (var g = 0; g < gl.length; g++) this.line(out, gl[g] + "\n", "#aaddff");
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
// Lobby: character pedestals, turn count, language, start.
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
    for (x = 0; x <= 22; x++) for (z = 0; z <= 18; z++) {
      var edge = x === 0 || z === 0 || x === 22 || z === 18;
      cells.push([L[0] + x, y - 1, L[2] + z, edge ? "SMOOTH" : "GRASS"]);
      if (edge) { cells.push([L[0] + x, y, L[2] + z, "GLASS"]); cells.push([L[0] + x, y + 1, L[2] + z, "GLASS"]); }
    }
    this.peds = [];
    for (i = 0; i < BP.CHARS.length; i++) {
      this.addPed(cells, L[0] + 2 + i * 2, L[2] + 3, BP.CHARS[i].block, { t: "char", key: BP.CHARS[i].key });
    }
    for (i = 0; i < BP.CFG.TURN_OPTIONS.length; i++) {
      this.addPed(cells, L[0] + 4 + i * 2, L[2] + 11, ["WHITE", "YELLOW", "ORANGE"][i % 3], { t: "turns", n: BP.CFG.TURN_OPTIONS[i] });
    }
    this.addPed(cells, L[0] + 12, L[2] + 11, "CYAN", { t: "lang" });
    for (i = 0; i < 3; i++) this.addPed(cells, L[0] + 16 + i, L[2] + 11, "GREEN", { t: "start" });
    for (i = 0; i < BP.STAGE_ORDER.length; i++) {
      var sk = BP.STAGE_ORDER[i];
      this.addPed(cells, L[0] + 3 + i * 3, L[2] + 15, BP.STAGES[sk].color, { t: "stage", key: sk });
    }
    // preview pads for up to 4 players
    for (i = 0; i < 4; i++) cells.push([L[0] + 5 + i * 4, y - 1, L[2] + 7, ["RED", "BLUE", "GREEN", "YELLOW"][i]]);
    var self = this;
    BP.World.buildLayer("lobby", cells, function () { self.built = true; self.welcomeAll(); });
  },
  addPed: function (cells, x, z, block, act) {
    var y = this.L[1];
    cells.push([x, y, z, "STONE"]);
    cells.push([x, y + 1, z, block]);
    this.peds.push({ x: x, y: y + 1, z: z, act: act });
  },
  spawnPos: function () { return [this.L[0] + 11.5, this.L[1] + 0.2, this.L[2] + 9.5]; },
  padPos: function (i) { return [this.L[0] + 5.5 + i * 4, this.L[1] + 0.1, this.L[2] + 7.5]; },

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
  },
  vote: function (pid, key) {
    if (BP.G.phase !== "lobby" && BP.G.phase !== "vote") return;
    if (!BP.STAGES[key]) { BP.UI.chat(pid, BP.t(pid, "vote_unknown"), "#ff8080"); return; }
    this.votes[pid] = key;
    BP.UI.sayAll("vote_cast", [BP.playerName(pid), function (l) { return BP.tl(l, "stage_" + key); }], "#ffe066");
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
      if (!cur || cur.char.key !== key) BP.Mesh.piece(mk, BP.charDef(key), pos, hum[i], "prev");
      else BP.Mesh.movePiece(mk, pos);
    }
    BP.Mesh.removeWhere(function (p, k) { return p.tag === "prev" && !want[k]; });
  },
  click: function (pid, x, y, z) {
    if (x === undefined || x === null || !this.built) return false;
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    for (var i = 0; i < this.peds.length; i++) {
      var p = this.peds[i];
      if (p.x !== x || p.z !== z || (y !== p.y && y !== p.y - 1)) continue;
      var a = p.act;
      if (a.t === "char") this.pick(pid, a.key);
      else if (a.t === "turns") this.setTurns(pid, a.n);
      else if (a.t === "lang") this.toggleLang(pid);
      else if (a.t === "start") BP.Flow.openVote(pid);
      else if (a.t === "stage") this.vote(pid, a.key);
      return true;
    }
    return false;
  },
  renderHud: function (pid, lang, out) {
    var U = BP.UI;
    U.line(out, "BLOXD PARTY\n", "#ffd94a", true);
    U.line(out, BP.tl(lang, "lobby_title") + "\n", "white", true);
    U.line(out, "--------------------\n", "#888888");
    U.line(out, BP.tl(lang, "lobby_chars") + "\n", "#aaddff");
    for (var i = 0; i < BP.CHARS.length; i++) {
      var c = BP.CHARS[i], who = this.takenBy(c.key);
      var tag = who === null ? "" : (String(who) === String(pid) ? " <" + BP.tl(lang, "you") + ">" : " <" + BP.playerName(who) + ">");
      U.line(out, " " + (i + 1) + ". " + BP.charName(lang, c.key) + " [" + BP.tl(lang, "blk_" + c.block) + "]" + tag + "\n", c.color);
    }
    U.line(out, "--------------------\n", "#888888");
    U.line(out, BP.tl(lang, "lobby_stages") + "\n", "#aaddff");
    for (var s2 = 0; s2 < BP.STAGE_ORDER.length; s2++) {
      var sk = BP.STAGE_ORDER[s2], mine = this.votes[pid] === sk ? " <" + BP.tl(lang, "you") + ">" : "";
      U.line(out, " " + (s2 + 1) + ". " + BP.tl(lang, "stage_" + sk) + " [" + BP.tl(lang, "blk_" + BP.STAGES[sk].color) + "] " + BP.tl(lang, "votes_n", [this.voteCount(sk)]) + mine + "\n", "white");
    }
    U.line(out, "--------------------\n", "#888888");
    U.line(out, BP.tl(lang, "lobby_turns", [this.turns]) + "\n", "#ffe066");
    U.line(out, BP.tl(lang, "lobby_lang") + "\n", "#aaddff");
    var hum = this.activeHumans();
    U.line(out, BP.tl(lang, "lobby_players", [hum.length, BP.CFG.SLOTS - hum.length]) + "\n", "white");
    U.line(out, BP.tl(lang, "lobby_start") + "\n", "#80ff80", true);
  }
};
