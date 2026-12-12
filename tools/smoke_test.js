/* =====================================================================
 * smoke_test.js — ビルド成果物をモックの Bloxd api 上で実際に動かして検証する
 *
 *  1. データ検証   相性表(仕様と一致/無効なし) / 50技の内訳 / ランクCT範囲 / 威力・範囲の定義
 *  2. 全技の発動   全52技を発射(ダミー/PvP相手に命中) → 実行時エラーが0であること
 *  3. UI           全メニュー画面の遷移・ステータス振り(合計500固定)・編成
 *  4. メッシュ     大量生成しても400/380を超えない・TTLで全消滅・deleteEntityの漏れ無し
 *  5. 耐障害       api が全部例外を投げても/存在しなくても落ちない
 *  6. 2モード      メッシュ: entity(createEntity有り) と block(無し) の両方
 *  7. ショップ(B)  Shop API 経由の配分・編成・タイプ変更・ロビー限定ゲート
 * ===================================================================== */
'use strict';
var vm = require('vm');

/* ---- 仕様書の相性表(コードとは独立に再掲して突き合わせる) ---- */
var SPEC_JP = {
  'ノーマル': 'normal', 'ほのお': 'fire', 'みず': 'water', 'くさ': 'grass', 'でんき': 'electric',
  'こおり': 'ice', 'いわ': 'rock', 'はがね': 'steel', 'あく': 'dark', 'ゴースト': 'ghost'
};
var SPEC_CHART = {
  'ノーマル': { se: [], nve: ['いわ', 'はがね'] },
  'ほのお':   { se: ['くさ', 'こおり', 'はがね'], nve: ['ほのお', 'みず', 'いわ'] },
  'みず':     { se: ['ほのお', 'いわ'], nve: ['みず', 'くさ'] },
  'くさ':     { se: ['みず', 'いわ', 'あく'], nve: ['ほのお', 'くさ', 'はがね'] },
  'でんき':   { se: ['みず', 'はがね'], nve: ['くさ', 'でんき', 'いわ'] },
  'こおり':   { se: ['くさ', 'いわ', 'あく'], nve: ['ほのお', 'みず', 'こおり', 'はがね'] },
  'いわ':     { se: ['ほのお', 'こおり', 'でんき'], nve: ['いわ', 'はがね'] },
  'はがね':   { se: ['こおり', 'いわ', 'ゴースト'], nve: ['ほのお', 'みず', 'でんき', 'はがね'] },
  'あく':     { se: ['ゴースト', 'ノーマル'], nve: ['あく', 'はがね'] },
  'ゴースト': { se: ['ゴースト', 'ノーマル'], nve: ['あく'] }
};

/* ------------------------------------------------------------------ */
function makeWorld(opts) {
  var W = {
    T: 1000000, players: {}, ents: {}, nextEnt: 1, blocks: {}, calls: {}, msgs: [],
    items: {}, shop: {}, meshCreated: 0, meshDeleted: 0, maxEnts: 0, setBlockCalls: 0,
    badItems: opts.badItems || {}
  };
  function key(x, y, z) { return Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z); }
  function ent(id) { return W.players[id] || W.ents[id] || null; }
  var impl = {
    getPlayerIds: function () { return Object.keys(W.players); },
    getPosition: function (id) { var e = ent(id); return e ? e.pos.slice() : null; },
    setPosition: function (id, x, y, z) { var e = ent(id); if (e) e.pos = [x, y, z]; },
    getPlayerFacingInfo: function (id) { var e = W.players[id]; return { camPos: [e.pos[0], e.pos[1] + 1.6, e.pos[2]], dir: e.dir.slice() }; },
    getHealth: function (id) { var e = ent(id); return e ? e.hp : null; },
    getMaxHealth: function (id) { return 100; },
    setHealth: function (id, v) { var e = ent(id); if (e) e.hp = v; },
    applyHealthChange: function (id, d) {
      if (d !== Math.round(d)) throw new Error('applyHealthChange は整数のみ: ' + d);
      var e = W.players[id]; if (e) e.hp = Math.max(0, Math.min(100, e.hp + d)); return !!(e && e.hp <= 0);
    },
    getBlockSolidity: function (x, y, z) { return (W.blocks[key(x, y, z)] || 'Air') !== 'Air'; },
    configureShopCategory: function (c, cfg) { W.shopCats = W.shopCats || {}; W.shopCats[c] = cfg; },
    createShopItemForPlayer: function (id, cat, k, item) {
      if (!item || !item.image) throw new Error('shop item needs image');
      (W.shop[id] = W.shop[id] || {})[cat + '/' + k] = item;
    },
    openShop: function (id, toggle) { W.shopOpened = (W.shopOpened || 0) + 1; },
    sendOverShopInfo: function (id, t) { W.shopInfo = t; W.msgs.push(t); },
    applyImpulse: function (id, x, y, z) { var e = ent(id); if (e) e.pos = [e.pos[0] + x * 0.05, e.pos[1], e.pos[2] + z * 0.05]; },
    setVelocity: function () {},
    applyEffect: function () {},
    sendMessage: function (id, t) { W.msgs.push(t); },
    broadcastMessage: function (t) { W.msgs.push(t); },
    sendFlyingMiddleMessage: function (id, arr, dist) { if (!Array.isArray(arr) || typeof dist !== 'number') throw new Error('flying msg 形式'); W.msgs.push(arr[0].str); },
    broadcastSound: function (n, v, r, pos) { if (pos !== undefined && !(pos && pos.playerIdOrPos)) throw new Error('posSettings は {playerIdOrPos} 形式'); },
    getEntityName: function (id) { return 'P' + id; },
    getBlock: function (x, y, z) { return W.blocks[key(x, y, z)] || 'Air'; },
    setBlock: function (x, y, z, n) { W.setBlockCalls++; if (n === 'Air') delete W.blocks[key(x, y, z)]; else W.blocks[key(x, y, z)] = n; },
    setBlockRect: function (a, b, n) {
      for (var x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++)
        for (var y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++)
          for (var z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++) impl.setBlock(x, y, z, n);
    },
    blockNameToBlockId: function (n) { return ['Stone', 'Marble', 'Glass', 'Cobblestone', 'Ice', 'Obsidian', 'Gold Block', 'Diamond Block', 'Iron Block', 'Sand', 'Dirt', 'Bedrock', 'Grass Block', 'Oak Leaves'].indexOf(n) >= 0 ? 5 : 0; },
    setItemSlot: function (id, slot, name, amt, attrs) {
      if (W.badItems[name]) throw new Error('bad item ' + name);
      W.items[id + ':' + slot] = { name: name, amt: amt, attrs: attrs };
    },
    getSelectedInventorySlotI: function (id) { return W.players[id].sel; },
    attemptSpawnMob: function (type, x, y, z) {
      var id = 'm' + (W.nextEnt++);
      W.ents[id] = { pos: [x, y, z], hp: 20, mob: true };
      return id;
    },
    despawnMob: function (id) {
      if (W.ents[id]) { if (W.ents[id].mesh) W.meshDeleted++; delete W.ents[id]; }
    }
  };
  if (opts.entityMesh) {
    impl.createEntity = function (pos, o) {
      var id = 'e' + (W.nextEnt++);
      W.ents[id] = { pos: pos.slice(), hp: 1, mesh: true, o: o };
      W.meshCreated++;
      var n = Object.keys(W.ents).length;
      if (n > W.maxEnts) W.maxEnts = n;
      return id;
    };
  }
  var api = {};
  Object.keys(impl).forEach(function (k) {
    api[k] = function () {
      W.calls[k] = (W.calls[k] || 0) + 1;
      if (opts.hostile) throw new Error('hostile api ' + k);
      return impl[k].apply(null, arguments);
    };
  });
  if (opts.missing) opts.missing.forEach(function (k) { delete api[k]; });
  W.api = api;
  W.addPlayer = function (id, pos, dir) {
    W.players[id] = { pos: pos.slice(), hp: 100, dir: dir || [0, 0, 1], sel: 0 };
  };
  return W;
}

function seededMath(seed) {
  var s = seed;
  var m = Object.create(Math);
  m.random = function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  return m;
}

function load(code, W) {
  var ctx = {
    api: W.api, console: { log: function () {} }, Math: seededMath(12345),
    Date: { now: function () { return W.T; } }, JSON: JSON, parseInt: parseInt, isNaN: isNaN, Object: Object, Array: Array, String: String, Number: Number, Error: Error
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'dist_world_code.js' });
  ctx.__tick = function (n) { for (var i = 0; i < n; i++) { W.T += 33; vm.runInContext('tick()', ctx); } };
  ctx.__eval = function (s) { return vm.runInContext(s, ctx); };
  return ctx;
}

/* ------------------------------------------------------------------ */
function run(code) {
  var failures = [], notes = [];
  function check(cond, msg) { if (!cond) failures.push(msg); }

  /* ===== モード別の通し検証 ===== */
  [{ name: 'entity', entityMesh: true }, { name: 'block', entityMesh: false }].forEach(function (mode) {
    var W = makeWorld({ entityMesh: mode.entityMesh, badItems: { 'Compass': true } });
    var c = load(code, W);
    var tag = '[' + mode.name + '] ';

    /* --- コールバックの存在 --- */
    ['tick', 'onPlayerJoin', 'onPlayerLeave', 'onPlayerClick', 'onRespawnRequest', 'onPlayerChat', 'onPlayerDamagingOtherPlayer', 'onPlayerBoughtShopItem', 'onPlayerMoveInvenItem'].forEach(function (f) {
      check(c.__eval('typeof ' + f) === 'function', tag + f + ' が未定義');
    });

    /* --- 1. データ検証 --- */
    if (mode.name === 'entity') {
      var types = c.__eval('TYPE_IDS');
      check(types.length === 10, '単タイプ: 10タイプであること');
      Object.keys(SPEC_CHART).forEach(function (a) {
        Object.keys(SPEC_CHART).forEach(function (d) {
          var exp = SPEC_CHART[a].se.indexOf(d) >= 0 ? 2.0 : (SPEC_CHART[a].nve.indexOf(d) >= 0 ? 0.5 : 1.0);
          var got = c.__eval('Chart.mult("' + SPEC_JP[a] + '","' + SPEC_JP[d] + '")');
          check(got === exp, '相性 ' + a + '→' + d + ' 期待' + exp + ' 実際' + got);
          check(got > 0, '無効(0倍)が存在: ' + a + '→' + d);
        });
      });
      check(c.__eval('Chart.STAB') === 1.5, 'タイプ一致は1.5倍');
      check(c.__eval('CFG.STAT_TOTAL') === 500, '合計500pt');
      var cnt = c.__eval('(function(){var o={};Moves.list.forEach(function(m){var k=m.type;o[k]=o[k]||{};o[k][m.cat]=(o[k][m.cat]||0)+(m.rank!=="SS"?1:0);});return JSON.stringify(o);})()');
      var per = JSON.parse(cnt), total = 0;
      Object.keys(per).forEach(function (t) {
        var p = per[t];
        check(p.phys === 2 && p.spec === 1 && p.atkMagic === 1 && p.support === 1, t + ' の内訳が 物理2/特殊1/攻撃魔法1/補助魔法1 ではない: ' + JSON.stringify(p));
        total += (p.phys || 0) + (p.spec || 0) + (p.atkMagic || 0) + (p.support || 0);
      });
      check(total === 50, '初期50技 (実際 ' + total + ')');
      var ss = c.__eval('Moves.list.filter(function(m){return m.rank==="SS";}).length');
      check(ss >= 1 && ss <= 2, 'SS技が1〜2個 (実際 ' + ss + ')');
      check(c.__eval('Moves.byId.i_zero.name') === 'ぜったいれいど' && c.__eval('Moves.byId.i_zero.kind') === 'ohko', 'ぜったいれいど');
      var rk = c.__eval('JSON.stringify(RANKS)'); var R = JSON.parse(rk);
      check(R.C.ct[0] === 3 && R.C.ct[1] === 5 && R.B.ct[0] === 6 && R.B.ct[1] === 10 && R.A.ct[0] === 11 && R.A.ct[1] === 18 &&
            R.S.ct[0] === 20 && R.S.ct[1] === 30 && R.SS.ct[0] === 35 && R.SS.ct[1] === 50, 'ランクCT範囲が仕様と不一致');
      var bad = c.__eval('Moves.list.filter(function(m){return typeof m.range!=="number"||typeof m.power!=="number"||!m.desc;}).length');
      check(bad === 0, '全技に power/range/desc がある');
      var kinds = JSON.parse(c.__eval('JSON.stringify(Object.keys(Kinds))'));
      check(kinds.length >= 15, '挙動型が15種以上 (実際 ' + kinds.length + ')');
      var used = JSON.parse(c.__eval('JSON.stringify((function(){var o={};Moves.list.forEach(function(m){o[m.kind]=1;});return Object.keys(o);})())'));
      check(used.length >= 15, '初期技で使っている挙動型が15種以上 (実際 ' + used.length + ')');
      check(c.__eval('Dbg.errors.length') === 0, '技定義の登録エラー: ' + c.__eval('Dbg.errors.join(" | ")'));
      var passives = c.__eval('JSON.stringify(TYPES.map(function(t){return Object.keys(t.passive).filter(function(k){return k!=="name"&&k!=="desc";});}))');
      check(JSON.parse(passives).every(function (a) { return a.length >= 1; }), '全タイプに固有パッシブ');
    }

    /* --- 参加 + 地形生成 --- */
    W.addPlayer('p1', [0.5, 151, 0.5], [1, 0, 0]);
    c.onPlayerJoin('p1', false);
    W.addPlayer('p2', [40, 151, 0.5], [0, 0, 1]);
    c.onPlayerJoin('p2', false);
    c.__tick(260);
    check(c.__eval('Game.built') === true, tag + 'ロビー/アリーナ生成が完了しない');
    check(c.__eval('Mobs.list.length') === 13, tag + 'ダミー10+CPU3 (実際 ' + c.__eval('Mobs.list.length') + ')');
    check(c.__eval('Mobs.list.filter(function(m){return !m.dead;}).length') === 13, tag + 'モブが全て生存していない');
    check(c.__eval('Mesh.mode') === mode.name, tag + 'メッシュモード ' + c.__eval('Mesh.mode'));
    check(W.items['p1:8'] && W.items['p1:8'].name === 'Stick', tag + '無効アイテム(Compass)のフォールバック(Stick)が働いていない: ' + JSON.stringify(W.items['p1:8']));

    /* --- 2. 全技の発動 --- */
    var ids = c.__eval('Moves.ids()');
    var P1 = c.__eval('Players.p1');
    var dummyPos = c.__eval('JSON.stringify(Mobs.list.map(function(m){return m.home;}))');
    var homes = JSON.parse(dummyPos);
    var hitDummies = 0;
    ids.forEach(function (mid, idx) {
      var h = homes[idx % 10];
      W.players.p1.pos = [h[0] - 5, h[1], h[2]];
      W.players.p1.dir = [1, 0, 0];
      W.players.p1.hp = 100;
      /* PvP相手を射線上に */
      W.players.p2.pos = [h[0] - 1.2, h[1], h[2] + 0.4];
      W.players.p2.hp = 100;
      c.__eval('Players.p1.type = "' + c.__eval('Moves.byId["' + mid + '"].type') + '"');
      c.__eval('Players.p1.ui.mode = "battle"; Loadout.equip(Players.p1, 0, "' + mid + '"); Players.p1.cd = {}; Players.p1.ui.mode="battle";');
      W.players.p1.sel = 0;
      var before = c.__eval('Mobs.list.reduce(function(a,m){return a+m.hp;},0)');
      var beforeP2 = W.players.p2.hp;
      c.onPlayerClick('p1', true);
      c.__tick(90);
      var after = c.__eval('Mobs.list.reduce(function(a,m){return a+m.hp;},0)');
      var cdSet = c.__eval('Players.p1.cd["' + mid + '"] > 0');
      check(cdSet, tag + mid + ' のCTが設定されない(発動失敗)');
      var mv = JSON.parse(c.__eval('JSON.stringify(Moves.byId["' + mid + '"])'));
      if (after < before || W.players.p2.hp < beforeP2) hitDummies++;
      else if (mv.cat !== 'support' || mv.kind === 'warp' || mv.kind === 'freeze') {
        if (mv.kind === 'warp') return;
        if (mv.kind === 'freeze' && W.msgs.slice(-12).some(function (m) { return m.indexOf('拘束') >= 0; })) return;
        notes.push(tag + mid + ' は命中しなかった(ダミーの位置/弾道の都合)');
      }
      /* 満タンに戻す */
      W.players.p2.hp = 100;
    });
    check(hitDummies >= 30, tag + '命中した技が少なすぎる (' + hitDummies + '/' + ids.length + ')');

    /* --- ダメージ計算: タイプ一致×相性 --- */
    c.__tick(260);   // 倒れたダミーの復活を待つ
    c.__eval('Mobs.list.forEach(function(m){m.hp=m.max;});');
    check(c.__eval('Mobs.list.filter(function(m){return m.dead;}).length') === 0, tag + 'ダミーが復活しない');
    c.__eval('Players.p1.type="fire"; Players.p1.stats=StatUtil.copy(STAT_PRESETS.balance);');
    W.players.p1.pos = [homes[0][0] - 3, homes[0][1], homes[0][2]];
    W.players.p1.dir = [1, 0, 0];
    var d_grass = c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="grass";})[0];var id=m.id;var hp0=m.hp;' +
      'Eng.refresh();Combat.hit("p1",id,Moves.byId.f_dash,100,{kb:0,quiet:true});return hp0-m.hp;})()');
    var d_water = c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="water";})[0];var id=m.id;var hp0=m.hp;' +
      'Combat.hit("p1",id,Moves.byId.f_dash,100,{kb:0,quiet:true});return hp0-m.hp;})()');
    var d_norm = c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="normal"&&m.kind==="dummy";})[0];var id=m.id;var hp0=m.hp;' +
      'Combat.hit("p1",id,Moves.byId.f_dash,100,{kb:0,quiet:true});return hp0-m.hp;})()');
    check(d_grass / d_norm > 1.8 && d_grass / d_norm < 2.2, tag + 'ほのお→くさ 抜群2倍 (比 ' + (d_grass / d_norm).toFixed(2) + ')');
    check(d_water / d_norm > 0.45 && d_water / d_norm < 0.56, tag + 'ほのお→みず 半減 (比 ' + (d_water / d_norm).toFixed(2) + ')');

    /* --- 3. UI --- */
    c.__eval('Players.p1.ui.mode="battle"; UI.render(Players.p1);');
    var clickSeq = [[0], [0], [5], [6], [7], [8], [8], [1], [0], [1], [5], [6], [7], [8], [8], [2], [0], [5], [8], [3], [4], [5], [6], [8]];
    W.players.p1.pos = [0.5, 151, 0.5];
    c.onPlayerChat('p1', '!hotbar', 'g');
    check(c.__eval('Players.p1.ui.mode') === 'main', tag + '!hotbar でホットバーメニューに入れない');
    clickSeq.forEach(function (s) { W.players.p1.sel = s[0]; c.onPlayerClick('p1', true); W.T += 200; });
    check(c.__eval('Players.p1.ui.mode') === 'battle', tag + 'UI遷移の後に戦闘画面に戻っていない (' + c.__eval('Players.p1.ui.mode') + ')');
    /* ステータス振り: 合計500固定 */
    c.__eval('Players.p1.ui.mode="stats"; UI.render(Players.p1);');
    for (var i = 0; i < 40; i++) { W.players.p1.sel = i % 6; if (i === 20) { W.players.p1.sel = 6; } W.T += 200; c.onPlayerClick('p1', true); }
    var sum = c.__eval('StatUtil.sum(Players.p1.stats)');
    check(sum <= 500, tag + 'ステータス合計が500超過: ' + sum);
    c.__eval('Players.p1.stats.hp=10;Players.p1.stats.atk=0;');
    var cmd = ['!help', '!menu', '!status', '!stat atk 200', '!stat hp 9999', '!preset tank', '!preset balance', '!type fire', '!moves', '!moves fire',
               '!moves 物理', '!equip 2 f_sky', '!equip 9 zzz', '!lobby', '!arena', '!cd', '!dummies', '!mesh', '!debug', '!clear', '!unknown'];
    cmd.forEach(function (m) { W.T += 300; c.onPlayerChat('p1', m, 'global'); });
    sum = c.__eval('StatUtil.sum(Players.p1.stats)');
    check(sum <= 500 && sum >= 0, tag + 'チャットコマンド後のステータス合計 ' + sum);
    check(c.__eval('Players.p1.slots[1]') === 'f_sky', tag + '!equip が反映されない');
    check(c.onPlayerDamagingOtherPlayer('p1', 'p2', 5, 'x') === 'preventDamage', tag + '素手ダメージを無効化していない');

    /* --- 4. メッシュ上限 --- */
    W.players.p1.pos = [0.5, 151, 0.5];
    c.__eval('Eng.refresh();');
    var maxSeen = 0;
    for (var burst = 0; burst < 30; burst++) {
      c.__eval('for (var i=0;i<60;i++){ Mesh.spawn({pos:[ (i%10)-5+0.5, 152+ (i%7), (i%9)-4+0.5 ], block:"Stone", size:0.4, ttl:' + (2000 + burst * 100) + ', prio:' + (burst % 3) + '}); }');
      c.__tick(1);
      var n = c.__eval('Mesh.h.length');
      if (n > maxSeen) maxSeen = n;
    }
    check(maxSeen <= 400, tag + 'メッシュが400を超えた: ' + maxSeen);
    check(c.__eval('Mesh.h.length') <= (mode.name === 'entity' ? 380 : 110), tag + 'メッシュがHARD/BLOCK上限を超過: ' + c.__eval('Mesh.h.length'));
    check(c.__eval('Mesh.isLight()') === true || c.__eval('Mesh.h.length') < 300, tag + '300超過で軽量化が有効にならない');
    if (mode.name === 'entity') check(W.maxEnts <= 400 + 20, tag + '実エンティティ数が上限超過: ' + W.maxEnts);
    /* hideDist: 遠方(プレイヤーから50ブロック超)には作らない */
    var farBefore = c.__eval('Mesh.h.length');
    c.__eval('Mesh.spawn({pos:[0.5,152,300], block:"Stone", ttl:1000, prio:2})');
    check(c.__eval('Mesh.h.length') === farBefore, tag + 'hideDist外にメッシュを生成した');
    /* TTL: 10秒後には全消滅し deleteEntity も漏れ無し */
    c.__tick(400);
    check(c.__eval('Mesh.h.length') === 0, tag + 'TTL後にメッシュが残っている: ' + c.__eval('Mesh.h.length') + ' / ' + c.__eval('Mesh.report()'));
    if (mode.name === 'entity') check(W.meshCreated === W.meshDeleted, tag + 'deleteEntity漏れ: 生成' + W.meshCreated + ' 削除' + W.meshDeleted);
    else {
      var fxBlocks = Object.keys(W.blocks).filter(function (k) { return false; }).length;
      check(Object.keys(c.__eval('Mesh.cells')).length === 0, tag + 'ブロック代替描画のセルが残っている');
    }
    check(c.__eval('Proj.list.length') === 0 && c.__eval('Fam.list.length') === 0 && c.__eval('Zone.list.length') === 0 && c.__eval('Sched.q.length') === 0,
      tag + '弾/使い魔/陣/スケジューラが残留 P' + c.__eval('Proj.list.length') + ' F' + c.__eval('Fam.list.length') + ' Z' + c.__eval('Zone.list.length') + ' S' + c.__eval('Sched.q.length'));

    /* --- 5. 一撃必殺/バリア/拘束の挙動 --- */
    c.__eval('Players.p1.type="ice"; Loadout.equip(Players.p1,0,"i_zero"); Players.p1.cd={}; Players.p1.ui.mode="battle";');
    W.players.p1.pos = [homes[0][0] - 6, homes[0][1], homes[0][2]];
    W.players.p1.dir = [1, 0, 0]; W.players.p1.sel = 0; W.players.p1.hp = 100;
    W.players.p2.pos = [homes[0][0] - 1, homes[0][1], homes[0][2] + 8]; // 射線外
    c.__eval('Mobs.list.forEach(function(m){m.hp=m.max;});');
    c.onPlayerClick('p1', true);
    c.__tick(80);
    var killed = c.__eval('Mobs.list.filter(function(m){return m.dead;}).length');
    check(killed >= 1, tag + 'ぜったいれいどがダミーを倒さない');
    c.__tick(200);
    check(c.__eval('Mobs.list.filter(function(m){return m.dead;}).length') === 0, tag + 'ダミーが復活しない');

    /* 氷漬けの拘束 */
    c.__eval('Loadout.equip(Players.p1,0,"i_freeze"); Players.p1.cd={};');
    var m0 = c.__eval('Mobs.list[0].id');
    W.players.p1.pos = [homes[0][0] - 5, homes[0][1], homes[0][2]];
    c.onPlayerClick('p1', true);
    c.__tick(5);
    check(c.__eval('Status.isBound("' + m0 + '")') === true, tag + '氷漬けで拘束されない');
    c.__tick(200);
    check(c.__eval('Status.isBound("' + m0 + '")') === false, tag + '拘束が解除されない');

    /* --- 7. Bキー(ショップ)メニュー --- */
    var sh = W.shop.p1 || {};
    ['Stats/stat_hp', 'Stats/stat_atk', 'Stats/stat_spd', 'Stats/stat_preset', 'Moves/slot_0', 'Moves/slot_4', 'Moves/slot_default', 'Type/type_sel', 'Info/info_status', 'Info/info_warp']
      .forEach(function (k) { check(!!sh[k], tag + 'ショップ項目が無い: ' + k); });
    check(W.shopCats && W.shopCats.Stats && W.shopCats.Moves && W.shopCats.Type, tag + 'ショップカテゴリ未設定');
    check(sh['Moves/slot_0'] && sh['Moves/slot_0'].userInput.type === 'dropdown' && sh['Moves/slot_0'].userInput.dropdownOptions.length === 52, tag + '編成ドロップダウンが全52技でない');
    check(sh['Stats/stat_hp'].userInput.type === 'dropdown' && sh['Stats/stat_hp'].userInput.dropdownOptions.indexOf('+10') >= 0 && sh['Stats/stat_hp'].canBuy === true, tag + 'ステータス入力欄の定義');
    var totalChars = Object.keys(sh).reduce(function (a, k) { return a + JSON.stringify(sh[k]).length; }, 0);
    var maxItem = Object.keys(sh).reduce(function (a, k) { return Math.max(a, JSON.stringify(sh[k]).length); }, 0);
    check(maxItem < 3500, tag + 'ショップ項目1つが大きすぎる(' + maxItem + '文字)');
    notes.push(tag + 'ショップ項目数 ' + Object.keys(sh).length + ' / 合計 ' + totalChars + '文字 / 最大 ' + maxItem + '文字');
    var opened0 = W.shopOpened || 0;
    c.onPlayerChat('p1', '!menu', 'g');
    check((W.shopOpened || 0) > opened0, tag + '!menu でショップ(Bキー画面)が開かない');
    c.__eval('Players.p1.ui.mode="battle";');
    W.players.p1.pos = [0.5, 151, 0.5];                       // ロビー
    c.__eval('Players.p1.stats = StatUtil.copy(STAT_PRESETS.balance);');
    function buy(cat, key, input) { c.onPlayerBoughtShopItem('p1', cat, key, {}, input); }
    function stat(k) { return c.__eval('Players.p1.stats.' + k); }
    buy('Stats', 'stat_atk', '+20');                          // プール0なので増えない
    check(stat('atk') === 83, tag + 'プール0でステータスが増えた: ' + stat('atk'));
    buy('Stats', 'stat_hp', '-25'); buy('Stats', 'stat_hp', '-5'); buy('Stats', 'stat_hp', '-1'); buy('Stats', 'stat_hp', '-1'); buy('Stats', 'stat_hp', '-1'); // 83→50
    check(stat('hp') === 50, tag + 'ショップで HP を減らせない: ' + stat('hp'));
    buy('Stats', 'stat_atk', '+10'); buy('Stats', 'stat_atk', '+10');
    check(stat('atk') === 103, tag + 'ショップで +20 できない: ' + stat('atk'));
    buy('Stats', 'stat_atk', '-1'); buy('Stats', 'stat_atk', '-1'); buy('Stats', 'stat_atk', '-1');
    check(stat('atk') === 100, tag + 'ショップで -3 できない: ' + stat('atk'));
    buy('Stats', 'stat_def', '120');
    check(stat('def') === 84, tag + '絶対値入力で値が変わった(+/-のみ受け付ける)');
    for (var q = 0; q < 12; q++) buy('Stats', 'stat_spa', '+50');
    check(c.__eval('StatUtil.sum(Players.p1.stats)') <= 500, tag + 'ショップ操作で合計500超過');
    buy('Stats', 'stat_preset', 'tank : 耐久特化');
    check(stat('hp') === 190 && stat('spd') === 0, tag + 'プリセット tank が適用されない');
    check(c.__eval('StatUtil.sum(Players.p1.stats)') === 500, tag + 'プリセット後の合計が500でない');
    var lab = c.__eval('UI.moveLabel(Moves.byId.f_sky)');
    buy('Moves', 'slot_2', lab);
    check(c.__eval('Players.p1.slots[2]') === 'f_sky', tag + 'ショップで枠3に f_sky を装備できない');
    buy('Moves', 'slot_4', lab);
    check(c.__eval('Players.p1.slots[4]') === 'f_sky' && c.__eval('Players.p1.slots.filter(function(x){return x==="f_sky";}).length') === 1, tag + '同じ技の入れ替えが働かない');
    buy('Moves', 'slot_default', undefined);
    check(c.__eval('Players.p1.slots.join(",")') === c.__eval('Moves.defaultLoadout(Players.p1.type).join(",")'), tag + '標準編成に戻らない');
    buy('Type', 'type_sel', c.__eval('UI._typeLabel(TYPE_BY_ID.grass)'));
    check(c.__eval('Players.p1.type') === 'grass', tag + 'ショップでタイプ変更できない');
    check(c.__eval('Players.p1.slots[0]') === 'g_combo', tag + 'タイプ変更後の標準編成');
    c.__tick(30);
    check((W.shop.p1['Type/type_sel'].customTitle || '').indexOf('くさ') >= 0, tag + 'タイプ変更後にショップ表示が更新されない');
    /* ロビー限定ゲート(アリーナ内では変更不可) */
    W.players.p1.pos = [60, 151, 0];
    buy('Stats', 'stat_hp', '-50');
    check(stat('hp') === 190, tag + 'アリーナでステータスが変更できてしまう');
    buy('Moves', 'slot_1', lab);
    check(c.__eval('Players.p1.slots[1]') !== 'f_sky', tag + 'アリーナで技の編成ができてしまう');
    buy('Type', 'type_sel', c.__eval('UI._typeLabel(TYPE_BY_ID.fire)'));
    check(c.__eval('Players.p1.type') === 'grass', tag + 'アリーナでタイプ変更できてしまう');
    c.onPlayerChat('p1', '!stat atk 5', 'g');
    check(stat('atk') === 60, tag + 'アリーナで !stat が効いてしまう');
    buy('Info', 'info_status', undefined);
    c.onPlayerBoughtShopItem('nobody', 'Stats', 'stat_hp', {}, '5');
    W.players.p1.pos = [0.5, 151, 0.5];
    /* ホットバーの固定・復活地点 */
    check(c.onPlayerMoveInvenItem('p1', 0, 1, 1, 1) === 'preventChange', tag + 'ホットバー移動を禁止していない');
    var rr = c.onRespawnRequest('p1');
    check(Array.isArray(rr) && rr.length === 3 && Math.abs(rr[0]) < 2, tag + '復活地点が不正: ' + JSON.stringify(rr));

    /* 離脱後の後始末 */
    c.onPlayerLeave('p2');
    delete W.players.p2;
    c.__tick(120);
    check(c.__eval('Players.p2') === undefined, tag + '離脱したプレイヤーが残る');
    check(c.__eval('Dbg.errors.length') === 0, tag + '実行時エラー ' + c.__eval('Dbg.errCount') + '件: ' + c.__eval('Dbg.errors.slice(0,3).join("\\n---\\n")'));
    notes.push(tag + 'api呼出し数: ' + Object.keys(W.calls).map(function (k) { return k + ':' + W.calls[k]; }).join(' '));
  });

  /* ===== 6. 耐障害: 全API例外 / 主要APIが存在しない ===== */
  [{ hostile: true, label: '全API例外' },
   { missing: ['createEntity', 'deleteEntity', 'applyHealthChange', 'setBlockRect', 'getMaxHealth', 'broadcastSound', 'sendFlyingMiddleMessage', 'setVelocity', 'getEntityName'], label: '一部API欠落' },
   { missing: ['getPlayerIds', 'getPosition', 'getPlayerFacingInfo', 'setItemSlot', 'getBlock', 'setBlock', 'attemptSpawnMob'], label: '基本API欠落' }].forEach(function (o) {
    var W = makeWorld(o);
    var c = load(code, W);
    var tag = '[耐障害:' + o.label + '] ';
    try {
      W.addPlayer('p1', [0.5, 151, 0.5]);
      c.onPlayerJoin('p1', false);
      c.__tick(60);
      c.onPlayerClick('p1', true);
      c.onPlayerChat('p1', '!menu', 'g');
      c.onRespawnRequest('p1');
      c.__tick(60);
      c.onPlayerLeave('p1');
      c.__tick(10);
    } catch (e) {
      failures.push(tag + '例外で停止: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e));
    }
  });

  var summary = '相性100通り一致 / 50技+SS検証 / 全' + 52 + '技×2モード発動 / UI / メッシュ上限・TTL・hideDist / 耐障害3種';
  return { ok: failures.length === 0, failures: failures, notes: notes, summary: summary };
}

module.exports = { run: run };

if (require.main === module) {
  var fs = require('fs'), path = require('path');
  var r = run(fs.readFileSync(path.join(__dirname, '..', 'dist_world_code.js'), 'utf8'));
  r.notes.forEach(function (n) { console.log('note: ' + n); });
  if (!r.ok) { console.error('FAILED:\n - ' + r.failures.join('\n - ')); process.exit(1); }
  console.log('OK: ' + r.summary);
}
