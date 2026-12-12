/* =====================================================================
 * 特殊・魔法PvP  07_main.js
 *   ゲーム進行 / ロビー・アリーナ自動生成 / ダミー・CPUモブ / Bloxd コールバック
 *
 * ロビー(安全地帯: ダメージ無効) ──橋── 練習場(ダミー)  /  専用コロシアム(円形闘技場) / 大乱闘アリーナ / ランクアリーナ
 * 各会場へは コードブロックのテレポートでも入れる(Mode.venueWatch。座標は CFG.VENUE のコメント参照)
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
  var CB = CFG.COLOSSEUM.BLOCKS;
  for (var bk in CB) {
    Game.names[bk] = 'Stone';
    for (var bi = 0; bi < CB[bk].length; bi++) if (A.blockOk(CB[bk][bi])) { Game.names[bk] = CB[bk][bi]; break; }
  }
  Dbg.log('[Game] init v' + CFG.VERSION + ' meshMode=' + Mesh.mode + ' moves=' + Moves.list.length);
};

/* ---------------------------------------------------------------------
 * プレイヤー状態
 * ------------------------------------------------------------------- */
Game.newPlayer = function (id) {
  var P = {
    id: id, type: 'normal', stats: StatUtil.copy(STAT_PRESETS.balance),
    moves: Moves.initialOwned(), lv: {}, slots: [null, null, null, null, null], cd: {}, shown: [],
    ui: { mode: 'battle', page: 0, filter: 0, target: 0, step: 1, sign: 1, typePage: 0, mvType: null, mvCat: 'all', mvRank: 'all', mvFx: 0, mvSort: 0, mvQuery: '' },
    coins: CFG.ECON.START_COINS, pts: 0, wins: 0, losses: 0, kills: 0, cpuWins: 0, pulls: 0, bestWave: 0,
    mode: 'lobby', queued: false, queuedAt: 0, match: null, col: null, venueCool: 0, streak: 0, lockUntil: 0, leaveAt: 0,
    dirty: false, savedAt: 0, fresh: true,
    dead: false, lastClick: 0
  };
  Loadout.setDefault(P);
  Players[id] = P;
  /* 保存データがあれば上書き(コイン/所持技/技Lv/タイプ/配分/ランク) */
  P.fresh = !Store.load(P);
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
  if (s) { s.burn = null; s.dots = {}; s.reflect = null; s.bindUntil = 0; s.bindPos = null; s.barrier = null; s.buffs = []; s.invuln = 0; }
};

Game.toLobby = function (id) {
  var L = CFG.LOBBY;
  if (Players[id]) { Players[id].leaveAt = 0; Players[id].venueCool = U.now() + 3000; Mode.set(Players[id], 'lobby'); }
  Game.resetStatus(id);
  A.setPos(id, [L.x + 0.5 + U.rand(-3, 3), L.y + 1, L.z + 0.5 + U.rand(-3, 3)]);
  A.stop(id);
  A.fly(id, 'ロビー(安全地帯)', '#aaffcc', 900);
};

Game.toArena = function (id) {
  var Ar = CFG.ARENA;
  if (Players[id] && Players[id].mode !== 'colosseum') Mode.set(Players[id], 'colosseum');
  Game.resetStatus(id);
  A.setPos(id, [Ar.x - Ar.r + 4, Ar.y + 1, Ar.z + 0.5 + U.rand(-1.5, 1.5)]);
  A.stop(id);
  A.fly(id, '練習場  ダミーに技を試そう', '#ffcc88', 900);
};

/* 専用コロシアム(円形闘技場)の西門の前へ */
Game.toColosseum = function (id) {
  var C = CFG.COLOSSEUM.POS;
  if (Players[id] && Players[id].mode !== 'colosseum') Mode.set(Players[id], 'colosseum');
  Game.resetStatus(id);
  A.setPos(id, [C.x - C.r + 4.5, C.y + 1, C.z + 0.5]);
  A.stop(id);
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
  /* 大乱闘アリーナ */
  var B = CFG.MODE.BRAWL, Rk = CFG.MODE.RANKED;
  Game._discJobs(B.x, B.y - 2, B.z, B.r, N.floor);
  Game._discJobs(B.x, B.y - 1, B.z, B.r, N.floor);
  Game._discJobs(B.x, B.y - 1, B.z, 5, N.inner);
  Game._ringJobs(B.x, B.y, B.z, B.r, 4, N.rim);
  for (var bi = 0; bi < 8; bi++) {
    (function (bi) {
      var a = (bi / 8) * Math.PI * 2 + 0.3, px = Math.round(B.x + Math.cos(a) * 12), pz = Math.round(B.z + Math.sin(a) * 12);
      Game.queue.push(function () { A.rect(px, B.y, pz, px + 1, B.y + 3, pz + 1, N.pillar); });
    })(bi);
  }
  /* ランクマッチアリーナ(小さめの闘技場) */
  Game._discJobs(Rk.x, Rk.y - 2, Rk.z, Rk.r, N.floor);
  Game._discJobs(Rk.x, Rk.y - 1, Rk.z, Rk.r, N.floor);
  Game._discJobs(Rk.x, Rk.y - 1, Rk.z, 4, N.inner);
  Game._ringJobs(Rk.x, Rk.y, Rk.z, Rk.r, 4, N.rim);
  Game.coloJobs(N);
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

/* 専用コロシアム: 砂の床 + 中央の紋章(10タイプ色の輪・金の円) + 外壁 + 階段状の観客席 + 東西南北の門と柱 + かがり火 */
Game.coloJobs = function (N) {
  var C = CFG.COLOSSEUM.POS, S = CFG.COLOSSEUM.STANDS, x = C.x, y = C.y, z = C.z, r = C.r, i;
  var gate = function (gx, gz) { return (Math.abs(gz - z) <= 2 && Math.abs(gx - x) > r - 3) || (Math.abs(gx - x) <= 2 && Math.abs(gz - z) > r - 3); };
  Game._discJobs(x, y - 2, z, r + S + 1, N.floor);
  Game._discJobs(x, y - 1, z, r, N.sand);
  Game._discJobs(x, y - 1, z, 3, N.gold);
  Game._ringJobs(x, y - 1, z, 7, 1, N.wall);
  for (i = 0; i < TYPES.length; i++) {
    (function (i) {
      var a = i / TYPES.length * Math.PI * 2, tx = Math.round(x + Math.cos(a) * 5), tz = Math.round(z + Math.sin(a) * 5);
      Game.queue.push(function () { A.rect(tx, y - 1, tz, tx, y - 1, tz, Fx.blk(TYPES[i].id)); });
    })(i);
  }
  /* 外壁(門の所は空ける) と 観客席(外へ行くほど高い) */
  Game._ringJobs(x, y, z, r, 3, N.wall, gate);
  for (var s = 1; s <= S; s++) Game._ringJobs(x, y, z, r + s, 3 + s, s % 2 ? N.stand : N.wall, gate);
  Game._ringJobs(x, y + 3 + S, z, r + S, 1, N.glow, function (gx, gz) { return gate(gx, gz) || (Math.round((gx + gz) * 7) % 5 !== 0); });
  /* 4つの門: 両脇の高い柱 + まぐさ(金) */
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
    var gx = x + d[0] * (r + 1), gz = z + d[1] * (r + 1), ox = d[1] * 3, oz = d[0] * 3;
    Game.queue.push(function () {
      A.rect(gx + ox, y, gz + oz, gx + ox, y + 6, gz + oz, N.pillar);
      A.rect(gx - ox, y, gz - oz, gx - ox, y + 6, gz - oz, N.pillar);
      A.rect(gx - ox, y + 6, gz - oz, gx + ox, y + 6, gz + oz, N.gold);
      A.rect(gx + ox, y + 7, gz + oz, gx + ox, y + 7, gz + oz, N.glow);
      A.rect(gx - ox, y + 7, gz - oz, gx - ox, y + 7, gz - oz, N.glow);
    });
  });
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
    var Co = CFG.COLOSSEUM.POS;
    var ok = A.block(L.x, L.y - 1, L.z) !== 'Air' && A.block(Ar.x, Ar.y - 1, Ar.z) !== 'Air' && A.block(Co.x, Co.y - 1, Co.z) !== 'Air';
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
  /* コロシアムの敵(ザコ/精鋭/ボス)は、挑戦を始めた時にその人専用で出現する(Colo.spawnWave) */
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
  A.healFull(id);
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
    /* ① 保存データを読んでから(セーブアイテムはインベントリにある) ② 全アイテム削除 ③ サバイバル+アドベンチャー化 */
    var P = Game.newPlayer(playerId);
    A.clearInv(playerId);
    A.lobbyMode(playerId);                     // サバイバル+アドベンチャーはバトル参加時(Mode.set)
    A.healFull(playerId);
    Game.toLobby(playerId);
    if (!Game.built && !Game.building && Game.tries === 0) Game.queueBuild();
    Store.save(P, true);                       // 削除したセーブアイテムを書き直す
    UI.render(P);
    UI.shopBuild(P);
    Eng.applyEffects(playerId);
    if (P.fresh) {
      A.msg(playerId, '★ 特殊・魔法PvP へようこそ！ 初回ボーナス ' + Eco.fmt(P.coins) + 'コインで ガチャを引いてみよう', '#ffe070');
    } else {
      A.msg(playerId, '★ おかえり！ セーブデータを読み込んだ  コイン ' + Eco.fmt(P.coins) + ' / ランク ' + Rank.label(P.pts) + ' / 所持技' + P.moves.length, '#ffe070');
    }
    A.msg(playerId, 'Bキー = メニュー: [バトル] ランクマッチ/大乱闘/コロシアム(ソロOK)  [ガチャ]  [技強化]  [技の編成]  [ステータス]  [タイプ]', '#cfe8ff');
    A.msg(playerId, 'ロビーでは手持ちは空。全部 Bキーの画面で操作(開かない時は !menu)。バトル中は 技=1〜5番を選んで右クリック / !help', '#cfe8ff');
  }, null, 'onPlayerJoin');
};

onPlayerLeave = function (playerId, serverIsShuttingDown) {
  safe(function () {
    var P = Players[playerId];
    if (P) { Mode.leave(P); Store.save(P, true); }
    Eng.purge(playerId);
    Head.forget(playerId);
    delete Players[playerId];
    delete Store.last[playerId];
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
/* コロシアムの敵(ゾンビ等)の素の近接攻撃も無効。敵のダメージは技(Mobs.attack / 予告攻撃)だけ */
onMobDamagingPlayer = function (attackingMob, damagedPlayer, damageDealt, withItem) {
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
  safe(Store.saveAll, null, 'onClose.save');
  safe(Mesh.clearAll, null, 'onClose');
};

/* 定期保存(公式コールバック。無い環境でも tick 側で自動保存する) */
doPeriodicSave = function () {
  safe(Store.saveAll, null, 'doPeriodicSave');
};

tick = function (ms) {
  Game.ensureInit();
  var t = U.now();
  safe(Game.buildStep, null, 'buildStep');
  Eng.update();
  safe(Mode.update, null, 'mode');
  safe(Store.pump, null, 'store');
  safe(UI.shopPump, null, 'shopPump');
  Game.watchN++;
  if (Game.watchN % 6 === 0) safe(Game.watch, null, 'watch');
  if (t - Game.lastCdSync >= 500) { Game.lastCdSync = t; safe(UI.syncCooldowns, null, 'syncCd'); }
  /* ホットバーが崩れても5秒ごとに復元 */
  if (t - Game.lastHotbar >= 5000) {
    Game.lastHotbar = t;
    for (var id in Players) if (Players[id].ui.mode === 'battle') safe(function () { UI.renderBattle(Players[id]); }, null, 'hotbar');
  }
  if (t - (Game.lastHead || 0) >= CFG.HEAD.EVERY_MS) { Game.lastHead = t; safe(Head.update, null, 'head'); }
};
