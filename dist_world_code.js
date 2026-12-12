// 特殊・魔法PvP — Bloxd.io World Code (v0.1.0)
// このファイルは build.js が src/ から自動生成しています。直接編集せず src/ を編集してください。
// 使い方: 内容を丸ごと World Code に貼り付けるだけ。

// ======================== 01_config.js ========================
/* =====================================================================
 * 特殊・魔法PvP  01_config.js
 *   設定値 / ユーティリティ / Bloxd API アダプタ(A)
 *
 * 方針:
 *  - Bloxd API の呼び出しは原則すべて A.* 経由（try/catch + 存在チェック付き）。
 *    実行時エラーでワールドが止まらないようにする。
 *  - 構文は ES2015 まで（?. ?? import 等は使わない）。
 * ===================================================================== */

var CFG = {
  VERSION: '0.1.0',
  PREFIX: '!',
  /* ステータス配分・技の編成・タイプ変更をロビー(安全地帯)内に限るか */
  MENU_LOBBY_ONLY: true,
  TEST_MODE: true,             // true: CTリセット等のテスト用ボタン/コマンドを有効化

  /* ロビー(安全地帯)とアリーナの座標。高さは空中に浮かせて地形と干渉させない */
  LOBBY: { x: 0, y: 150, z: 0, r: 13, safeR: 17 },
  ARENA: { x: 64, y: 150, z: 0, r: 22 },
  BUILD_PER_TICK: 14,          // 1tickに実行する地形生成ジョブ数

  /* ステータス */
  STAT_TOTAL: 500,
  STAT_MAX: 300,

  /* ホットバー: 0-4=技, 8=メニュー */
  SKILL_SLOTS: 5,
  MENU_SLOT: 8,

  /* 衝撃(applyImpulse)の全体倍率。ワールドで手応えが違うならここだけ調整 */
  IMPULSE: 1.0,

  /* ---- ショップUI(Bキー) ---- */
  SHOP: {
    IMAGE: 'info-circle',      // ショップタイルのアイコン名(公式ドキュメント記載の例)
    CAT: { stats: 'Stats', moves: 'Moves', type: 'Type', info: 'Info' }
  },

  /* ---- メッシュ管理(03_mesh_mgr.js) ---- */
  MESH: {
    MODE: 'auto',        // 'auto' | 'entity' | 'block' | 'none'
    MAX_TOTAL: 400,      // Bloxdの物理なしメッシュ上限
    SOFT: 300,           // 超えたら自動軽量化
    HARD: 380,           // これ以上は古い低優先度から強制削除
    MAX_RENDER: 100,     // 描画上限(近くにあるメッシュ数の目安)
    HIDE_DIST: 40,       // この距離外は生成しない/エンジン側でも非表示指定
    DEFAULT_TTL: 2000,   // 既定の強制寿命(ms)
    MAX_TTL: 9000,       // どんな指定でもこれ以上は生きない
    BLOCK_MAX: 110,      // ブロック代替描画時の最大数
    SPAWN_PER_TICK: 14   // 装飾メッシュの1tick生成予算
  },

  /* ---- 技エンジン(04_move_engine.js) ---- */
  ENG: {
    MAX_PROJ: 40, MAX_ZONES: 10, MAX_FAM_PER_OWNER: 3, MAX_SCHED: 400,
    DT_MAX: 0.1
  },

  /* ---- 戦闘バランス ---- */
  BAL: {
    DMG_K: 0.6,            // ダメージ係数
    BASE_HP: 100,          // Bloxdプレイヤー最大HPの想定値(取得できないとき)
    MOB_HP: 260,           // ダミー/CPUモブの仮想HP(pt)
    RESPAWN_MOB_MS: 4000
  },

  /* ---- Bloxd 上の名前(実在名のみ。使えなかった時は次候補へ自動フォールバック) ---- */
  ITEM: {
    phys:     ['Iron Sword', 'Stone Sword', 'Wooden Sword', 'Stick'],
    physHigh: ['Diamond Sword', 'Gold Sword', 'Iron Sword', 'Stick'],
    spec:     ['Bow', 'Stick'],
    atkMagic: ['Diamond', 'Stick'],
    support:  ['Apple', 'Stick'],
    menu:     ['Compass', 'Stick'],
    info:     ['Paper', 'Stick'],
    warp:     ['Ender Pearl', 'Stick'],
    ui:       ['Stick']
  },
  MOB: { dummy: ['Pig', 'Cow'], cpu: ['Zombie', 'Draugr Zombie'] },
  EFFECT: { speed: 'Speed', slow: 'Slowness', jump: 'Jump Boost', regen: 'Regeneration' },
  SOUND: {
    hit:   ['hitHurt'],
    heavy: ['hitHurt'],
    cast:  ['hitHurt'],
    dash:  ['hitHurt'],
    ice:   ['hitHurt'],
    heal:  ['hitHurt']
  }
};

/* ---------------------------------------------------------------------
 * デバッグ記録（smoke test もここを見る）
 * ------------------------------------------------------------------- */
var Dbg = {
  errors: [], errCount: 0, apiFail: {}, logs: [],
  err: function (e, ctx) {
    Dbg.errCount++;
    if (Dbg.errors.length < 40) {
      Dbg.errors.push((ctx ? '[' + ctx + '] ' : '') + (e && e.stack ? e.stack : String(e)));
    }
  },
  fail: function (name) { Dbg.apiFail[name] = (Dbg.apiFail[name] || 0) + 1; },
  log: function (s) {
    if (Dbg.logs.length < 60) Dbg.logs.push(String(s));
    try { if (typeof console !== 'undefined' && console.log) console.log(String(s)); } catch (e) {}
  }
};

/* ---------------------------------------------------------------------
 * ユーティリティ
 * ------------------------------------------------------------------- */
function safe(fn, fallback, ctx) {
  try { return fn(); } catch (e) { Dbg.err(e, ctx); return fallback; }
}

var U = {
  now: function () { return Date.now(); },
  clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
  rand: function (a, b) { return a + Math.random() * (b - a); },
  irand: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
  pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  r1: function (v) { return Math.round(v * 10) / 10; },
  r0: function (v) { return Math.round(v); },
  pad: function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; }
};

/* 3Dベクトル（配列 [x,y,z]） */
var V = {
  arr: function (p) {
    if (!p) return null;
    if (typeof p.length === 'number' && p.length >= 3) return [+p[0], +p[1], +p[2]];
    if (typeof p.x === 'number') return [p.x, p.y, p.z];
    return null;
  },
  add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
  mul: function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
  len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
  dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
  dist: function (a, b) {
    var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
    return Math.sqrt(x * x + y * y + z * z);
  },
  dist2: function (a, b) {
    var x = a[0] - b[0], z = a[2] - b[2];
    return Math.sqrt(x * x + z * z);
  },
  norm: function (a) {
    var l = V.len(a);
    if (l < 1e-6) return [0, 0, 1];
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  /* 水平成分だけの単位ベクトル */
  hdir: function (a) {
    var l = Math.sqrt(a[0] * a[0] + a[2] * a[2]);
    if (l < 1e-6) return [0, 0, 1];
    return [a[0] / l, 0, a[2] / l];
  },
  lerp: function (a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  },
  /* Y軸まわりに ang(rad) 回す */
  rotY: function (d, ang) {
    var c = Math.cos(ang), s = Math.sin(ang);
    return [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c];
  },
  floor: function (a) { return [Math.floor(a[0]), Math.floor(a[1]), Math.floor(a[2])]; }
};

/* ---------------------------------------------------------------------
 * Bloxd API アダプタ A
 *   シグネチャが環境で違っても、ここだけ直せば全体が動くようにしてある。
 * ------------------------------------------------------------------- */
var A = {};

A.has = function (n) { return typeof api !== 'undefined' && api && typeof api[n] === 'function'; };

/* 例外を握りつぶして fallback を返す API 呼び出し */
A.call = function (name, fallback, fn) {
  if (!A.has(name)) { Dbg.fail(name + '(missing)'); return fallback; }
  try { return fn(); } catch (e) { Dbg.fail(name); Dbg.err(e, name); return fallback; }
};

A.ids = function () {
  return A.call('getPlayerIds', [], function () { return api.getPlayerIds() || []; });
};

A.pos = function (id) {
  return A.call('getPosition', null, function () { return V.arr(api.getPosition(id)); });
};

A.setPos = function (id, p) {
  A.call('setPosition', null, function () { api.setPosition(id, p[0], p[1], p[2]); });
};

/* 向き(単位ベクトル)。取得失敗時は +Z */
A.facing = function (id) {
  var info = A.call('getPlayerFacingInfo', null, function () { return api.getPlayerFacingInfo(id); });
  var d = info ? V.arr(info.dir) : null;
  return d ? V.norm(d) : [0, 0, 1];
};

A.eye = function (id) {
  var info = A.call('getPlayerFacingInfo', null, function () { return api.getPlayerFacingInfo(id); });
  var c = info ? V.arr(info.camPos) : null;
  if (c) return c;
  var p = A.pos(id);
  return p ? [p[0], p[1] + 1.6, p[2]] : null;
};

A.impulse = function (id, v) {
  var k = CFG.IMPULSE;
  A.call('applyImpulse', null, function () { api.applyImpulse(id, v[0] * k, v[1] * k, v[2] * k); });
};

A.stop = function (id) {
  if (A.has('setVelocity')) {
    try { api.setVelocity(id, 0, 0, 0); } catch (e) { Dbg.fail('setVelocity'); }
  }
};

A.health = function (id) {
  var h = A.call('getHealth', null, function () { return api.getHealth(id); });
  return (typeof h === 'number') ? h : null;
};

A.maxHealth = function (id) {
  var m = A.has('getMaxHealth') ? safe(function () { return api.getMaxHealth(id); }, null) : null;
  return (typeof m === 'number' && m > 0) ? m : CFG.BAL.BASE_HP;
};

A.alive = function (id) {
  var h = A.health(id);
  return h !== null && h > 0;
};

/* HP増減(delta<0でダメージ)。applyHealthChange は整数のみ受け付けるので丸める。
 * 戻り値: 倒したか(取得できた場合) */
A.hpChange = function (id, delta, src) {
  var amt = Math.round(delta);
  if (amt === 0) amt = delta < 0 ? -1 : (delta > 0 ? 1 : 0);
  if (amt === 0) return false;
  if (A.has('applyHealthChange')) {
    try { return !!api.applyHealthChange(id, amt, src); } catch (e) { Dbg.fail('applyHealthChange'); }
  }
  var cur = A.health(id);
  if (cur === null) return false;
  var nv = U.clamp(cur + amt, 0, A.maxHealth(id));
  A.call('setHealth', null, function () { api.setHealth(id, nv, src); });
  return nv <= 0;
};

A.effect = function (id, name, ms, level) {
  A.call('applyEffect', null, function () {
    api.applyEffect(id, name, ms, { inbuiltLevel: level || 1 });
  });
};

A.msg = function (id, text, color) {
  A.call('sendMessage', null, function () { api.sendMessage(id, text, { color: color || '#ffffff' }); });
};

A.broadcast = function (text, color) {
  A.call('broadcastMessage', null, function () { api.broadcastMessage(text, { color: color || '#ffffff' }); });
};

/* 画面中央に出る一言。無ければチャットに出す */
A.fly = function (id, text, color, ms) {
  if (A.has('sendFlyingMiddleMessage')) {
    try {
      api.sendFlyingMiddleMessage(id, [{ str: text, style: { color: color || '#ffffff' } }], 0);
      return;
    } catch (e) { Dbg.fail('sendFlyingMiddleMessage'); }
  }
  A.msg(id, text, color);
};

A.block = function (x, y, z) {
  return A.call('getBlock', 'Air', function () { return api.getBlock(x, y, z); });
};

A.setBlock = function (x, y, z, name) {
  return A.call('setBlock', false, function () { api.setBlock(x, y, z, name); return true; });
};

/* 矩形塗り。setBlockRect が無ければループで代替 */
A.rect = function (x1, y1, z1, x2, y2, z2, name) {
  if (A.has('setBlockRect')) {
    try { api.setBlockRect([x1, y1, z1], [x2, y2, z2], name); return; } catch (e) { Dbg.fail('setBlockRect'); }
  }
  var x, y, z;
  for (x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
    for (y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
      for (z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) A.setBlock(x, y, z, name);
    }
  }
};

/* ブロック名が実在するか（判定手段が無ければ true 扱い） */
A.blockOk = function (name) {
  if (!A.has('blockNameToBlockId')) return true;
  try { var id = api.blockNameToBlockId(name); return typeof id === 'number' && id > 0; } catch (e) { return false; }
};

A.setItem = function (id, slot, name, amount, attrs) {
  if (!A.has('setItemSlot')) { Dbg.fail('setItemSlot(missing)'); return false; }
  try { api.setItemSlot(id, slot, name, amount, attrs || {}); return true; }
  catch (e) { Dbg.fail('setItemSlot'); return false; }
};

/* 候補リストを順に試して最初に成功したアイテム名を返す */
A.setItemAny = function (id, slot, names, amount, attrs) {
  for (var i = 0; i < names.length; i++) {
    if (A.setItem(id, slot, names[i], amount, attrs)) return names[i];
  }
  return null;
};

A.clearSlot = function (id, slot) {
  if (!A.setItem(id, slot, 'Air', 0, {})) A.call('setItemSlot', null, function () { api.setItemSlot(id, slot, 'Air'); });
};

A.selSlot = function (id) {
  var s = A.call('getSelectedInventorySlotI', null, function () { return api.getSelectedInventorySlotI(id); });
  return (typeof s === 'number') ? s : 0;
};

/* 効果音。失敗した候補は以後スキップ */
var _soundDead = {};
A.sound = function (kind, pos, vol, rate) {
  var cands = CFG.SOUND[kind] || CFG.SOUND.hit;
  if (!A.has('broadcastSound')) return;
  for (var i = 0; i < cands.length; i++) {
    var n = cands[i];
    if (_soundDead[n]) continue;
    try { api.broadcastSound(n, vol || 1, rate || 1, pos ? { playerIdOrPos: pos } : undefined); return; }
    catch (e) { _soundDead[n] = true; Dbg.fail('broadcastSound:' + n); }
  }
};

A.spawnMob = function (kind, pos, name) {
  var cands = CFG.MOB[kind] || CFG.MOB.dummy;
  if (!A.has('attemptSpawnMob')) { Dbg.fail('attemptSpawnMob(missing)'); return null; }
  for (var i = 0; i < cands.length; i++) {
    try {
      var id = api.attemptSpawnMob(cands[i], pos[0], pos[1], pos[2], { name: name });
      if (id) return id;
    } catch (e) { Dbg.fail('attemptSpawnMob'); }
    try {
      var id2 = api.attemptSpawnMob(cands[i], pos[0], pos[1], pos[2]);
      if (id2) return id2;
    } catch (e2) { Dbg.fail('attemptSpawnMob'); }
  }
  return null;
};

/* エンティティ/モブの確実な削除。ドキュメント上は despawnMob(mobId) が公式。deleteEntity は有れば使う */
A.remove = function (id) {
  var ok = false;
  if (A.has('despawnMob')) { try { api.despawnMob(id); ok = true; } catch (e) { Dbg.fail('despawnMob'); } }
  if (!ok && A.has('deleteEntity')) { try { api.deleteEntity(id); ok = true; } catch (e2) { Dbg.fail('deleteEntity'); } }
  return ok;
};

/* 固体判定(getBlockSolidity があれば優先) */
A.solidAt = function (x, y, z) {
  if (A.has('getBlockSolidity')) {
    try { return !!api.getBlockSolidity(x, y, z); } catch (e) { Dbg.fail('getBlockSolidity'); }
  }
  var b = A.block(x, y, z);
  return b !== 'Air' && b !== 'Water' && b !== 'Lava';
};

/* ---- ショップ(Bキーで開く標準ショップ画面をメニューとして使う) ---- */
A.shopCategory = function (cat, cfg) {
  A.call('configureShopCategory', null, function () { api.configureShopCategory(cat, cfg); });
};
A.shopItem = function (id, cat, key, item) {
  return A.call('createShopItemForPlayer', false, function () { api.createShopItemForPlayer(id, cat, key, item); return true; });
};
A.openShop = function (id, toggle) {
  return A.call('openShop', false, function () { api.openShop(id, !!toggle); return true; });
};
A.shopInfo = function (id, text) {
  A.call('sendOverShopInfo', null, function () { api.sendOverShopInfo(id, text); });
};

/* メッシュエンティティ生成。
 * 【注意】入手できた API ドキュメントに createEntity は載っていない(メッシュエンティティの作成APIは不明)。
 * 無い環境では自動的にブロック代替描画になる。専用APIが分かったらこの1関数だけ差し替える。 */
A.createMesh = function (spec) {
  if (!A.has('createEntity')) return null;
  return api.createEntity(spec.pos, {
    mesh: 'BloxdBlock', blockName: spec.block, scale: spec.size,
    physics: false, hideDist: CFG.MESH.HIDE_DIST
  });
};

// ======================== 02_types.js ========================
/* =====================================================================
 * 特殊・魔法PvP  02_types.js
 *   10タイプ / 相性表(無効なし) / 固有パッシブ / ランク / ステータス計算
 * ===================================================================== */

/* ---- タイプ定義 ----
 * passive の各キーは 04_move_engine.js 側で参照する。
 *   ctAll      全技CT倍率           ctMagic   魔法(攻撃魔法+補助魔法)CT倍率
 *   burnChance やけど確率           regenPct  毎秒の自動回復(最大HP比)
 *   speedLv    移動速度UP(Speed Lv) bindMult  拘束時間倍率
 *   defMult    防御倍率             kbTaken   被ノックバック倍率
 *   dmgTaken   被ダメージ倍率       lowHpBonus 相手HP半分以下で与ダメ倍率
 *   jumpLv     ジャンプ力UP         magicMult 魔法威力倍率
 */
var TYPES = [
  { id: 'normal',   name: 'ノーマル', color: '#c8c8a8', block: ['Marble', 'Stone', 'Cobblestone'],
    passive: { name: '万能の心得',     desc: '全ての技のCT -10%',                 ctAll: 0.90 } },
  { id: 'fire',     name: 'ほのお',   color: '#ff7a30', block: ['Gold Block', 'Sand', 'Stone'],
    passive: { name: '燃え移る炎',     desc: '技が当たると20%でやけど(継続ダメージ)', burnChance: 0.20 } },
  { id: 'water',    name: 'みず',     color: '#4aa8ff', block: ['Diamond Block', 'Glass', 'Stone'],
    passive: { name: '水の叡智',       desc: '魔法(攻撃/補助)のCT -12%',            ctMagic: 0.88 } },
  { id: 'grass',    name: 'くさ',     color: '#5ccf4a', block: ['Oak Leaves', 'Grass Block', 'Dirt'],
    passive: { name: '光合成',         desc: '毎秒 最大HPの0.8%を自動回復',         regenPct: 0.008 } },
  { id: 'electric', name: 'でんき',   color: '#ffe030', block: ['Sand', 'Gold Block', 'Stone'],
    passive: { name: '雷脚',           desc: '移動速度UP',                          speedLv: 1 } },
  { id: 'ice',      name: 'こおり',   color: '#9ff0ff', block: ['Ice', 'Glass', 'Stone'],
    passive: { name: '凍てつく結晶',   desc: '拘束(氷漬け等)の時間 +30%',           bindMult: 1.30 } },
  { id: 'rock',     name: 'いわ',     color: '#b09a5a', block: ['Cobblestone', 'Stone', 'Dirt'],
    passive: { name: '岩の守り',       desc: '防御+15% / ノックバック半減',         defMult: 1.15, kbTaken: 0.5 } },
  { id: 'steel',    name: 'はがね',   color: '#b8c0d0', block: ['Iron Block', 'Stone', 'Cobblestone'],
    passive: { name: '鋼の装甲',       desc: '被ダメージ -10%',                     dmgTaken: 0.90 } },
  { id: 'dark',     name: 'あく',     color: '#6a4a78', block: ['Obsidian', 'Bedrock', 'Stone'],
    passive: { name: '悪の誘惑',       desc: '相手HP50%以下で与ダメージ1.2倍',      lowHpBonus: 1.20 } },
  { id: 'ghost',    name: 'ゴースト', color: '#9a7ae0', block: ['Glass', 'Marble', 'Stone'],
    passive: { name: '幽玄の魔力',     desc: 'ジャンプ力UP＆魔法性能+10%',          jumpLv: 1, magicMult: 1.10 } }
];

var TYPE_BY_ID = {};
var TYPE_IDS = [];
(function () {
  for (var i = 0; i < TYPES.length; i++) { TYPE_BY_ID[TYPES[i].id] = TYPES[i]; TYPE_IDS.push(TYPES[i].id); }
})();

/* ---- 相性表（攻撃側 → 防御側）。無効(0倍)は存在しない ---- */
var CHART_SE = {
  normal:   [],
  fire:     ['grass', 'ice', 'steel'],
  water:    ['fire', 'rock'],
  grass:    ['water', 'rock', 'dark'],
  electric: ['water', 'steel'],
  ice:      ['grass', 'rock', 'dark'],
  rock:     ['fire', 'ice', 'electric'],
  steel:    ['ice', 'rock', 'ghost'],
  dark:     ['ghost', 'normal'],
  ghost:    ['ghost', 'normal']
};
var CHART_NVE = {
  normal:   ['rock', 'steel'],
  fire:     ['fire', 'water', 'rock'],
  water:    ['water', 'grass'],
  grass:    ['fire', 'grass', 'steel'],
  electric: ['grass', 'electric', 'rock'],
  ice:      ['fire', 'water', 'ice', 'steel'],
  rock:     ['rock', 'steel'],
  steel:    ['fire', 'water', 'electric', 'steel'],
  dark:     ['dark', 'steel'],
  ghost:    ['dark']
};

var Chart = {
  SE: 2.0, EQ: 1.0, NVE: 0.5, STAB: 1.5,
  mult: function (atk, def) {
    var se = CHART_SE[atk], nve = CHART_NVE[atk];
    if (se && se.indexOf(def) >= 0) return Chart.SE;
    if (nve && nve.indexOf(def) >= 0) return Chart.NVE;
    return Chart.EQ;
  },
  label: function (m) {
    if (m > 1.5) return '抜群!';
    if (m < 0.8) return 'いまひとつ…';
    return '';
  }
};

/* ---- ランク（CTは秒） ---- */
var RANKS = {
  C:  { ct: [3, 5],   power: [30, 60],   color: '#9fd0ff' },
  B:  { ct: [6, 10],  power: [55, 95],   color: '#8affb0' },
  A:  { ct: [11, 18], power: [90, 140],  color: '#ffd070' },
  S:  { ct: [20, 30], power: [130, 230], color: '#ff9a60' },
  SS: { ct: [35, 50], power: [0, 9999],  color: '#ff5a8a' }
};
var RANK_ORDER = ['C', 'B', 'A', 'S', 'SS'];

/* ---- 技カテゴリ ---- */
var CATS = {
  phys:     { name: '物理',     stat: 'atk', magic: false },
  spec:     { name: '特殊',     stat: 'spa', magic: false },
  atkMagic: { name: '攻撃魔法', stat: 'mag', magic: true },
  support:  { name: '補助魔法', stat: 'mag', magic: true }
};

/* ---- ステータス ---- */
var STAT_KEYS = ['hp', 'atk', 'spa', 'mag', 'def', 'spd'];
var STAT_LABEL = { hp: 'HP', atk: '攻撃(物理)', spa: '特攻(特殊)', mag: '魔法', def: '防御', spd: '素早さ' };
var STAT_HELP = {
  hp: '被ダメージ軽減（最大HP相当）',
  atk: '物理技の威力',
  spa: '特殊技の威力',
  mag: '攻撃魔法の威力・補助魔法の効果量',
  def: '被ダメージ軽減',
  spd: '移動速度とCT短縮'
};
var STAT_PRESETS = {
  balance: { hp: 83, atk: 83, spa: 83, mag: 83, def: 84, spd: 84 },
  phys:    { hp: 90, atk: 190, spa: 10, mag: 10, def: 80, spd: 120 },
  spec:    { hp: 90, atk: 10, spa: 190, mag: 10, def: 80, spd: 120 },
  magic:   { hp: 90, atk: 10, spa: 10, mag: 190, def: 80, spd: 120 },
  tank:    { hp: 190, atk: 60, spa: 60, mag: 40, def: 150, spd: 0 },
  speed:   { hp: 70, atk: 90, spa: 70, mag: 70, def: 40, spd: 160 }
};

var StatUtil = {
  sum: function (s) { var t = 0; for (var i = 0; i < STAT_KEYS.length; i++) t += s[STAT_KEYS[i]]; return t; },
  pool: function (s) { return CFG.STAT_TOTAL - StatUtil.sum(s); },
  copy: function (s) { var o = {}; for (var i = 0; i < STAT_KEYS.length; i++) o[STAT_KEYS[i]] = s[STAT_KEYS[i]]; return o; },
  /* key に delta 加減。プール/上下限を守り、実際に動いた量を返す */
  add: function (s, key, delta) {
    var cur = s[key];
    var want = U.clamp(cur + delta, 0, CFG.STAT_MAX);
    var d = want - cur;
    if (d > 0) d = Math.min(d, Math.max(0, StatUtil.pool(s)));
    s[key] = cur + d;
    return d;
  },
  /* key を v に設定(プールの範囲内) */
  set: function (s, key, v) {
    return StatUtil.add(s, key, Math.round(v) - s[key]);
  },
  applyPreset: function (s, name) {
    var p = STAT_PRESETS[name];
    if (!p) return false;
    for (var i = 0; i < STAT_KEYS.length; i++) s[STAT_KEYS[i]] = p[STAT_KEYS[i]];
    return true;
  }
};

/* ---- 数式（純関数） ---- */
var Calc = {
  /* 最大HP相当(pt) */
  effHP: function (hp) { return 80 + hp * 1.4; },
  atkF: function (a) { return 0.5 + a / 110; },
  defF: function (d) { return 1 + d / 140; },
  /* 素早さによるCT倍率 */
  ctMult: function (spd) { return U.clamp(1 / (1 + spd / 500), 0.5, 1); },
  /* 素早さによる移動速度Lv(0=なし)。-1=Slowness */
  speedLv: function (spd) { return spd >= 240 ? 2 : (spd >= 130 ? 1 : (spd < 25 ? -1 : 0)); },
  /* 魔法の効果量係数 */
  magF: function (m) { return 0.5 + m / 110; }
};

/* 技の1行説明（編成UI/チャット共通） */
function moveLine(mv) {
  var cat = CATS[mv.cat].name;
  var t = TYPE_BY_ID[mv.type].name;
  var pw = (mv.kind === 'ohko') ? '一撃必殺' : String(mv.power);
  var label = (mv.cat === 'support' && mv.kind !== 'freeze') ? '効果' : '威力';
  return '[' + mv.rank + '] ' + mv.name + ' / ' + t + '・' + cat + ' / ' + label + pw + ' 範囲' + mv.range + ' CT' + mv.ct + 's';
}

// ======================== 03_mesh_mgr.js ========================
/* =====================================================================
 * 特殊・魔法PvP  03_mesh_mgr.js
 *   全メッシュの一元管理（物理なし400上限 / 描画100上限 対策）
 *
 *  - 演出用メッシュは必ず Mesh.spawn() を通す（直接 createEntity しない）
 *  - hideDist: 近くにプレイヤーが居ない位置には生成しない + エンジンにも hideDist を渡す
 *  - TTL: すべてのメッシュに強制寿命。MAX_TTL を超える寿命は存在しない
 *  - 300個超(SOFT)で自動軽量化: 装飾(prio0)を作らない / 寿命を半分に
 *  - 380個超(HARD)は低優先度・古い順に強制削除
 *  - 削除は A.remove()（deleteEntity）。ブロック代替描画時は Air に戻す
 *  - エンティティAPIが使えない/不正な場合は自動でブロック代替描画へ切替
 *
 *  prio: 0=装飾(軽量化時は作らない) 1=通常 2=重要(弾・陣・バリア)
 * ===================================================================== */

var Mesh = {
  mode: 'none',
  h: [],            // 生存ハンドル
  cells: {},        // ブロック代替時の占有セル "x,y,z" -> handle
  budget: 0,        // 今tickの装飾生成予算
  near: 0,          // プレイヤー近傍(hideDist内)にあるメッシュ数
  _nearTick: 0,
  entFail: 0,
  retry: [],        // deleteEntity に失敗したエンティティID(再試行キュー)
  _verified: false,
  stat: { spawned: 0, removed: 0, evicted: 0, skipped: 0, entErr: 0, ttlKill: 0 }
};

Mesh.init = function () {
  var m = CFG.MESH.MODE;
  if (m === 'auto') m = A.has('createEntity') ? 'entity' : 'block';
  if (m === 'entity' && !A.has('createEntity')) m = 'block';
  Mesh.mode = m;
};

Mesh.total = function () { return Mesh.h.length; };

/* 軽量化モードか */
Mesh.isLight = function () {
  return Mesh.h.length >= CFG.MESH.SOFT || Mesh.near >= CFG.MESH.MAX_RENDER;
};

Mesh._key = function (c) { return c[0] + ',' + c[1] + ',' + c[2]; };

/* エンジンのブロック衝突判定用: そのセルが演出ブロックか */
Mesh.isFxCell = function (x, y, z) { return !!Mesh.cells[x + ',' + y + ',' + z]; };

Mesh._placeBlock = function (h, pos) {
  var c = V.floor(pos), k = Mesh._key(c);
  if (Mesh.cells[k] && Mesh.cells[k] !== h) return false;
  if (A.block(c[0], c[1], c[2]) !== 'Air') return false;
  if (!A.setBlock(c[0], c[1], c[2], h.block)) return false;
  Mesh.cells[k] = h;
  h.cell = c;
  return true;
};

Mesh._clearBlock = function (h) {
  if (!h.cell) return;
  var k = Mesh._key(h.cell);
  if (Mesh.cells[k] === h) {
    delete Mesh.cells[k];
    if (A.block(h.cell[0], h.cell[1], h.cell[2]) === h.block) A.setBlock(h.cell[0], h.cell[1], h.cell[2], 'Air');
  }
  h.cell = null;
};

/* エンティティ生成。戻り値 id か null。最初の成功時に位置取得で実在検証する */
Mesh._entSpawn = function (s) {
  var id = null;
  try { id = A.createMesh(s); } catch (e) { Dbg.err(e, 'createMesh'); }
  if (id === null || id === undefined || id === false) { Mesh._entFailed(); return null; }
  if (!Mesh._verified) {
    var p = A.pos(id);
    if (!p) { A.remove(id); Mesh._entFailed(true); return null; }
    Mesh._verified = true;
  }
  return id;
};

Mesh._entFailed = function (hard) {
  Mesh.stat.entErr++;
  Mesh.entFail += hard ? 3 : 1;
  if (Mesh.entFail >= 3 && Mesh.mode === 'entity') {
    Mesh.mode = 'block';
    Dbg.log('[Mesh] エンティティ生成に失敗したためブロック代替描画に切替');
  }
};

/* 満杯時の追い出し。自分以下の優先度で最も低く古いものを1つ消す */
Mesh._evict = function (prio) {
  var best = -1, bestP = 99, bestAge = 1e18;
  for (var i = 0; i < Mesh.h.length; i++) {
    var x = Mesh.h[i];
    if (x.prio > prio) continue;
    if (x.prio < bestP || (x.prio === bestP && x.born < bestAge)) { best = i; bestP = x.prio; bestAge = x.born; }
  }
  if (best < 0) return false;
  Mesh.stat.evicted++;
  Mesh._kill(best);
  return true;
};

/* 位置 pos の近く(hideDist)にプレイヤーが居るか */
Mesh._visible = function (pos) {
  return Eng.nearPlayer(pos, CFG.MESH.HIDE_DIST);
};

/*
 * spec: { pos:[x,y,z], block:'Ice', size:0.5, ttl:ms, prio:0|1|2,
 *         owner:id, follow:id, offset:[x,y,z] }
 * 戻り値: ハンドル or null(生成しなかった)
 */
Mesh.spawn = function (spec) {
  if (Mesh.mode === 'none' || !spec || !spec.pos) return null;
  var prio = spec.prio | 0;
  var M = CFG.MESH;

  if (!Mesh._visible(spec.pos)) { Mesh.stat.skipped++; return null; }      // hideDist
  if (prio === 0 && (Mesh.isLight() || Mesh.budget <= 0)) { Mesh.stat.skipped++; return null; }
  if (prio === 1 && Mesh.budget < -M.SPAWN_PER_TICK) { Mesh.stat.skipped++; return null; }
  Mesh.budget--;

  var cap = (Mesh.mode === 'block') ? M.BLOCK_MAX : M.HARD;
  if (cap > M.HARD) cap = M.HARD;
  if (Mesh.h.length >= cap) {
    if (!Mesh._evict(prio)) { Mesh.stat.skipped++; return null; }
  }

  var ttl = U.clamp(spec.ttl || M.DEFAULT_TTL, 80, M.MAX_TTL);
  if (Mesh.isLight() && prio < 2) ttl = Math.max(80, ttl * 0.5);
  var t = U.now();
  var h = {
    id: null, cell: null, pos: spec.pos.slice(), block: spec.block || 'Stone',
    size: spec.size || 0.5, born: t, expire: t + ttl, prio: prio,
    owner: spec.owner || null, follow: spec.follow || null, offset: spec.offset || [0, 0, 0]
  };

  if (Mesh.mode === 'entity') {
    h.id = Mesh._entSpawn({ pos: h.pos, block: h.block, size: h.size, ttl: ttl });
    if (h.id === null) {
      if (Mesh.mode !== 'block') return null;     // まだ entity モード: この1個は諦める
    }
  }
  if (Mesh.mode === 'block' && h.id === null) {
    if (!Mesh._placeBlock(h, h.pos) && !h.follow && prio < 2) { Mesh.stat.skipped++; return null; }
  }
  Mesh.h.push(h);
  Mesh.stat.spawned++;
  return h;
};

Mesh.move = function (h, pos) {
  if (!h || h.dead) return;
  h.pos = pos;
  if (h.id !== null) {
    A.call('setPosition', null, function () { api.setPosition(h.id, pos[0], pos[1], pos[2]); });
  } else if (Mesh.mode === 'block') {
    var c = V.floor(pos);
    if (h.cell && h.cell[0] === c[0] && h.cell[1] === c[1] && h.cell[2] === c[2]) return;
    Mesh._clearBlock(h);
    Mesh._placeBlock(h, pos);
  }
};

/* index i のハンドルを確実に削除 */
Mesh._kill = function (i) {
  var h = Mesh.h[i];
  if (!h) return;
  h.dead = true;
  if (h.id !== null) {
    if (!A.remove(h.id)) { Dbg.fail('mesh-remove'); Mesh.retry.push({ id: h.id, n: 1 }); }
    h.id = null;
  }
  Mesh._clearBlock(h);
  var last = Mesh.h.pop();
  if (last !== h) Mesh.h[i] = last;
  Mesh.stat.removed++;
};

Mesh.remove = function (h) {
  if (!h || h.dead) return;
  var i = Mesh.h.indexOf(h);
  if (i >= 0) Mesh._kill(i);
};

Mesh.clearOwner = function (owner) {
  for (var i = Mesh.h.length - 1; i >= 0; i--) if (Mesh.h[i].owner === owner) Mesh._kill(i);
};

Mesh.clearAll = function () {
  for (var i = Mesh.h.length - 1; i >= 0; i--) Mesh._kill(i);
  Mesh.cells = {};
  Mesh._flushRetry(100);
};

/* 削除に失敗したエンティティを再試行(最大5回)。リークさせない */
Mesh._flushRetry = function (max) {
  var n = Math.min(max, Mesh.retry.length);
  for (var i = 0; i < n; i++) {
    var r = Mesh.retry.shift();
    if (!A.remove(r.id) && ++r.n < 5) Mesh.retry.push(r);
  }
};

/* 毎tick: 予算リセット / follow 追従 / TTL 切れ削除 / 描画圧の計測 */
Mesh.update = function () {
  var t = U.now();
  Mesh.budget = CFG.MESH.SPAWN_PER_TICK;
  if (Mesh.retry.length) Mesh._flushRetry(10);
  var i, h;
  for (i = Mesh.h.length - 1; i >= 0; i--) {
    h = Mesh.h[i];
    if (t >= h.expire) { Mesh.stat.ttlKill++; Mesh._kill(i); continue; }
    if (h.follow) {
      var p = A.pos(h.follow);
      if (!p) { Mesh._kill(i); continue; }
      Mesh.move(h, [p[0] + h.offset[0], p[1] + h.offset[1], p[2] + h.offset[2]]);
    }
  }
  /* 描画圧(近傍数)は10tickに1回だけ計測 */
  Mesh._nearTick++;
  if (Mesh._nearTick >= 10) {
    Mesh._nearTick = 0;
    var n = 0;
    for (i = 0; i < Mesh.h.length; i++) if (Eng.nearPlayer(Mesh.h[i].pos, CFG.MESH.HIDE_DIST)) n++;
    Mesh.near = n;
  }
};

Mesh.report = function () {
  var s = Mesh.stat;
  return 'mesh mode=' + Mesh.mode + ' alive=' + Mesh.h.length + ' near=' + Mesh.near +
    ' light=' + (Mesh.isLight() ? 'ON' : 'off') +
    ' spawned=' + s.spawned + ' removed=' + s.removed + ' ttl=' + s.ttlKill +
    ' evicted=' + s.evicted + ' skipped=' + s.skipped + ' entErr=' + s.entErr;
};

/* ---------------------------------------------------------------------
 * Fx: 演出ヘルパー（すべて Mesh.spawn 経由 = 上限管理の対象）
 * ------------------------------------------------------------------- */
var Fx = { _blk: {} };

/* タイプ色のブロック名(実在確認済みの最初の候補) */
Fx.blk = function (type) {
  if (Fx._blk[type]) return Fx._blk[type];
  var t = TYPE_BY_ID[type], name = 'Stone';
  if (t) {
    for (var i = 0; i < t.block.length; i++) { if (A.blockOk(t.block[i])) { name = t.block[i]; break; } }
  }
  Fx._blk[type] = name;
  return name;
};

Fx.sound = function (kind, pos) { A.sound(kind, pos); };

/* 火花（ヒットスパーク） */
Fx.spark = function (pos, type, n) {
  n = n || 3;
  for (var i = 0; i < n; i++) {
    Mesh.spawn({
      pos: [pos[0] + U.rand(-0.6, 0.6), pos[1] + U.rand(-0.3, 0.7), pos[2] + U.rand(-0.6, 0.6)],
      block: Fx.blk(type), size: 0.3, ttl: U.rand(180, 360), prio: 0
    });
  }
};

/* 剣閃: 前方に弧を描く */
Fx.slash = function (pos, dir, type, reach, big) {
  var hd = V.hdir(dir), n = big ? 7 : 5, base = [pos[0], pos[1] + 1.1, pos[2]];
  for (var i = 0; i < n; i++) {
    var a = (i / (n - 1) - 0.5) * 2.0;                 // -1.0 .. 1.0 rad
    var d = V.rotY(hd, a);
    Mesh.spawn({
      pos: V.add(base, V.mul(d, reach || 2.2)),
      block: Fx.blk(type), size: big ? 0.55 : 0.4, ttl: big ? 320 : 240, prio: 0
    });
  }
};

/* 地面の輪（衝撃波・陣の縁） */
Fx.ring = function (pos, r, type, ttl, n, prio) {
  n = n || 10;
  for (var i = 0; i < n; i++) {
    var a = (i / n) * Math.PI * 2;
    Mesh.spawn({
      pos: [pos[0] + Math.cos(a) * r, pos[1] + 0.2, pos[2] + Math.sin(a) * r],
      block: Fx.blk(type), size: 0.35, ttl: ttl || 400, prio: prio === undefined ? 0 : prio
    });
  }
};

/* 直線（ビーム） */
Fx.line = function (a, b, type, step, ttl) {
  var d = V.sub(b, a), l = V.len(d);
  if (l < 0.5) return;
  var u = V.mul(d, 1 / l), s = step || 1.6;
  for (var t = 0; t <= l; t += s) {
    Mesh.spawn({ pos: V.add(a, V.mul(u, t)), block: Fx.blk(type), size: 0.4, ttl: ttl || 260, prio: 0 });
  }
};

/* 着弾 */
Fx.impact = function (pos, r, type) {
  Fx.ring(pos, Math.min(r, 6), type, 420, Math.max(6, Math.min(14, Math.round(r * 3))), 0);
  Fx.spark(pos, type, 4);
  Fx.sound('heavy', pos);
};

// ======================== 04_move_engine.js ========================
/* =====================================================================
 * 特殊・魔法PvP  04_move_engine.js
 *   技エンジン: 状態異常 / 戦闘計算 / スケジューラ / 弾 / 陣 / 召喚 / 挙動型(Kinds)
 *
 * 技は「データ(05_moves_init.js)」+「挙動型(Kinds.*)」で出来ている。
 * 新しい技は defineMove({kind:'...', ...}) を1行足すだけ。500技でもエンジンは同じ。
 *
 * 挙動型: dashSlash combo slam bolt barrage beam skyfall homing
 *         summon freeze zone healZone barrier warp buff ohko
 * ===================================================================== */

var Players = {};                  // id -> プレイヤー状態
var Mobs = { byId: {}, list: [] }; // ダミー/CPUモブ
var St = {};                       // id -> 状態異常
var Moves = { byId: {}, list: [] };
var Kinds = {};

A.name = function (id) {
  var n = A.has('getEntityName') ? safe(function () { return api.getEntityName(id); }, null) : null;
  return n ? String(n) : String(id);
};

/* ---------------------------------------------------------------------
 * Status: やけど / 拘束 / バリア / バフ / 無敵
 * ------------------------------------------------------------------- */
var Status = {};

Status.get = function (id) {
  var s = St[id];
  if (!s) s = St[id] = { burn: null, bindUntil: 0, bindPos: null, barrier: null, buffs: [], invuln: 0 };
  return s;
};
Status.clear = function (id) { delete St[id]; };

Status.addBuff = function (id, key, mult, ms) {
  var s = Status.get(id), t = U.now(), i;
  for (i = s.buffs.length - 1; i >= 0; i--) if (s.buffs[i].until <= t || s.buffs[i].k === key) s.buffs.splice(i, 1);
  s.buffs.push({ k: key, m: mult, until: t + ms });
};

Status.mult = function (id, key) {
  var s = St[id];
  if (!s || !s.buffs.length) return 1;
  var t = U.now(), m = 1;
  for (var i = 0; i < s.buffs.length; i++) {
    var b = s.buffs[i];
    if (b.until <= t) continue;
    if (b.k === key || (b.k === 'all' && (key === 'atk' || key === 'spa' || key === 'mag'))) m *= b.m;
  }
  return m;
};

Status.isBound = function (id) { var s = St[id]; return !!(s && s.bindUntil > U.now()); };

Status.bind = function (id, ms, pos) {
  var s = Status.get(id);
  s.bindUntil = Math.max(s.bindUntil, U.now() + ms);
  s.bindPos = pos;
};

Status.burn = function (id, src, ms) {
  var s = Status.get(id), t = U.now();
  s.burn = { until: t + ms, next: t + 1000, src: src };
};

Status.addBarrier = function (id, pts, ms) {
  var s = Status.get(id);
  s.barrier = { pts: pts, until: U.now() + ms };
};

Status.hasBarrier = function (id) {
  var s = St[id];
  return !!(s && s.barrier && s.barrier.until > U.now() && s.barrier.pts > 0);
};

/* バリアで吸収し、残りのダメージ(pt)を返す */
Status.absorb = function (id, pts) {
  var s = St[id];
  if (!s || !s.barrier) return pts;
  if (s.barrier.until <= U.now()) { s.barrier = null; return pts; }
  var a = Math.min(pts, s.barrier.pts);
  s.barrier.pts -= a;
  if (s.barrier.pts <= 0.01) s.barrier = null;
  return pts - a;
};

/* ---------------------------------------------------------------------
 * Ent: プレイヤー/モブ共通アクセサ
 * ------------------------------------------------------------------- */
var Ent = {};
var MOB_STATS = { hp: 100, atk: 100, spa: 100, mag: 100, def: 100, spd: 100 };

Ent.isPlayer = function (id) { return !!Players[id]; };
Ent.isMob = function (id) { var m = Mobs.byId[id]; return !!(m && !m.dead); };
Ent.exists = function (id) { return Ent.isPlayer(id) || Ent.isMob(id); };
Ent.pos = function (id) { return A.pos(id); };
Ent.type = function (id) {
  if (Players[id]) return Players[id].type;
  if (Mobs.byId[id]) return Mobs.byId[id].type;
  return 'normal';
};
Ent.alive = function (id) {
  if (Players[id]) { var h = A.health(id); return h === null ? true : h > 0; }
  var m = Mobs.byId[id];
  return !!(m && !m.dead && m.hp > 0);
};
Ent.label = function (id) {
  if (Players[id]) return A.name(id);
  var m = Mobs.byId[id];
  return m ? m.label : '?';
};

Ent.stat = function (id, key) {
  var P = Players[id], v;
  if (P) {
    v = P.stats[key];
    var pa = TYPE_BY_ID[P.type].passive;
    if (key === 'def' && pa.defMult) v *= pa.defMult;
  } else {
    v = MOB_STATS[key] || 100;
  }
  return v * Status.mult(id, key);
};

Ent.hpRatio = function (id) {
  if (Players[id]) {
    var h = A.health(id);
    return h === null ? 1 : U.clamp(h / A.maxHealth(id), 0, 1);
  }
  var m = Mobs.byId[id];
  return m ? U.clamp(m.hp / m.max, 0, 1) : 1;
};

Ent.knock = function (id, dir, strength, up) {
  if (Status.isBound(id)) return;
  var k = strength;
  if (Players[id]) {
    var pa = TYPE_BY_ID[Players[id].type].passive;
    if (pa.kbTaken) k *= pa.kbTaken;
  }
  var d = V.hdir(dir);
  A.impulse(id, [d[0] * k, up || 0, d[2] * k]);
};

/* ---------------------------------------------------------------------
 * Msg: 画面メッセージ（連打で埋まらないようスロットル）
 * ------------------------------------------------------------------- */
var Msg = { _last: {} };
Msg.toast = function (id, text, color, key, gapMs) {
  if (!Players[id]) return;
  var t = U.now(), k = id + ':' + (key || 'x');
  if (Msg._last[k] && t - Msg._last[k] < (gapMs || 300)) return;
  Msg._last[k] = t;
  A.fly(id, text, color, 900);
};
Msg.forget = function (id) {
  for (var k in Msg._last) if (k.indexOf(id + ':') === 0) delete Msg._last[k];
};

/* ---------------------------------------------------------------------
 * Eng: 空間クエリ / スナップショット
 * ------------------------------------------------------------------- */
var Eng = {
  last: 0, stamp: 0, tickN: 0, slowAt: 0, effAt: 0,
  players: [], snap: [], snapById: {}
};

Eng.inSafe = function (pos) {
  var L = CFG.LOBBY;
  return V.dist2(pos, [L.x, L.y, L.z]) < L.safeR && Math.abs(pos[1] - L.y) < 40;
};

Eng.refresh = function () {
  var t = U.now(), ids = A.ids(), i, id, p, st;
  Eng.stamp = t;
  Eng.players = [];
  Eng.snap = [];
  Eng.snapById = {};
  for (i = 0; i < ids.length; i++) {
    id = ids[i];
    p = A.pos(id);
    if (!p) continue;
    Eng.players.push({ id: id, pos: p });
    if (!Players[id] || !Ent.alive(id)) continue;
    st = St[id];
    var e = { id: id, isP: true, pos: p, center: [p[0], p[1] + 0.9, p[2]], safe: Eng.inSafe(p) };
    e.ok = !e.safe && !(st && st.invuln > t);
    Eng.snap.push(e);
    Eng.snapById[id] = e;
  }
  for (i = 0; i < Mobs.list.length; i++) {
    var m = Mobs.list[i];
    if (m.dead || m.id === null) continue;
    p = A.pos(m.id);
    if (!p) continue;
    st = St[m.id];
    var e2 = { id: m.id, isP: false, pos: p, center: [p[0], p[1] + 0.9, p[2]], safe: false };
    e2.ok = !(st && st.invuln > t);
    Eng.snap.push(e2);
    Eng.snapById[m.id] = e2;
  }
};

Eng.nearPlayer = function (pos, r) {
  var r2 = r * r;
  for (var i = 0; i < Eng.players.length; i++) {
    var q = Eng.players[i].pos, x = q[0] - pos[0], y = q[1] - pos[1], z = q[2] - pos[2];
    if (x * x + y * y + z * z <= r2) return true;
  }
  return false;
};

/* 水平扇形(近接用)。cosMin: 水平方向の角度の余弦 */
Eng.cone = function (src, pos, dir, range, cosMin) {
  var out = [], hd = V.hdir(dir), i, t;
  for (i = 0; i < Eng.snap.length; i++) {
    t = Eng.snap[i];
    if (t.id === src || !t.ok) continue;
    var vx = t.center[0] - pos[0], vz = t.center[2] - pos[2], dy = t.center[1] - (pos[1] + 0.9);
    var d = Math.sqrt(vx * vx + vz * vz);
    if (d > range + 0.5 || Math.abs(dy) > 3.2) continue;
    if (d > 1.2) {
      var cos = (vx * hd[0] + vz * hd[2]) / d;
      if (cos < cosMin) continue;
    }
    out.push({ t: t, d: d });
  }
  out.sort(function (a, b) { return a.d - b.d; });
  return out.map(function (o) { return o.t; });
};

/* 3D円錐(照準系) */
Eng.cone3 = function (src, origin, dir, range, cosMin) {
  var out = [], i, t;
  for (i = 0; i < Eng.snap.length; i++) {
    t = Eng.snap[i];
    if (t.id === src || !t.ok) continue;
    var v = V.sub(t.center, origin), d = V.len(v);
    if (d > range) continue;
    if (d > 1.5 && V.dot(v, dir) / d < cosMin) continue;
    out.push({ t: t, d: d });
  }
  out.sort(function (a, b) { return a.d - b.d; });
  return out.map(function (o) { return o.t; });
};

/* 円範囲(水平距離r) */
Eng.radius = function (src, pos, r) {
  var out = [], i, t;
  for (i = 0; i < Eng.snap.length; i++) {
    t = Eng.snap[i];
    if (t.id === src || !t.ok) continue;
    var dx = t.center[0] - pos[0], dz = t.center[2] - pos[2];
    if (Math.sqrt(dx * dx + dz * dz) <= r + 0.4 && Math.abs(t.center[1] - pos[1]) <= r + 2.5) out.push(t);
  }
  return out;
};

/* 近接の踏み込み方向補正: 前方の近い敵に向ける */
Eng.assist = function (src, pos, dir, range) {
  var hd = V.hdir(dir);
  var list = Eng.cone(src, pos, hd, range, 0.8);
  if (!list.length) return hd;
  var t = list[0];
  return V.hdir([t.center[0] - pos[0], 0, t.center[2] - pos[2]]);
};

/* 照準補正: 狭い円錐内の敵に弾道を向ける */
Eng.aimAssist = function (src, origin, dir, range, cosMin) {
  var list = Eng.cone3(src, origin, dir, range, cosMin || 0.94);
  if (!list.length) return dir;
  return V.norm(V.sub(list[0].center, origin));
};

Eng.solid = function (x, y, z) {
  var fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  if (Mesh.isFxCell(fx, fy, fz)) return false;
  return A.solidAt(fx, fy, fz);
};

/* 上から下へ走査して足場の上面Yを返す */
Eng.groundY = function (x, y, z, maxDown) {
  for (var d = 0; d <= (maxDown || 40); d++) {
    if (Eng.solid(x, y - d, z)) return Math.floor(y - d) + 1;
  }
  return y - (maxDown || 40);
};

/* レイ進行。固体に当たる手前で止まる */
Eng.rayEnd = function (origin, dir, range) {
  var step = 0.7, d, p = origin;
  for (d = step; d <= range; d += step) {
    var q = V.add(origin, V.mul(dir, d));
    if (Eng.solid(q[0], q[1], q[2])) return { pos: p, dist: d - step, hit: true };
    p = q;
  }
  return { pos: p, dist: range, hit: false };
};

/* ---------------------------------------------------------------------
 * Sched: setTimeout 代わりの遅延実行
 * ------------------------------------------------------------------- */
var Sched = { q: [] };

Sched.at = function (ms, fn, owner) {
  if (Sched.q.length >= CFG.ENG.MAX_SCHED) return false;
  Sched.q.push({ t: U.now() + ms, fn: fn, owner: owner || null });
  return true;
};

Sched.clearOwner = function (owner) {
  Sched.q = Sched.q.filter(function (e) { return e.owner !== owner; });
};

Sched.run = function () {
  var t = U.now(), keep = [], due = [], i;
  for (i = 0; i < Sched.q.length; i++) (Sched.q[i].t <= t ? due : keep).push(Sched.q[i]);
  Sched.q = keep;
  due.sort(function (a, b) { return a.t - b.t; });
  for (i = 0; i < due.length; i++) safe(due[i].fn, null, 'sched');
};

/* ---------------------------------------------------------------------
 * Combat: ダメージ・回復・一撃必殺
 * ------------------------------------------------------------------- */
var Combat = {};

Combat.canHit = function (src, tgt) {
  if (src === tgt) return false;
  if (!Ent.alive(tgt)) return false;
  var s = St[tgt];
  if (s && s.invuln > U.now()) return false;
  if (Players[tgt]) {
    var tp = A.pos(tgt);
    if (tp && Eng.inSafe(tp)) return false;
    var sp = A.pos(src);
    if (sp && Eng.inSafe(sp)) return false;
  }
  return true;
};

/* pt(Calc.effHP基準) → 実HPの増減量 */
Combat.toReal = function (id, pts) {
  var P = Players[id];
  return pts / Calc.effHP(P.stats.hp) * A.maxHealth(id);
};

Combat.applyDamage = function (id, pts, src, mvName) {
  if (Players[id]) {
    var killed = A.hpChange(id, -Combat.toReal(id, pts), src);
    var h = A.health(id);
    if (killed || (h !== null && h <= 0)) Combat.announceKill(src, id, mvName);
  } else {
    Mobs.hurt(id, pts, src, mvName);
  }
};

Combat.announceKill = function (src, id, mvName) {
  A.broadcast('★ ' + Ent.label(src) + ' が ' + Ent.label(id) + ' を倒した！' + (mvName ? '（' + mvName + '）' : ''), '#ffd070');
};

/*
 * 1ヒット分のダメージ処理。戻り値: 与えたpt(0なら不発)
 * opt: dir(ノックバック方向) kb(強さ) up(打ち上げ) quiet(通知しない) procScale mult noBarrier
 */
Combat.hit = function (src, tgt, mv, power, opt) {
  opt = opt || {};
  if (!Combat.canHit(src, tgt)) return 0;

  var S = Players[src];
  var tm = Chart.mult(mv.type, Ent.type(tgt));
  var stab = (S && S.type === mv.type) ? Chart.STAB : 1;
  var cat = CATS[mv.cat];
  var A_ = Ent.stat(src, cat.stat);
  var D_ = Ent.stat(tgt, 'def');
  var pts = power * CFG.BAL.DMG_K * Calc.atkF(A_) / Calc.defF(D_) * tm * stab;

  var sp = S ? TYPE_BY_ID[S.type].passive : null;
  if (sp) {
    if (sp.lowHpBonus && Ent.hpRatio(tgt) <= 0.5) pts *= sp.lowHpBonus;
    if (sp.magicMult && cat.magic) pts *= sp.magicMult;
  }
  if (Players[tgt]) {
    var tp = TYPE_BY_ID[Players[tgt].type].passive;
    if (tp.dmgTaken) pts *= tp.dmgTaken;
  }
  pts *= U.rand(0.95, 1.05) * (opt.mult || 1);

  var before = pts;
  pts = Status.absorb(tgt, pts);
  var blocked = pts < before - 0.01;

  var tc = null, tpos = A.pos(tgt);
  if (tpos) tc = [tpos[0], tpos[1] + 0.9, tpos[2]];

  if (pts > 0.01) Combat.applyDamage(tgt, pts, src, mv.name);

  /* ノックバック */
  var kb = (opt.kb === undefined) ? (mv.kb || 4) : opt.kb;
  if (kb > 0) {
    var kd = opt.dir;
    if (!kd && tpos) { var sp2 = A.pos(src); kd = sp2 ? V.sub(tpos, sp2) : [0, 0, 1]; }
    Ent.knock(tgt, kd || [0, 0, 1], kb, opt.up || 0);
  }

  /* 状態異常(やけど) */
  if (sp && sp.burnChance && Math.random() < sp.burnChance * (opt.procScale === undefined ? 1 : opt.procScale)) {
    Status.burn(tgt, src, 3000);
  }

  /* 演出 */
  if (tc) { Fx.spark(tc, mv.type, 3); Fx.sound('hit', tc); }

  /* 通知 */
  if (!opt.quiet || tm !== 1) {
    var lab = Chart.label(tm);
    var txt = (lab ? lab + ' ' : '') + (blocked ? 'バリア吸収 ' : '') + '-' + U.r0(pts) + '  [' + Ent.label(tgt) + ' ' + U.r0(Ent.hpRatio(tgt) * 100) + '%]';
    Msg.toast(src, txt, tm > 1 ? '#ffe070' : (tm < 1 ? '#aab4c0' : '#ffffff'), 'hit', tm !== 1 ? 120 : 380);
  }
  if (Players[tgt]) Msg.toast(tgt, '被弾 -' + U.r0(pts) + ' (' + mv.name + ')', '#ff8080', 'hurt', 600);
  return pts;
};

/* 範囲ダメージ */
Combat.aoe = function (src, mv, pos, r, power, opt) {
  var list = Eng.radius(src, pos, r), n = 0;
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var o = {};
    for (var k in opt) o[k] = opt[k];
    o.dir = V.sub(t.center, pos);
    if (Combat.hit(src, t.id, mv, power, o) > 0) n++;
  }
  return n;
};

/* 継続ダメージ(やけど): 防御/相性なしの固定pt */
Combat.dot = function (id, pts, src) {
  if (!Ent.alive(id)) return;
  var tp = A.pos(id);
  if (Players[id] && tp && Eng.inSafe(tp)) return;
  Combat.applyDamage(id, pts, src, 'やけど');
};

/* 一撃必殺。バリア/無敵には防がれる */
Combat.ohko = function (src, tgt, mv) {
  if (!Combat.canHit(src, tgt)) return false;
  var tp = A.pos(tgt);
  if (Status.hasBarrier(tgt)) {
    St[tgt].barrier = null;
    A.fly(src, 'バリアに防がれた！', '#9ff0ff');
    if (Players[tgt]) A.fly(tgt, 'バリアが一撃必殺を防いだ！', '#9ff0ff');
    if (tp) Fx.impact(tp, 2, mv.type);
    return false;
  }
  if (tp) { Fx.impact(tp, 3, mv.type); Fx.spark(tp, mv.type, 6); }
  if (Players[tgt]) {
    A.hpChange(tgt, -(A.maxHealth(tgt) * 10), src);
    Combat.announceKill(src, tgt, mv.name);
  } else {
    Mobs.hurt(tgt, 99999, src, mv.name);
  }
  A.fly(src, '一撃必殺！', '#ff5a8a', 1200);
  return true;
};

Combat.heal = function (id, pts) {
  if (!Players[id]) return;
  A.hpChange(id, Combat.toReal(id, pts), id);
};

/* ---------------------------------------------------------------------
 * Mobs: タイプ持ちダミー / CPUモブ（HPは仮想）
 * ------------------------------------------------------------------- */
Mobs.spawn = function (o) {
  /* o: { kind:'dummy'|'cpu', type, pos, label } */
  var label = o.label || ((o.kind === 'cpu' ? 'CPU' : 'ダミー') + '[' + TYPE_BY_ID[o.type].name + ']');
  var id = A.spawnMob(o.kind, o.pos, label);
  var m = { id: id, kind: o.kind, type: o.type, hp: CFG.BAL.MOB_HP, max: CFG.BAL.MOB_HP, home: o.pos,
            dead: !id, label: label, respawnAt: id ? 0 : U.now() + 3000, miss: 0, spec: o };
  if (id) Mobs.byId[id] = m;
  Mobs.list.push(m);
  return m;
};

Mobs.hurt = function (id, pts, src, mvName) {
  var m = Mobs.byId[id];
  if (!m || m.dead) return;
  m.hp -= pts;
  if (m.hp <= 0) Mobs.die(m, src, mvName);
};

Mobs.die = function (m, src, mvName) {
  m.dead = true;
  var id = m.id;
  if (id !== null) { A.remove(id); delete Mobs.byId[id]; Status.clear(id); }
  m.id = null;
  m.respawnAt = U.now() + CFG.BAL.RESPAWN_MOB_MS;
  if (src && Players[src]) A.fly(src, m.label + ' 撃破！', '#ffd070', 1000);
};

Mobs.update = function () {
  var t = U.now();
  for (var i = 0; i < Mobs.list.length; i++) {
    var m = Mobs.list[i];
    if (m.dead) {
      if (t >= m.respawnAt && Eng.nearPlayer(m.home, 90)) {
        var id = A.spawnMob(m.kind, m.home, m.label);
        if (id) { m.id = id; m.dead = false; m.hp = m.max; Mobs.byId[id] = m; }
        else m.respawnAt = t + 3000;
      }
      continue;
    }
    if (Eng.tickN % 15 !== i % 15) continue;      // 1体あたり約0.5秒に1回
    var p = A.pos(m.id);
    if (!p) {
      m.miss++;
      if (m.miss >= 3) { delete Mobs.byId[m.id]; m.id = null; m.dead = true; m.respawnAt = t + 1500; m.miss = 0; }
      continue;
    }
    m.miss = 0;
    if (m.kind === 'dummy' && V.dist2(p, m.home) > 1.2) { A.setPos(m.id, m.home); A.stop(m.id); }
  }
};

/* ---------------------------------------------------------------------
 * Proj: 弾（直線/連射/追尾/頭上落下）
 * ------------------------------------------------------------------- */
var Proj = { list: [] };

/* o: owner mv pos dir speed life radius power aoe pierce homing turn kb size fall groundY */
Proj.spawn = function (o) {
  if (Proj.list.length >= CFG.ENG.MAX_PROJ) return null;
  var p = {
    owner: o.owner, mv: o.mv, pos: o.pos.slice(), dir: V.norm(o.dir), speed: o.speed || 20,
    life: o.life || 1.5, radius: o.radius || 0.9, power: o.power, aoe: o.aoe || 0,
    pierce: !!o.pierce, homing: !!o.homing, turn: o.turn || 3, kb: o.kb, fall: !!o.fall,
    groundY: o.groundY, hit: {}, tgt: null, reacq: 0, mesh: null
  };
  p.mesh = Mesh.spawn({ pos: p.pos, block: Fx.blk(o.mv.type), size: o.size || 0.5,
                        ttl: p.life * 1000 + 500, prio: 2, owner: o.owner });
  Proj.list.push(p);
  return p;
};

Proj._end = function (i, explode) {
  var p = Proj.list[i];
  if (explode && p.aoe > 0) Proj._explode(p);
  if (p.mesh) Mesh.remove(p.mesh);
  Proj.list.splice(i, 1);
};

Proj._explode = function (p) {
  var c = p.fall && p.groundY !== undefined ? [p.pos[0], Math.max(p.groundY, p.pos[1] - 0.5), p.pos[2]] : p.pos;
  Fx.impact(c, p.aoe, p.mv.type);
  Combat.aoe(p.owner, p.mv, c, p.aoe, p.power, { kb: p.kb === undefined ? (p.mv.kb || 6) : p.kb, up: 4, quiet: false });
};

Proj.update = function (dt) {
  for (var i = Proj.list.length - 1; i >= 0; i--) {
    var p = Proj.list[i];
    if (!Ent.exists(p.owner)) { Proj._end(i, false); continue; }
    p.life -= dt;
    if (p.life <= 0) { Proj._end(i, p.fall); continue; }

    /* 追尾 */
    if (p.homing) {
      p.reacq -= dt;
      if (p.tgt && !(Eng.snapById[p.tgt] && Eng.snapById[p.tgt].ok)) p.tgt = null;
      if (!p.tgt && p.reacq <= 0) {
        p.reacq = 0.25;
        var best = null, bd = 32;
        for (var k = 0; k < Eng.snap.length; k++) {
          var t0 = Eng.snap[k];
          if (t0.id === p.owner || !t0.ok) continue;
          var v0 = V.sub(t0.center, p.pos), d0 = V.len(v0);
          if (d0 < bd && V.dot(V.norm(v0), p.dir) > 0.1) { bd = d0; best = t0.id; }
        }
        p.tgt = best;
      }
      if (p.tgt && Eng.snapById[p.tgt]) {
        var want = V.norm(V.sub(Eng.snapById[p.tgt].center, p.pos));
        var f = Math.min(1, p.turn * dt);
        p.dir = V.norm([p.dir[0] + (want[0] - p.dir[0]) * f, p.dir[1] + (want[1] - p.dir[1]) * f, p.dir[2] + (want[2] - p.dir[2]) * f]);
      }
    }

    /* 移動(サブステップで貫通を防ぐ) */
    var dist = p.speed * dt, n = Math.max(1, Math.ceil(dist / 0.9)), sd = dist / n, done = false;
    for (var s = 0; s < n && !done; s++) {
      p.pos = V.add(p.pos, V.mul(p.dir, sd));
      if (p.fall && p.groundY !== undefined && p.pos[1] <= p.groundY + 0.3) { Proj._end(i, true); done = true; break; }
      if (!p.fall && Eng.solid(p.pos[0], p.pos[1], p.pos[2])) { Proj._end(i, true); done = true; break; }
      for (var j = 0; j < Eng.snap.length; j++) {
        var t = Eng.snap[j];
        if (t.id === p.owner || !t.ok || p.hit[t.id]) continue;
        if (V.dist(p.pos, t.center) < p.radius + 0.55) {
          if (p.aoe > 0) { Proj._end(i, true); done = true; break; }
          p.hit[t.id] = true;
          Combat.hit(p.owner, t.id, p.mv, p.power, { dir: p.dir, kb: p.kb, up: 1.5 });
          if (!p.pierce) { Proj._end(i, false); done = true; break; }
        }
      }
    }
    if (!done && p.mesh) Mesh.move(p.mesh, p.pos);
  }
};

/* ---------------------------------------------------------------------
 * Zone: 設置ダメージ陣 / 回復エリア
 * ------------------------------------------------------------------- */
var Zone = { list: [] };

/* o: owner mv pos r dur tick per kind('dmg'|'heal') pull */
Zone.spawn = function (o) {
  if (Zone.list.length >= CFG.ENG.MAX_ZONES) Zone.list.shift();
  var t = U.now();
  var z = { owner: o.owner, mv: o.mv, pos: o.pos, r: o.r, until: t + o.dur * 1000, tickMs: o.tick * 1000,
            next: t + o.tick * 1000, per: o.per, kind: o.kind, pull: o.pull || 0 };
  Zone.list.push(z);
  Fx.ring(o.pos, o.r, o.mv.type, Math.min(o.dur * 1000, CFG.MESH.MAX_TTL), 12, 1);
  return z;
};

Zone.update = function () {
  var t = U.now();
  for (var i = Zone.list.length - 1; i >= 0; i--) {
    var z = Zone.list[i];
    if (t >= z.until || !Ent.exists(z.owner)) { Zone.list.splice(i, 1); continue; }
    if (t < z.next) continue;
    z.next += z.tickMs;
    Fx.spark([z.pos[0] + U.rand(-z.r, z.r) * 0.7, z.pos[1] + 0.5, z.pos[2] + U.rand(-z.r, z.r) * 0.7], z.mv.type, 2);
    if (z.kind === 'dmg') {
      var list = Eng.radius(z.owner, z.pos, z.r);
      for (var k = 0; k < list.length; k++) {
        var tg = list[k];
        Combat.hit(z.owner, tg.id, z.mv, z.per, { kb: 0, quiet: true, procScale: 0.5 });
        if (z.pull > 0) Ent.knock(tg.id, V.sub(z.pos, tg.pos), z.pull, 0.4);
      }
    } else {
      var op = A.pos(z.owner);
      if (op && V.dist2(op, z.pos) <= z.r + 0.5 && Math.abs(op[1] - z.pos[1]) < 3) {
        Combat.heal(z.owner, z.per);
        Fx.spark([op[0], op[1] + 1, op[2]], z.mv.type, 2);
      }
    }
  }
};

/* ---------------------------------------------------------------------
 * Fam: 召喚した使い魔（エンジン内で簡易シミュレーション。HP無し・時間制）
 * ------------------------------------------------------------------- */
var Fam = { list: [] };

Fam.spawn = function (owner, mv, idx, total) {
  var mine = Fam.list.filter(function (f) { return f.owner === owner; });
  while (mine.length >= CFG.ENG.MAX_FAM_PER_OWNER) {
    var old = mine.shift();
    if (old.mesh) Mesh.remove(old.mesh);
    Fam.list.splice(Fam.list.indexOf(old), 1);
  }
  var op = A.pos(owner);
  if (!op) return null;
  var a = (idx / Math.max(1, total)) * Math.PI * 2;
  var pos = [op[0] + Math.cos(a) * 2, op[1] + 1.8, op[2] + Math.sin(a) * 2];
  var dur = (mv.dur || 14) * 1000, t = U.now();
  var f = { owner: owner, mv: mv, pos: pos, until: t + dur, next: t + 800, per: mv.power * 0.18, mesh: null };
  f.mesh = Mesh.spawn({ pos: pos, block: Fx.blk(mv.type), size: 0.8, ttl: dur, prio: 2, owner: owner });
  Fam.list.push(f);
  return f;
};

Fam.update = function (dt) {
  var t = U.now();
  for (var i = Fam.list.length - 1; i >= 0; i--) {
    var f = Fam.list[i];
    if (t >= f.until || !Ent.exists(f.owner)) {
      if (f.mesh) Mesh.remove(f.mesh);
      Fam.list.splice(i, 1);
      continue;
    }
    var goal = null, near = null, bd = 30, k;
    for (k = 0; k < Eng.snap.length; k++) {
      var e = Eng.snap[k];
      if (e.id === f.owner || !e.ok) continue;
      var d = V.dist(e.center, f.pos);
      if (d < bd) { bd = d; near = e; }
    }
    if (near) goal = [near.center[0], near.center[1] + 0.6, near.center[2]];
    else { var op = A.pos(f.owner); if (op) goal = [op[0], op[1] + 2, op[2]]; }
    if (goal) {
      var v = V.sub(goal, f.pos), l = V.len(v);
      if (l > (near ? 1.6 : 3)) f.pos = V.add(f.pos, V.mul(V.norm(v), Math.min(l, 7 * dt)));
    }
    if (f.mesh) Mesh.move(f.mesh, f.pos);
    if (near && bd < 2.8 && t >= f.next) {
      f.next = t + 1200;
      Combat.hit(f.owner, near.id, f.mv, f.per, { dir: V.sub(near.center, f.pos), kb: 3, up: 1, quiet: true });
      Fx.slash([f.pos[0], f.pos[1] - 1, f.pos[2]], V.sub(near.center, f.pos), f.mv.type, 1.5, false);
    }
  }
};

/* ---------------------------------------------------------------------
 * 技の登録
 * ------------------------------------------------------------------- */
function defineMove(d) {
  var errs = [];
  if (!d.id || Moves.byId[d.id]) errs.push('id重複/未設定');
  if (!TYPE_BY_ID[d.type]) errs.push('type不正');
  if (!CATS[d.cat]) errs.push('cat不正');
  var R = RANKS[d.rank];
  if (!R) errs.push('rank不正');
  if (!Kinds[d.kind]) errs.push('kind未実装:' + d.kind);
  if (typeof d.range !== 'number') errs.push('range必須');
  if (R) {
    if (d.ct < R.ct[0] || d.ct > R.ct[1]) errs.push('CT範囲外 ' + d.ct + ' (' + d.rank + ' は ' + R.ct[0] + '-' + R.ct[1] + 's)');
    if (d.cat !== 'support' && d.kind !== 'ohko' && (d.power < R.power[0] || d.power > R.power[1])) {
      errs.push('威力範囲外 ' + d.power + ' (' + d.rank + ' は ' + R.power[0] + '-' + R.power[1] + ')');
    }
  }
  if (typeof d.power !== 'number') errs.push('power必須');
  if (errs.length) { Dbg.err(new Error('defineMove(' + d.id + '): ' + errs.join(', ')), 'defineMove'); return null; }
  Moves.byId[d.id] = d;
  Moves.list.push(d);
  return d;
}

/* ---------------------------------------------------------------------
 * 発動
 * ------------------------------------------------------------------- */
Eng.ctMs = function (P, mv) {
  var pa = TYPE_BY_ID[P.type].passive;
  var spd = P.stats.spd * Status.mult(P.id, 'spd');
  var m = Calc.ctMult(spd);
  if (pa.ctAll) m *= pa.ctAll;
  if (pa.ctMagic && CATS[mv.cat].magic) m *= pa.ctMagic;
  return Math.max(1500, mv.ct * 1000 * m);
};

Eng.cast = function (id, slot) {
  var P = Players[id];
  if (!P) return false;
  var mid = P.slots[slot];
  if (!mid) { A.fly(id, 'この枠に技が無い（メニューで編成）', '#aaaaaa'); return false; }
  var mv = Moves.byId[mid];
  if (!mv) return false;
  var t = U.now();
  if (!Ent.alive(id)) return false;
  if (Status.isBound(id)) { A.fly(id, '拘束中で技が出せない！', '#9ff0ff', 700); return false; }
  if ((P.cd[mid] || 0) > t) {
    A.fly(id, mv.name + ' …あと' + U.r1((P.cd[mid] - t) / 1000) + '秒', '#aaaaaa', 500);
    return false;
  }
  if (t - Eng.stamp > 120) Eng.refresh();

  var pos = A.pos(id);
  if (!pos) return false;
  var ctx = { src: id, P: P, mv: mv, slot: slot, pos: pos, eye: A.eye(id) || [pos[0], pos[1] + 1.6, pos[2]], dir: A.facing(id) };
  var ok = safe(function () { return Kinds[mv.kind](ctx); }, false, 'cast:' + mv.id);
  if (ok === false) return false;

  P.cd[mid] = t + Eng.ctMs(P, mv);     // CTは技IDごと(枠入れ替えでの回避を防ぐ)
  A.fly(id, mv.name + '！', TYPE_BY_ID[mv.type].color, 700);
  return true;
};

/* ---------------------------------------------------------------------
 * 挙動型 (Kinds)
 *   ctx: { src, P, mv, slot, pos, eye, dir }   戻り値 false = 不発(CT消費なし)
 * ------------------------------------------------------------------- */

/* 弾の発射位置 */
function muzzle(c, dir) { return V.add(c.eye, V.mul(dir, 1.8)); }

/* 照準点: 前方の敵 → なければレイ先の地面 */
function aimPoint(c) {
  var list = Eng.cone3(c.src, c.eye, c.dir, c.mv.range, 0.9);
  if (list.length) return [list[0].pos[0], list[0].pos[1], list[0].pos[2]];
  var e = Eng.rayEnd(c.eye, c.dir, c.mv.range);
  var gy = Eng.groundY(e.pos[0], e.pos[1] + 1, e.pos[2], 30);
  return [e.pos[0], gy, e.pos[2]];
}

/* 1. 突進斬り: 踏み込み→剣閃→ヒット */
Kinds.dashSlash = function (c) {
  var mv = c.mv, d = Eng.assist(c.src, c.pos, c.dir, mv.range + 3), f = mv.dash || 13;
  A.impulse(c.src, [d[0] * f, 2.0, d[2] * f]);
  Fx.sound('dash', c.pos);
  Fx.slash(c.pos, d, mv.type, 1.8, false);
  Sched.at((mv.windup || 0.22) * 1000, function () {
    if (!Ent.alive(c.src)) return;
    var p = A.pos(c.src);
    if (!p) return;
    var hits = Eng.cone(c.src, p, d, mv.range, mv.cone === undefined ? 0.0 : mv.cone), n = 0;
    Fx.slash(p, d, mv.type, 2.4, true);
    for (var i = 0; i < hits.length; i++) {
      if (Combat.hit(c.src, hits[i].id, mv, mv.power, { dir: d, kb: mv.kb || 7, up: 3 }) > 0) n++;
    }
    Fx.sound(n ? 'heavy' : 'dash', p);
  }, c.src);
  return true;
};

/* 2. 連撃: 踏み込みながらN連続斬り */
Kinds.combo = function (c) {
  var mv = c.mv, n = mv.hits || 3, gap = (mv.gap || 0.22) * 1000, per = mv.power / n;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * gap, function () {
        if (!Ent.alive(c.src) || Status.isBound(c.src)) return;
        var p = A.pos(c.src);
        if (!p) return;
        var d = Eng.assist(c.src, p, A.facing(c.src), mv.range + 2), last = (i === n - 1);
        A.impulse(c.src, [d[0] * (mv.lunge || 5), 0.7, d[2] * (mv.lunge || 5)]);
        var hits = Eng.cone(c.src, p, d, mv.range, 0.15);
        Fx.slash(p, V.rotY(d, (i % 2 ? 0.25 : -0.25)), mv.type, 2.1, last);
        for (var k = 0; k < hits.length; k++) {
          Combat.hit(c.src, hits[k].id, mv, per, { dir: d, kb: last ? (mv.kb || 8) * 1.4 : 1.5, up: last ? 4 : 0.5, quiet: !last, procScale: 0.5 });
        }
        Fx.sound(last && hits.length ? 'heavy' : 'hit', p);
      }, c.src);
    })(i);
  }
  return true;
};

/* 3. ジャンプ叩きつけ: 跳躍→急降下→着地衝撃波 */
Kinds.slam = function (c) {
  var mv = c.mv, d = Eng.assist(c.src, c.pos, c.dir, 9), fwd = mv.fwd || 5;
  A.impulse(c.src, [d[0] * fwd, mv.jump || 14, d[2] * fwd]);
  Fx.sound('dash', c.pos);
  Sched.at(380, function () { if (Ent.alive(c.src)) A.impulse(c.src, [d[0] * 2, -(mv.dive || 18), d[2] * 2]); }, c.src);
  function land(p) {
    Eng.refresh();
    Fx.impact(p, mv.range, mv.type);
    Fx.ring(p, mv.range * 0.55, mv.type, 450, 8, 0);
    Combat.aoe(c.src, mv, p, mv.range, mv.power, { kb: mv.kb || 9, up: 6 });
  }
  function check(k) {
    if (!Ent.alive(c.src)) return;
    var p = A.pos(c.src);
    if (!p) return;
    if (k > 14 || Eng.solid(p[0], p[1] - 0.3, p[2])) land(p);
    else Sched.at(90, function () { check(k + 1); }, c.src);
  }
  Sched.at(520, function () { check(0); }, c.src);
  return true;
};

/* 4. 直線弾 */
Kinds.bolt = function (c) {
  var mv = c.mv, d = Eng.aimAssist(c.src, c.eye, c.dir, mv.range), sp = mv.speed || 20;
  Proj.spawn({ owner: c.src, mv: mv, pos: muzzle(c, d), dir: d, speed: sp, life: mv.range / sp, radius: mv.radius || 0.9,
               power: mv.power, aoe: mv.aoe, kb: mv.kb, size: mv.size || 0.55 });
  Fx.sound('cast', c.pos);
  return true;
};

/* 5. 連射弾 */
Kinds.barrage = function (c) {
  var mv = c.mv, n = mv.shots || 5, gap = (mv.gap || 0.14) * 1000, sp = mv.speed || 22, per = mv.power / n;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * gap, function () {
        if (!Ent.alive(c.src) || Status.isBound(c.src)) return;
        var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
        d = Eng.aimAssist(c.src, eye, d, mv.range, 0.95);
        d = V.norm(V.add(d, [U.rand(-1, 1) * (mv.spread || 0.05), U.rand(-1, 1) * (mv.spread || 0.05) * 0.6, U.rand(-1, 1) * (mv.spread || 0.05)]));
        Proj.spawn({ owner: c.src, mv: mv, pos: V.add(eye, V.mul(d, 1.8)), dir: d, speed: sp, life: mv.range / sp,
                     radius: mv.radius || 0.8, power: per, aoe: mv.aoe, kb: mv.kb === undefined ? 2 : mv.kb, size: 0.4 });
        Fx.sound('cast', eye);
      }, c.src);
    })(i);
  }
  return true;
};

/* 6. ビーム: 照準線上の全員に命中(貫通) */
Kinds.beam = function (c) {
  var mv = c.mv;
  Fx.sound('cast', c.pos);
  Fx.ring([c.pos[0], c.pos[1], c.pos[2]], 1.4, mv.type, 300, 6, 0);
  Sched.at((mv.windup || 0.2) * 1000, function () {
    if (!Ent.alive(c.src)) return;
    var eye = A.eye(c.src) || c.eye, d = Eng.aimAssist(c.src, eye, A.facing(c.src), mv.range, 0.97);
    var e = Eng.rayEnd(eye, d, mv.range), len = e.dist;
    Fx.line(V.add(eye, V.mul(d, 1.2)), e.pos, mv.type, 1.7, 280);
    var hits = [];
    for (var i = 0; i < Eng.snap.length; i++) {
      var t = Eng.snap[i];
      if (t.id === c.src || !t.ok) continue;
      var v = V.sub(t.center, eye), proj = V.dot(v, d);
      if (proj < 0 || proj > len + 0.6) continue;
      var perp = V.len(V.sub(v, V.mul(d, proj)));
      if (perp <= (mv.width || 1.3)) hits.push({ t: t, p: proj });
    }
    hits.sort(function (a, b) { return a.p - b.p; });
    for (var k = 0; k < hits.length; k++) {
      Combat.hit(c.src, hits[k].t.id, mv, mv.power, { dir: d, kb: mv.kb || 4, up: 1.2 });
      if (mv.pierce === false) break;
    }
    Fx.impact(e.pos, 2, mv.type);
  }, c.src);
  return true;
};

/* 7. 頭上落下: 照準点に予兆リング→隕石/氷柱などが落下(複数可) */
Kinds.skyfall = function (c) {
  var mv = c.mv, ctr = aimPoint(c), rad = mv.radius || 3.5, rain = mv.rain || 1;
  var delay = (mv.delay || 0.8) * 1000, h = mv.height || 14;
  var per = rain > 1 ? mv.power / rain * (mv.rainBoost || 1.6) : mv.power;
  Fx.ring(ctr, rad, mv.type, delay + 500, 12, 1);
  Fx.sound('cast', c.pos);
  for (var i = 0; i < rain; i++) {
    (function (i) {
      var off = rain > 1 ? [U.rand(-1, 1) * rad * 1.2, U.rand(-1, 1) * rad * 1.2] : [0, 0];
      var cx = ctr[0] + off[0], cz = ctr[2] + off[1];
      Sched.at(delay + i * (mv.stagger || 0.14) * 1000, function () {
        if (!Ent.exists(c.src)) return;
        var gy = Eng.groundY(cx, ctr[1] + h, cz, h + 20);
        Proj.spawn({ owner: c.src, mv: mv, pos: [cx, gy + h, cz], dir: [0, -1, 0], speed: 24, life: 2.5,
                     radius: 0.8, power: per, aoe: rain > 1 ? Math.max(2.2, rad * 0.55) : rad,
                     kb: mv.kb === undefined ? 7 : mv.kb, fall: true, groundY: gy, size: 0.9 });
      }, c.src);
    })(i);
  }
  return true;
};

/* 8. 追尾弾 */
Kinds.homing = function (c) {
  var mv = c.mv, n = mv.n || 1, sp = mv.speed || 14, per = mv.power / n;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * 170, function () {
        if (!Ent.alive(c.src)) return;
        var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
        d = V.rotY(d, (i - (n - 1) / 2) * 0.4);
        d = V.norm([d[0], d[1] + 0.25, d[2]]);
        Proj.spawn({ owner: c.src, mv: mv, pos: V.add(eye, V.mul(d, 1.6)), dir: d, speed: sp, life: mv.range / sp + 0.6,
                     radius: 0.9, power: per, homing: true, turn: mv.turn || 3.5, aoe: mv.aoe, kb: mv.kb, size: 0.55 });
        Fx.sound('cast', eye);
      }, c.src);
    })(i);
  }
  return true;
};

/* 9. モブ召喚(使い魔) */
Kinds.summon = function (c) {
  var mv = c.mv, n = mv.n || 2, made = 0;
  for (var i = 0; i < n; i++) if (Fam.spawn(c.src, mv, i, n)) made++;
  if (!made) return false;
  Fx.ring(c.pos, 2.2, mv.type, 500, 10, 1);
  Fx.sound('cast', c.pos);
  return true;
};

/* 10. 氷漬け拘束: 前方の敵を一定時間動けなくする */
Kinds.freeze = function (c) {
  var mv = c.mv, list = Eng.cone3(c.src, c.eye, c.dir, mv.range, mv.cone || 0.6);
  if (!list.length) { A.fly(c.src, '対象が居ない', '#aaaaaa', 700); return false; }
  var bm = TYPE_BY_ID[c.P.type].passive.bindMult || 1;
  var ms = (mv.dur || 3) * 1000 * bm;
  var max = mv.maxTargets || 2;
  for (var i = 0; i < list.length && i < max; i++) {
    var t = list[i];
    if (!Combat.canHit(c.src, t.id)) continue;
    Combat.hit(c.src, t.id, mv, mv.power, { kb: 0, quiet: true });
    Status.bind(t.id, ms, t.pos);
    var p = t.pos, k;
    var cells = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (k = 0; k < cells.length; k++) {
      Mesh.spawn({ pos: [p[0] + cells[k][0], p[1], p[2] + cells[k][1]], block: Fx.blk(mv.type), size: 1, ttl: ms, prio: 2, owner: c.src });
      Mesh.spawn({ pos: [p[0] + cells[k][0], p[1] + 1, p[2] + cells[k][1]], block: Fx.blk(mv.type), size: 1, ttl: ms, prio: 2, owner: c.src });
    }
    Fx.sound('ice', p);
    A.fly(c.src, Ent.label(t.id) + ' を拘束！ ' + U.r1(ms / 1000) + '秒', '#9ff0ff');
    if (t.isP) A.fly(t.id, '氷漬けにされた！', '#9ff0ff', 1200);
  }
  return true;
};

/* 11. 設置ダメージ陣 */
Kinds.zone = function (c) {
  var mv = c.mv, ctr = mv.self ? [c.pos[0], c.pos[1], c.pos[2]] : aimPoint(c);
  var dur = mv.dur || 5, tick = mv.tick || 0.5;
  Zone.spawn({ owner: c.src, mv: mv, pos: ctr, r: mv.radius || 3.5, dur: dur, tick: tick,
               per: mv.power * tick / dur, kind: 'dmg', pull: mv.pull || 0 });
  Fx.sound('cast', ctr);
  return true;
};

/* 12. 回復エリア */
Kinds.healZone = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), dur = mv.dur || 6, tick = mv.tick || 0.6;
  var total = mv.power * 0.8 * Calc.magF(mag);
  Zone.spawn({ owner: c.src, mv: mv, pos: [c.pos[0], c.pos[1], c.pos[2]], r: mv.radius || 3.5, dur: dur, tick: tick,
               per: total * tick / dur, kind: 'heal' });
  Fx.sound('heal', c.pos);
  return true;
};

/* 13. バリア: ダメージを吸収 */
Kinds.barrier = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), dur = (mv.dur || 6) * 1000;
  Status.addBarrier(c.src, mv.power * 0.8 * Calc.magF(mag), dur);
  for (var i = 0; i < 6; i++) {
    var a = (i / 6) * Math.PI * 2;
    Mesh.spawn({ pos: [c.pos[0] + Math.cos(a) * 1.7, c.pos[1] + (i % 2 ? 1.6 : 0.4), c.pos[2] + Math.sin(a) * 1.7],
                 block: Fx.blk(mv.type), size: 0.45, ttl: dur, prio: 2, owner: c.src, follow: c.src,
                 offset: [Math.cos(a) * 1.7, (i % 2 ? 1.6 : 0.4), Math.sin(a) * 1.7] });
  }
  Fx.sound('heal', c.pos);
  return true;
};

/* 14. ワープ: 視線方向へ瞬間移動(任意で到着時に斬撃) */
Kinds.warp = function (c) {
  var mv = c.mv, d = V.hdir(c.dir), best = 0, y = c.pos[1];
  for (var k = 1; k <= mv.range; k++) {
    var x = c.pos[0] + d[0] * k, z = c.pos[2] + d[2] * k;
    if (Eng.solid(x, y + 0.2, z) || Eng.solid(x, y + 1.2, z)) break;
    if (!Eng.solid(x, y - 1, z) && !Eng.solid(x, y - 2, z)) { if (!Eng.solid(x, y - 3, z)) break; }
    best = k;
  }
  if (best < 2) { A.fly(c.src, '進めない', '#aaaaaa', 600); return false; }
  var dest = [c.pos[0] + d[0] * best, c.pos[1], c.pos[2] + d[2] * best];
  Fx.spark([c.pos[0], c.pos[1] + 1, c.pos[2]], mv.type, 5);
  Fx.ring(c.pos, 1.3, mv.type, 350, 8, 0);
  A.setPos(c.src, dest);
  A.stop(c.src);
  Status.get(c.src).invuln = U.now() + 350;
  Fx.spark([dest[0], dest[1] + 1, dest[2]], mv.type, 5);
  Fx.sound('dash', dest);
  if (mv.strike) {
    Sched.at(140, function () {
      if (!Ent.alive(c.src)) return;
      Eng.refresh();
      var hits = Eng.cone(c.src, dest, d, mv.strikeRange || 3.5, 0.0);
      Fx.slash(dest, d, mv.type, 2.2, true);
      for (var i = 0; i < hits.length; i++) Combat.hit(c.src, hits[i].id, mv, mv.strike, { dir: d, kb: 5, up: 2 });
    }, c.src);
  }
  return true;
};

/* 15. バフ */
Kinds.buff = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), scale = Calc.magF(mag) / 1.25, ms = (mv.dur || 8) * 1000;
  var msgs = [];
  for (var k in mv.buffs) {
    var m = 1 + (mv.buffs[k] - 1) * scale;
    Status.addBuff(c.src, k, m, ms);
    msgs.push((STAT_LABEL[k] || '全能力') + '×' + U.r1(m));
  }
  Fx.ring(c.pos, 1.5, mv.type, 500, 8, 1);
  Fx.spark([c.pos[0], c.pos[1] + 1, c.pos[2]], mv.type, 5);
  Fx.sound('heal', c.pos);
  A.fly(c.src, msgs.join(' ') + ' (' + (ms / 1000) + '秒)', TYPE_BY_ID[mv.type].color, 1100);
  Eng.applyEffects(c.src);
  return true;
};

/* 16. SS 一撃必殺: 予兆(照準線)→狭い範囲の最寄りの敵を即死 */
Kinds.ohko = function (c) {
  var mv = c.mv, wind = (mv.windup || 0.9) * 1000;
  Fx.line(V.add(c.eye, V.mul(c.dir, 1.5)), V.add(c.eye, V.mul(c.dir, mv.range)), mv.type, 1.8, wind + 150);
  Fx.sound('cast', c.pos);
  A.fly(c.src, '…' + mv.name + '、詠唱中', TYPE_BY_ID[mv.type].color, wind);
  Sched.at(wind, function () {
    if (!Ent.alive(c.src)) return;
    var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
    var list = Eng.cone3(c.src, eye, d, mv.range, mv.cone || 0.93);
    if (!list.length) { A.fly(c.src, '外れた…', '#aaaaaa', 800); return; }
    Fx.line(V.add(eye, V.mul(d, 1.5)), list[0].center, mv.type, 1.4, 300);
    Combat.ohko(c.src, list[0].id, mv);
  }, c.src);
  return true;
};

/* ---------------------------------------------------------------------
 * 毎tick更新 / 1秒ごとの更新
 * ------------------------------------------------------------------- */

/* 速度・ジャンプ系のポーション効果を現在値に合わせて付け直す */
Eng.applyEffects = function (id) {
  var P = Players[id];
  if (!P) return;
  var pa = TYPE_BY_ID[P.type].passive;
  var spd = P.stats.spd * Status.mult(id, 'spd');
  var lv = Calc.speedLv(spd) + (pa.speedLv || 0);
  if (lv > 0) A.effect(id, CFG.EFFECT.speed, 4500, lv);
  else if (lv < 0) A.effect(id, CFG.EFFECT.slow, 4500, 1);
  if (pa.jumpLv) A.effect(id, CFG.EFFECT.jump, 4500, pa.jumpLv);
};

Eng.statusUpdate = function () {
  var t = U.now();
  for (var id in St) {
    var s = St[id];
    if (!Ent.exists(id)) { delete St[id]; continue; }
    if (s.burn) {
      if (t >= s.burn.until) s.burn = null;
      else if (t >= s.burn.next) {
        s.burn.next += 1000;
        Combat.dot(id, 5, s.burn.src);
        var bp = A.pos(id);
        if (bp) Fx.spark([bp[0], bp[1] + 1, bp[2]], 'fire', 2);
      }
    }
    if (s.barrier && s.barrier.until <= t) s.barrier = null;
    if (s.bindUntil > t && s.bindPos) {
      var p = A.pos(id);
      if (p && V.dist(p, s.bindPos) > 0.35) { A.setPos(id, s.bindPos); A.stop(id); }
    } else if (s.bindUntil && s.bindUntil <= t) { s.bindUntil = 0; s.bindPos = null; }
  }
};

Eng.slowUpdate = function () {
  for (var id in Players) {
    var P = Players[id];
    var pa = TYPE_BY_ID[P.type].passive;
    if (!Ent.alive(id)) continue;
    if (pa.regenPct) {
      var h = A.health(id);
      var mx = A.maxHealth(id);
      if (h !== null && h > 0 && h < mx) A.hpChange(id, mx * pa.regenPct, id);
    }
  }
  /* 効果の付け直しは3秒に1回 */
  if (U.now() - Eng.effAt >= 3000) {
    Eng.effAt = U.now();
    for (var id2 in Players) Eng.applyEffects(id2);
  }
};

Eng.update = function () {
  var t = U.now();
  var dt = Eng.last ? (t - Eng.last) / 1000 : 0.033;
  Eng.last = t;
  dt = U.clamp(dt, 0.001, CFG.ENG.DT_MAX);
  Eng.tickN++;

  Eng.refresh();
  safe(Sched.run, null, 'sched.run');
  safe(function () { Proj.update(dt); }, null, 'proj');
  safe(Zone.update, null, 'zone');
  safe(function () { Fam.update(dt); }, null, 'fam');
  safe(Eng.statusUpdate, null, 'status');
  safe(Mobs.update, null, 'mobs');
  if (t - Eng.slowAt >= 1000) { Eng.slowAt = t; safe(Eng.slowUpdate, null, 'slow'); }
  safe(Mesh.update, null, 'mesh');
};

/* 参加者が抜けた/倒れた時の後始末 */
Eng.purge = function (id) {
  Sched.clearOwner(id);
  Mesh.clearOwner(id);
  var i;
  for (i = Proj.list.length - 1; i >= 0; i--) if (Proj.list[i].owner === id) Proj._end(i, false);
  for (i = Zone.list.length - 1; i >= 0; i--) if (Zone.list[i].owner === id) Zone.list.splice(i, 1);
  for (i = Fam.list.length - 1; i >= 0; i--) {
    if (Fam.list[i].owner === id) { if (Fam.list[i].mesh) Mesh.remove(Fam.list[i].mesh); Fam.list.splice(i, 1); }
  }
  Status.clear(id);
  Msg.forget(id);
};

// ======================== 05_moves_init.js ========================
/* =====================================================================
 * 特殊・魔法PvP  05_moves_init.js
 *   初期所持技: 10タイプ × 5技(物理2/特殊1/攻撃魔法1/補助魔法1) = 50技
 *   + テスト用 SS 2技(ぜったいれいど / ラグナロク・メテオ)
 *
 * 技の追加方法(500技へ拡張する時もこの形式のまま行を足すだけ):
 *   defineMove({ id, name, type, cat, rank, kind, power, range, ct, ...挙動パラメータ, desc })
 *   - id   : 一意(タイプ略称_名前 など)
 *   - cat  : phys(物理) | spec(特殊) | atkMagic(攻撃魔法) | support(補助魔法)
 *   - rank : C(3-5s) B(6-10s) A(11-18s) S(20-30s) SS(35-50s)  ← CT/威力がランク範囲外だと登録エラー
 *   - kind : 04_move_engine.js の Kinds.*（挙動型）
 *   - range: 射程/範囲(blocks)。近接=届く距離 / スラム=衝撃波半径 / 弾=射程
 *   魔法名は効果がポケモン技と同じでも必ず魔法らしい名前にすること。
 * ===================================================================== */

var M = defineMove;

/* ------------------------------ ノーマル ------------------------------ */
M({ id: 'n_dash',   name: '疾風ストライク',   type: 'normal', cat: 'phys',     rank: 'C', kind: 'dashSlash', power: 45,  range: 5,   ct: 4,  dash: 13, kb: 7,
    desc: '一気に踏み込んで斬り抜ける' });
M({ id: 'n_combo',  name: 'ラッシュブレイド', type: 'normal', cat: 'phys',     rank: 'B', kind: 'combo',     power: 70,  range: 3.5, ct: 8,  hits: 4, gap: 0.2, kb: 8,
    desc: '踏み込みながら4連斬り' });
M({ id: 'n_beam',   name: 'ノヴァビーム',     type: 'normal', cat: 'spec',     rank: 'B', kind: 'beam',      power: 80,  range: 22,  ct: 9,  width: 1.4, windup: 0.25, kb: 5,
    desc: '直線上を貫く光線' });
M({ id: 'n_homing', name: 'ミラージュオーブ', type: 'normal', cat: 'atkMagic', rank: 'C', kind: 'homing',    power: 50,  range: 25,  ct: 5,  n: 2, speed: 14,
    desc: '敵を追う魔力球を2発' });
M({ id: 'n_buff',   name: 'ブレイブハート',   type: 'normal', cat: 'support',  rank: 'B', kind: 'buff',      power: 60,  range: 0,   ct: 10, dur: 10, buffs: { atk: 1.3, spa: 1.3, spd: 1.2 },
    desc: '攻撃・特攻・素早さが一時的に上がる' });

/* ------------------------------- ほのお ------------------------------- */
M({ id: 'f_dash',    name: '烈火突進',           type: 'fire', cat: 'phys',     rank: 'B', kind: 'dashSlash', power: 75,  range: 6,  ct: 8,  dash: 15, kb: 8,
    desc: '炎をまとった突進斬り' });
M({ id: 'f_slam',    name: '爆炎ダイブ',         type: 'fire', cat: 'phys',     rank: 'A', kind: 'slam',      power: 115, range: 6,  ct: 14, jump: 14, kb: 10,
    desc: '跳び上がって地面へ叩きつけ爆炎の衝撃波' });
M({ id: 'f_barrage', name: '火の粉連弾',         type: 'fire', cat: 'spec',     rank: 'C', kind: 'barrage',   power: 50,  range: 18, ct: 4,  shots: 5, gap: 0.12, speed: 22,
    desc: '火の玉を5連射' });
M({ id: 'f_sky',     name: 'メテオ・フレア',     type: 'fire', cat: 'atkMagic', rank: 'A', kind: 'skyfall',   power: 110, range: 28, ct: 16, radius: 4, delay: 0.9,
    desc: '狙った地点へ炎の隕石を落とす' });
M({ id: 'f_buff',    name: 'ブレイズエンチャント', type: 'fire', cat: 'support', rank: 'B', kind: 'buff',      power: 60,  range: 0,  ct: 10, dur: 9, buffs: { atk: 1.35, spa: 1.35 },
    desc: '武器に炎を宿し攻撃・特攻UP' });

/* -------------------------------- みず -------------------------------- */
M({ id: 'w_dash',  name: '水流ランス',               type: 'water', cat: 'phys',     rank: 'C', kind: 'dashSlash', power: 42,  range: 5,   ct: 4,  dash: 13, kb: 7,
    desc: '水流に乗った突き' });
M({ id: 'w_combo', name: '潮騒の連撃',               type: 'water', cat: 'phys',     rank: 'B', kind: 'combo',     power: 66,  range: 3.5, ct: 7,  hits: 3, gap: 0.22, kb: 8,
    desc: '波のように3連撃' });
M({ id: 'w_beam',  name: 'ハイドロカノン',           type: 'water', cat: 'spec',     rank: 'A', kind: 'beam',      power: 100, range: 20,  ct: 13, width: 1.7, windup: 0.35, kb: 8,
    desc: '高圧水流を一直線に発射' });
M({ id: 'w_zone',  name: 'アクアバブルフィールド',   type: 'water', cat: 'atkMagic', rank: 'B', kind: 'zone',      power: 60,  range: 18,  ct: 9,  radius: 3.5, dur: 5, tick: 0.5,
    desc: '泡の陣を設置し、中の敵を継続ダメージ' });
M({ id: 'w_heal',  name: 'ミストヒール',             type: 'water', cat: 'support',  rank: 'B', kind: 'healZone',  power: 70,  range: 3.5, ct: 8,  radius: 3.5, dur: 5, tick: 0.6,
    desc: '癒やしの霧のエリアを作り、中に居る間HP回復' });

/* -------------------------------- くさ -------------------------------- */
M({ id: 'g_combo', name: 'ツタ乱舞',         type: 'grass', cat: 'phys',     rank: 'C', kind: 'combo',    power: 48,  range: 4,  ct: 5,  hits: 3, gap: 0.2, kb: 6,
    desc: 'ツタで3連打' });
M({ id: 'g_slam',  name: '大樹の叩きつけ',   type: 'grass', cat: 'phys',     rank: 'B', kind: 'slam',     power: 80,  range: 5,  ct: 10, jump: 13, kb: 9,
    desc: '大樹のような一撃を叩きつける' });
M({ id: 'g_bolt',  name: 'リーフカッター',   type: 'grass', cat: 'spec',     rank: 'C', kind: 'bolt',     power: 45,  range: 22, ct: 3,  speed: 24,
    desc: '鋭い葉を高速で飛ばす' });
M({ id: 'g_zone',  name: 'ソーンテリトリー', type: 'grass', cat: 'atkMagic', rank: 'A', kind: 'zone',     power: 100, range: 18, ct: 15, radius: 4, dur: 6, tick: 0.5,
    desc: '茨の領域を展開し敵を継続ダメージ' });
M({ id: 'g_heal',  name: '生命の泉',         type: 'grass', cat: 'support',  rank: 'A', kind: 'healZone', power: 120, range: 4,  ct: 16, radius: 4, dur: 8, tick: 0.6,
    desc: '大きな回復エリアを作る' });

/* ------------------------------- でんき ------------------------------- */
M({ id: 'e_dash',   name: '雷迅突き',             type: 'electric', cat: 'phys',     rank: 'B', kind: 'dashSlash', power: 70, range: 8,  ct: 7,  dash: 18, windup: 0.18, kb: 7,
    desc: '雷の速度で長距離を突き抜ける' });
M({ id: 'e_combo',  name: 'スパークフィスト',     type: 'electric', cat: 'phys',     rank: 'C', kind: 'combo',     power: 52, range: 3,  ct: 5,  hits: 4, gap: 0.16, kb: 6,
    desc: '電撃をまとった4連拳' });
M({ id: 'e_beam',   name: 'サンダーボルト',       type: 'electric', cat: 'spec',     rank: 'A', kind: 'beam',      power: 95, range: 25, ct: 12, width: 1.3, windup: 0.15, kb: 5,
    desc: '一瞬で届く落雷光線' });
M({ id: 'e_homing', name: 'ライトニングピクシー', type: 'electric', cat: 'atkMagic', rank: 'B', kind: 'homing',    power: 70, range: 24, ct: 8,  n: 3, speed: 16,
    desc: '雷の妖精を3体放つ(追尾)' });
M({ id: 'e_warp',   name: '雷脚ワープ',           type: 'electric', cat: 'support',  rank: 'C', kind: 'warp',      power: 0,  range: 12, ct: 5,
    desc: '視線方向へ瞬間移動(一瞬無敵)' });

/* ------------------------------- こおり ------------------------------- */
M({ id: 'i_dash',    name: '氷刃の踏み込み',     type: 'ice', cat: 'phys',     rank: 'B', kind: 'dashSlash', power: 68,  range: 5.5, ct: 8,  dash: 14, kb: 7,
    desc: '氷の刃で踏み込み斬り' });
M({ id: 'i_slam',    name: '氷山割り',           type: 'ice', cat: 'phys',     rank: 'A', kind: 'slam',      power: 105, range: 5.5, ct: 13, jump: 14, kb: 10,
    desc: '氷塊を叩き割る強烈な着地' });
M({ id: 'i_barrage', name: 'ダイヤモンドダスト', type: 'ice', cat: 'spec',     rank: 'B', kind: 'barrage',   power: 72,  range: 18,  ct: 9,  shots: 6, gap: 0.11, speed: 22, spread: 0.07,
    desc: '氷の粒を6連射' });
M({ id: 'i_freeze',  name: '氷漬け',             type: 'ice', cat: 'support',  rank: 'B', kind: 'freeze',    power: 30,  range: 14,  ct: 8,  dur: 3, maxTargets: 2, cone: 0.6,
    desc: '前方の敵を氷に閉じ込めて動きを封じる' });
M({ id: 'i_sky',     name: 'アイシクルレイン',   type: 'ice', cat: 'atkMagic', rank: 'A', kind: 'skyfall',   power: 105, range: 26,  ct: 15, radius: 4.5, rain: 3, delay: 0.9,
    desc: '氷柱の雨を降らせる' });

/* -------------------------------- いわ -------------------------------- */
M({ id: 'r_dash',    name: 'ロックブレイカー',   type: 'rock', cat: 'phys',     rank: 'C', kind: 'dashSlash', power: 48,  range: 5,   ct: 5,  dash: 12, kb: 10,
    desc: '岩の拳で押し込む突進' });
M({ id: 'r_slam',    name: '岩砕きの鉄槌',       type: 'rock', cat: 'phys',     rank: 'A', kind: 'slam',      power: 110, range: 6,   ct: 14, jump: 13, dive: 20, kb: 12,
    desc: '岩を砕く鉄槌の叩きつけ' });
M({ id: 'r_bolt',    name: 'ストーンショット',   type: 'rock', cat: 'spec',     rank: 'B', kind: 'bolt',      power: 75,  range: 22,  ct: 7,  speed: 16, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8,
    desc: '大岩を飛ばし着弾点で爆砕' });
M({ id: 'r_sky',     name: 'ガイアフォール',     type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'skyfall',   power: 115, range: 26,  ct: 17, radius: 4.5, delay: 1.0, kb: 10,
    desc: '巨大な岩塊を落とす' });
M({ id: 'r_barrier', name: 'ガイアウォール',     type: 'rock', cat: 'support',  rank: 'B', kind: 'barrier',   power: 90,  range: 0,   ct: 10, dur: 7,
    desc: '大地の壁がダメージを吸収' });

/* ------------------------------- はがね ------------------------------- */
M({ id: 's_combo',   name: 'ブレイドストーム',   type: 'steel', cat: 'phys',     rank: 'B', kind: 'combo',     power: 85,  range: 3.5, ct: 9,  hits: 5, gap: 0.17, kb: 8,
    desc: '鋼の刃で5連斬り' });
M({ id: 's_dash',    name: '鋼鉄ランスチャージ', type: 'steel', cat: 'phys',     rank: 'A', kind: 'dashSlash', power: 100, range: 7,   ct: 12, dash: 17, kb: 9,
    desc: '重い槍の突撃' });
M({ id: 's_beam',    name: 'ラスターレーザー',   type: 'steel', cat: 'spec',     rank: 'B', kind: 'beam',      power: 80,  range: 24,  ct: 8,  width: 1.2, windup: 0.2, kb: 4,
    desc: '鋼の光を一直線に' });
M({ id: 's_homing',  name: 'ミスリルビット',     type: 'steel', cat: 'atkMagic', rank: 'C', kind: 'homing',    power: 45,  range: 22,  ct: 4,  n: 2, speed: 15,
    desc: '銀の浮遊刃を2枚放つ(追尾)' });
M({ id: 's_barrier', name: 'イージスシールド',   type: 'steel', cat: 'support',  rank: 'A', kind: 'barrier',   power: 140, range: 0,   ct: 15, dur: 8,
    desc: '強固な神盾で大ダメージを吸収' });

/* -------------------------------- あく -------------------------------- */
M({ id: 'd_dash',    name: '影討ち',             type: 'dark', cat: 'phys',     rank: 'C', kind: 'dashSlash', power: 46,  range: 5,   ct: 4,  dash: 16, windup: 0.18, kb: 6,
    desc: '影のように素早く斬る' });
M({ id: 'd_combo',   name: 'ナイトメアクロー',   type: 'dark', cat: 'phys',     rank: 'B', kind: 'combo',     power: 76,  range: 3.5, ct: 8,  hits: 3, gap: 0.2, kb: 8,
    desc: '悪夢の爪で3連撃' });
M({ id: 'd_barrage', name: 'ブラックスフィア',   type: 'dark', cat: 'spec',     rank: 'B', kind: 'barrage',   power: 70,  range: 20,  ct: 8,  shots: 4, gap: 0.15, speed: 20,
    desc: '闇の球体を4連射' });
M({ id: 'd_zone',    name: 'ヴォイドゲート',     type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'zone',      power: 108, range: 18,  ct: 16, radius: 4, dur: 5, tick: 0.5, pull: 3,
    desc: '虚空の門を開き、敵を引き寄せつつ継続ダメージ' });
M({ id: 'd_warp',    name: 'シャドウステップ',   type: 'dark', cat: 'support',  rank: 'B', kind: 'warp',      power: 40,  range: 16,  ct: 7,  strike: 60, strikeRange: 3.5,
    desc: '影に潜って長距離ワープ、到着と同時に斬撃' });

/* ------------------------------ ゴースト ------------------------------ */
M({ id: 'gh_dash',   name: '幽鬼の滑走',         type: 'ghost', cat: 'phys',     rank: 'C', kind: 'dashSlash', power: 44,  range: 5,   ct: 4,  dash: 14, kb: 6,
    desc: '霊体になって滑るように斬る' });
M({ id: 'gh_slam',   name: '怨念の落下撃',       type: 'ghost', cat: 'phys',     rank: 'B', kind: 'slam',      power: 78,  range: 5,   ct: 10, jump: 15, kb: 9,
    desc: '高く跳んで怨念ごと叩き落とす' });
M({ id: 'gh_homing', name: 'ポルターオーブ',     type: 'ghost', cat: 'spec',     rank: 'C', kind: 'homing',    power: 50,  range: 24,  ct: 4,  n: 1, speed: 13, turn: 4,
    desc: '敵を追う霊魂弾' });
M({ id: 'gh_sky',    name: 'ファントムレイン',   type: 'ghost', cat: 'atkMagic', rank: 'B', kind: 'skyfall',   power: 80,  range: 24,  ct: 10, radius: 4, rain: 4, delay: 0.8,
    desc: '亡霊の雨が降り注ぐ' });
M({ id: 'gh_summon', name: 'ナイトサモン',       type: 'ghost', cat: 'support',  rank: 'A', kind: 'summon',    power: 100, range: 20,  ct: 17, n: 3, dur: 14,
    desc: '夜の使い魔を3体召喚して敵を追わせる' });

/* ------------------- テスト用 SS（初期所持・計2技） ------------------- */
M({ id: 'i_zero',  name: 'ぜったいれいど',     type: 'ice',  cat: 'spec',     rank: 'SS', kind: 'ohko',    power: 9999, range: 16, ct: 40, windup: 0.9, cone: 0.93,
    desc: '【一撃必殺】詠唱後、正面の敵を氷結粉砕。バリアで防げる' });
M({ id: 'f_ragna', name: 'ラグナロク・メテオ', type: 'fire', cat: 'atkMagic', rank: 'SS', kind: 'skyfall', power: 480,  range: 34, ct: 45, radius: 6, rain: 9, delay: 1.4, height: 22, stagger: 0.18, kb: 10,
    desc: '【最強魔法】終焉の流星群が広範囲に降り注ぐ' });

/* ---------------------------------------------------------------------
 * 参照ヘルパー
 * ------------------------------------------------------------------- */
Moves.ids = function () { return Moves.list.map(function (m) { return m.id; }); };
Moves.ofType = function (type) { return Moves.list.filter(function (m) { return m.type === type; }); };

/* 初回参加時の所持技: 全技(ランクC〜A 50技 + テストSS) */
Moves.initialOwned = function () { return Moves.ids(); };

/* そのタイプの標準編成(通常のC〜A技を定義順に5つ) */
Moves.defaultLoadout = function (type) {
  var l = Moves.ofType(type).filter(function (m) { return m.rank !== 'SS' && m.rank !== 'S'; });
  return l.slice(0, CFG.SKILL_SLOTS).map(function (m) { return m.id; });
};

// ======================== 06_ui.js ========================
/* =====================================================================
 * 特殊・魔法PvP  06_ui.js
 *   メニューUI: ステータス振り / 技編成 / タイプ選択 / チャットコマンド
 *
 * 【Bキー】World Code には「キーが押された」イベントが無い。しかし Bloxd では B キーで
 *   標準のショップ画面が開く。そこで Shop API(createShopItemForPlayer / onPlayerBoughtShopItem)
 *   でショップ画面そのものをメニューにしている（数値入力・ドロップダウンつき）。
 *     B キー → [ステータス] [技の編成] [タイプ] [情報] タブ
 *   予備: 9番スロット右クリック / チャット !menu でも同じ画面を開く。
 *   ホットバー型メニュー(!hotbar)は、ショップAPIが使えない環境向けのフォールバック。
 *   モード: battle / main / stats / loadout / type
 * ===================================================================== */

var UI = {};
var Loadout = {};

var UI_FILTERS = ['all'].concat(TYPE_IDS).concat(['phys', 'spec', 'atkMagic', 'support']);
var UI_STEPS = [1, 5, 10, 25];
var UI_PER_PAGE = 5;

/* ロビー限定ゲート */
UI.editOk = function (id, what) {
  if (CFG.MENU_LOBBY_ONLY && !Game.inLobby(id)) {
    A.fly(id, what + 'はロビー(安全地帯)で変更できる  → !lobby', '#ff9a9a', 1400);
    return false;
  }
  return true;
};

UI.filterName = function (f) {
  if (f === 'all') return '全ての技';
  if (TYPE_BY_ID[f]) return TYPE_BY_ID[f].name + 'タイプ';
  if (CATS[f]) return CATS[f].name;
  return f;
};

/* ---------------------------------------------------------------------
 * アイテム描画
 * ------------------------------------------------------------------- */
UI.moveItemList = function (mv) {
  if (mv.cat === 'phys') return (mv.rank === 'C' || mv.rank === 'B') ? CFG.ITEM.phys : CFG.ITEM.physHigh;
  return CFG.ITEM[mv.cat] || CFG.ITEM.ui;
};

UI.put = function (P, slot, cands, amount, name, desc) {
  var done = A.setItemAny(P.id, slot, cands, amount || 1, { customDisplayName: name, customDescription: desc || '' });
  P.shown[slot] = amount || 1;
  return done;
};

UI.clear = function (P, from, to) {
  for (var s = from; s <= to; s++) { A.clearSlot(P.id, s); P.shown[s] = null; }
};

UI.drawMove = function (P, slot) {
  var mid = P.slots[slot], t = U.now();
  if (!mid) { A.clearSlot(P.id, slot); P.shown[slot] = null; return; }
  var mv = Moves.byId[mid];
  var rem = Math.ceil(((P.cd[mid] || 0) - t) / 1000);
  var amt = rem > 0 ? Math.min(rem, 64) : 1;
  var name = (slot + 1) + ':' + mv.name + ' [' + mv.rank + ']' + (rem > 0 ? ' CT' + rem : '');
  var desc = moveLine(mv) + ' | ' + mv.desc + ' | 右クリックで発動';
  UI.put(P, slot, UI.moveItemList(mv), amt, name, desc);
};

/* ---------------------------------------------------------------------
 * 画面(モード)描画
 * ------------------------------------------------------------------- */
UI.render = function (P) {
  var m = P.ui.mode;
  if (m === 'battle') UI.renderBattle(P);
  else if (m === 'main') UI.renderMain(P);
  else if (m === 'stats') UI.renderStats(P);
  else if (m === 'loadout') UI.renderLoadout(P);
  else if (m === 'type') UI.renderType(P);
};

UI.setMode = function (P, mode, silent) {
  P.ui.mode = mode;
  UI.render(P);
  if (!silent) {
    var titles = { battle: '戦闘', main: 'メニュー', stats: 'ステータス振り', loadout: '技の編成', type: 'タイプ選択' };
    A.fly(P.id, '【' + titles[mode] + '】', '#ffffff', 800);
  }
};

UI.renderBattle = function (P) {
  var s;
  for (s = 0; s < CFG.SKILL_SLOTS; s++) UI.drawMove(P, s);
  var T = TYPE_BY_ID[P.type];
  UI.put(P, 5, CFG.ITEM.info, 1, '状態: ' + T.name + 'タイプ', 'パッシブ【' + T.passive.name + '】' + T.passive.desc + ' | 右クリックで詳細をチャットに表示');
  UI.put(P, 6, CFG.ITEM.warp, 1, '移動: ロビー⇄アリーナ', '右クリックで今と反対側へ転送');
  if (CFG.TEST_MODE) UI.put(P, 7, CFG.ITEM.ui, 1, '[テスト] CTを全てリセット', '右クリックで全技のクールタイムを0に');
  else A.clearSlot(P.id, 7);
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.menu, 1, 'メニュー (Bキー / 右クリック)', 'ステータス配分 / 技の編成 / タイプ選択');
  A.clearSlot(P.id, 9);
};

UI.renderMain = function (P) {
  UI.clear(P, 0, 9);
  UI.put(P, 0, CFG.ITEM.ui, 1, '技の編成', '所持技から5枠に自由にセット');
  UI.put(P, 1, CFG.ITEM.ui, 1, 'ステータス振り (合計' + CFG.STAT_TOTAL + 'pt)', '6ステータスを自由に配分');
  UI.put(P, 2, CFG.ITEM.ui, 1, 'タイプ選択 (現在:' + TYPE_BY_ID[P.type].name + ')', 'ロビー(安全地帯)でのみ変更可');
  UI.put(P, 3, CFG.ITEM.info, 1, '所持技の一覧をチャットに出す', '!moves でも可');
  UI.put(P, 4, CFG.ITEM.info, 1, 'ヘルプ', '!help でも可');
  UI.put(P, 5, CFG.ITEM.warp, 1, 'ロビーへ移動', '安全地帯');
  UI.put(P, 6, CFG.ITEM.warp, 1, 'アリーナへ移動', '試し撃ち用ダミー/CPUモブあり');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← 戦闘に戻る', '');
};

UI.statText = function (P, k) {
  return STAT_LABEL[k] + ' ' + P.stats[k];
};

UI.renderStats = function (P) {
  UI.clear(P, 0, 9);
  var step = UI_STEPS[P.ui.step], sign = P.ui.sign > 0 ? '+' : '-';
  for (var i = 0; i < STAT_KEYS.length; i++) {
    var k = STAT_KEYS[i];
    UI.put(P, i, CFG.ITEM.ui, 1, UI.statText(P, k) + '  (右クリックで ' + sign + step + ')',
      STAT_HELP[k] + ' | 残りプール ' + StatUtil.pool(P.stats) + 'pt / 合計' + CFG.STAT_TOTAL);
  }
  UI.put(P, 6, CFG.ITEM.ui, 1, '操作: ' + (P.ui.sign > 0 ? '＋(増やす)' : '－(減らす)') + ' ← 右クリックで切替', '減らすと プール に戻り、別のステータスへ振れる');
  UI.put(P, 7, CFG.ITEM.ui, 1, '刻み: ' + step + 'pt ← 右クリックで切替', '1 / 5 / 10 / 25');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← メニューに戻る  [残り' + StatUtil.pool(P.stats) + 'pt]', 'プリセット: !preset balance|phys|spec|magic|tank|speed');
};

/* 編成画面の候補リスト */
UI.moveList = function (P) {
  var f = UI_FILTERS[P.ui.filter];
  return P.moves.map(function (id) { return Moves.byId[id]; }).filter(function (mv) {
    if (!mv) return false;
    if (f === 'all') return true;
    if (TYPE_BY_ID[f]) return mv.type === f;
    return mv.cat === f;
  });
};

UI.pageCount = function (P) { return Math.max(1, Math.ceil(UI.moveList(P).length / UI_PER_PAGE)); };

UI.renderLoadout = function (P) {
  UI.clear(P, 0, 9);
  var list = UI.moveList(P), pages = UI.pageCount(P);
  if (P.ui.page >= pages) P.ui.page = 0;
  for (var i = 0; i < UI_PER_PAGE; i++) {
    var mv = list[P.ui.page * UI_PER_PAGE + i];
    if (!mv) continue;
    var at = P.slots.indexOf(mv.id);
    UI.put(P, i, UI.moveItemList(mv), 1,
      moveLine(mv) + (at >= 0 ? '  ✔枠' + (at + 1) : ''),
      mv.desc + ' | 右クリックで 枠' + (P.ui.target + 1) + ' に装備');
  }
  var cur = P.slots[P.ui.target] ? Moves.byId[P.slots[P.ui.target]].name : '(空)';
  UI.put(P, 5, CFG.ITEM.ui, 1, 'ページ ' + (P.ui.page + 1) + '/' + pages + ' ← 右クリックで次へ', UI.filterName(UI_FILTERS[P.ui.filter]) + ' ' + list.length + '技');
  UI.put(P, 6, CFG.ITEM.ui, 1, '装備先: 枠' + (P.ui.target + 1) + ' [' + cur + '] ← 右クリックで切替', '装備すると次の枠へ自動で進む');
  UI.put(P, 7, CFG.ITEM.ui, 1, '絞り込み: ' + UI.filterName(UI_FILTERS[P.ui.filter]) + ' ← 右クリックで切替', 'タイプ別 / 技種別');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← メニューに戻る', '編成は自動保存');
};

UI.renderType = function (P) {
  UI.clear(P, 0, 9);
  var base = P.ui.typePage * 5;
  for (var i = 0; i < 5; i++) {
    var T = TYPES[base + i];
    if (!T) continue;
    UI.put(P, i, CFG.ITEM.ui, 1, T.name + (P.type === T.id ? '  ◀現在' : ''),
      '【' + T.passive.name + '】' + T.passive.desc + ' | 右クリックで決定(技の編成もそのタイプ標準に)');
  }
  UI.put(P, 5, CFG.ITEM.ui, 1, '次のページ (' + (P.ui.typePage + 1) + '/2)', '');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← メニューに戻る', '');
};

/* ---------------------------------------------------------------------
 * クールタイム表示の同期（0.5秒ごと。アイテム個数=残り秒）
 * ------------------------------------------------------------------- */
UI.syncCooldowns = function () {
  var t = U.now();
  for (var id in Players) {
    var P = Players[id];
    if (P.ui.mode !== 'battle') continue;
    for (var s = 0; s < CFG.SKILL_SLOTS; s++) {
      var mid = P.slots[s];
      if (!mid) continue;
      var rem = Math.ceil(((P.cd[mid] || 0) - t) / 1000);
      var amt = rem > 0 ? Math.min(rem, 64) : 1;
      if (P.shown[s] !== amt) UI.drawMove(P, s);
    }
  }
};

/* ---------------------------------------------------------------------
 * 編成
 * ------------------------------------------------------------------- */
Loadout.equip = function (P, slot, moveId) {
  if (P.moves.indexOf(moveId) < 0 || !Moves.byId[moveId]) return false;
  var j = P.slots.indexOf(moveId);
  if (j >= 0 && j !== slot) P.slots[j] = P.slots[slot];   // 入れ替え
  P.slots[slot] = moveId;
  return true;
};

Loadout.setDefault = function (P) {
  var d = Moves.defaultLoadout(P.type);
  for (var i = 0; i < CFG.SKILL_SLOTS; i++) P.slots[i] = d[i] || null;
};

/* ---------------------------------------------------------------------
 * クリック処理 (右クリック)
 * ------------------------------------------------------------------- */
UI.click = function (id, slot) {
  var P = Players[id];
  if (!P) return;
  var m = P.ui.mode;

  if (m === 'battle') {
    if (slot >= 0 && slot < CFG.SKILL_SLOTS) { Eng.cast(id, slot); return; }
    if (slot === CFG.MENU_SLOT) { UI.openMenu(id); return; }
    if (slot === 5) { UI.printStatus(id); return; }
    if (slot === 6) { Game.toggleZone(id); return; }
    if (slot === 7 && CFG.TEST_MODE) { P.cd = {}; UI.render(P); A.fly(id, 'CTをリセット', '#9fd0ff'); return; }
    return;
  }

  if (m === 'main') {
    if (slot === 0) { P.ui.page = 0; UI.setMode(P, 'loadout'); }
    else if (slot === 1) UI.setMode(P, 'stats');
    else if (slot === 2) { P.ui.typePage = 0; UI.setMode(P, 'type'); }
    else if (slot === 3) UI.printMoves(id, 'all');
    else if (slot === 4) UI.printHelp(id);
    else if (slot === 5) Game.toLobby(id);
    else if (slot === 6) Game.toArena(id);
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'battle');
    return;
  }

  if (m === 'stats') {
    if (slot >= 0 && slot < STAT_KEYS.length) {
      if (!UI.editOk(id, 'ステータス変更')) return;
      var d = StatUtil.add(P.stats, STAT_KEYS[slot], P.ui.sign * UI_STEPS[P.ui.step]);
      if (d === 0) A.fly(id, P.ui.sign > 0 ? '増やせない(プール不足/上限' + CFG.STAT_MAX + ')' : 'これ以上減らせない', '#ff9a9a', 700);
      Eng.applyEffects(id);
      UI.renderStats(P);
    } else if (slot === 6) { P.ui.sign = -P.ui.sign; UI.renderStats(P); }
    else if (slot === 7) { P.ui.step = (P.ui.step + 1) % UI_STEPS.length; UI.renderStats(P); }
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'main');
    return;
  }

  if (m === 'loadout') {
    if (slot >= 0 && slot < UI_PER_PAGE) {
      var mv = UI.moveList(P)[P.ui.page * UI_PER_PAGE + slot];
      if (!mv) return;
      if (!UI.editOk(id, '技の編成')) return;
      if (Loadout.equip(P, P.ui.target, mv.id)) {
        A.fly(id, '枠' + (P.ui.target + 1) + ' に ' + mv.name + ' を装備', TYPE_BY_ID[mv.type].color, 800);
        P.ui.target = (P.ui.target + 1) % CFG.SKILL_SLOTS;
      }
      UI.renderLoadout(P);
    } else if (slot === 5) { P.ui.page = (P.ui.page + 1) % UI.pageCount(P); UI.renderLoadout(P); }
    else if (slot === 6) { P.ui.target = (P.ui.target + 1) % CFG.SKILL_SLOTS; UI.renderLoadout(P); }
    else if (slot === 7) { P.ui.filter = (P.ui.filter + 1) % UI_FILTERS.length; P.ui.page = 0; UI.renderLoadout(P); }
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'main');
    return;
  }

  if (m === 'type') {
    if (slot >= 0 && slot < 5) {
      var T = TYPES[P.ui.typePage * 5 + slot];
      if (!T) return;
      if (!Game.inLobby(id)) { A.fly(id, 'タイプ変更はロビー(安全地帯)でのみ可能', '#ff9a9a', 1000); return; }
      UI.setType(P, T.id);
      UI.renderType(P);
    } else if (slot === 5) { P.ui.typePage = (P.ui.typePage + 1) % 2; UI.renderType(P); }
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'main');
  }
};

UI.setType = function (P, typeId) {
  P.type = typeId;
  Loadout.setDefault(P);
  Eng.applyEffects(P.id);
  var T = TYPE_BY_ID[typeId];
  A.msg(P.id, '【' + T.name + 'タイプ】パッシブ「' + T.passive.name + '」: ' + T.passive.desc, T.color);
  A.fly(P.id, T.name + 'タイプに決定！', T.color, 1000);
};

/* ---------------------------------------------------------------------
 * チャット出力
 * ------------------------------------------------------------------- */
UI.printHelp = function (id) {
  var lines = [
    '== 特殊・魔法PvP ヘルプ ==',
    '1〜5番=技(選んで右クリックで発動)。★Bキー(ショップ画面)でステータス配分・技の編成・タイプ変更。',
    '!menu = Bキーと同じ画面 / !hotbar = ホットバー型メニュー(予備)' + (CFG.MENU_LOBBY_ONLY ? ' / 変更はロビーで' : ''),
    '!status 状態  !stat <hp|atk|spa|mag|def|spd> <値>  !preset <balance|phys|spec|magic|tank|speed>',
    '!type <タイプ名>  !moves [タイプ/種別]  !equip <枠1-5> <技ID>  !lobby  !arena',
    '合計' + CFG.STAT_TOTAL + 'ptを6ステータスに自由配分。タイプ一致の技は威力1.5倍、相性は抜群2倍/半減0.5倍(無効なし)。'
  ];
  if (CFG.TEST_MODE) lines.push('テスト: !cd (CT全リセット)  !dummies  !mesh (メッシュ状況)  !debug  !clear');
  for (var i = 0; i < lines.length; i++) A.msg(id, lines[i], '#cfe8ff');
};

UI.printStatus = function (id) {
  var P = Players[id];
  if (!P) return;
  var T = TYPE_BY_ID[P.type];
  A.msg(id, '== ステータス ==  タイプ: ' + T.name + ' / パッシブ「' + T.passive.name + '」' + T.passive.desc, T.color);
  A.msg(id, STAT_KEYS.map(function (k) { return STAT_LABEL[k] + ' ' + P.stats[k]; }).join(' / ') + '  (プール ' + StatUtil.pool(P.stats) + ')', '#ffffff');
  for (var i = 0; i < CFG.SKILL_SLOTS; i++) {
    var mv = P.slots[i] ? Moves.byId[P.slots[i]] : null;
    A.msg(id, '枠' + (i + 1) + ': ' + (mv ? moveLine(mv) : '(空)'), mv ? TYPE_BY_ID[mv.type].color : '#888888');
  }
};

UI.printMoves = function (id, filter) {
  var P = Players[id];
  if (!P) return;
  var list = P.moves.map(function (m) { return Moves.byId[m]; });
  if (filter && filter !== 'all') {
    list = list.filter(function (mv) {
      return mv.type === filter || mv.cat === filter || TYPE_BY_ID[mv.type].name === filter || CATS[mv.cat].name === filter;
    });
  }
  if (!list.length) { A.msg(id, '該当する技が無い', '#ff9a9a'); return; }
  if (list.length > 14) {
    A.msg(id, '所持技 ' + list.length + '個。!moves <タイプ名/物理/特殊/攻撃魔法/補助魔法> で絞り込み', '#ffffff');
    var per = {};
    list.forEach(function (mv) { per[mv.type] = (per[mv.type] || 0) + 1; });
    A.msg(id, TYPE_IDS.map(function (t) { return TYPE_BY_ID[t].name + ':' + (per[t] || 0); }).join('  '), '#cfe8ff');
    return;
  }
  list.forEach(function (mv) { A.msg(id, mv.id + '  ' + moveLine(mv), TYPE_BY_ID[mv.type].color); });
};

/* ---------------------------------------------------------------------
 * チャットコマンド。処理したら true
 * ------------------------------------------------------------------- */
UI.chat = function (id, text) {
  var P = Players[id];
  if (!P || typeof text !== 'string' || text.charAt(0) !== CFG.PREFIX) return false;
  var args = text.slice(1).trim().split(/\s+/), cmd = (args.shift() || '').toLowerCase();

  if (cmd === 'help' || cmd === 'h') UI.printHelp(id);
  else if (cmd === 'menu' || cmd === 'm') UI.openMenu(id);
  else if (cmd === 'hotbar') UI.setMode(P, P.ui.mode === 'battle' ? 'main' : 'battle');
  else if (cmd === 'status' || cmd === 's') UI.printStatus(id);
  else if (cmd === 'stat') {
    if (args.length >= 2) {
      var k = args[0].toLowerCase(), v = parseInt(args[1], 10);
      if (STAT_KEYS.indexOf(k) < 0 || isNaN(v)) { A.msg(id, '使い方: !stat <hp|atk|spa|mag|def|spd> <値>', '#ff9a9a'); }
      else if (!UI.editOk(id, 'ステータス変更')) { /* ロビー限定 */ }
      else {
        StatUtil.set(P.stats, k, v);
        Eng.applyEffects(id);
        A.msg(id, STAT_LABEL[k] + ' = ' + P.stats[k] + '  (プール ' + StatUtil.pool(P.stats) + ')', '#ffffff');
        if (P.ui.mode === 'stats') UI.renderStats(P);
      }
    } else UI.printStatus(id);
  }
  else if (cmd === 'preset') {
    if (!UI.editOk(id, 'ステータス変更')) { /* ロビー限定 */ }
    else if (StatUtil.applyPreset(P.stats, (args[0] || '').toLowerCase())) {
      Eng.applyEffects(id);
      A.msg(id, 'プリセット適用: ' + args[0], '#ffffff');
      UI.printStatus(id);
      if (P.ui.mode === 'stats') UI.renderStats(P);
    } else A.msg(id, 'プリセット: ' + Object.keys(STAT_PRESETS).join(' / '), '#ff9a9a');
  }
  else if (cmd === 'type') {
    var want = (args[0] || '').toLowerCase(), tid = null;
    TYPES.forEach(function (T) { if (T.id === want || T.name === args[0]) tid = T.id; });
    if (!tid) A.msg(id, 'タイプ: ' + TYPES.map(function (T) { return T.name + '(' + T.id + ')'; }).join(' '), '#cfe8ff');
    else if (!Game.inLobby(id)) A.msg(id, 'タイプ変更はロビーでのみ可能', '#ff9a9a');
    else { UI.setType(P, tid); UI.render(P); }
  }
  else if (cmd === 'moves') UI.printMoves(id, args[0] || 'all');
  else if (cmd === 'equip') {
    var sl = parseInt(args[0], 10) - 1;
    if (!(sl >= 0 && sl < CFG.SKILL_SLOTS) || !args[1]) A.msg(id, '使い方: !equip <枠1-5> <技ID>  (IDは !moves で確認)', '#ff9a9a');
    else if (!UI.editOk(id, '技の編成')) { /* ロビー限定 */ }
    else if (!Loadout.equip(P, sl, args[1])) A.msg(id, '技IDが不明/未所持: ' + args[1], '#ff9a9a');
    else { A.msg(id, '枠' + (sl + 1) + ' に ' + Moves.byId[args[1]].name, '#ffffff'); UI.render(P); }
  }
  else if (cmd === 'lobby') Game.toLobby(id);
  else if (cmd === 'arena') Game.toArena(id);
  else if (cmd === 'cd' && CFG.TEST_MODE) { P.cd = {}; UI.render(P); A.msg(id, 'CTをリセットした', '#9fd0ff'); }
  else if (cmd === 'dummies' && CFG.TEST_MODE) Game.printDummies(id);
  else if (cmd === 'mesh' && CFG.TEST_MODE) A.msg(id, Mesh.report(), '#cfe8ff');
  else if (cmd === 'clear' && CFG.TEST_MODE) { Mesh.clearAll(); A.msg(id, 'メッシュを全削除した', '#cfe8ff'); }
  else if (cmd === 'debug' && CFG.TEST_MODE) {
    A.msg(id, 'errors=' + Dbg.errCount + ' / ' + Mesh.report(), '#cfe8ff');
    var fails = Object.keys(Dbg.apiFail).map(function (k) { return k + 'x' + Dbg.apiFail[k]; }).join(', ');
    A.msg(id, 'API失敗: ' + (fails || 'なし'), '#cfe8ff');
    if (Dbg.errors.length) A.msg(id, '直近エラー: ' + Dbg.errors[Dbg.errors.length - 1].split('\n')[0], '#ff9a9a');
  }
  else A.msg(id, '不明なコマンド。!help で一覧', '#ff9a9a');
  return true;
};


/* =====================================================================
 * Bキー = ショップ画面メニュー (Shop API)
 *   カテゴリ: Stats(ステータス配分) / Moves(技の編成) / Type(タイプ) / Info(情報・移動)
 *   購入(=決定ボタン)で onPlayerBoughtShopItem が呼ばれ、入力値を反映する。コストは無し。
 * ===================================================================== */
var SHOP_PRESET_LABEL = {
  balance: 'balance : 均等', phys: 'phys : 物理特化', spec: 'spec : 特殊特化',
  magic: 'magic : 魔法特化', tank: 'tank : 耐久特化', speed: 'speed : 素早さ重視'
};

UI.shopReady = false;
UI._shopQ = [];

/* 一度に大量のショップ項目を送ると "Argument too large" になるため、1tickに数個ずつ登録する */
UI.shopEnqueue = function (id, cat, key, item) {
  for (var i = 0; i < UI._shopQ.length; i++) {
    var q = UI._shopQ[i];
    if (q.id === id && q.cat === cat && q.key === key) { q.item = item; return; }
  }
  UI._shopQ.push({ id: id, cat: cat, key: key, item: item });
};
UI.shopPump = function () {
  var n = 3;
  while (n-- > 0 && UI._shopQ.length) {
    var q = UI._shopQ.shift();
    if (Players[q.id]) A.shopItem(q.id, q.cat, q.key, q.item);
  }
};
UI.moveLabel = function (mv) { return '[' + mv.rank + ']' + mv.name; };
UI.STEP_OPTS = ['+1', '+5', '+10', '+25', '+50', '-1', '-5', '-10', '-25', '-50'];

UI.shopInit = function () {
  if (UI.shopReady || !A.has('createShopItemForPlayer')) return;
  UI.shopReady = true;
  var C = CFG.SHOP.CAT;
  A.shopCategory(C.stats, { customTitle: 'ステータス配分', sortPriority: 40, description: '合計' + CFG.STAT_TOTAL + 'ptを自由に配分' });
  A.shopCategory(C.moves, { customTitle: '技の編成', sortPriority: 30, description: '所持技から5枠にセット' });
  A.shopCategory(C.type,  { customTitle: 'タイプ', sortPriority: 20, description: 'タイプを選ぶ(ロビーのみ)' });
  A.shopCategory(C.info,  { customTitle: '情報・移動', sortPriority: 10, description: '状態確認 / ロビー⇄アリーナ' });
};

UI.shopSupported = function () { return UI.shopReady && A.has('openShop'); };

/* メニューを開く: Bキーと同じショップ画面。使えない環境ではホットバー型にフォールバック */
UI.openMenu = function (id) {
  var P = Players[id];
  if (!P) return;
  if (UI.shopSupported()) {
    UI.shopBuild(P);
    if (A.openShop(id, true)) return;
  }
  UI.setMode(P, P.ui.mode === 'battle' ? 'main' : 'battle');
};

UI._typeLabel = function (T) { return T.name + '（' + T.passive.desc + '）'; };

/* P のショップ項目を(再)生成。only を指定するとそのカテゴリのみ */
UI.shopBuild = function (P, only) {
  if (!UI.shopReady) return;
  var id = P.id, C = CFG.SHOP.CAT, img = CFG.SHOP.IMAGE, i, k;
  var put = function (cat, key, item) { UI.shopEnqueue(id, cat, key, item); };
  var gate = CFG.MENU_LOBBY_ONLY ? '\n※ ロビー(安全地帯)でのみ変更できます' : '';

  if (!only || only === C.stats) {
    var pool = StatUtil.pool(P.stats);
    for (i = 0; i < STAT_KEYS.length; i++) {
      k = STAT_KEYS[i];
      put(C.stats, 'stat_' + k, {
        image: img, customTitle: STAT_LABEL[k] + ' : ' + P.stats[k], sortPriority: 100 - i, canBuy: true,
        buyButtonText: '増減する',
        description: STAT_HELP[k] + '\n残りプール ' + pool + 'pt / 合計' + CFG.STAT_TOTAL + 'pt (1つ最大' + CFG.STAT_MAX + ')\n' +
          '↓ 増減量(+で増やす / -で減らす)を選んで「増減する」。減らした分はプールに戻り、他へ振れる' + gate,
        userInput: { type: 'dropdown', dropdownOptions: UI.STEP_OPTS }
      });
    }
    put(C.stats, 'stat_preset', {
      image: img, customTitle: 'プリセット', sortPriority: 50, canBuy: true, buyButtonText: '適用',
      description: '6つの配分をまとめて切り替え\n現在: ' + STAT_KEYS.map(function (x) { return STAT_LABEL[x] + P.stats[x]; }).join(' ') + gate,
      userInput: { type: 'dropdown', dropdownOptions: Object.keys(STAT_PRESETS).map(function (n) { return SHOP_PRESET_LABEL[n]; }) }
    });
  }

  if (!only || only === C.moves) {
    var opts = P.moves.map(function (mid) { return UI.moveLabel(Moves.byId[mid]); });
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var mv = P.slots[i] ? Moves.byId[P.slots[i]] : null;
      put(C.moves, 'slot_' + i, {
        image: img, customTitle: '枠' + (i + 1) + ' : ' + (mv ? mv.name + ' [' + mv.rank + ']' : '(空)'), sortPriority: 100 - i, canBuy: true,
        buyButtonText: '装備',
        description: (mv ? moveLine(mv) + '\n' + mv.desc : '技が未設定') + '\n↓ 下のリストから技を選んで「装備」(同じ技が他の枠にあれば入れ替え)' + gate,
        userInput: { type: 'dropdown', dropdownOptions: opts }
      });
    }
    put(C.moves, 'slot_default', {
      image: img, customTitle: 'タイプ標準の5技に戻す', sortPriority: 10, canBuy: true, buyButtonText: '実行',
      description: TYPE_BY_ID[P.type].name + 'タイプの標準編成にリセット' + gate
    });
  }

  if (!only || only === C.type) {
    var T = TYPE_BY_ID[P.type];
    put(C.type, 'type_sel', {
      image: img, customTitle: 'タイプ : ' + T.name, sortPriority: 100, canBuy: true, buyButtonText: '決定',
      description: '現在のパッシブ【' + T.passive.name + '】' + T.passive.desc + '\nタイプ一致の技は威力1.5倍。変更すると技の編成もそのタイプの標準になる\n※ ロビーでのみ変更できます',
      userInput: { type: 'dropdown', dropdownOptions: TYPES.map(UI._typeLabel) }
    });
  }

  if (!only || only === C.info) {
    put(C.info, 'info_status', { image: img, customTitle: '現在の状態をチャットに表示', sortPriority: 100, canBuy: true, buyButtonText: '表示',
      description: 'タイプ・ステータス・5枠の技を表示' });
    put(C.info, 'info_warp', { image: img, customTitle: 'ロビー ⇄ アリーナ 移動', sortPriority: 90, canBuy: true, buyButtonText: '移動',
      description: 'ロビーは安全地帯、アリーナはダミーとCPUモブで試し撃ち' });
    put(C.info, 'info_help', { image: img, customTitle: '遊び方 / コマンド', sortPriority: 80, canBuy: true, buyButtonText: '表示', description: 'チャットにヘルプを表示' });
    if (CFG.TEST_MODE) {
      put(C.info, 'info_cd', { image: img, customTitle: '[テスト] CTを全てリセット', sortPriority: 10, canBuy: true, buyButtonText: '実行', description: '全技のクールタイムを0に' });
    }
  }
};

/* 購入(=決定)時の処理。結果はショップ画面上にメッセージ表示 */
UI.shopBought = function (id, cat, key, item, input) {
  var P = Players[id];
  if (!P) return;
  var C = CFG.SHOP.CAT, res = null, text = String(input === undefined || input === null ? '' : input).trim(), i, k;

  if (cat === C.stats) {
    if (!UI.editOk(id, 'ステータス変更')) res = 'ロビーで変更してください';
    else if (key === 'stat_preset') {
      var pn = text.split(':')[0].trim();
      if (StatUtil.applyPreset(P.stats, pn)) res = 'プリセット「' + pn + '」を適用';
      else res = 'プリセットを選んでください';
    } else if (key.indexOf('stat_') === 0) {
      k = key.slice(5);
      if (STAT_KEYS.indexOf(k) < 0) res = '不明なステータス';
      else if (!/^[+-]\d+$/.test(text)) res = '増減量(+1〜+50 / -1〜-50)を選んでください';
      else {
        var n = parseInt(text, 10);
        var d = StatUtil.add(P.stats, k, n);
        res = STAT_LABEL[k] + ' = ' + P.stats[k] + (d === 0 ? '（変化なし: 残りプール不足か上下限）' : '') + ' / 残りプール ' + StatUtil.pool(P.stats);
      }
    }
    Eng.applyEffects(id);
    UI.shopBuild(P, C.stats);
  }
  else if (cat === C.moves) {
    if (!UI.editOk(id, '技の編成')) res = 'ロビーで変更してください';
    else if (key === 'slot_default') { Loadout.setDefault(P); res = '標準編成に戻した'; }
    else if (key.indexOf('slot_') === 0) {
      var slot = parseInt(key.slice(5), 10), found = null;
      for (i = 0; i < P.moves.length; i++) if (UI.moveLabel(Moves.byId[P.moves[i]]) === text) found = P.moves[i];
      if (!found) res = '技をリストから選んでください';
      else if (Loadout.equip(P, slot, found)) res = '枠' + (slot + 1) + ' に ' + Moves.byId[found].name + ' を装備';
    }
    UI.shopBuild(P, C.moves);
    if (P.ui.mode === 'battle') UI.renderBattle(P);
  }
  else if (cat === C.type) {
    var tid = null;
    TYPES.forEach(function (T) { if (UI._typeLabel(T) === text) tid = T.id; });
    if (!Game.inLobby(id)) res = 'タイプ変更はロビーでのみ可能';
    else if (!tid) res = 'タイプを選んでください';
    else { UI.setType(P, tid); res = TYPE_BY_ID[tid].name + 'タイプに決定'; }
    UI.shopBuild(P);
    if (P.ui.mode === 'battle') UI.renderBattle(P);
  }
  else if (cat === C.info) {
    if (key === 'info_status') { UI.printStatus(id); res = 'チャットに表示した'; }
    else if (key === 'info_warp') { Game.toggleZone(id); res = '移動した'; }
    else if (key === 'info_help') { UI.printHelp(id); res = 'チャットに表示した'; }
    else if (key === 'info_cd' && CFG.TEST_MODE) { P.cd = {}; UI.render(P); res = 'CTをリセット'; }
  }
  if (res) { A.shopInfo(id, res); A.msg(id, '[メニュー] ' + res, '#cfe8ff'); }
};

// ======================== 07_main.js ========================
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
