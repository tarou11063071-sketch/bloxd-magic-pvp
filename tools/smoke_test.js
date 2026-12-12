/* =====================================================================
 * smoke_test.js — ビルド成果物をモックの Bloxd api 上で実際に動かして検証する
 *
 *  1. データ検証   相性表(仕様と一致/無効なし) / 50技の内訳 / ランクCT範囲 / 威力・範囲の定義
 *  2. 全技の発動   全500技を発射(ダミー/PvP相手に命中) → 実行時エラーが0であること
 *  3. UI           全メニュー画面の遷移・ステータス振り(合計500固定)・編成
 *  4. メッシュ     大量生成しても400/380を超えない・TTLで全消滅・deleteEntityの漏れ無し
 *  5. 耐障害       api が全部例外を投げても/存在しなくても落ちない
 *  6. 2モード      メッシュ: entity(createEntity有り) と block(無し) の両方
 *  7. ショップ(B)  Shop API 経由の配分・編成・タイプ変更・ロビー限定ゲート
 *  8. 新機能       入室時のインベントリ全削除 / ガチャ3種(排出カテゴリ・ランク確率・10連保証・重複) /
 *                   技レベル(威力・CT・効果時間) / データ保存(再入室で復元・改ざん耐性) /
 *                   ランクマッチ(1vs1・カウントダウン・勝敗pt/coin・離脱) / 大乱闘(キルでコイン) / CPU戦(報酬・CPU攻撃)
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
    getItemSlot: function (id, slot) { var it = W.items[id + ':' + slot]; return it ? { name: it.name, amount: it.amt, attributes: it.attrs } : null; },
    clearInventory: function (id) { Object.keys(W.items).forEach(function (k) { if (k.indexOf(id + ':') === 0) delete W.items[k]; }); },
    setClientOptions: function (id, o) { W.clientOpts = W.clientOpts || {}; W.clientOpts[id] = o; },
    getPlayerDbId: function (id) { return 'db_' + id; },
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

function CFG_ARENA_X() { return 64; }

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
      var cnt = c.__eval('(function(){var o={};Moves.list.forEach(function(m){var k=m.type;o[k]=o[k]||{};o[k][m.cat]=(o[k][m.cat]||0)+1;});return JSON.stringify(o);})()');
      var per = JSON.parse(cnt), total = 0;
      Object.keys(per).forEach(function (t) {
        var p = per[t];
        check(p.phys === 20 && p.spec === 20 && ((p.atkMagic || 0) + (p.support || 0)) === 10 && (p.atkMagic || 0) >= 1 && (p.support || 0) >= 1, t + ' の内訳が 物理20/特殊20/魔法10(攻撃・補助の両方あり) ではない: ' + JSON.stringify(p));
        total += (p.phys || 0) + (p.spec || 0) + (p.atkMagic || 0) + (p.support || 0);
      });
      check(total === 500, '全500技 (実際 ' + total + ')');
      var rk = JSON.parse(c.__eval('JSON.stringify(TYPE_IDS.map(function(t){var o={};Moves.ofType(t).forEach(function(m){o[m.rank]=(o[m.rank]||0)+1;});return o;}))'));
      rk.forEach(function (o, i) { check(o.C === 10 && o.B === 16 && o.A === 13 && o.S === 8 && o.SS === 3, 'タイプ' + i + 'のランク内訳 ' + JSON.stringify(o)); });
      var nm = JSON.parse(c.__eval('JSON.stringify(Moves.list.map(function(m){return m.type+"/"+m.name;}))'));
      check(new Set(nm).size >= 499 && new Set(nm.filter(function (x) { return x !== 'ice/フロストノヴァ'; })).size === 498, 'タイプ内で技名が重複している(許容はフロストノヴァのみ)');
      var must = { 'たいあたり': 'normal', 'だいばくはつ': 'normal', 'コピーキャット': 'normal', 'Ｖジェネレート': 'fire', 'メテオトラップ': 'fire', 'リヴァイアサンファング': 'water',
                   'ユグドラシルレイ': 'grass', 'ライジン斬り': 'electric', 'ぜったいれいど': 'ice', '氷漬け': 'ice', 'ギガメテオ': 'rock', 'エクスカリバー': 'steel',
                   'ナイトサモン': 'dark', 'デスストライク': 'ghost', 'レクイエムカウント': 'ghost', 'フロストノヴァ': 'ice' };
      Object.keys(must).forEach(function (n) { check(nm.indexOf(must[n] + '/' + n) >= 0, '指定の技が無い: ' + n); });
      var ohko = c.__eval('Moves.list.filter(function(m){return m.kind==="ohko";}).map(function(m){return m.name;}).sort().join(",")');
      check(ohko === ['エクスカリバー', 'ギガメテオ', 'ぜったいれいど', 'デスストライク'].sort().join(','), '一撃必殺の技: ' + ohko);
      check(c.__eval('Moves.list.filter(function(m){return m.rank==="SS";}).length') === 30, 'SS技は30個(各タイプ3)');
      check(c.__eval('Moves.list.filter(function(m){return m.cat!=="support"&&m.kind!=="ohko"&&(!(m.range>0)||!(m.power>0));}).length') === 0, '全攻撃技に power と range がある');
      /* ガチャ: 3種すべて・全ランクに排出候補がある */
      ['move', 'magic', 'mix'].forEach(function (kd) {
        ['C', 'B', 'A', 'S', 'SS'].forEach(function (rk) {
          var n = c.__eval('Gacha.pool("' + kd + '","' + rk + '").length');
          check(n > 0, 'ガチャ' + kd + ' の ' + rk + ' に排出候補が無い');
        });
        ['S', 'SS'].forEach(function (rk) {
          var cats = JSON.parse(c.__eval('JSON.stringify(Gacha.pool("' + kd + '","' + rk + '").map(function(m){return m.cat;}))'));
          var allowed = { move: ['phys', 'spec'], magic: ['atkMagic', 'support'], mix: ['phys', 'spec', 'atkMagic', 'support'] }[kd];
          check(cats.every(function (x) { return allowed.indexOf(x) >= 0; }), 'ガチャ' + kd + ' に対象外カテゴリが混ざる(' + rk + ')');
        });
      });
      var rsum = c.__eval('RANK_ORDER.reduce(function(a,r){return a+CFG.ECON.RATE[r];},0)');
      check(Math.abs(rsum - 100) < 0.001, '排出確率の合計が100%でない: ' + rsum);
      check(c.__eval('Rank.name(0)') === '木Ⅰ' && c.__eval('Rank.name(300)') === '石Ⅰ' && c.__eval('Rank.name(500)') === '石Ⅲ' && c.__eval('Rank.name(600)') === '鉄Ⅰ' &&
            c.__eval('Rank.name(1200)') === 'ダイヤⅠ' && c.__eval('Rank.name(1500)') === 'ムーンオーブⅠ' && c.__eval('Rank.name(99999)') === 'ムーンオーブⅢ', 'ランク名の対応が仕様と違う');
      check(c.__eval('RANK_TIERS.map(function(t){return t.name;}).join(",")') === '木,石,鉄,金,ダイヤ,ムーンオーブ', 'ランク階層');
      check(c.__eval('Moves.byId.ice_40.name') === 'ぜったいれいど' && c.__eval('Moves.byId.ice_40.kind') === 'ohko', 'ぜったいれいど');
      check(c.__eval('Moves.initialOwned().length') === 40, 'スターター所持技は40');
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
    check(c.__eval('Mobs.list.length') === 10, tag + '練習用ダミー10体 (実際 ' + c.__eval('Mobs.list.length') + ')');
    check(c.__eval('Mobs.list.filter(function(m){return !m.dead;}).length') === 10, tag + 'モブが全て生存していない');
    check(c.__eval('Mesh.mode') === mode.name, tag + 'メッシュモード ' + c.__eval('Mesh.mode'));
    check(W.items['p1:8'] && W.items['p1:8'].name === 'Stick', tag + '無効アイテム(Compass)のフォールバック(Stick)が働いていない: ' + JSON.stringify(W.items['p1:8']));

    /* --- 入室時: インベントリ全削除 + サバイバル/アドベンチャー化 + 初期状態 --- */
    check((W.calls.clearInventory || 0) >= 2, tag + '入室時に clearInventory が呼ばれない');
    check(W.clientOpts && W.clientOpts.p1 && W.clientOpts.p1.canChange === false, tag + 'アドベンチャー(ブロック変更不可)にならない');
    var strayItems = Object.keys(W.items).filter(function (k) {
      if (k.indexOf('p1:') !== 0) return false;
      var sl = parseInt(k.split(':')[1], 10);
      return sl > 9 && sl !== 30;
    });
    check(strayItems.length === 0, tag + 'ホットバー/セーブ枠以外にアイテムが残る: ' + strayItems.join(','));
    check(c.__eval('Players.p1.coins') === 1500 && c.__eval('Players.p1.mode') === 'lobby', tag + '初期コイン/モード');
    check(c.__eval('Players.p1.moves.length') === 40, tag + 'スターター所持技の数 ' + c.__eval('Players.p1.moves.length'));
    check(c.__eval('Players.p1.slots.filter(function(x){return !!x;}).length') === 5 && c.__eval('Players.p1.slots.every(function(s){return Players.p1.moves.indexOf(s)>=0;})'), tag + '初期編成が所持技から5枠でない');
    check(W.items['p1:30'] && String(W.items['p1:30'].attrs.customDescription).indexOf('SAVE1:') === 0, tag + 'セーブアイテムが書かれていない');
    /* ロビーでは攻撃技が使えない */
    c.__eval('Players.p1.cd={}; Players.p1.ui.mode="battle";');
    W.players.p1.sel = 0; c.onPlayerClick('p1', true);
    check(c.__eval('Object.keys(Players.p1.cd).length') === 0, tag + 'ロビーで攻撃技が発動した');

    /* --- 2. 全技の発動 --- */
    c.__eval('Players.p1.moves = Moves.ids(); Players.p1.mode = "brawl"; Players.p2.mode = "brawl";');
    W.T += 500;
    var ids = c.__eval('Moves.ids()');
    var P1 = c.__eval('Players.p1');
    var dummyPos = c.__eval('JSON.stringify(Mobs.list.map(function(m){return m.home;}))');
    var homes = JSON.parse(dummyPos);
    var hitDummies = 0;
    var castN = 0, step = mode.name === 'entity' ? 1 : 4;       // blockモードは4技おきに抜き取り(実行時間対策)
    ids.forEach(function (mid, idx) {
      if (idx % step !== 0) return;
      castN++;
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
      c.__tick(50);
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
    check(hitDummies >= castN * 0.45, tag + '命中した技が少なすぎる (' + hitDummies + '/' + castN + ')');

    /* --- ダメージ計算: タイプ一致×相性 --- */
    W.players.p1.pos = [CFG_ARENA_X() - 6, 151, 0.5]; W.players.p1.hp = 100;
    c.__tick(420);   // 倒れたダミーの復活を待つ
    c.__eval('Mobs.list.forEach(function(m){m.hp=m.max;});');
    check(c.__eval('Mobs.list.filter(function(m){return m.dead;}).length') === 0, tag + 'ダミーが復活しない');
    c.__eval('Players.p1.type="fire"; Players.p1.stats=StatUtil.copy(STAT_PRESETS.balance);');
    W.players.p1.pos = [homes[0][0] - 3, homes[0][1], homes[0][2]];
    W.players.p1.dir = [1, 0, 0];
    var d_grass = c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="grass";})[0];var id=m.id;var hp0=m.hp;' +
      'Eng.refresh();Combat.hit("p1",id,Moves.byId.fir_01,100,{kb:0,quiet:true});return hp0-m.hp;})()');
    var d_water = c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="water";})[0];var id=m.id;var hp0=m.hp;' +
      'Combat.hit("p1",id,Moves.byId.fir_01,100,{kb:0,quiet:true});return hp0-m.hp;})()');
    var d_norm = c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="normal"&&m.kind==="dummy";})[0];var id=m.id;var hp0=m.hp;' +
      'Combat.hit("p1",id,Moves.byId.fir_01,100,{kb:0,quiet:true});return hp0-m.hp;})()');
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
               '!moves 物理', '!equip 2 fir_24', '!equip 9 zzz', '!lobby', '!arena', '!cd', '!dummies', '!mesh', '!debug', '!clear', '!unknown',
               '!battle', '!coin', '!rank', '!gacha', '!gacha move', '!gacha magic 10', '!gacha mix', '!up 1', '!up 9', '!save', '!give 500', '!load zzz', '!col', '!exit', '!col', '!colosseum', '!exit',
               '!brawl', '!ranked', '!cancel', '!lobby'];
    cmd.forEach(function (m) { W.T += 300; c.onPlayerChat('p1', m, 'global'); });
    sum = c.__eval('StatUtil.sum(Players.p1.stats)');
    check(sum <= 500 && sum >= 0, tag + 'チャットコマンド後のステータス合計 ' + sum);
    check(c.__eval('Players.p1.slots[1]') === 'fir_24', tag + '!equip が反映されない');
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
    c.__eval('Players.p1.mode="colosseum"; Players.p2.mode="colosseum"; Players.p1.moves = Moves.ids();');
    c.__eval('Players.p1.type="ice"; Loadout.equip(Players.p1,0,"ice_40"); Players.p1.cd={}; Players.p1.ui.mode="battle";');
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
    c.__eval('Loadout.equip(Players.p1,0,"ice_44"); Players.p1.cd={};');
    var m0 = c.__eval('Mobs.list[0].id');
    W.players.p1.pos = [homes[0][0] - 5, homes[0][1], homes[0][2]];
    c.onPlayerClick('p1', true);
    c.__tick(5);
    check(c.__eval('Status.isBound("' + m0 + '")') === true, tag + '氷漬けで拘束されない');
    c.__tick(200);
    check(c.__eval('Status.isBound("' + m0 + '")') === false, tag + '拘束が解除されない');

    /* --- 7. Bキー(ショップ)メニュー --- */
    var sh = W.shop.p1 || {};
    ['Stats/stat_hp', 'Stats/stat_atk', 'Stats/stat_spd', 'Stats/stat_preset', 'Moves/slot_0', 'Moves/slot_4', 'Moves/slot_default', 'Type/type_sel', 'Info/info_status', 'Info/info_save',
     'Battle/b_ranked', 'Battle/b_brawl', 'Battle/b_col', 'Battle/b_dummy', 'Moves/slot_filter', 'Battle/b_lobby', 'Gacha/g_move', 'Gacha/g_magic', 'Gacha/g_mix',
     'Upgrade/u_slot_0', 'Upgrade/u_slot_4', 'Upgrade/u_any']
      .forEach(function (k) { check(!!sh[k], tag + 'ショップ項目が無い: ' + k); });
    check(W.shopCats && W.shopCats.Stats && W.shopCats.Moves && W.shopCats.Type && W.shopCats.Battle && W.shopCats.Gacha && W.shopCats.Upgrade, tag + 'ショップカテゴリ未設定');
    check(sh['Moves/slot_0'] && sh['Moves/slot_0'].userInput.type === 'dropdown' && sh['Moves/slot_0'].userInput.dropdownOptions.length >= 1 && sh['Moves/slot_0'].userInput.dropdownOptions.length <= 50, tag + '編成ドロップダウンはタイプで絞った50技以内');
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
    var lab = c.__eval('UI.moveLabel(Moves.byId.fir_24)');
    buy('Moves', 'slot_2', lab);
    check(c.__eval('Players.p1.slots[2]') === 'fir_24', tag + 'ショップで枠3に fir_24 を装備できない');
    buy('Moves', 'slot_4', lab);
    check(c.__eval('Players.p1.slots[4]') === 'fir_24' && c.__eval('Players.p1.slots.filter(function(x){return x==="fir_24";}).length') === 1, tag + '同じ技の入れ替えが働かない');
    buy('Moves', 'slot_default', undefined);
    check(c.__eval('Players.p1.slots.join(",")') === c.__eval('Moves.defaultLoadout(Players.p1.type).join(",")'), tag + '標準編成に戻らない');
    buy('Type', 'type_sel', c.__eval('UI._typeLabel(TYPE_BY_ID.grass)'));
    check(c.__eval('Players.p1.type') === 'grass', tag + 'ショップでタイプ変更できない');
    check(c.__eval('Players.p1.slots[0]') === c.__eval('Moves.defaultLoadout("grass", Players.p1.moves)[0]') && c.__eval('Moves.byId[Players.p1.slots[0]].type') === 'grass', tag + 'タイプ変更後の標準編成');
    c.__tick(30);
    check((W.shop.p1['Type/type_sel'].customTitle || '').indexOf('くさ') >= 0, tag + 'タイプ変更後にショップ表示が更新されない');
    /* ロビー限定ゲート(アリーナ内では変更不可) */
    W.players.p1.pos = [60, 151, 0];
    buy('Stats', 'stat_hp', '-50');
    check(stat('hp') === 190, tag + 'アリーナでステータスが変更できてしまう');
    buy('Moves', 'slot_1', lab);
    check(c.__eval('Players.p1.slots[1]') !== 'fir_24', tag + 'アリーナで技の編成ができてしまう');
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


    /* --- 8. 新機能 --- */
    function ev(expr) { return JSON.parse(c.__eval('JSON.stringify(' + expr + ')')); }
    c.__eval('Mobs.list.filter(function(m){return m.once;}).forEach(Mobs.drop);');
    c.onPlayerChat('p1', '!lobby', 'g');
    c.__tick(10);

    /* 8-1. ガチャ3種 */
    c.__eval('Players.p1.coins = 1000000; Players.p1.moves = []; Players.p1.lv = {};');
    var allowedCats = { move: ['phys', 'spec'], magic: ['atkMagic', 'support'], mix: ['phys', 'spec', 'atkMagic', 'support'] };
    var rankTally = { C: 0, B: 0, A: 0, S: 0, SS: 0 }, catSeen = {}, badCat = 0, priceOk = true, totalPulls = 0;
    ['move', 'magic', 'mix'].forEach(function (kd) {
      var cost = c.__eval('CFG.ECON.GACHA.' + kd + '.cost');
      for (var n = 0; n < 700; n++) {
        var before = c.__eval('Players.p1.coins');
        var r = ev('(function(){var r=Gacha.pull(Players.p1,"' + kd + '",1);return {ok:r.ok,cat:r.results[0].mv.cat,rank:r.results[0].mv.rank,refund:r.results[0].refund};})()');
        var after = c.__eval('Players.p1.coins');
        if (after !== before - cost + r.refund) priceOk = false;
        if (allowedCats[kd].indexOf(r.cat) < 0) badCat++;
        rankTally[r.rank]++; catSeen[kd + ':' + r.cat] = 1; totalPulls++;
      }
    });
    check(badCat === 0, tag + 'ガチャが対象外カテゴリの技を出した: ' + badCat);
    check(priceOk, tag + 'ガチャのコイン消費/還元が合わない');
    check(rankTally.C > rankTally.B && rankTally.B > rankTally.A && rankTally.A > rankTally.S, tag + '排出率の傾向がおかしい ' + JSON.stringify(rankTally));
    check(rankTally.S > 0 && rankTally.SS >= 0 && rankTally.C / totalPulls > 0.40 && rankTally.C / totalPulls < 0.64, tag + 'Cの排出割合が設定(52%)から外れる: ' + (rankTally.C / totalPulls).toFixed(3));
    check(Object.keys(catSeen).length === 8, tag + '全カテゴリが排出されていない: ' + Object.keys(catSeen).join(','));
    /* 10連(B以上保証・価格) */
    var guaranteeOk = true, tenPriceOk = true;
    for (var tn = 0; tn < 60; tn++) {
      var b10 = c.__eval('Players.p1.coins');
      var r10 = ev('(function(){var r=Gacha.pull(Players.p1,"mix",10);return {n:r.results.length,ranks:r.results.map(function(x){return x.mv.rank;}),refund:r.results.reduce(function(a,x){return a+x.refund;},0)};})()');
      if (r10.n !== 10 || r10.ranks.every(function (x) { return x === 'C'; })) guaranteeOk = false;
      if (c.__eval('Players.p1.coins') !== b10 - 2250 + r10.refund) tenPriceOk = false;
    }
    check(guaranteeOk, tag + '10連でB以上が保証されない / 10個でない');
    check(tenPriceOk, tag + '10連の価格が合わない');
    /* コイン不足/重複 */
    c.__eval('Players.p1.coins = 299;');
    check(c.__eval('Gacha.pull(Players.p1,"move",1).ok') === false && c.__eval('Players.p1.coins') === 299, tag + 'コイン不足でガチャが引けてしまう');
    c.__eval('Players.p1.moves = ["nor_01"]; Players.p1.lv = {nor_01:1}; Players.p1.coins = 100000;');
    c.__eval('Gacha._poolOrig = Gacha.pool; Gacha.pool = function(){return [Moves.byId.nor_01];};');
    for (var du = 0; du < 4; du++) c.__eval('Gacha.pull(Players.p1,"move",1)');
    check(c.__eval('Players.p1.lv.nor_01') === 5 && c.__eval('Players.p1.moves.length') === 1, tag + '重複で技Lvが上がらない/重複登録: Lv' + c.__eval('Players.p1.lv.nor_01'));
    var bd = c.__eval('Players.p1.coins');
    c.__eval('Gacha.pull(Players.p1,"move",1)');
    check(c.__eval('Players.p1.lv.nor_01') === 5 && c.__eval('Players.p1.coins') === bd - 300 + 150, tag + 'Lv5重複のコイン還元');
    c.__eval('Gacha.pool = Gacha._poolOrig;');
    /* ショップ経由 */
    c.__eval('Players.p1.coins = 5000; Players.p1.moves = Moves.initialOwned(); Players.p1.lv = {};');
    c.onPlayerBoughtShopItem('p1', 'Gacha', 'g_magic', {}, '10連 (2700)');
    check(c.__eval('Players.p1.coins') <= 5000 - 2700 + 4 * 150 && c.__eval('Players.p1.pulls') >= 10, tag + 'ショップからの10連が動かない');
    c.onPlayerBoughtShopItem('p1', 'Gacha', 'g_mix', {}, '???');
    c.__tick(30);
    check(W.shop.p1['Gacha/g_mix'].customTitle.indexOf('250') >= 0 && W.shop.p1['Gacha/g_mix'].userInput.dropdownOptions.length === 2, tag + 'ガチャ項目の表示');

    /* 8-2. 技レベルアップ */
    c.__eval('Players.p1.moves = Moves.ids(); Players.p1.lv = {}; Players.p1.coins = 100000; Players.p1.type = "normal";');
    var m1 = ev('Moves.byId.nor_05'), m5 = ev('Moves.at(Moves.byId.nor_05, 5)');
    check(Math.abs(m5.power / m1.power - 1.32) < 0.02, tag + 'Lv5の威力+32%: ' + (m5.power / m1.power).toFixed(3));
    check(Math.abs(m5.ct / m1.ct - 0.8) < 0.02, tag + 'Lv5のCT-20%: ' + (m5.ct / m1.ct).toFixed(3));
    var w1 = ev('Moves.byId.wat_42'), w5 = ev('Moves.at(Moves.byId.wat_42, 5)');
    check(Math.abs(w5.dur / w1.dur - 1.4) < 0.03, tag + 'Lv5の魔法効果時間+40%: ' + (w5.dur / w1.dur).toFixed(3));
    check(c.__eval('Moves.at(Moves.byId.ice_40, 5).power') === 9999 && c.__eval('Moves.at(Moves.byId.nor_05, 1) === Moves.byId.nor_05'), tag + '一撃必殺は威力据え置き/Lv1は原本');
    check(c.__eval('Moves.byId.nor_05.power') === m1.power, tag + 'Lv反映で原本が書き換わった');
    var ct1 = c.__eval('Eng.ctMs(Players.p1, Moves.at(Moves.byId.nor_05,1))'), ct5 = c.__eval('Eng.ctMs(Players.p1, Moves.at(Moves.byId.nor_05,5))');
    check(ct5 < ct1 * 0.85, tag + 'Lv5でCTが短くならない ' + ct1 + ' → ' + ct5);
    var costs = [];
    for (var lu = 1; lu < 5; lu++) {
      var b = c.__eval('Players.p1.coins');
      var ur = ev('Lv.up(Players.p1,"nor_05")');       // Bランク: 200 × 現在Lv
      costs.push(b - c.__eval('Players.p1.coins'));
      check(ur.ok, tag + '強化に失敗: ' + ur.msg);
    }
    check(costs.join(',') === '200,400,600,800', tag + '強化費用 ' + costs.join(','));
    check(c.__eval('Players.p1.lv.nor_05') === 5 && ev('Lv.up(Players.p1,"nor_05")').ok === false, tag + 'Lv5より上がる/最大の強化が拒否されない');
    c.__eval('Players.p1.coins = 10;');
    check(ev('Lv.up(Players.p1,"fir_01")').ok === false && c.__eval('Players.p1.lv.fir_01 || 1') === 1, tag + 'コイン不足で強化できてしまう');
    c.__eval('Players.p1.coins = 50000; Players.p1.moves = ["nor_01"];');
    check(ev('Lv.up(Players.p1,"fir_01")').ok === false, tag + '未所持の技を強化できる');
    c.__eval('Players.p1.moves = Moves.ids();');
    /* 実ダメージ: Lv5 は Lv1 の約1.32倍 */
    c.__eval('Players.p1.mode = "colosseum"; Players.p1.type = "normal"; Players.p1.stats = StatUtil.copy(STAT_PRESETS.balance);');
    var dm = function (lv) {
      return c.__eval('(function(){var m=Mobs.list.filter(function(m){return m.type==="normal"&&m.kind==="dummy"&&!m.dead;})[0];m.hp=m.max;Eng.refresh();' +
        'Combat.hit("p1",m.id,Moves.at(Moves.byId.nor_05,' + lv + '),Moves.at(Moves.byId.nor_05,' + lv + ').power,{kb:0,quiet:true});var d=m.max-m.hp;m.hp=m.max;return d;})()');
    };
    var dl1 = dm(1), dl5 = dm(5);
    check(dl5 / dl1 > 1.2 && dl5 / dl1 < 1.45, tag + 'Lv5の実ダメージ比 ' + (dl5 / dl1).toFixed(2));
    /* ショップ強化 */
    c.__eval('Players.p1.lv = {}; Players.p1.coins = 5000; Players.p1.slots[0] = "nor_01";');
    c.onPlayerBoughtShopItem('p1', 'Upgrade', 'u_slot_0', {}, undefined);
    check(c.__eval('Players.p1.lv.nor_01') === 2 && c.__eval('Players.p1.coins') === 4900, tag + 'ショップの枠強化: Lv' + c.__eval('Players.p1.lv.nor_01'));
    c.onPlayerBoughtShopItem('p1', 'Upgrade', 'u_any', {}, c.__eval('UI.lvLabel(Players.p1,"fir_24")'));
    check(c.__eval('Players.p1.lv.fir_24') === 2, tag + 'ショップの任意強化');
    c.__eval('Players.p1.cd = {}; Players.p1.ui.mode = "battle"; Players.p1.type = "normal"; Loadout.equip(Players.p1,0,"nor_01");');
    c.__eval('UI.render(Players.p1);');
    check(String(W.items['p1:0'].name || '').length > 0 && String(W.items['p1:0'].attrs.customDisplayName).indexOf('Lv2') >= 0, tag + 'ホットバーに技Lvが出ない: ' + W.items['p1:0'].attrs.customDisplayName);

    /* 8-3. データ保存 */
    c.__eval('Players.p1.coins = 777; Players.p1.type = "fire"; Players.p1.pts = 250; Players.p1.wins = 3; Players.p1.losses = 2; Players.p1.kills = 4; Players.p1.cpuWins = 5; Players.p1.bestWave = 7;' +
             'Players.p1.stats = StatUtil.copy(STAT_PRESETS.tank); Players.p1.moves = ["nor_01","fir_01","fir_24","ice_40","ele_38"]; Players.p1.lv = {fir_24:4,ice_40:2};' +
             'Players.p1.slots = ["fir_24","ice_40",null,"fir_01","ele_38"];');
    var snap = ev('{coins:Players.p1.coins,type:Players.p1.type,pts:Players.p1.pts,stats:Players.p1.stats,moves:Players.p1.moves.slice().sort(),lv:Players.p1.lv,slots:Players.p1.slots,wins:Players.p1.wins,kills:Players.p1.kills,cpu:Players.p1.cpuWins,best:Players.p1.bestWave}');
    c.onPlayerChat('p1', '!save', 'g');
    check(W.msgs.slice(-3).some(function (m) { return String(m).indexOf('{"v":2') >= 0; }), tag + '!save でコードが出ない');
    c.onPlayerLeave('p1');
    delete W.players.p1;
    c.__tick(5);
    check(c.__eval('Players.p1') === undefined, tag + '離脱で状態が残る');
    check(String(W.items['p1:30'] && W.items['p1:30'].attrs.customDescription).indexOf('SAVE1:') === 0, tag + '離脱時にセーブアイテムが無い');
    /* 再入室(別セッション相当): 保存アイテムから復元。余計なアイテムを混ぜて全削除も確認 */
    c.__eval('Store.mem = {}; Store.last = {};');
    W.items['p1:15'] = { name: 'Diamond Sword', amt: 1, attrs: {} };
    W.items['p1:20'] = { name: 'Stone', amt: 64, attrs: {} };
    W.addPlayer('p1', [0.5, 151, 0.5], [1, 0, 0]);
    c.onPlayerJoin('p1', false);
    c.__tick(30);
    var after = ev('{coins:Players.p1.coins,type:Players.p1.type,pts:Players.p1.pts,stats:Players.p1.stats,moves:Players.p1.moves.slice().sort(),lv:Players.p1.lv,slots:Players.p1.slots,wins:Players.p1.wins,kills:Players.p1.kills,cpu:Players.p1.cpuWins,best:Players.p1.bestWave}');
    check(JSON.stringify(after) === JSON.stringify(snap), tag + '再入室でデータが復元されない\n   保存: ' + JSON.stringify(snap) + '\n   復元: ' + JSON.stringify(after));
    check(!W.items['p1:15'] && !W.items['p1:20'], tag + '入室時に持ち物(Diamond Sword/Stone)が削除されない');
    check(c.__eval('Players.p1.fresh') === false, tag + '復元時に fresh=false でない');
    /* メモリ経由の復元(アイテムAPI無し相当) */
    c.onPlayerLeave('p1'); delete W.players.p1; Object.keys(W.items).forEach(function (k) { if (k.indexOf('p1:') === 0) delete W.items[k]; });
    W.addPlayer('p1', [0.5, 151, 0.5], [1, 0, 0]);
    c.onPlayerJoin('p1', false);
    check(c.__eval('Players.p1.coins') === 777 && c.__eval('Players.p1.lv.fir_24') === 4, tag + 'メモリ保存からの復元');
    /* 改ざん/破損コードの耐性 */
    var okBad = c.__eval('Store.decode(Players.p1, "{broken")') === false;
    c.__eval('Store.decode(Players.p1, JSON.stringify({v:1,c:-5,t:99,s:[300,300,300,300,300,300],m:"zz,1,1.9",q:"zz,,,,",r:-1e9}))');
    check(okBad && c.__eval('Players.p1.coins') >= 0 && c.__eval('StatUtil.sum(Players.p1.stats)') <= 500 && c.__eval('TYPE_BY_ID[Players.p1.type] !== undefined') &&
          c.__eval('Players.p1.slots.every(function(s){return s===null||Players.p1.moves.indexOf(s)>=0;})') && c.__eval('Players.p1.pts') >= 0, tag + '破損/改ざんコードで不正な状態になる');
    c.__eval('Players.p1.coins = 1500; Players.p1.pts = 0; Players.p1.wins = 0; Players.p1.losses = 0; Players.p1.kills = 0; Players.p1.type = "normal"; Players.p1.moves = Moves.ids(); Players.p1.lv = {}; Loadout.setDefault(Players.p1); Players.p1.stats = StatUtil.copy(STAT_PRESETS.balance);');
    W.players.p1.hp = 100;

    /* 8-4. ランクマッチ(1vs1) */
    W.players.p2.hp = 100; W.players.p2.pos = [3, 151, 3];
    c.__eval('Players.p2.mode = "lobby"; Players.p2.coins = 1500; Players.p2.pts = 0; Players.p2.type = "normal"; Players.p2.moves = Moves.ids(); Players.p2.cd = {}; Players.p1.cd = {};');
    check(c.__eval('Mode.pvpOk("p1","p2")') === false, tag + 'ロビー同士でPvPが成立する');
    W.players.p1.sel = 9; c.onPlayerClick('p1', true);           // ホットバー0番: ランクマッチ参加
    check(c.__eval('Players.p1.queued') === true, tag + 'ホットバーからランク待機に入れない');
    c.__tick(20);
    check(c.__eval('Players.p1.mode') === 'lobby' && c.__eval('Mode.matches.length') === 0, tag + '相手が居ないのに試合が始まる');
    c.onPlayerChat('p1', '!cancel', 'g');
    check(c.__eval('Players.p1.queued') === false, tag + '待機を取り消せない');
    c.onPlayerChat('p1', '!ranked', 'g'); c.onPlayerBoughtShopItem('p2', 'Battle', 'b_ranked', {}, undefined);
    c.__tick(20);
    check(c.__eval('Players.p1.mode') === 'ranked' && c.__eval('Players.p2.mode') === 'ranked' && c.__eval('Mode.matches.length') === 1, tag + 'マッチングが成立しない');
    var rk = JSON.parse(c.__eval('JSON.stringify(CFG.MODE.RANKED)'));
    check(Math.abs(W.players.p1.pos[0] - (rk.x + 0.5)) < 12 && Math.abs(W.players.p2.pos[0] - (rk.x + 0.5)) < 12 && W.players.p1.pos[0] !== W.players.p2.pos[0], tag + 'ランク会場へ転送されない');
    /* カウントダウン中はダメージ不可・技ロック */
    c.__eval('Eng.refresh();');
    check(c.__eval('Combat.hit("p1","p2",Moves.byId.nor_05,100,{quiet:true,kb:0})') === 0, tag + 'カウントダウン中にダメージが通る');
    c.__eval('Loadout.equip(Players.p1,0,"nor_01"); Players.p1.cd={}; Players.p1.ui.mode="battle";');
    W.players.p1.sel = 0; c.onPlayerClick('p1', true);
    check(c.__eval('Object.keys(Players.p1.cd).length') === 0, tag + 'カウントダウン中に技が出せる');
    c.__tick(140);
    check(c.__eval('Mode.matches[0].state') === 'fight', tag + 'FIGHTに移行しない');
    check(c.__eval('Mode.pvpOk("p1","p2")') === true, tag + '試合中にPvPが成立しない');
    W.players.p2.hp = 100; W.players.p1.hp = 100;
    c.__eval('Players.p1.type = "fire"; Eng.refresh();');
    var hurt = c.__eval('Combat.hit("p1","p2",Moves.byId.fir_01,80,{quiet:true,kb:0})');
    check(hurt > 0 && W.players.p2.hp < 100, tag + '試合中にダメージが通らない');
    /* 第三者(ロビー)には当たらない */
    W.addPlayer('p3', [0.5, 151, 0.5]); c.onPlayerJoin('p3', false);
    c.__eval('Eng.refresh();');
    check(c.__eval('Combat.hit("p1","p3",Moves.byId.fir_01,80,{quiet:true,kb:0})') === 0, tag + '試合外のプレイヤーにダメージが通る');
    /* 決着: p2 を倒す */
    var c1 = c.__eval('Players.p1.coins'), c2 = c.__eval('Players.p2.coins');
    W.players.p2.hp = 0;
    c.__tick(12);
    check(c.__eval('Players.p1.wins') === 1 && c.__eval('Players.p2.losses') === 1, tag + '勝敗が記録されない');
    check(c.__eval('Players.p1.pts') === 30 && c.__eval('Players.p2.pts') === 0, tag + 'ランクポイント p1=' + c.__eval('Players.p1.pts') + ' p2=' + c.__eval('Players.p2.pts'));
    check(c.__eval('Players.p1.coins') === c1 + 200 && c.__eval('Players.p2.coins') === c2 + 40, tag + '勝敗コイン p1 ' + (c.__eval('Players.p1.coins') - c1) + ' / p2 ' + (c.__eval('Players.p2.coins') - c2));
    c.__tick(130);
    check(c.__eval('Players.p1.mode') === 'lobby' && c.__eval('Mode.matches.length') === 0, tag + '試合後にロビーへ戻らない');
    W.players.p2.hp = 100;
    c.__tick(10);
    /* 離脱 = 不戦敗(相手勝利) */
    c.__eval('Players.p1.cd={};'); W.players.p1.hp = 100; W.players.p2.hp = 100;
    c.onPlayerChat('p1', '!ranked', 'g'); c.onPlayerChat('p2', '!ranked', 'g'); c.__tick(20);
    check(c.__eval('Players.p1.mode') === 'ranked', tag + '2回目のマッチングが成立しない');
    var w0 = c.__eval('Players.p1.wins');
    c.onPlayerLeave('p2'); delete W.players.p2;
    c.__tick(15);
    check(c.__eval('Players.p1.wins') === w0 + 1, tag + '相手の離脱で勝利にならない');
    c.__tick(130);
    check(c.__eval('Players.p1.mode') === 'lobby', tag + '離脱後にロビーへ戻らない');
    /* p2 を再入室させておく */
    W.addPlayer('p2', [3, 151, 3]); c.onPlayerJoin('p2', false);
    /* 昇格 */
    c.__eval('Players.p1.pts = 95;'); W.players.p1.hp = 100;
    var up = ev('Rank.apply(Players.p1,"win",0)');
    check(c.__eval('Rank.name(Players.p1.pts)') === '木Ⅱ' && up.pts === 30, tag + '昇格(木Ⅰ→木Ⅱ)しない: ' + c.__eval('Rank.name(Players.p1.pts)'));

    /* 8-5. 大乱闘 */
    c.__eval('Players.p1.coins = 0; Players.p2.coins = 0; Players.p1.cd = {}; Players.p2.cd = {};');
    c.onPlayerChat('p1', '!brawl', 'g'); c.onPlayerBoughtShopItem('p2', 'Battle', 'b_brawl', {}, undefined);
    check(c.__eval('Players.p1.mode') === 'brawl' && c.__eval('Players.p2.mode') === 'brawl', tag + '大乱闘に参加できない');
    var bb = JSON.parse(c.__eval('JSON.stringify(CFG.MODE.BRAWL)'));
    check(Math.abs(W.players.p1.pos[0] - bb.x) <= bb.r && W.players.p1.pos[1] >= bb.y, tag + '大乱闘アリーナに転送されない');
    c.__eval('Eng.refresh();');
    check(c.__eval('Combat.hit("p1","p2",Moves.byId.nor_05,50,{quiet:true,kb:0})') === 0, tag + '参加直後の保護が効いていない');
    c.__tick(120);
    c.__eval('Players.p1.type = "fire"; Eng.refresh();');
    check(c.__eval('Mode.pvpOk("p1","p2")') === true && c.__eval('Combat.hit("p1","p2",Moves.byId.fir_01,50,{quiet:true,kb:0})') > 0, tag + '大乱闘でPvPが通らない');
    W.players.p2.hp = 1;
    c.__eval('Eng.refresh(); Combat.hit("p1","p2",Moves.byId.fir_01,300,{quiet:true,kb:0});');
    check(c.__eval('Players.p1.coins') === 60 && c.__eval('Players.p1.kills') >= 1, tag + '大乱闘のキルコイン: ' + c.__eval('Players.p1.coins'));
    c.__tick(20);
    W.players.p2.hp = 100;                         // 復活
    c.__tick(20);
    check(c.__eval('Players.p2.mode') === 'lobby', tag + '倒された後ロビーに戻らない');
    check(c.__eval('Players.p1.streak') === 1, tag + '連続キル数');
    c.onPlayerChat('p1', '!lobby', 'g');
    check(c.__eval('Players.p1.mode') === 'lobby', tag + '大乱闘からロビーに戻れない');

    /* 8-6. コロシアム(ウェーブ連戦→ボス・いつでも退出) */
    /* 強さの伸び */
    var sp1 = ev('Colo.spec(1,{role:"grunt",hpMul:1,atkMul:1})'), sp9 = ev('Colo.spec(9,{role:"grunt",hpMul:1,atkMul:1})');
    check(sp9.hp > sp1.hp * 2 && sp9.stats.atk > sp1.stats.atk * 1.7 && sp9.stats.def > sp1.stats.def && sp9.reward > sp1.reward * 2 && sp9.ai.powMult > sp1.ai.powMult, tag + 'ウェーブが進んでも強くならない');
    var bs3 = ev('Colo.spec(3,{role:"boss",hpMul:1,atkMul:1})'), bs12 = ev('Colo.spec(12,{role:"boss",hpMul:1,atkMul:1})');
    check(bs3.hp > sp1.hp * 5 && bs12.hp > bs3.hp * 2 && bs12.reward > bs3.reward && bs3.ai.boss === true, tag + 'ボスの強さ/報酬');
    check(c.__eval('Colo.rankMax(1,false)') === 0 && c.__eval('Colo.rankMax(4,false)') === 1 && c.__eval('Colo.rankMax(7,false)') === 2 && c.__eval('Colo.rankMax(10,false)') === 3 && c.__eval('Colo.rankMax(12,true)') === 4 && c.__eval('Colo.rankMax(3,true)') === 1, tag + '敵の技ランクの伸び');
    var bossWaves = [], varied = {};
    for (var cw = 1; cw <= 24; cw++) {
      var cp0 = ev('Colo.compose(' + cw + ')');
      if (cw % 3 === 0) { bossWaves.push(cw); check(cp0.list[0].role === 'boss' && cp0.list.filter(function (x) { return x.role === 'boss'; }).length === 1, tag + 'W' + cw + ' がボス戦でない'); }
      else check(cp0.list.length >= 2 && cp0.list.every(function (x) { return x.role !== 'boss'; }), tag + 'W' + cw + ' が複数の通常敵でない');
      check(cp0.list.length <= 6, tag + '同時出現数が上限超過');
      for (var rep = 0; rep < 8; rep++) varied[ev('Colo.compose(' + cw + ')').pattern] = 1;
    }
    check(bossWaves.length === 8 && Object.keys(varied).length >= 5, tag + '編成のバリエーションが少ない: ' + Object.keys(varied).join(','));
    check(ev('Colo.compose(9)').list.length > ev('Colo.compose(3)').list.length, tag + 'ボス戦の取り巻きが増えない');

    c.__eval('Players.p1.coins = 0; Players.p1.cpuWins = 0; Players.p1.bestWave = 0; Players.p1.type = "fire"; Players.p1.cd = {}; Players.p1.stats = StatUtil.copy(STAT_PRESETS.balance);');
    W.players.p1.hp = 100; W.players.p1.pos = [0.5, 151, 0.5];
    W.players.p1.sel = 6; W.T += 300; c.onPlayerClick('p1', true);            // ホットバー7番: コロシアム
    check(c.__eval('Players.p1.mode') === 'colosseum' && !!c.__eval('Players.p1.col') && c.__eval('Players.p1.col.wave') === 1, tag + 'コロシアムを開始できない');
    c.__tick(100);
    check(c.__eval('Players.p1.col.state') === 'fight' && c.__eval('Players.p1.bestWave') === 1, tag + 'WAVE1が始まらない');
    var w1 = ev('Mobs.list.filter(function(m){return m.once;}).map(function(m){return {t:m.type,hp:m.hp,own:m.owner,ai:!!m.ai,r:m.reward};})');
    check(w1.length >= 2 && w1.every(function (m) { return m.own === 'p1' && m.ai; }), tag + 'W1は複数のCPUが同時に出る: ' + w1.length);
    check(new Set(w1.map(function (m) { return m.t; })).size >= 1, tag + 'CPUにタイプが無い');
    W.players.p1.hp = 100;
    c.__tick(260);
    check(W.players.p1.hp < 100, tag + 'CPUが攻撃してこない');
    /* 全滅させる → クリアボーナス → 次ウェーブ */
    W.players.p1.hp = 100; c.__eval('Players.p1.coins = 0;');
    var expect = ev('Mobs.list.filter(function(m){return m.once;}).reduce(function(a,m){return a+m.reward;},0)') + 25 + 8;
    c.__eval('Eng.refresh(); Mobs.list.filter(function(m){return m.once;}).forEach(function(m){ for (var q=0;q<30&&!m.dead;q++) Combat.hit("p1", m.id, Moves.byId.fir_01, 100, {quiet:true,kb:0}); });');
    c.__tick(12);
    check(c.__eval('Players.p1.coins') === expect && c.__eval('Players.p1.col.earned') === expect, tag + 'W1の報酬(撃破+クリアボーナス) 期待' + expect + ' 実際' + c.__eval('Players.p1.coins'));
    check(c.__eval('Players.p1.col.wave') === 2 && c.__eval('Players.p1.col.state') === 'prep' && c.__eval('Mobs.list.filter(function(m){return m.once;}).length') === 0, tag + '次のウェーブへ進まない');
    /* ボス戦(W3)へジャンプして確認 */
    c.__eval('Players.p1.col.wave = 3; Players.p1.col.nextAt = 0;');
    c.__tick(12);
    var bm = ev('Mobs.list.filter(function(m){return m.once;}).map(function(m){return {role:m.role,max:m.max,reward:m.reward,boss:m.ai.boss,label:m.label,kind:m.kind};})');
    check(bm.length >= 1 && bm.filter(function (m) { return m.role === 'boss'; }).length === 1, tag + 'W3でボスが出ない');
    var bb0 = bm.filter(function (m) { return m.role === 'boss'; })[0];
    check(bb0 && bb0.max === bs3.hp && bb0.reward === bs3.reward && bb0.label.indexOf('BOSS') >= 0 && c.__eval('Players.p1.bestWave') === 3, tag + 'ボスの設定 ' + JSON.stringify(bb0));
    /* いつでも退出: コインと最高ウェーブはそのまま */
    var coinsBefore = c.__eval('Players.p1.coins');
    W.players.p1.sel = 6; W.T += 300; c.onPlayerClick('p1', true);            // 同じ7番で退出
    c.__tick(8);
    check(c.__eval('Players.p1.mode') === 'lobby' && c.__eval('Players.p1.col') === null, tag + '退出できない');
    check(c.__eval('Players.p1.coins') === coinsBefore && c.__eval('Players.p1.bestWave') === 3, tag + '退出でコイン/最高ウェーブが失われた');
    check(c.__eval('Mobs.list.filter(function(m){return m.once;}).length') === 0, tag + '退出後に敵が残る');
    check(W.msgs.slice(-12).some(function (m) { return String(m).indexOf('持ち帰り') >= 0; }), tag + '退出メッセージが出ない');
    /* コマンド/ショップでも退出・再挑戦は W1 から */
    c.onPlayerChat('p1', '!col', 'g'); c.__tick(5);
    check(c.__eval('Players.p1.col.wave') === 1 && c.__eval('Players.p1.bestWave') === 3, tag + '再挑戦はW1から/最高記録保持');
    c.onPlayerChat('p1', '!exit', 'g');
    check(c.__eval('Players.p1.mode') === 'lobby', tag + '!exit で退出できない');
    c.onPlayerBoughtShopItem('p1', 'Battle', 'b_col', {}, undefined); c.__tick(5);
    check(c.__eval('Players.p1.col !== null'), tag + 'ショップからコロシアムを始められない');
    c.onPlayerBoughtShopItem('p1', 'Battle', 'b_lobby', {}, undefined);
    check(c.__eval('Players.p1.mode') === 'lobby' && c.__eval('Players.p1.col') === null, tag + 'ショップから退出できない');
    /* 死亡でも記録とコインは残り、連戦は終わる */
    c.onPlayerChat('p1', '!col', 'g'); c.__tick(100);
    c.__eval('Players.p1.coins = 999;'); W.players.p1.hp = 0; c.__tick(20); W.players.p1.hp = 100; c.__tick(20);
    check(c.__eval('Players.p1.mode') === 'lobby' && c.__eval('Players.p1.col') === null && c.__eval('Players.p1.coins') === 999 && c.__eval('Mobs.list.filter(function(m){return m.once;}).length') === 0, tag + '死亡時の後始末');
    /* 他人の敵は第三者を攻撃しない */
    c.onPlayerChat('p1', '!col', 'g');
    var hp2 = W.players.p2.hp;
    W.players.p2.pos = [CFG_ARENA_X() + 9, 151, 0]; c.__eval('Players.p2.mode = "lobby";');
    c.__tick(200);
    check(W.players.p2.hp === hp2, tag + '敵が無関係なプレイヤーを攻撃した');
    c.onPlayerLeave('p1'); delete W.players.p1; c.__tick(15);
    check(c.__eval('Mobs.list.filter(function(m){return m.once;}).length') === 0, tag + '離脱したプレイヤーの敵が残る');
    W.addPlayer('p1', [0.5, 151, 0.5], [1, 0, 0]); c.onPlayerJoin('p1', false); c.__tick(10);
    check(c.__eval('Players.p1.bestWave') === 3, tag + '最高ウェーブが保存/復元されない: ' + c.__eval('Players.p1.bestWave'));
    W.players.p2.pos = [0.5, 151, 0.5];
    c.__eval('Players.p1.moves = Moves.ids();');

    /* 8-7. コードブロック連携: 会場の座標へテレポートしてきた人を自動検知して開始 */
    var Vn = JSON.parse(c.__eval('JSON.stringify([CFG.ARENA, CFG.MODE.BRAWL, CFG.MODE.RANKED])'));
    c.__eval('Players.p1.cd = {};'); W.players.p1.hp = 100;
    c.__tick(80);
    W.players.p1.pos = [Vn[0].x + 0.5, Vn[0].y + 1, Vn[0].z + 0.5]; c.__tick(30);
    check(c.__eval('Players.p1.mode') === 'colosseum' && c.__eval('Players.p1.col !== null'), tag + 'コロシアム座標へのテレポートで自動開始しない');
    c.onPlayerChat('p1', '!exit', 'g'); c.__tick(30);
    check(c.__eval('Players.p1.mode') === 'lobby', tag + '自動開始後に退出できない/再突入ループ');
    c.__tick(80);
    W.players.p1.pos = [Vn[1].x + 1, Vn[1].y + 1, Vn[1].z - 1]; c.__tick(30);
    check(c.__eval('Players.p1.mode') === 'brawl', tag + '大乱闘座標へのテレポートで自動参加しない');
    c.onPlayerChat('p1', '!lobby', 'g'); c.__tick(80);
    W.players.p1.pos = [Vn[2].x + 2, Vn[2].y + 1, Vn[2].z + 2]; c.__tick(30);
    check(c.__eval('Players.p1.queued') === true && c.__eval('Players.p1.mode') === 'lobby', tag + 'ランク座標へのテレポートで自動待機しない');
    c.onPlayerChat('p1', '!cancel', 'g'); c.__tick(5);
    check(c.__eval('Players.p1.queued') === false && Math.abs(W.players.p1.pos[0]) < 20, tag + '取り消し後にロビーへ戻らない: ' + W.players.p1.pos);
    W.players.p1.pos = [Vn[0].x + 20, Vn[0].y + 1, Vn[0].z]; c.__tick(30);
    check(c.__eval('Players.p1.mode') === 'lobby', tag + '会場の外(橋)で誤検知した');
    W.players.p1.pos = [0.5, 151, 0.5];
    c.__tick(10);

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

  var summary = '相性100通り一致 / 500技(各タイプ20/20/10・ランク内訳・指定名) / 全500技の発動(entity全数/block抜き取り) / ガチャ3種 / 技Lv / 保存 / ランクマッチ・大乱闘・コロシアム(ウェーブ/ボス/退出)・コードブロック会場検知 / UI / メッシュ上限・TTL・hideDist / 耐障害3種';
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
