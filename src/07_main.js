/* =====================================================================
 * 特殊・魔法PvP  07_main.js
 *   ゲーム進行 / ロビー・アリーナ自動生成 / ダミー・CPUモブ / Bloxd コールバック
 *
 * ロビー(安全地帯: ダメージ無効) ──橋── アリーナ(10タイプのダミー + CPUモブ)
 * ===================================================================== */

var Game = {
  inited: false, queue: [], building: false, built: false, tries: 0,
  verifyAt: 0, mobsMade: false, watchN: 0, lastCdSync: 0, lastHotbar: 0,
  names: { lobby: 'Marble', floor: 'Stone', rim: 'Glass', pillar: 'Stone', inner: 'Cobblestone' },
  dummySpots: []
};

Game.ensureInit = function () {
  if (Game.inited) return;
  Game.inited = true;
  Mesh.init();
  UI.shopInit();
  Game.names.lobby = A.blockOk('Marble') ? 'Marble' : 'Stone';
  Game.names.rim = A.blockOk('Glass') ? 'Glass' : 'Stone';
  Game.names.inner = A.blockOk('Cobblestone') ? 'Cobblestone' : 'Stone';
  Dbg.log('[Game] init v' + CFG.VERSION + ' meshMode=' + Mesh.mode + ' moves=' + Moves.list.length);
};

/* ---------------------------------------------------------------------
 * プレイヤー状態
 * ------------------------------------------------------------------- */
Game.newPlayer = function (id) {
  var P = {
    id: id, type: 'normal', stats: StatUtil.copy(STAT_PRESETS.balance),
    moves: Moves.initialOwned(), slots: [null, null, null, null, null], cd: {}, shown: [],
    ui: { mode: 'type', page: 0, filter: 0, target: 0, step: 1, sign: 1, typePage: 0 },
    dead: false, lastClick: 0
  };
  Loadout.setDefault(P);
  Players[id] = P;
  return P;
};

/* ---------------------------------------------------------------------
 * 移動
 * ------------------------------------------------------------------- */
Game.inLobby = function (id) {
  var p = A.pos(id);
  return !p || Eng.inSafe(p);
};

Game.resetStatus = function (id) {
  var s = St[id];
  if (s) { s.burn = null; s.bindUntil = 0; s.bindPos = null; s.barrier = null; s.buffs = []; s.invuln = 0; }
};

Game.toLobby = function (id) {
  var L = CFG.LOBBY;
  Game.resetStatus(id);
  A.setPos(id, [L.x + 0.5 + U.rand(-3, 3), L.y + 1, L.z + 0.5 + U.rand(-3, 3)]);
  A.stop(id);
  A.fly(id, 'ロビー(安全地帯)', '#aaffcc', 900);
};

Game.toArena = function (id) {
  var Ar = CFG.ARENA;
  Game.resetStatus(id);
  A.setPos(id, [Ar.x - Ar.r + 4, Ar.y + 1, Ar.z + 0.5 + U.rand(-1.5, 1.5)]);
  A.stop(id);
  A.fly(id, 'アリーナ  ダミーに技を試そう', '#ffcc88', 900);
};

Game.toggleZone = function (id) {
  if (Game.inLobby(id)) Game.toArena(id); else Game.toLobby(id);
};

/* ---------------------------------------------------------------------
 * ロビー / アリーナの自動生成（1tickあたりのジョブ数を制限して負荷分散）
 * ------------------------------------------------------------------- */
Game._discJobs = function (cx, y, cz, r, block) {
  for (var dz = -r; dz <= r; dz++) {
    (function (dz) {
      var half = Math.floor(Math.sqrt(r * r - dz * dz));
      Game.queue.push(function () { A.rect(cx - half, y, cz + dz, cx + half, y, cz + dz, block); });
    })(dz);
  }
};

Game._ringJobs = function (cx, y, cz, r, h, block, skip) {
  var n = Math.ceil(r * 6.3), seen = {};
  for (var i = 0; i < n; i++) {
    var a = (i / n) * Math.PI * 2;
    var x = Math.round(cx + Math.cos(a) * r), z = Math.round(cz + Math.sin(a) * r), k = x + ',' + z;
    if (seen[k] || (skip && skip(x, z))) continue;
    seen[k] = true;
    (function (x, z) { Game.queue.push(function () { A.rect(x, y, z, x, y + h - 1, z, block); }); })(x, z);
  }
};

Game.queueBuild = function () {
  var L = CFG.LOBBY, Ar = CFG.ARENA, N = Game.names;
  Game.queue = [];
  /* ロビー */
  Game._discJobs(L.x, L.y - 2, L.z, L.r, N.floor);
  Game._discJobs(L.x, L.y - 1, L.z, L.r, N.lobby);
  Game._ringJobs(L.x, L.y, L.z, L.r, 2, N.rim, function (x, z) { return x > L.x + L.r - 2 && Math.abs(z - L.z) <= 3; });
  /* 橋 */
  Game.queue.push(function () {
    A.rect(L.x + L.r - 1, L.y - 1, L.z - 2, Ar.x - Ar.r + 2, L.y - 1, L.z + 2, N.floor);
    A.rect(L.x + L.r - 1, L.y, L.z - 3, Ar.x - Ar.r + 2, L.y, L.z - 3, N.rim);
    A.rect(L.x + L.r - 1, L.y, L.z + 3, Ar.x - Ar.r + 2, L.y, L.z + 3, N.rim);
  });
  /* アリーナ */
  Game._discJobs(Ar.x, Ar.y - 2, Ar.z, Ar.r, N.floor);
  Game._discJobs(Ar.x, Ar.y - 1, Ar.z, Ar.r, N.floor);
  Game._discJobs(Ar.x, Ar.y - 1, Ar.z, 7, N.inner);
  Game._ringJobs(Ar.x, Ar.y, Ar.z, Ar.r, 4, N.rim, function (x, z) { return x < Ar.x - Ar.r + 4 && Math.abs(z - Ar.z) <= 3; });
  /* 遮蔽物の柱 */
  for (var i = 0; i < 6; i++) {
    (function (i) {
      var a = (i / 6) * Math.PI * 2 + 0.5, px = Math.round(Ar.x + Math.cos(a) * 15), pz = Math.round(Ar.z + Math.sin(a) * 15);
      Game.queue.push(function () { A.rect(px, Ar.y, pz, px + 1, Ar.y + 3, pz + 1, N.pillar); });
    })(i);
  }
  /* ダミー用の床タイル(各タイプ色) */
  Game.dummySpots = [];
  for (var t = 0; t < TYPES.length; t++) {
    (function (t) {
      var a = (t / TYPES.length) * Math.PI * 2, cx = Math.round(Ar.x + Math.cos(a) * 11), cz = Math.round(Ar.z + Math.sin(a) * 11);
      Game.dummySpots.push({ type: TYPES[t].id, pos: [cx + 0.5, Ar.y + 1, cz + 0.5] });
      Game.queue.push(function () { A.rect(cx - 1, Ar.y - 1, cz - 1, cx + 1, Ar.y - 1, cz + 1, Fx.blk(TYPES[t].id)); });
    })(t);
  }
  Game.building = true;
  Game.verifyAt = 0;
};

Game.buildStep = function () {
  var t = U.now(), n;
  if (Game.building) {
    n = CFG.BUILD_PER_TICK;
    while (n-- > 0 && Game.queue.length) {
      var job = Game.queue.shift();
      safe(job, null, 'build');
    }
    if (!Game.queue.length) { Game.building = false; Game.verifyAt = t + 1500; }
    return;
  }
  if (!Game.built && Game.verifyAt && t >= Game.verifyAt) {
    var L = CFG.LOBBY, Ar = CFG.ARENA;
    var ok = A.block(L.x, L.y - 1, L.z) !== 'Air' && A.block(Ar.x, Ar.y - 1, Ar.z) !== 'Air';
    if (ok) {
      Game.built = true;
      Dbg.log('[Game] ロビー/アリーナ生成完了');
      Game.spawnMobs();
    } else if (++Game.tries < 6) {
      Dbg.log('[Game] 生成検証に失敗。再試行 ' + Game.tries);
      Game.queueBuild();
    } else {
      Game.verifyAt = 0;
      Dbg.log('[Game] 生成に失敗(チャンク未ロードの可能性)。CFG.LOBBY/ARENA の座標を確認');
    }
  }
};

/* ---------------------------------------------------------------------
 * ダミー(10タイプ) と CPUモブ
 * ------------------------------------------------------------------- */
Game.spawnMobs = function () {
  if (Game.mobsMade) return;
  Game.mobsMade = true;
  var Ar = CFG.ARENA, i;
  for (i = 0; i < Game.dummySpots.length; i++) {
    Mobs.spawn({ kind: 'dummy', type: Game.dummySpots[i].type, pos: Game.dummySpots[i].pos });
  }
  var cpuTypes = ['normal', 'fire', 'grass'];
  for (i = 0; i < cpuTypes.length; i++) {
    var a = (i / cpuTypes.length) * Math.PI * 2 + 0.6;
    Mobs.spawn({ kind: 'cpu', type: cpuTypes[i], pos: [Ar.x + Math.cos(a) * 4 + 0.5, Ar.y + 1, Ar.z + Math.sin(a) * 4 + 0.5] });
  }
};

Game.printDummies = function (id) {
  var a = Mobs.list.map(function (m) {
    var p = m.id ? A.pos(m.id) : m.home;
    return m.label + (m.dead ? '(復活待ち)' : '') + ' @' + (p ? Math.round(p[0]) + ',' + Math.round(p[2]) : '?');
  });
  A.msg(id, 'アリーナのダミー/CPU: ' + (a.join(' / ') || 'なし'), '#cfe8ff');
};

/* ---------------------------------------------------------------------
 * 死亡/落下の監視（onRespawnPlayer が来ない環境でもロビーへ戻す）
 * ------------------------------------------------------------------- */
Game.afterRespawn = function (id) {
  var P = Players[id];
  if (!P) return;
  P.dead = false;
  Eng.purge(id);
  P.ui.mode = 'battle';
  Game.toLobby(id);
  UI.render(P);
  Eng.applyEffects(id);
};

Game.watch = function () {
  var L = CFG.LOBBY;
  for (var id in Players) {
    var P = Players[id], alive = Ent.alive(id);
    if (!alive && !P.dead) { P.dead = true; Eng.purge(id); continue; }
    if (alive && P.dead) { Game.afterRespawn(id); continue; }
    if (alive) {
      var p = A.pos(id);
      if (p && p[1] < L.y - 45) Game.toLobby(id);        // 場外落下
    }
  }
};

/* ---------------------------------------------------------------------
 * Bloxd コールバック
 *   World Code のコールバックは「代入」で定義する(tick = (ms) => {} の形式)。tick は 1秒20回。
 * ------------------------------------------------------------------- */
onPlayerJoin = function (playerId, fromGameReset) {
  safe(function () {
    Game.ensureInit();
    var P = Game.newPlayer(playerId);
    Game.toLobby(playerId);
    if (!Game.built && !Game.building && Game.tries === 0) Game.queueBuild();
    UI.render(P);
    UI.shopBuild(P);
    Eng.applyEffects(playerId);
    A.msg(playerId, '★ 特殊・魔法PvP へようこそ！ まず B キーでメニューを開き、タイプを選んでください', '#ffe070');
    A.msg(playerId, '操作: 技=1〜5番を選んで右クリック / Bキー(or 9番 or !menu)=ステータス配分・技の編成・タイプ変更 / !help', '#cfe8ff');
    A.msg(playerId, 'ロビーは安全地帯(ここで配分・編成を変更)。橋を渡るとアリーナ（10タイプのダミーとCPUモブで試し撃ち）。!arena で直行', '#cfe8ff');
  }, null, 'onPlayerJoin');
};

onPlayerLeave = function (playerId, serverIsShuttingDown) {
  safe(function () {
    Eng.purge(playerId);
    delete Players[playerId];
  }, null, 'onPlayerLeave');
};

onPlayerClick = function (playerId, wasAltClick) {
  safe(function () {
    if (!wasAltClick) return;
    var P = Players[playerId];
    if (!P) return;
    var t = U.now();
    if (t - P.lastClick < 110) return;           // 二重発火の抑止
    P.lastClick = t;
    UI.click(playerId, A.selSlot(playerId));
  }, null, 'onPlayerClick');
};

/* Bキーのショップ画面で「決定」が押された */
onPlayerBoughtShopItem = function (playerId, categoryKey, itemKey, item, userInput) {
  safe(function () { UI.shopBought(playerId, categoryKey, itemKey, item, userInput); }, null, 'onPlayerBoughtShopItem');
};

/* 死亡後の復活地点はロビー(座標配列を返す) */
onRespawnRequest = function (playerId) {
  var L = CFG.LOBBY;
  safe(function () { if (Players[playerId]) { Eng.purge(playerId); Game.resetStatus(playerId); } }, null, 'onRespawnRequest');
  return [L.x + 0.5, L.y + 1, L.z + 0.5];
};

/* 素手/アイテム攻撃のダメージは無効化（ダメージは全て技エンジン経由） */
onPlayerDamagingOtherPlayer = function (attackingPlayer, damagedPlayer, damageDealt, withItem, bodyPartHit, damagerDbId) {
  return 'preventDamage';
};
onPlayerDamagingMob = function (playerId, mobId, damageDealt, withItem) {
  return 'preventDamage';
};

onPlayerChat = function (playerId, chatMessage, channelName) {
  var handled = safe(function () { return UI.chat(playerId, chatMessage); }, false, 'onPlayerChat');
  if (handled) return false;            // コマンドはチャットに流さない
};

/* ワールド保護: ブロック破壊/設置/ドロップを禁止 */
onPlayerChangeBlock = function (playerId, x, y, z, fromBlock, toBlock) { return 'preventChange'; };
onPlayerDropItem = function (playerId, x, y, z, itemName, itemAmount, fromIdx) { return 'preventDrop'; };

/* ホットバーの技アイテムを動かせないようにする */
onPlayerMoveItemOutOfInventory = function () { return 'preventChange'; };
onPlayerMoveInvenItem = function () { return 'preventChange'; };
onPlayerMoveItemIntoIdxs = function () { return 'preventChange'; };
onPlayerSwapInvenSlots = function () { return 'preventChange'; };
onPlayerMoveInvenItemWithAmt = function () { return 'preventChange'; };

onClose = function (serverIsShuttingDown) {
  safe(Mesh.clearAll, null, 'onClose');
};

tick = function (ms) {
  Game.ensureInit();
  var t = U.now();
  safe(Game.buildStep, null, 'buildStep');
  Eng.update();
  safe(UI.shopPump, null, 'shopPump');
  Game.watchN++;
  if (Game.watchN % 6 === 0) safe(Game.watch, null, 'watch');
  if (t - Game.lastCdSync >= 500) { Game.lastCdSync = t; safe(UI.syncCooldowns, null, 'syncCd'); }
  /* ホットバーが崩れても5秒ごとに復元 */
  if (t - Game.lastHotbar >= 5000) {
    Game.lastHotbar = t;
    for (var id in Players) if (Players[id].ui.mode === 'battle') safe(function () { UI.renderBattle(Players[id]); }, null, 'hotbar');
  }
};
