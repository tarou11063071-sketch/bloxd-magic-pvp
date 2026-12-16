// ==================================================
// 07_main.js
// Bloxd.io callbacks, input routing, chat commands, boot.
// Every callback is wrapped so an exception never reaches the engine.
// ==================================================

BP.Input = {
  lastAlt: {},
  click: function (pid, alt, x, y, z, eid) {
    var G = BP.G;
    if (alt) {
      if (BP.now - (this.lastAlt[pid] || -1e9) < 150) return; // onPlayerClick + onPlayerAltAction dedupe
      this.lastAlt[pid] = BP.now;
    }
    if (!BP.Game.inGame()) { if (!alt) BP.Lobby.click(pid, x, y, z); return; }
    var slot = BP.Game.slotOfPid(pid);
    if (!slot) return;
    if (BP.Menu.isOpen(slot)) { if (alt) BP.Menu.confirm(slot); else BP.Menu.move(slot, 1); return; }
    if (G.phase === "minigame") { BP.MG.input(slot, alt, x, y, z, eid); return; }
    var a = BP.Dice.a;
    if (G.phase === "play" && a && a.slot === slot && a.rolling && !a.busy && !a.wait) {
      if (alt && slot.items.length && !a.itemUsed) BP.Items.openMenu(slot);
      else BP.Dice.hit();
    }
  }
};

BP.Cmd = {
  run: function (pid, msg) {
    var parts = msg.trim().split(/\s+/), c = parts[0].toLowerCase().replace(/^[!\/]/, ""), arg = parts[1];
    var G = BP.G, slot = BP.Game.slotOfPid(pid), n = parseInt(arg, 10);
    if (c === "help") { this.help(pid); return; }
    if (c === "lang") {
      BP.setLang(pid, arg === "en" || arg === "ja" ? arg : (BP.langOf(pid) === "ja" ? "en" : "ja"));
      BP.UI.chat(pid, BP.t(pid, "lang_set"), "#aaddff");
      return;
    }
    if (c === "char") {
      if (!arg) { BP.UI.chat(pid, BP.t(pid, "char_list"), "#aaddff"); return; }
      var key = arg.toLowerCase();
      if (n >= 1 && n <= BP.CHARS.length) key = BP.CHARS[n - 1].key;
      BP.Lobby.pick(pid, key);
      return;
    }
    if (c === "turns") { BP.Lobby.setTurns(pid, n); return; }
    if (c === "start") { BP.Flow.openVote(pid); return; }
    if (c === "vote") {
      if (n >= 1 && n <= BP.STAGE_ORDER.length) BP.Lobby.vote(pid, BP.STAGE_ORDER[n - 1]);
      else if (arg) BP.Lobby.vote(pid, arg.toLowerCase());
      else BP.UI.chat(pid, BP.t(pid, "vote_list"), "#aaddff");
      return;
    }
    if (c === "reset") { if (BP.Game.inGame()) { BP.UI.sayAll("reset_by", [BP.playerName(pid)], "#ffb060"); BP.Flow.toLobby(); } return; }
    if (c === "status") {
      var st = BP.Mesh.stats();
      BP.UI.chat(pid, "BP " + BP.VERSION + " phase=" + G.phase + " entities=" + st.entities + " pieces=" + st.pieces + " meshes=" + st.blockMeshes + " errors=" + BP.errors, "#aaaaaa");
      return;
    }
    if (!slot) return;
    if (c === "roll" || c === "hit") { BP.Input.click(pid, false); return; }
    if (c === "item") {
      var a = BP.Dice.a;
      if (!(a && a.slot === slot && slot.items[n - 1] && BP.Items.use(slot, slot.items[n - 1]))) BP.UI.chat(pid, BP.t(pid, "cmd_item_no"), "#ffb060");
      return;
    }
    if (c === "pick" || c === "ok") {
      if (!BP.Menu.isOpen(slot)) return;
      if (c === "pick" && n >= 1) BP.Menu.pickIndex(slot, n - 1); else BP.Menu.confirm(slot);
      return;
    }
    if (c === "next") { BP.Menu.move(slot, 1); return; }
  },
  help: function (pid) {
    var keys = ["help_1", "help_2", "help_3", "help_4", "help_5", "help_6"];
    for (var i = 0; i < keys.length; i++) BP.UI.chat(pid, BP.t(pid, keys[i]), "#aaddff");
  }
};

BP.Boot = {
  done: false,
  tryInit: function () {
    if (this.done) return;
    var O = BP.CFG.ORIGIN;
    if (!O) {
      var ps = BP.online();
      if (!ps.length) return;
      var p = BP.call("getPosition", ps[0]);
      if (!p) return;
      O = [Math.floor(p[0]) + 4, Math.floor(p[1]) + BP.CFG.AUTO_HEIGHT, Math.floor(p[2]) - 12];
    }
    this.done = true;
    BP.G.phase = "lobby";
    BP.Lobby.setup(O);
    BP.Board.setOrigin(O);
    var on = BP.online();
    for (var i = 0; i < on.length; i++) BP.Lobby.welcome(on[i]);
  }
};

BP.safeRun = function (where, fn) {
  try { return fn(); } catch (e) { BP.err(where, e); return undefined; }
};

// ---------------- Bloxd.io callbacks ----------------

tick = function (ms) {
  BP.safeRun("tick", function () {
    BP.now += (typeof ms === "number" && ms > 0 && ms < 1000) ? ms : 50;
    BP.Boot.tryInit();
    BP.World.tick();
    BP.Sched.tick();
    BP.Menu.tick();
    BP.Dice.tick();
    BP.MG.tick();
    BP.Mesh.tick();
    BP.Flow.tick();
    BP.MeshUI.tick();
    BP.UI.tick();
  });
};

onPlayerJoin = function (playerId, fromGameReset) {
  BP.safeRun("onPlayerJoin", function () {
    BP.UI.forget(playerId);
    BP.Boot.tryInit();
    if (!BP.Boot.done) return;
    if (!BP.Game.inGame()) BP.Lobby.welcome(playerId);
    else {
      if (BP.Lobby.order.indexOf(playerId) < 0) BP.Lobby.order.push(playerId);
      BP.Cam.place(playerId);
      BP.BMenu.install(playerId);
      BP.UI.chat(playerId, BP.t(playerId, "join_spectate"), "#aaddff");
    }
  });
};

onPlayerLeave = function (playerId, serverIsShuttingDown) {
  BP.safeRun("onPlayerLeave", function () {
    BP.Flow.playerLeft(playerId);
    BP.Lobby.leave(playerId);
    BP.UI.forget(playerId);
    BP.BMenu.forget(playerId);
    delete BP.Input.lastAlt[playerId];
    if (serverIsShuttingDown) BP.Mesh.removeAll();
  });
};

onPlayerClick = function (playerId, wasAltClick, x, y, z, blockName, targetEId) {
  BP.safeRun("onPlayerClick", function () { BP.Input.click(playerId, !!wasAltClick, x, y, z, targetEId); });
};

onPlayerAltAction = function (playerId, x, y, z, block, targetEId) {
  BP.safeRun("onPlayerAltAction", function () { BP.Input.click(playerId, true, x, y, z); });
};

onPlayerChat = function (playerId, chatMessage, channelName) {
  var r = BP.safeRun("onPlayerChat", function () {
    if (typeof chatMessage !== "string") return undefined;
    var m = chatMessage.trim();
    if (m.charAt(0) !== "!") return undefined;
    BP.Cmd.run(playerId, m);
    return false;
  });
  return r;
};

// B key (custom button) -> lobby / settings menu
onPlayerPressedButton = function (playerId, buttonId) {
  BP.safeRun("onPlayerPressedButton", function () { BP.BMenu.pressed(playerId, buttonId); });
};

onPlayerToggledShopMenu = function (playerId, isOpen) {
  BP.safeRun("onPlayerToggledShopMenu", function () { if (isOpen) BP.BMenu.sync(playerId); });
};

onPlayerBoughtShopItem = function (playerId, categoryKey, itemKey, item, userInput) {
  BP.safeRun("onPlayerBoughtShopItem", function () { BP.BMenu.bought(playerId, categoryKey, itemKey); });
};

// water / lava used as decoration never flows (boards float in the sky)
onWorldAttemptChangeBlock = function (x, y, z, fromBlock, toBlock, initiatorDbId, extraInfo) {
  if (extraInfo && extraInfo.cause === "FluidFlow") return "preventChange";
  return undefined;
};

// blocks only change inside a minigame stage when that game allows it
onPlayerChangeBlock = function (playerId, x, y, z, fromBlock, toBlock) {
  if (BP.safeRun("onPlayerChangeBlock", function () { return BP.MG.changeBlock(playerId, x, y, z, fromBlock, toBlock); })) return undefined;
  return "preventChange";
};

onPlayerUsedThrowable = function (playerId, throwableName, thrownEntityId) {
  BP.safeRun("onPlayerUsedThrowable", function () { BP.MG.thrown(playerId, thrownEntityId); });
};

// minigames apply their own knockback
onPlayerReceivingKnockback = function (attackingId, knockedPlayer, withItem) {
  if (BP.MG.cur) return 0;
  return undefined;
};

onPlayerDamagingOtherPlayer = function (attackingPlayer, damagedPlayer, damageDealt, withItem) {
  BP.safeRun("onPlayerDamagingOtherPlayer", function () { BP.MG.playerHit(attackingPlayer, damagedPlayer); });
  return "preventDamage";
};

onPlayerDamagingMeshEntity = function (playerId, damagedId, damageDealt, withItem) {
  BP.safeRun("onPlayerDamagingMeshEntity", function () { BP.MG.entityHit(playerId, damagedId); });
};

onPlayerDamagingMob = function (playerId, mobId, damageDealt, withItem) {
  if (BP.safeRun("onPlayerDamagingMob", function () { BP.MG.entityHit(playerId, mobId); return BP.Mesh.isOurs(mobId); })) return "preventDamage";
  return undefined;
};

onMobDamagingPlayer = function (attackingMob, damagedPlayer, damageDealt, withItem) {
  return "preventDamage";
};

// test hook (only exists in the local simulator, never in Bloxd)
if (typeof __BP_TEST__ !== "undefined") __BP_TEST__.BP = BP;
