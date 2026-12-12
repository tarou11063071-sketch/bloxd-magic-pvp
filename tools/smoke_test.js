/* =====================================================================
 * smoke_test.js — ビルド成果物をモックの Bloxd api 上で実際に動かして検証する
 *
 *  1. データ検証   相性表(仕様と一致/無効なし) / 500技の内訳 / ランクCT範囲 / 威力・範囲の定義
 *  2. 全技の発動   全500技を発射(ダミー/PvP相手に命中) → 実行時エラーが0であること
 *  3. UI           全メニュー画面の遷移・ステータス振り(合計500固定)・編成
 *  4. メッシュ     大量生成しても400/380を超えない・TTLで全消滅・deleteEntityの漏れ無し
 *  5. 耐障害       api が全部例外を投げても/存在しなくても落ちない
 *  6. 2モード      メッシュ: entity(createEntity有り) と block(無し) の両方
 *     演出(VFX)    animStyle 整合・使い回し無し・12モチーフ / ①予備動作(SS1秒)②展開③炸裂 / 毎tick補間・逆回転2重キューブ・残像 /
 *                   ヒット表示と2層SE・連続ヒットのピッチ上昇 / 大量同時発動での上限・コア保護・全消滅
 *  7. ショップ(B)  Shop API 経由の配分・編成・タイプ変更・ロビー限定ゲート
 *  8. 新機能       入室時のインベントリ全削除 / ガチャ3種(排出カテゴリ・ランク確率・10連保証・重複) /
 *                   技レベル(威力・CT・効果時間) / データ保存(再入室で復元・改ざん耐性) /
 *                   ランクマッチ(1vs1・カウントダウン・勝敗pt/coin・離脱) / 大乱闘(キルでコイン) / コロシアム(ウェーブ・ボス・退出)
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
    items: {}, shop: {}, meshCreated: 0, meshDeleted: 0, maxEnts: 0, setBlockCalls: 0, sounds: [], xform: { rot: 0, scl: 0, shake: 0 },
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
    broadcastSound: function (n, v, r, pos) {
      if (pos !== undefined && !(pos && pos.playerIdOrPos)) throw new Error('posSettings は {playerIdOrPos} 形式');
      W.sounds.push({ n: n, v: v, r: r, t: W.T }); if (W.sounds.length > 400) W.sounds.shift();
    },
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
    /* ドキュメント未確認の変形/揺れAPI(有る環境を想定して記録だけする) */
    impl.setEntityRotation = function (id, x, y, z) { if (![x, y, z].every(isFinite)) throw new Error('rot NaN'); W.xform.rot++; };
    impl.setEntityScale = function (id, x, y, z) { if (![x, y, z].every(isFinite)) throw new Error('scl NaN'); W.xform.scl++; };
    impl.shakeCamera = function (id, p, ms) { W.xform.shake++; };
    impl.createEntity = function (pos, o) {
      var id = 'e' + (W.nextEnt++);
      W.ents[id] = { pos: pos.slice(), hp: 1, mesh: true, o: o };
      W.meshCreated++;
      var n = Object.keys(W.ents).length;
      if (n > W.maxEnts) W.maxEnts = n;
      return id;
    };
  }
  if (opts.particle) {
    W.particles = 0; W.tags = {}; W.gameMode = {};
    impl.playParticleEffect = function (o) {
      if (!o || !o.pos1 || !o.pos2 || !(o.manualEmitCount > 0) || !o.colorGradients) throw new Error('bad particle opts');
      [o.pos1, o.pos2].forEach(function (p) { if (!p.every(isFinite)) throw new Error('particle NaN'); });
      W.particles++;
    };
    impl.setOtherEntitySetting = function (viewer, target, key, val) { if (key === 'nameTagInfo') W.tags[viewer + '>' + target] = val ? val.content[0].str : null; };
    impl.setGameMode = function (id, m) { W.gameMode[id] = m; };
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
      /* 技のバリエーション: 説明文はタイプ内で重複なし / ほぼ全ての攻撃技に追加効果か特徴 / 効果の種類 */
      var dupDesc = c.__eval('(function(){var o={},n=0;Moves.list.forEach(function(m){var k=m.type+"|"+m.desc;if(o[k])n++;o[k]=1;});return n;})()');
      check(dupDesc === 0, 'タイプ内で説明文が重複している: ' + dupDesc);
      var plain = c.__eval('Moves.list.filter(function(m){return m.cat!=="support"&&m.kind!=="ohko"&&!HitFx.tags(m).length;}).length');
      var atkN = c.__eval('Moves.list.filter(function(m){return m.cat!=="support"&&m.kind!=="ohko";}).length');
      check(plain / atkN < 0.1, '追加効果/特徴の無い攻撃技が多すぎる: ' + plain + '/' + atkN);
      var fxKinds = c.__eval('(function(){var o={};Moves.list.forEach(function(m){(m.fx||[]).forEach(function(f){o[f.k]=1;});for(var k in HitFx.FLAGS)if(m[k])o[k]=1;});return Object.keys(o).length;})()');
      check(fxKinds >= 30, '追加効果/挙動フラグの種類が少ない: ' + fxKinds);
      check(c.__eval('Moves.list.length') === 500, '技の総数が500でない');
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
    c.__eval('Players.p1.mode="brawl"; UI.render(Players.p1);');
    check(W.items['p1:8'] && W.items['p1:8'].name === 'Stick', tag + '無効アイテム(Compass)のフォールバック(Stick)が働いていない: ' + JSON.stringify(W.items['p1:8']));
    c.__eval('Players.p1.mode="lobby"; UI.render(Players.p1);');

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
    check(c.__eval('Eng.cast("p1", 0)') !== true && c.__eval('Object.keys(Players.p1.cd).length') === 0, tag + 'ロビーで攻撃技が発動した(直接)');
    /* ロビーでは手持ちが空(セーブアイテムだけ) */
    c.__eval('UI.render(Players.p1);');
    check([0,1,2,3,4,5,6,7,8,9].every(function (k) { var it = W.items['p1:' + k]; return !it || it.name === 'Air'; }), tag + 'ロビーでホットバーにアイテムがある');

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
    c.__eval('Eng.purge("p1");');   // 技ループの残り(使い魔・陣)を片付けてから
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

    /* --- 6. 演出(VFX): 3段階フェーズ・12モチーフ・補間アニメ・ヒット手応え・メッシュ上限 --- */
    function ev(expr) { return JSON.parse(c.__eval('JSON.stringify(' + expr + ')')); }
    if (mode.name === 'entity') {
      /* 6-1. 全500技に animStyle。モチーフと kind の整合 / タイプ内で完全な使い回し無し / 12モチーフ全使用 */
      var sty = ev('Moves.list.map(function(m){var a=m.animStyle;return {id:m.id,t:m.type,k:m.kind,r:m.rank,n:m.name,a:a};})');
      check(sty.length === 500 && sty.every(function (x) { return x.a && x.a.m && x.a.v; }), '全500技に animStyle が無い');
      var bad = ev('Moves.list.filter(function(m){return Vfx.check(m).length>0;}).map(function(m){return m.id+":"+Vfx.check(m).join("/");})');
      check(bad.length === 0, 'animStyle の不整合: ' + bad.slice(0, 5).join(', '));
      var sig = {}, dupSig = [], motifs = {}, vars = {};
      sty.forEach(function (x) {
        var a = x.a, k = x.t + '|' + [a.m, a.v, a.sp || 1, a.sc || 1, a.n, a.tn || 0, a.bp].join(',');
        if (sig[k]) dupSig.push(sig[k] + '=' + x.id); sig[k] = x.id;
        motifs[a.m] = (motifs[a.m] || 0) + 1; vars[a.m + '.' + a.v] = 1;
      });
      check(dupSig.length === 0, '同じタイプ内で演出が完全に使い回されている: ' + dupSig.slice(0, 5).join(', '));
      var M12 = ['slash', 'rush', 'impact', 'beam', 'orb', 'multi', 'fall', 'breath', 'field', 'bind', 'summon', 'ultimate'];
      check(M12.every(function (m) { return motifs[m] > 0; }) && Object.keys(c.__eval('VFX_MOTIFS')).length === 12, '12モチーフ全てが使われていない: ' + JSON.stringify(motifs));
      check(Object.keys(vars).length >= 70, 'バリエーションが少ない: ' + Object.keys(vars).length);
      check(sty.filter(function (x) { return x.r === 'SS'; }).every(function (x) { return x.a.u === 1; }), 'SSに u(アルティメット) が無い');
      function styleOf(nm, ty) { return sty.filter(function (x) { return x.n === nm && (!ty || x.t === ty); })[0].a; }
      var hi = styleOf('ひのこ'), ka = styleOf('かえんほうしゃ'), dm = styleOf('だいもんじ'), fk = styleOf('ふんか');
      check(hi.m === 'multi' && (hi.sc || 1) < 1, 'ひのこ = 小粒連射 ' + JSON.stringify(hi));
      check(ka.m === 'breath' && ka.v === 'flame', 'かえんほうしゃ = 直線炎流(ブレス) ' + JSON.stringify(ka));
      check(dm.bp === 'dai', 'だいもんじ = 大の字爆発 ' + JSON.stringify(dm));
      check(fk.m === 'fall' && fk.v === 'erupt', 'ふんか = 頭上噴火 ' + JSON.stringify(fk));
      check(styleOf('ぜったいれいど').v === 'zero' && styleOf('ギガメテオ').v === 'meteor' && styleOf('エクスカリバー').v === 'sword' && styleOf('デスストライク').v === 'scythe', '一撃必殺4種の専用演出');
      /* タイプ別の芯/外殻/質感/ピッチ */
      var tfx = ev('TYPES.map(function(t){return t.fx;})');
      check(tfx.every(function (f) { return f && f.core && f.shell && f.mote && f.pitch > 0 && f.cb.length && f.sb.length; }), 'タイプ別の演出設計(fx) が欠けている');
      check(new Set(tfx.map(function (f) { return f.mote; })).size === 10, 'タイプごとに粒子の質感が違わない');
    }

    /* 6-2. 3段階フェーズ: ①予備動作(SSは約1秒)→②展開→③炸裂。予備動作中は判定が出ない */
    c.__eval('Eng.purge("p1"); Mesh.clearAll(); Players.p1.cd={}; Players.p1.type="fire";');
    var hm = homes[1];
    W.players.p1.pos = [hm[0] - 16, hm[1], hm[2]]; W.players.p1.dir = [1, 0, 0]; W.players.p1.hp = 100;
    W.players.p2.pos = [hm[0] - 1, hm[1], hm[2] + 12];
    c.__eval('Mobs.list.forEach(function(m){m.hp=m.max;}); Loadout.equip(Players.p1,0,"fir_40");');      // エターナルフレア(SS)
    var st0 = ev('Vfx.stat');
    W.players.p1.sel = 0; W.T += 300; c.onPlayerClick('p1', true);
    c.__tick(1);
    check(ev('Vfx.stat').charge === st0.charge + 1, tag + '①予備動作の演出が出ない');
    check(c.__eval('Proj.list.length') === 0, tag + 'SSの1秒チャージ中に弾が出ている');
    var chargeParts = c.__eval('Mesh.h.length');
    check(chargeParts >= 12, tag + 'SSチャージ演出が少ない: ' + chargeParts);
    c.__tick(18);     // 約0.6秒: まだチャージ中
    check(c.__eval('Proj.list.length') === 0, tag + 'SSが1秒より早く発射された');
    c.__tick(14);     // 1秒経過 → 発射
    check(c.__eval('Proj.list.length') === 1 && c.__eval('!!Proj.list[0].vis && Proj.list[0].vis.parts.length >= 2'), tag + '②弾が2重キューブで出ない');
    /* 弾の補間アニメ: 毎tick 位置・回転が変わる + 2tickおきの残像 */
    var pv0 = ev('Proj.list[0].vis.parts.map(function(q){return {p:q.h.pos,r:q.h.rot};})');
    var tr0 = c.__eval('Anim.stat.added');
    c.__tick(4);
    if (c.__eval('Proj.list.length') === 1) {
      var pv1 = ev('Proj.list[0].vis.parts.map(function(q){return {p:q.h.pos,r:q.h.rot};})');
      check(pv1[0].p[0] !== pv0[0].p[0] && pv1[0].r[1] !== pv0[0].r[1], tag + '弾の位置/回転が補間されていない');
      check(Math.sign(pv1[0].r[1] - pv0[0].r[1]) !== Math.sign(pv1[1].r[1] - pv0[1].r[1]), tag + '内外のキューブが逆回転していない');
      check(c.__eval('Anim.stat.added') - tr0 >= 2, tag + '残像トレイルが出ない');
    }
    c.__tick(40);
    check(ev('Vfx.stat').impact > st0.impact, tag + '③着弾の炸裂演出が出ない');

    /* 6-3. 全モチーフを1技ずつ: 箱1個ではなく多数のパーツが補間アニメで動く */
    var reps = ev('(function(){var o={},r=[];Moves.list.forEach(function(m){var k=m.animStyle.m;if(!o[k]&&m.cat!=="support"||(!o[k]&&["field","bind","summon"].indexOf(k)>=0)){o[k]=1;r.push(m.id);}});return r;})()');
    check(reps.length === 12, tag + '12モチーフの代表技が揃わない: ' + reps.length);
    reps.forEach(function (mid) {
      c.__eval('Eng.purge("p1"); Mesh.clearAll(); Anim.list.length=0; Mobs.list.forEach(function(m){m.hp=m.max;});');
      var h0 = homes[2];
      W.players.p1.pos = [h0[0] - 5, h0[1], h0[2]]; W.players.p1.dir = [1, 0, 0]; W.players.p1.hp = 100;
      c.__eval('Players.p1.type = Moves.byId["' + mid + '"].type; Loadout.equip(Players.p1,0,"' + mid + '"); Players.p1.cd={};');
      var s0 = ev('Mesh.stat'), a0 = c.__eval('Anim.stat.added'), v0 = ev('Vfx.stat');
      W.T += 300; c.onPlayerClick('p1', true);
      var moved = 0, sample = null, peak = 0;
      for (var k = 0; k < 45; k++) {
        c.__tick(1);
        peak = Math.max(peak, c.__eval('Mesh.h.length'));
        if (k === 6) sample = ev('Anim.list.slice(0,20).map(function(t){return t.h.pos.concat(t.h.scl);})');
        if (k === 8 && sample) {
          var now = ev('Anim.list.slice(0,20).map(function(t){return t.h.pos.concat(t.h.scl);})');
          for (var q = 0; q < Math.min(now.length, sample.length); q++) if (JSON.stringify(now[q]) !== JSON.stringify(sample[q])) moved++;
        }
      }
      var s1 = ev('Mesh.stat'), v1 = ev('Vfx.stat'), parts = s1.spawned - s0.spawned, tracks = c.__eval('Anim.stat.added') - a0;
      var need = mode.name === 'entity' ? 25 : 8;
      check(parts >= need, tag + mid + ' の演出パーツが少ない(箱が数個だけ): ' + parts);
      check(tracks >= (mode.name === 'entity' ? 15 : 5), tag + mid + ' の補間アニメが少ない: ' + tracks);
      check(moved >= 1, tag + mid + ' のパーツが毎tick動いていない');
      check(v1.charge > v0.charge && v1.main > v0.main, tag + mid + ' の①予備動作/②展開が欠けている ' + JSON.stringify([v0, v1, W.msgs.slice(-3)]));
      check(peak <= (mode.name === 'entity' ? 380 : 110), tag + mid + ' でメッシュ上限超過 ' + peak);
    });
    if (mode.name === 'entity') {
      check(W.xform.rot > 50 && W.xform.scl > 20, tag + '回転/拡縮がエンティティに反映されない rot=' + W.xform.rot + ' scl=' + W.xform.scl);
      var eo = Object.keys(W.ents).map(function (k) { return W.ents[k]; }).filter(function (e) { return e.mesh; })[0];
      var anyMesh = c.__eval('Mesh.h.length') > 0 ? eo : null;
      if (anyMesh) check(anyMesh.o.emissiveColor && anyMesh.o.diffuseColor && anyMesh.o.width > 0 && anyMesh.o.depth > 0, tag + 'メッシュに 芯/外殻カラー・寸法 が渡っていない');
    } else {
      /* ブロック代替: 細長いパーツは長軸に沿って複数セルで描く */
      var segCells = c.__eval('(function(){var h=Mesh.spawn({pos:[' + (hm[0] - 3) + ',' + (hm[1] + 3) + ',' + hm[2] + '],block:"Stone",scl:[3,0.1,0.1],ttl:500,prio:2});var n=h?h.cells.length:0;Mesh.remove(h);return n;})()');
      check(segCells >= 2, tag + '細長いパーツが1セルでしか描かれない: ' + segCells);
    }

    /* 6-4. ヒット手応え: ダメージ数値 + ばつぐん! + タイプ一致 + 2層ヒット音(低音+高音) + 連続ヒットでピッチ上昇 */
    /* 追加効果(継続ダメージ等)で倒れているダミーを復活させてから測る */
    c.__eval('Eng.purge("p1"); Mesh.clearAll(); Object.keys(St).forEach(function(k){delete St[k];}); Mobs.list.forEach(function(m){m.respawnAt=0;});');
    c.__tick(3);
    c.__eval('Players.p1.type="fire"; Players.p1.cd={}; Mobs.list.forEach(function(m){m.hp=m.max;});');
    var gIdx = ev('Mobs.list.map(function(m){return m.type;})').indexOf('grass');
    var gh = homes[gIdx], gid = c.__eval('Mobs.list[' + gIdx + '].id');
    W.players.p1.pos = [gh[0] - 2.5, gh[1], gh[2]]; W.players.p1.dir = [1, 0, 0];
    W.sounds.length = 0; W.msgs.length = 0;
    c.__eval('Msg._last = {}; Combat.hit("p1", "' + gid + '", Moves.byId.fir_02, 60, {});');
    var lastMsg = W.msgs.filter(function (m) { return String(m).indexOf('-') >= 0; }).pop() || '';
    check(/ばつぐん！/.test(lastMsg) && /タイプ一致/.test(lastMsg) && /-\d+/.test(lastMsg), tag + 'ヒット表示(数値/ばつぐん/タイプ一致): ' + lastMsg);
    var low = W.sounds.filter(function (x) { return x.r < 0.7; }).length, high = W.sounds.filter(function (x) { return x.r > 1; }).length;
    check(low >= 1 && high >= 1, tag + '2層ヒット音(低音+高音)が鳴らない ' + JSON.stringify(W.sounds.slice(0, 6)));
    W.sounds.length = 0;
    c.__eval('Vfx._combo = {};');
    var ks = [0, 1, 2].map(function () { var k = c.__eval('Vfx.hitSnd(Vfx.style(Moves.byId.fir_02), [0,151,0], "p1")'); W.T += 120; return k; });
    var hr = W.sounds.filter(function (x) { return x.r > 0.9; }).map(function (x) { return x.r; });
    check(ks.join() === '0,1,2' && hr.length === 3 && hr[0] < hr[1] && hr[1] < hr[2] && Math.abs(hr[1] / hr[0] - 1.15) < 0.01 && Math.abs(hr[2] / hr[0] - 1.3) < 0.01, tag + '連続ヒット音のピッチが 1.0→1.15→1.3 で上がらない ' + JSON.stringify(hr));

    /* 6-5. 鉄壁のメッシュ上限: SS技を大量同時発動しても 400 を超えず、間引きはコアを消さず、最後は全消滅 */
    c.__eval('Eng.purge("p1"); Mesh.clearAll(); Mesh.thinCore = 0; (function(){var t=Mesh.thin;Mesh.thin=function(){var r=Mesh.remove;Mesh.remove=function(h){if(h.prio>=2)Mesh.thinCore++;r(h);};try{t();}finally{Mesh.remove=r;}};})();');
    var heavy = ev('Moves.list.filter(function(m){return m.rank==="SS"||m.rank==="S";}).map(function(m){return m.id;})');
    var maxH = 0, lightSeen = false;
    W.players.p1.pos = [hm[0] - 6, hm[1], hm[2]];
    for (var hi2 = 0; hi2 < (mode.name === 'entity' ? 60 : 24); hi2++) {
      var hid = heavy[(hi2 * 7) % heavy.length];
      c.__eval('Players.p1.type = Moves.byId["' + hid + '"].type; Loadout.equip(Players.p1,0,"' + hid + '"); Players.p1.cd={}; Status.clear("p1");');
      W.players.p1.hp = 100; W.T += 120; c.onPlayerClick('p1', true);
      c.__tick(3);
      maxH = Math.max(maxH, c.__eval('Mesh.h.length'));
      if (c.__eval('Mesh.isLight()')) lightSeen = true;
    }
    check(maxH <= (mode.name === 'entity' ? 380 : 110), tag + '大量同時発動でメッシュ上限超過: ' + maxH);
    if (mode.name === 'entity') {
      check(W.maxEnts <= 400 + 20, tag + '大量同時発動で実エンティティ400超過: ' + W.maxEnts);
      check(lightSeen, tag + '大量同時発動で軽量化モードに入らない(最大' + maxH + ')');
    }
    check(c.__eval('Mesh.thinCore') === 0, tag + '間引きでコア演出(prio2)を消した');
    c.__eval('Eng.purge("p1");');
    c.__tick(320);
    check(c.__eval('Mesh.h.length') === 0 && c.__eval('Anim.list.length') === 0, tag + '大量発動後にメッシュ/アニメが残る ' + c.__eval('Mesh.report()'));
    if (mode.name === 'entity') check(W.meshCreated === W.meshDeleted, tag + '大量発動後の deleteEntity 漏れ: 生成' + W.meshCreated + ' 削除' + W.meshDeleted);
    else check(Object.keys(c.__eval('Mesh.cells')).length === 0 && c.__eval('Mesh.cellN') === 0, tag + 'ブロック代替のセルが残る');
    c.__eval('Mobs.list.forEach(function(m){m.hp=m.max;});');
    c.__tick(140);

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


    /* --- 7b. 技のバリエーション(追加効果・挙動フラグ)と技検索UI --- */
    c.__eval('Players.p1.mode="colosseum"; Players.p1.moves=Moves.ids(); Players.p1.cd={}; Eng.purge("p1"); Object.keys(St).forEach(function(k){delete St[k];}); Mobs.list.forEach(function(m){m.respawnAt=0;});');
    c.__tick(3);
    W.players.p1.pos = [60, 151, 0.5]; W.players.p1.hp = 100;
    var dums = ev('Mobs.list.filter(function(m){return m.kind==="dummy"&&!m.dead;}).map(function(m){return m.id;})');
    var da = dums[0], db = dums[1];
    W.ents[db].pos = [W.ents[da].pos[0] + 2, W.ents[da].pos[1], W.ents[da].pos[2]];       // 連鎖の確認用に隣へ
    var fxr = ev('(function(){' +
      'Eng.refresh(); var a=Mobs.byId["' + da + '"], b=Mobs.byId["' + db + '"]; var r={};' +
      'var mk=function(fx,ex){var o={id:"t_fx",name:"テスト",type:"normal",cat:"phys",rank:"C",kind:"combo",power:50,range:3,ct:3,fx:fx};for(var k in ex)o[k]=ex[k];return o;};' +
      'var dmg=function(m,pre){a.hp=a.max;if(pre)pre();var h=a.hp;Combat.hit("p1",a.id,m,50,{kb:0,quiet:true});var d=h-a.hp;a.hp=a.max;return d;};' +
      'var avg=function(m,pre){var s=0;for(var i=0;i<12;i++){delete St[a.id];s+=dmg(m,pre);}return s/12;};' +
      'var base=avg(mk(null));' +
      'r.crit=avg(mk([{k:"crit",v:1.5}]))/base;' +
      'r.exec=avg(mk([{k:"execute",v:2}]),function(){a.hp=a.max*0.4;})/base; r.execHi=avg(mk([{k:"execute",v:2}]))/base;' +
      'r.hex=avg(mk([{k:"hex",v:1.8}]),function(){Status.dot(a.id,"p1",3000,"poison",5);})/base;' +
      'r.pierce=avg(mk([{k:"pierceDef",v:60}]))/base;' +
      'delete St[a.id]; Combat.hit("p1",a.id,mk([{k:"burn",t:3,v:7}]),50,{kb:0,quiet:true}); r.burn=!!(St[a.id]&&St[a.id].dots.burn&&St[a.id].dots.burn.pts===7);' +
      'Combat.hit("p1",a.id,mk([{k:"slow",t:3,v:0.5}]),50,{kb:0,quiet:true}); r.slow=Status.mult(a.id,"spd")<0.6; r.ail=Status.ailing(a.id);' +
      'delete St[a.id]; Combat.hit("p1",a.id,mk([{k:"frost",t:1.5}]),50,{kb:0,quiet:true}); r.frost=Status.isBound(a.id);' +
      'delete St[a.id]; Status.addBuff(a.id,"atk",1.5,5000); Status.addBarrier(a.id,50,5000); Combat.hit("p1",a.id,mk([{k:"strip"}]),50,{kb:0,quiet:true}); r.strip=Status.buffCount(a.id)===0&&!Status.hasBarrier(a.id);' +
      'delete St[a.id]; Combat.hit("p1",a.id,mk([{k:"atkDown",t:3,v:0.8},{k:"defDown",t:3,v:0.8}]),50,{kb:0,quiet:true}); r.down=Status.mult(a.id,"atk")<0.85&&Status.mult(a.id,"def")<0.85;' +
      'delete St.p1; Combat.hit("p1",a.id,mk([{k:"selfBuff",s:"spa",v:1.3,t:5}]),50,{kb:0,quiet:true}); r.self=Status.mult("p1","spa")>1.25;' +
      'b.hp=b.max; a.hp=a.max; Combat.hit("p1",a.id,mk([{k:"chain",n:2,v:50}]),50,{kb:0,quiet:true}); r.chain=b.hp<b.max; b.hp=b.max;' +
      'r.dot0=a.hp; delete St[a.id]; Status.dot(a.id,"p1",3000,"curse",9); return r;})()');
    check(fxr.crit > 1.35 && fxr.crit < 1.65, tag + '急所(1.5倍)が効かない ' + fxr.crit);
    check(fxr.exec > 1.8 && fxr.exec < 2.2 && fxr.execHi < 1.15, tag + 'とどめ(HP半分以下で2倍)が効かない ' + fxr.exec + '/' + fxr.execHi);
    check(fxr.hex > 1.6 && fxr.hex < 2.0, tag + 'たたり(状態異常で1.8倍)が効かない ' + fxr.hex);
    check(fxr.pierce > 1.1, tag + '防御貫通が効かない ' + fxr.pierce);
    check(fxr.burn && fxr.slow && fxr.ail && fxr.frost && fxr.strip && fxr.down && fxr.self && fxr.chain, tag + '追加効果(やけど/鈍足/こおり/強化解除/能力ダウン/自己強化/連鎖)が働かない ' + JSON.stringify(fxr));
    var hpDot0 = c.__eval('Mobs.byId["' + da + '"].hp');
    c.__tick(45);
    check(c.__eval('Mobs.byId["' + da + '"] ? Mobs.byId["' + da + '"].hp : 0') < hpDot0, tag + 'のろい(継続ダメージ)が入らない');
    /* 吸収・反動(プレイヤー) */
    W.players.p1.hp = 50;
    c.__eval('Mobs.byId["' + da + '"].hp = 99999; Combat.hit("p1","' + da + '",{id:"t",name:"t",type:"normal",cat:"phys",rank:"C",kind:"combo",power:90,range:3,ct:3,fx:[{k:"drain",v:100}]},90,{kb:0,quiet:true});');
    check(W.players.p1.hp > 50, tag + '吸収で回復しない ' + W.players.p1.hp);
    W.players.p1.hp = 100;
    c.__eval('Combat.hit("p1","' + da + '",{id:"t",name:"t",type:"normal",cat:"phys",rank:"C",kind:"combo",power:90,range:3,ct:3,fx:[{k:"recoil",v:50}]},90,{kb:0,quiet:true});');
    check(W.players.p1.hp < 100 && W.players.p1.hp >= 1, tag + '反動ダメージが入らない ' + W.players.p1.hp);
    /* 反射バリア: 攻撃してきた相手にダメージが返る */
    W.players.p1.hp = 100;
    var rf = ev('(function(){var a=Mobs.byId["' + da + '"]; a.hp=a.max; Status.addBarrier("p1",500,5000); Status.get("p1").reflect={until:U.now()+5000,v:100}; Combat.hit(a.id,"p1",Moves.byId.nor_01,80,{kb:0,quiet:true}); return a.hp<a.max;})()');
    check(rf, tag + '反射バリアが攻撃者にダメージを返さない');
    c.__eval('delete St.p1; Object.keys(St).forEach(function(k){delete St[k];}); Mobs.list.forEach(function(m){m.hp=m.max;});');
    /* 挙動フラグ: 先制 / 全周囲 / ブーメラン / 扇状 / ヒット&アウェイ */
    check(c.__eval('Eng.precastMs({rank:"A",cat:"phys",quick:true})') === 0 && c.__eval('Eng.precastMs({rank:"A",cat:"phys"})') > 0, tag + '先制技に予備動作が残る');
    var castAt = function (mid, pos, dir, ticks) {
      W.players.p1.pos = pos.slice(); W.players.p1.dir = dir;
      c.__eval('Players.p1.cd={}; Loadout.equip(Players.p1,0,"' + mid + '"); Players.p1.ui.mode="battle";');
      W.players.p1.sel = 0; c.onPlayerClick('p1', true);
      if (ticks) c.__tick(ticks);
    };
    var spinId = c.__eval('Moves.list.filter(function(m){return m.spin&&m.kind==="combo";})[0].id');
    var ap = W.ents[da].pos;
    c.__eval('Mobs.byId["' + da + '"].hp = Mobs.byId["' + da + '"].max;');
    castAt(spinId, [ap[0] + 1.6, ap[1], ap[2]], [1, 0, 0], 40);       // 敵に背を向けたまま
    check(c.__eval('Mobs.byId["' + da + '"].hp < Mobs.byId["' + da + '"].max'), tag + '全周囲(spin)の技が背後に当たらない: ' + spinId);
    var boomId = c.__eval('Moves.list.filter(function(m){return m.boom;})[0].id'), sawBack = false, ended = false;
    castAt(boomId, [ap[0] - 12, ap[1], ap[2] + 3], [1, 0, 0], 0);
    for (var bt = 0; bt < 120 && !ended; bt++) {
      c.__tick(1);
      if (c.__eval('Proj.list.some(function(p){return p.boom&&p.back;})')) sawBack = true;
      if (sawBack && !c.__eval('Proj.list.some(function(p){return p.boom;})')) ended = true;
    }
    check(sawBack && ended, tag + 'ブーメランが戻ってこない/消えない: ' + boomId);
    var fanMv = ev('(function(){var m=Moves.list.filter(function(m){return m.fan&&m.rank==="C";})[0];return {id:m.id,n:m.shots};})()');
    castAt(fanMv.id, [ap[0] - 12, ap[1], ap[2]], [1, 0, 0], 12);
    var fanDirs = ev('Proj.list.filter(function(p){return p.mv.fan;}).map(function(p){return Math.round(Math.atan2(p.dir[2],p.dir[0])*100);})');
    check(fanDirs.length === fanMv.n && fanDirs.filter(function (x, i) { return fanDirs.indexOf(x) === i; }).length === fanMv.n, tag + '扇状一斉射が同時に別方向へ出ない ' + JSON.stringify(fanDirs));
    c.__tick(40);
    var backId = c.__eval('Moves.list.filter(function(m){return m.back&&m.kind==="bolt";}).concat(Moves.list.filter(function(m){return m.back;}))[0].id');
    castAt(backId, [ap[0] - 8, ap[1], ap[2]], [1, 0, 0], 0);
    var bxMax = W.players.p1.pos[0];
    for (var bk = 0; bk < 30; bk++) { c.__tick(1); bxMax = Math.max(bxMax, W.players.p1.pos[0]); }
    check(W.players.p1.pos[0] < bxMax - 0.3, tag + 'ヒット&アウェイで後ろへ下がらない: ' + backId + ' 最前' + bxMax + '→' + W.players.p1.pos[0]);
    c.__eval('Eng.purge("p1"); Object.keys(St).forEach(function(k){delete St[k];});');

    /* 技検索UI: ショップの検索/絞り込み/並び替え/図鑑、チャット !search !info !equip(技名) */
    W.players.p1.pos = [0.5, 151, 0.5];
    c.onPlayerChat('p1', '!lobby', 'g'); c.__tick(5);
    c.__eval('Players.p1.moves = Moves.ids();');
    var sbuy = function (key, val) { c.onPlayerBoughtShopItem('p1', 'Moves', key, {}, val); c.__tick(12); };
    var opts0 = function () { return (W.shop.p1['Moves/slot_0'].userInput || {}).dropdownOptions || []; };
    sbuy('slot_reset', undefined);
    sbuy('slot_filter', '全タイプ');
    sbuy('slot_search', 'やけど');
    var o1 = opts0();
    check(o1.length >= 5 && o1.length <= 50 && o1.every(function (l) { return c.__eval('(function(){var t=' + JSON.stringify(l) + ';var m=Moves.list.filter(function(m){return UI.moveLabel(m)===t;})[0];return !!m&&(m.desc.indexOf("やけど")>=0||HitFx.text(m).indexOf("やけど")>=0);})()'); }), tag + '検索「やけど」の結果が正しくない ' + o1.length);
    sbuy('slot_cat', 'ランク: A');
    var o2 = opts0();
    check(o2.length >= 1 && o2.length < o1.length && o2.every(function (l) { return l.indexOf('[A]') === 0; }), tag + 'ランク絞り込みが効かない ' + JSON.stringify(o2.slice(0, 3)));
    sbuy('slot_cat', '分類: 特殊');
    var o3 = opts0();
    check(o3.every(function (l) { return c.__eval('Moves.list.filter(function(m){return UI.moveLabel(m)===' + JSON.stringify(l) + ';})[0].cat') === 'spec'; }), tag + '分類絞り込みが効かない');
    sbuy('slot_reset', undefined);
    sbuy('slot_filter', '全タイプ');
    sbuy('slot_fx', '効果: ' + c.__eval('MoveFind.FX_GROUPS[6].name'));
    var o4 = opts0();
    check(o4.length >= 3 && o4.every(function (l) { return c.__eval('(function(){var m=Moves.list.filter(function(m){return UI.moveLabel(m)===' + JSON.stringify(l) + ';})[0];return !!(m.quick||m.back||m.rear||m.kind==="warp");})()'); }), tag + '効果グループ(機動)の絞り込みが効かない');
    sbuy('slot_fx', '並び: CTが短い順');
    var cts = opts0().map(function (l) { return c.__eval('Moves.list.filter(function(m){return UI.moveLabel(m)===' + JSON.stringify(l) + ';})[0].ct'); });
    check(cts.every(function (x, i) { return i === 0 || cts[i - 1] <= x; }), tag + '並び替え(CTが短い順)が効かない ' + cts.join(','));
    var pick = opts0()[1];
    sbuy('slot_3', pick);
    check(c.__eval('UI.moveLabel(Moves.byId[Players.p1.slots[3]])') === pick, tag + '絞り込み後のリストから装備できない');
    W.msgs.length = 0;
    sbuy('slot_info', '・' + c.__eval('UI.moveLabel(Moves.byId.gho_25)'));
    check(W.msgs.some(function (m) { return String(m).indexOf('【ひとだま】') >= 0; }), tag + '技図鑑の詳細表示が出ない');
    check((W.shop.p1['Moves/slot_search'].userInput || {}).type === 'text', tag + '検索欄がテキスト入力になっていない');
    W.msgs.length = 0;
    c.onPlayerChat('p1', '!search こおり 物理 A', 'g');
    var sr = W.msgs.filter(function (m) { return /ice_\d+/.test(String(m)); });
    check(sr.length >= 3 && sr.every(function (m) { return /\[A\]/.test(m) && /こおり・物理/.test(m); }), tag + '!search の複合条件が効かない ' + sr.length);
    c.onPlayerChat('p1', '!equip 2 かえんほうしゃ', 'g');
    check(c.__eval('Players.p1.slots[1]') === 'fir_26', tag + '!equip で技名指定ができない');
    W.msgs.length = 0;
    c.onPlayerChat('p1', '!info ギガドレイン', 'g');
    check(W.msgs.some(function (m) { return String(m).indexOf('吸収') >= 0; }), tag + '!info で効果が表示されない');
    sbuy('slot_reset', undefined);

    /* --- 8. 新機能 --- */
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
        'var mv=Moves.at(Moves.byId.nor_05,' + lv + '),cp={};for(var k in mv)cp[k]=mv[k];cp.fx=null;' +      /* 急所などの乱数効果を除いて比べる */
        'Combat.hit("p1",m.id,cp,cp.power,{kb:0,quiet:true});var d=m.max-m.hp;m.hp=m.max;return d;})()');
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
    c.onPlayerBoughtShopItem('p1', 'Battle', 'b_ranked', {}, undefined);   // Bキー: ランクマッチ参加
    check(c.__eval('Players.p1.queued') === true, tag + 'Bキーからランク待機に入れない');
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
    c.onPlayerBoughtShopItem('p1', 'Battle', 'b_col', {}, undefined);        // Bキー: コロシアム
    check(c.__eval('Players.p1.mode') === 'colosseum' && !!c.__eval('Players.p1.col') && c.__eval('Players.p1.col.wave') === 1, tag + 'コロシアムを開始できない');
    var CoP = JSON.parse(c.__eval('JSON.stringify(CFG.COLOSSEUM.POS)'));
    check(Math.abs(W.players.p1.pos[0] - CoP.x) < CoP.r && Math.abs(CoP.x - 64) > 40, tag + '専用コロシアムに移動しない: ' + W.players.p1.pos);
    c.__tick(55);
    check(c.__eval('Players.p1.col.state') === 'intro' && c.__eval('Players.p1.col.plan.list.length') >= 2, tag + '召喚の予兆(intro)が無い: ' + c.__eval('Players.p1.col.state'));
    c.__tick(45);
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
    c.__tick(70);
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
    W.players.p2.pos = [CoP.x + 9, 151, 0]; c.__eval('Players.p2.mode = "lobby";');
    c.__tick(200);
    check(W.players.p2.hp === hp2, tag + '敵が無関係なプレイヤーを攻撃した');
    c.onPlayerLeave('p1'); delete W.players.p1; c.__tick(15);
    check(c.__eval('Mobs.list.filter(function(m){return m.once;}).length') === 0, tag + '離脱したプレイヤーの敵が残る');
    W.addPlayer('p1', [0.5, 151, 0.5], [1, 0, 0]); c.onPlayerJoin('p1', false); c.__tick(10);
    check(c.__eval('Players.p1.bestWave') === 3, tag + '最高ウェーブが保存/復元されない: ' + c.__eval('Players.p1.bestWave'));
    W.players.p2.pos = [0.5, 151, 0.5];
    c.__eval('Players.p1.moves = Moves.ids();');

    /* 8-6b. 予告攻撃: 円の中に留まれば命中、外へ逃げれば「回避！」 */
    c.onPlayerChat('p1', '!col', 'g'); c.__tick(100);
    c.__eval('Players.p1.col.mobs.forEach(function(m){ m.atkAt = 1e15; });');
    var tm = 'Players.p1.col.mobs[0]';
    W.players.p1.hp = 100; var pp0 = W.players.p1.pos.slice();
    c.__eval('Eng.refresh(); var _m=' + tm + '; Colo.telegraph(_m, A.pos(_m.id), Eng.snap.filter(function(e){return e.id==="p1";})[0], Moves.byId.fir_01);');
    c.__tick(30);
    check(W.players.p1.hp < 100, tag + '予告攻撃が円の中で当たらない');
    W.players.p1.hp = 100; var d0 = c.__eval('Colo.dodges || 0');
    c.__eval('Eng.refresh(); var _m=' + tm + '; Colo.telegraph(_m, A.pos(_m.id), Eng.snap.filter(function(e){return e.id==="p1";})[0], Moves.byId.fir_01);');
    W.players.p1.pos = [pp0[0] + 8, pp0[1], pp0[2] + 8];
    c.__tick(30);
    check(W.players.p1.hp === 100 && c.__eval('Colo.dodges') === d0 + 1, tag + '予告攻撃を円の外で回避できない');
    /* 撃破の爆発 → クリア花火 */
    var imp0 = c.__eval('Vfx.stat.impact');
    c.__eval('Eng.refresh(); Players.p1.col.mobs.forEach(function(m){ for (var q=0;q<30&&!m.dead;q++) Combat.hit("p1", m.id, Moves.byId.fir_01, 100, {quiet:true,kb:0}); });');
    c.__tick(20);
    check(c.__eval('Vfx.stat.impact') > imp0 + 1 && c.__eval('Players.p1.col.state') === 'prep', tag + '撃破/クリアの演出が出ない');
    c.onPlayerChat('p1', '!exit', 'g'); c.__tick(5);

    /* 8-7. コードブロック連携: 会場の座標へテレポートしてきた人を自動検知して開始 */
    var Vn = JSON.parse(c.__eval('JSON.stringify([CFG.COLOSSEUM.POS, CFG.MODE.BRAWL, CFG.MODE.RANKED])'));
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
    W.players.p1.pos = [64.5, 151, 0.5]; c.__tick(30);
    check(c.__eval('Players.p1.mode') === 'lobby', tag + '練習場(旧会場)で自動開始した');
    c.onPlayerChat('p1', '!lobby', 'g'); c.__tick(10);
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

  /* ===== 5b. パーティクル描画 / 頭上の体力表示 / バトル参加でサバイバル / 敵の素手攻撃無効 / 能力上限200 ===== */
  (function () {
    var W = makeWorld({ entityMesh: false, particle: true });
    var c = load(code, W), tag = '[particle] ';
    W.addPlayer('p1', [0.5, 151, 0.5], [1, 0, 0]); c.onPlayerJoin('p1', false);
    W.addPlayer('p2', [3, 151, 0.5], [0, 0, 1]); c.onPlayerJoin('p2', false);
    c.__tick(260);
    check(c.__eval('Mesh.mode') === 'particle', tag + 'パーティクル描画にならない: ' + c.__eval('Mesh.mode'));
    check(W.gameMode.p1 === undefined, tag + 'ロビーでサバイバル化された');
    /* 大乱闘: 参加でサバイバル+アドベンチャー、技の演出はブロックを置かず粒で描く */
    c.onPlayerChat('p1', '!brawl', 'g'); c.onPlayerChat('p2', '!brawl', 'g');
    check(W.gameMode.p1 === 'survival' && W.gameMode.p2 === 'survival', tag + 'バトル参加でサバイバルにならない');
    check([0, 1, 2, 3, 4].every(function (k) { var it = W.items['p1:' + k]; return it && it.name !== 'Air'; }), tag + 'バトル中に技アイテムが無い');
    c.__tick(100);
    W.players.p2.pos = [W.players.p1.pos[0] + 4, W.players.p1.pos[1], W.players.p1.pos[2]]; W.players.p1.dir = [1, 0, 0];
    var sb0 = W.setBlockCalls || 0, pt0 = W.particles, blk0 = JSON.stringify(W.blocks).length;
    ['fir_01', 'wat_21', 'ele_41', 'nor_05', 'ice_30', 'gho_45'].forEach(function (mid) {
      c.__eval('Players.p1.cd={}; Loadout.equip(Players.p1,0,"' + mid + '"); Players.p1.moves.push("' + mid + '");');
      c.__eval('Loadout.equip(Players.p1,0,"' + mid + '"); Players.p1.cd={};');
      W.players.p1.sel = 0; W.T += 400; c.onPlayerClick('p1', true); c.__tick(40);
    });
    check(W.particles - pt0 > 30, tag + '技の粒が出ない: ' + (W.particles - pt0));
    check(c.__eval('Mesh.cellN') === 0 && JSON.stringify(W.blocks).length === blk0, tag + 'パーティクル描画なのに演出ブロックを置いた');
    check(c.__eval('Mesh.stat.spawned') > 20, tag + 'パーツ管理(上限/TTL)が働いていない');
    /* 命中でダメージ数値と相手の残り% / 頭上に相手の% */
    W.msgs.length = 0;
    c.__eval('Eng.refresh(); Combat.hit("p1","p2",Moves.byId.fir_01,60,{quiet:true,kb:0});');
    check(W.msgs.some(function (m) { return /-\d+ ダメージ/.test(String(m)) && /残り \d+%/.test(String(m)); }), tag + '命中時にダメージ数値と残り%が出ない: ' + W.msgs.slice(-3).join(' / '));
    c.__tick(10);
    check(/^HP \d+%$/.test(String(W.tags['p1>p2'])) && /^HP \d+%$/.test(String(W.tags['p2>p1'])), tag + '大乱闘で相手の頭上に%が出ない: ' + JSON.stringify(W.tags));
    /* コロシアム: 敵の頭上に実数値。ロビーに戻ると消える */
    c.onPlayerChat('p2', '!lobby', 'g'); c.__tick(10);
    check(W.tags['p1>p2'] === null, tag + '大乱闘を抜けた相手の表示が残る');
    check(W.gameMode.p2 === 'survival' && (function () { var it = W.items['p2:0']; return !it || it.name === 'Air'; })(), tag + 'ロビーに戻っても手持ちが残る');
    c.onPlayerChat('p1', '!col', 'g'); c.__tick(100);
    var mobIds = c.__eval('Players.p1.col.mobs.map(function(m){return m.id;})');
    c.__tick(10);
    check(mobIds.length >= 2 && mobIds.every(function (id) { return /^\u2764 \d+ \/ \d+$/.test(String(W.tags['p1>' + id])); }), tag + 'コロシアムの敵の頭上に体力の実数値が出ない: ' + JSON.stringify(W.tags));
    W.msgs.length = 0;
    c.__eval('Eng.refresh(); Combat.hit("p1",Players.p1.col.mobs[0].id,Moves.byId.fir_01,40,{quiet:true,kb:0});');
    check(W.msgs.some(function (m) { return /残り \d+\/\d+/.test(String(m)); }), tag + 'コロシアムで残り体力の実数値が出ない');
    /* 敵/素手の直接攻撃は無効(ダメージは技だけ) */
    check(c.onMobDamagingPlayer(mobIds[0], 'p1', 5, 'Air') === 'preventDamage' && c.onPlayerDamagingMob('p1', mobIds[0], 5, 'Air') === 'preventDamage', tag + '技以外の攻撃が通る');
    /* 能力の上限 200 */
    c.onPlayerChat('p1', '!exit', 'g');
    c.__eval('Players.p1.stats = {hp:0,atk:0,spa:0,mag:0,def:0,spd:0}; StatUtil.add(Players.p1.stats, "atk", 999);');
    check(c.__eval('Players.p1.stats.atk') === 200 && c.__eval('CFG.STAT_MAX') === 200, tag + '能力の上限が200でない');
    check(c.__eval('Object.keys(STAT_PRESETS).every(function(k){var p=STAT_PRESETS[k];return STAT_KEYS.every(function(s){return p[s]<=200;});})'), tag + 'プリセットが上限200を超える');
    check(c.__eval('Dbg.errors.length') === 0, tag + '実行時エラー: ' + c.__eval('Dbg.errors.slice(0,3).join("\\n")'));
  })();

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

  var summary = '相性100通り一致 / 500技(各タイプ20/20/10・ランク内訳・指定名) / 全500技の発動(entity全数/block抜き取り) / 演出(12モチーフ・3段階フェーズ・補間アニメ・ヒット手応え・大量発動の上限/コア保護) / 技のバリエーション(追加効果28種・挙動フラグ9種・説明文の重複なし) / 技検索UI(検索・絞り込み・並び替え・図鑑・!search/!info/!equip技名) / ガチャ3種 / 技Lv / 保存 / ランクマッチ・大乱闘・コロシアム(ウェーブ/ボス/退出)・コードブロック会場検知 / UI(ロビーは手持ち空) / パーティクル描画・頭上の体力表示・バトル参加でサバイバル・能力上限200 / メッシュ上限・TTL・hideDist / 耐障害3種';
  return { ok: failures.length === 0, failures: failures, notes: notes, summary: summary };
}

module.exports = { run: run, makeWorld: makeWorld, load: load };

if (require.main === module) {
  var fs = require('fs'), path = require('path');
  var r = run(fs.readFileSync(path.join(__dirname, '..', 'dist_world_code.js'), 'utf8'));
  r.notes.forEach(function (n) { console.log('note: ' + n); });
  if (!r.ok) { console.error('FAILED:\n - ' + r.failures.join('\n - ')); process.exit(1); }
  console.log('OK: ' + r.summary);
}
