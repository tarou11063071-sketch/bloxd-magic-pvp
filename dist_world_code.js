// 特殊・魔法PvP — Bloxd.io World Code (v0.2.0)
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
  VERSION: '0.2.0',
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
    CAT: { battle: 'Battle', gacha: 'Gacha', up: 'Upgrade', moves: 'Moves', stats: 'Stats', type: 'Type', info: 'Info' }
  },

  /* ---- 経済: コイン / ガチャ / 技レベル ---- */
  ECON: {
    START_COINS: 1500,
    /* ガチャ: cost=1回, ten=10連の価格, cats=対象カテゴリ */
    GACHA: {
      move:  { name: '技ガチャ',       desc: '物理・特殊の技が出る',     cost: 300, ten: 2700, cats: ['phys', 'spec'] },
      magic: { name: '魔法ガチャ',     desc: '攻撃魔法・補助魔法が出る', cost: 300, ten: 2700, cats: ['atkMagic', 'support'] },
      mix:   { name: 'ミックスガチャ', desc: '技も魔法も出る',           cost: 250, ten: 2250, cats: ['phys', 'spec', 'atkMagic', 'support'] }
    },
    /* 技ランク別の排出確率(%)。合計100。該当ランクが空なら一段下から出す */
    RATE: { C: 52, B: 30, A: 13, S: 4.5, SS: 0.5 },
    DUP_REFUND: 0.5,           // 重複でLv5の時、ガチャ代のこの割合をコインで返す(技ガチャ基準)
    MAX_LV: 5,
    /* Lv→Lv+1の強化費 = LV_COST[ランク] × 現在Lv */
    LV_COST: { C: 100, B: 200, A: 400, S: 800, SS: 1500 },
    LV_POWER: 0.08,            // 1Lvごとに威力 +8%
    LV_CT: 0.05,               // 1Lvごとに CT -5%
    LV_DUR: 0.10               // 1Lvごとに魔法の効果時間 +10%
  },

  /* ---- バトルモード ---- */
  MODE: {
    /* 大乱闘アリーナ / ランクマッチアリーナ。コロシアムは ARENA(試し撃ち兼用) を使う */
    BRAWL:  { x: 140, y: 150, z: 0, r: 22 },
    RANKED: { x: 220, y: 150, z: 0, r: 13 },
    BRAWL_KILL_COIN: 60,
    BRAWL_STREAK_BONUS: 15,    // 連続キル1つにつき加算(最大+90)
    RANKED_WIN:  { pts: 30, coin: 200 },
    RANKED_LOSE: { pts: -18, coin: 40 },
    RANKED_DRAW: { pts: 0, coin: 80 },
    RANKED_COUNTDOWN_MS: 4000,
    RANKED_MAX_MS: 120000
  },

  /* ---- コロシアム(ウェーブ連戦 → 3ウェーブごとにボス) ----
   *  ウェーブ n: HP・攻撃力・防御・使用技のランク・獲得コインが上がり続ける。いつでも退出可(稼いだコインと最高ウェーブは保持) */
  COLOSSEUM: {
    BOSS_EVERY: 3,             // このウェーブごとにボス戦
    PREP_MS: 4000,             // ウェーブ間の準備時間
    MAX_MOBS: 6,               // 1ウェーブ同時出現数の上限(Bloxdのモブ負荷対策)
    GRUNT_HP: 200, ELITE_HP: 300, BOSS_HP: 1100,
    HP_PER_WAVE: 0.25,         // ウェーブごとのHP増加率(ボスは BOSS_HP_PER_WAVE)
    BOSS_HP_PER_WAVE: 0.22,
    ATK_BASE: 70, ATK_PER_WAVE: 8,
    DEF_BASE: 70, DEF_PER_WAVE: 6,
    HEAL_ON_CLEAR: 0.35,       // ウェーブクリア時の回復割合(最大HP比)
    ATK_RANGE: 15
  },

  /* ---- 会場座標とコードブロック連携 ----
   *  ロビーに置いたコードブロックの「テレポート先」を、下の座標にすると、その会場のモードが自動で始まる。
   *  (プレイヤーがロビー状態のまま この座標の半径 R ブロック内に現れたら自動検知して開始)
   *    コロシアム  : x=64  y=151 z=0     (練習場ダミー / ウェーブ連戦 の会場。ARENA中心)
   *    大乱闘      : x=140 y=151 z=0     (BRAWL中心)
   *    ランクマッチ: x=220 y=151 z=0     (RANKED中心。マッチング待機になり、相手が見つかると会場内の開始位置へ)
   *  座標を変える時は ARENA / MODE.BRAWL / MODE.RANKED を直せば、ここの値は自動で追従する。 */
  VENUE: { R: 4, DETECT_MS: 250 },

  /* ---- データ保存 ---- */
  SAVE: {
    SLOT: 30,                  // セーブデータを格納する非表示スロット(インベントリ)
    ITEM: ['Paper', 'Stick'],
    AUTOSAVE_MS: 20000,
    NATIVE_GET: ['getPlayerPersistentData', 'getPersistentPlayerData', 'getPlayerPersistedData'],
    NATIVE_SET: ['setPlayerPersistentData', 'setPersistentPlayerData', 'setPlayerPersistedData']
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
  MOB: { dummy: ['Pig', 'Cow'], cpu: ['Zombie', 'Draugr Zombie'], boss: ['Draugr Zombie', 'Zombie'] },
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

/* ---- 入室時の初期化(インベントリ全削除 / サバイバル+アドベンチャー) ---- */
A.clearInv = function (id) {
  var ok = A.call('clearInventory', false, function () { api.clearInventory(id); return true; });
  if (!ok) for (var s = 0; s < 40; s++) A.clearSlot(id, s);
  return ok;
};

/* サバイバル(HPあり)+アドベンチャー(ブロック破壊/設置不可)。ゲームモード専用APIがあれば優先し、
 * 無ければクライアントオプション(canChange:false)で近い状態にする。どちらも失敗してもワールドは止まらない */
A.survivalAdventure = function (id) {
  var done = false, names = ['setGameMode', 'setPlayerGameMode'], i;
  for (i = 0; i < names.length && !done; i++) {
    if (A.has(names[i])) {
      try { api[names[i]](id, 'survival'); done = true; } catch (e) { Dbg.fail(names[i]); }
    }
  }
  A.call('setClientOptions', null, function () { api.setClientOptions(id, { canChange: false }); });
  return done;
};

A.dbId = function (id) {
  var d = A.has('getPlayerDbId') ? safe(function () { return api.getPlayerDbId(id); }, null) : null;
  return d ? String(d) : null;
};

/* 体力を全回復 */
A.healFull = function (id) {
  var mx = A.maxHealth(id);
  A.call('setHealth', null, function () { api.setHealth(id, mx); });
};

A.getItemSlot = function (id, slot) {
  return A.call('getItemSlot', null, function () { return api.getItemSlot(id, slot); });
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
    var mm = Mobs.byId[id];
    v = (mm && mm.stats && mm.stats[key]) || MOB_STATS[key] || 100;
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
    if (t.id === src || !t.ok || !Mode.targetOk(src, t)) continue;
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
    if (t.id === src || !t.ok || !Mode.targetOk(src, t)) continue;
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
    if (t.id === src || !t.ok || !Mode.targetOk(src, t)) continue;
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
    if (Players[src] && !Mode.pvpOk(src, tgt)) return false;     // PvPはランク対戦相手/大乱闘の参加者同士のみ
    var tp = A.pos(tgt);
    if (tp && Eng.inSafe(tp)) return false;
    var sp = A.pos(src);
    if (sp && Eng.inSafe(sp)) return false;
  } else if (Players[src] && Players[src].mode === 'lobby') {
    return false;                                                 // ロビーからは何も攻撃できない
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
  safe(function () { Mode.onKill(src, id); }, null, 'onKill');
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
  /* o: { kind:'dummy'|'cpu'|'boss', type, pos, label, hp, stats, reward, owner, ai, run, once }
   *   ai = コロシアムCPUの攻撃設定 { rankMax, powMult, gapMs, range, boss } (無ければ攻撃しない) */
  var label = o.label || ((o.kind === 'cpu' ? 'CPU' : 'ダミー') + '[' + TYPE_BY_ID[o.type].name + ']');
  var hp = o.hp || CFG.BAL.MOB_HP;
  var id = A.spawnMob(o.kind, o.pos, label);
  var m = { id: id, kind: o.kind, type: o.type, hp: hp, max: hp, home: o.pos, stats: o.stats || null,
            reward: o.reward || 0, owner: o.owner || null, ai: o.ai || null, run: o.run || null, once: !!o.once, role: o.role || null,
            atkAt: U.now() + (o.ai ? U.irand(800, o.ai.gapMs) : 0),
            dead: !id, label: label, respawnAt: id ? 0 : U.now() + 3000, miss: 0, spec: o };
  if (id) Mobs.byId[id] = m;
  Mobs.list.push(m);
  return m;
};

/* 使い捨てモブ(コロシアムの敵)の完全撤去 */
Mobs.drop = function (m) {
  if (m.id !== null && m.id !== undefined) { A.remove(m.id); delete Mobs.byId[m.id]; Status.clear(m.id); }
  m.id = null; m.dead = true; m.gone = true;
  var k = Mobs.list.indexOf(m);
  if (k >= 0) Mobs.list.splice(k, 1);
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
  safe(function () { Mode.onMobDie(m, src); }, null, 'onMobDie');
  if (m.once) Mobs.drop(m);
};

/* コロシアムCPUの攻撃: 自分のタイプの技(ウェーブが進むほど高ランク)を一定間隔で持ち主へ撃つ。ボスは2連発 */
Mobs.attack = function (m, p) {
  var t = U.now(), ai = m.ai;
  if (!ai || t < m.atkAt) return;
  var best = null, bd = ai.range;
  for (var i = 0; i < Eng.snap.length; i++) {
    var e = Eng.snap[i];
    if (!e.isP || !e.ok || !Players[e.id] || Players[e.id].mode !== 'colosseum') continue;
    if (m.owner && e.id !== m.owner) continue;
    var d = V.dist(e.center, p);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  m.atkAt = t + ai.gapMs * U.rand(0.85, 1.15);
  var lo = Math.max(0, ai.rankMax - 1);
  var list = Moves.ofType(m.type).filter(function (x) {
    var ri = RANK_ORDER.indexOf(x.rank);
    return ri >= lo && ri <= ai.rankMax && x.cat !== 'support' && x.kind !== 'ohko';
  });
  if (!list.length) list = Moves.ofType(m.type).filter(function (x) { return x.cat !== 'support' && x.kind !== 'ohko' && x.rank !== 'SS'; });
  var shots = ai.boss ? 2 : 1;
  for (var k = 0; k < shots; k++) {
    var mv = U.pick(list);
    Fx.line([p[0], p[1] + 1.4, p[2]], best.center, m.type, 1.2, 350);
    Combat.hit(m.id, best.id, mv, mv.power * ai.powMult, { dir: V.sub(best.center, p), kb: 4, up: 1, quiet: true });
  }
};

Mobs.update = function () {
  var t = U.now();
  for (var i = 0; i < Mobs.list.length; i++) {
    var m = Mobs.list[i];
    if (m.dead) {
      if (!m.once && t >= m.respawnAt && Eng.nearPlayer(m.home, 90)) {
        var id = A.spawnMob(m.kind, m.home, m.label);
        if (id) { m.id = id; m.dead = false; m.hp = m.max; Mobs.byId[id] = m; }
        else m.respawnAt = t + 3000;
      }
      continue;
    }
    var p = A.pos(m.id);
    if (p && m.ai && Eng.tickN % 5 === i % 5) Mobs.attack(m, p);
    if (Eng.tickN % 15 !== i % 15) continue;      // 1体あたり約0.5秒に1回
    if (!p) {
      m.miss++;
      if (m.miss >= 3) {
        if (m.once) { Mobs.drop(m); i--; continue; }
        delete Mobs.byId[m.id]; m.id = null; m.dead = true; m.respawnAt = t + 1500; m.miss = 0;
      }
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

/* 技レベル(Lv1〜5)を反映した技定義(コピー)。威力UP / CT短縮 / 魔法の効果時間UP */
Moves._lv = {};
Moves.at = function (mv, lv) {
  lv = U.clamp(Math.round(lv || 1), 1, CFG.ECON.MAX_LV);
  if (lv === 1) return mv;
  var key = mv.id + '@' + lv, c = Moves._lv[key];
  if (c) return c;
  var E = CFG.ECON, n = lv - 1;
  c = {};
  for (var k in mv) c[k] = mv[k];
  c.lv = lv;
  if (mv.kind !== 'ohko') {
    c.power = Math.round(mv.power * (1 + E.LV_POWER * n));
    if (mv.strike) c.strike = Math.round(mv.strike * (1 + E.LV_POWER * n));
  }
  c.ct = U.r1(mv.ct * (1 - E.LV_CT * n));
  if (mv.dur && CATS[mv.cat].magic) c.dur = U.r1(mv.dur * (1 + E.LV_DUR * n));
  Moves._lv[key] = c;
  return c;
};
Moves.lvOf = function (P, mid) { return (P.lv && P.lv[mid]) || 1; };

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
  mv = Moves.at(mv, Moves.lvOf(P, mid));
  var t = U.now();
  if (!Ent.alive(id)) return false;
  if (P.mode === 'lobby' && mv.cat !== 'support') { A.fly(id, 'ロビーでは攻撃技は使えない（バトルへ！）', '#aaaaaa', 800); return false; }
  if ((P.lockUntil || 0) > t) { A.fly(id, '開始までお待ちください…', '#aaaaaa', 500); return false; }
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
 *   技データの入口。実データは src/moves/01_normal.js 〜 10_ghost.js (10タイプ × 50技 = 500技)。
 *   各タイプ: 物理20 / 特殊20 / 魔法10(攻撃魔法 or 補助魔法)。ランクは C/B/A/S/SS。
 *
 * 技の追加方法(形式はそのまま、タイプ別ファイルの末尾に1行足す):
 *   M({ id, name, type, cat, rank, kind, power, range, ct, ...挙動パラメータ, desc })
 *   - id   : 一意(タイプ3文字_通し番号 例 fir_07)
 *   - cat  : phys(物理) | spec(特殊) | atkMagic(攻撃魔法) | support(補助魔法)
 *   - rank : C(3-5s) B(6-10s) A(11-18s) S(20-30s) SS(35-50s)  ← CT/威力がランク範囲外だと登録エラー
 *   - kind : 04_move_engine.js の Kinds.*（挙動型）。パラメータは CLAUDE.md の表を参照
 *   - range: 射程/範囲(blocks)
 *   魔法名は効果がポケモン技と同じでも必ず魔法らしい名前にすること。
 *   ※セーブデータは Moves.list の並び(インデックス)で技を覚えるため、既存技の順番を変えないこと。
 * ===================================================================== */

var M = defineMove;

/* ---------------------------------------------------------------------
 * 参照ヘルパー
 * ------------------------------------------------------------------- */
Moves.ids = function () { return Moves.list.map(function (m) { return m.id; }); };
Moves.ofType = function (type) { return Moves.list.filter(function (m) { return m.type === type; }); };

/* 初回参加時の所持技(スターター): 各タイプの ランクC から 物理2 + 特殊1 + 魔法1 (計40技) */
Moves.initialOwned = function () {
  var out = [];
  TYPE_IDS.forEach(function (t) {
    var c = Moves.ofType(t).filter(function (m) { return m.rank === 'C'; });
    var take = function (fn, n) { c.filter(fn).slice(0, n).forEach(function (m) { out.push(m.id); }); };
    take(function (m) { return m.cat === 'phys'; }, 2);
    take(function (m) { return m.cat === 'spec'; }, 1);
    take(function (m) { return m.cat === 'atkMagic' || m.cat === 'support'; }, 1);
  });
  return out;
};

/* そのタイプの標準編成: 所持している技のうち、そのタイプ → 他タイプの順(C〜A技を定義順)で5つ。
 * owned を省略すると全技から選ぶ */
Moves.defaultLoadout = function (type, owned) {
  var has = function (m) { return !owned || owned.indexOf(m.id) >= 0; };
  var pool = Moves.list.filter(function (m) { return m.rank !== 'SS' && m.rank !== 'S' && has(m); });
  var own = pool.filter(function (m) { return m.type === type; });
  var rest = pool.filter(function (m) { return m.type !== type; });
  return own.concat(rest).slice(0, CFG.SKILL_SLOTS).map(function (m) { return m.id; });
};

// ======================== moves/01_normal.js ========================
/* =====================================================================
 * ノーマル (normal) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'nor_01', name: 'たいあたり', type: 'normal', cat: 'phys', rank: 'C', kind: 'combo', power: 35, range: 3.4, ct: 3, hits: 4, gap: 0.18, kb: 6, desc: '無属性の力をまとって4連撃' });
M({ id: 'nor_02', name: 'でんこうせっか', type: 'normal', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 43, range: 7.5, ct: 4, dash: 16.8, windup: 0.18, kb: 6, desc: '無属性の力の速さで長距離を突き抜ける' });
M({ id: 'nor_03', name: 'れんぞくパンチ', type: 'normal', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, desc: '無属性の力をまとって2連撃' });
M({ id: 'nor_04', name: 'とっしん', type: 'normal', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_05', name: 'きりさく', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '無属性の力をまとって3連撃' });
M({ id: 'nor_06', name: 'メガトンパンチ', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 62, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, desc: '無属性の力をまとって4連撃' });
M({ id: 'nor_07', name: 'メガトンキック', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 65, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '無属性の力をまとって4連撃' });
M({ id: 'nor_08', name: 'ブレイククロー', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 64, range: 3.6, ct: 8, hits: 5, gap: 0.17, kb: 7, desc: '無属性の力をまとって5連撃' });
M({ id: 'nor_09', name: 'ねこだまし', type: 'normal', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.2, ct: 8, dash: 14.8, kb: 7, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_10', name: 'のしかかり', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 76, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, desc: '無属性の力をまとって4連撃' });
M({ id: 'nor_11', name: 'スピンスラッシュ', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 74, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, desc: '無属性の力をまとって5連撃' });
M({ id: 'nor_12', name: 'からげんき', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 101, range: 6.1, ct: 12, dash: 14.4, kb: 8, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_13', name: 'ロケットずつき', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 108, range: 6.3, ct: 13, dash: 15, kb: 8, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_14', name: 'しんそく', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 8.4, ct: 14, dash: 18.6, windup: 0.18, kb: 8, desc: '無属性の力の速さで長距離を突き抜ける' });
M({ id: 'nor_15', name: 'すてみタックル', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_16', name: 'がむしゃら', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_17', name: 'スタンピード', type: 'normal', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 148, range: 6.5, ct: 22, dash: 15.4, kb: 9, desc: '無属性の力をまとって一気に踏み込み斬りつける' });
M({ id: 'nor_18', name: 'ギガインパクト', type: 'normal', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, desc: '跳び上がって無属性の力の衝撃波を叩きつける' });
M({ id: 'nor_19', name: 'じばく', type: 'normal', cat: 'phys', rank: 'S', kind: 'slam', power: 212, range: 6.7, ct: 28, jump: 14.1, kb: 11, desc: '跳び上がって無属性の力の衝撃波を叩きつける' });
M({ id: 'nor_20', name: 'だいばくはつ', type: 'normal', cat: 'phys', rank: 'SS', kind: 'slam', power: 390, range: 9, ct: 42, jump: 16, kb: 12, desc: '跳び上がって無属性の力の衝撃波を叩きつける' });
M({ id: 'nor_21', name: 'こだまショット', type: 'normal', cat: 'spec', rank: 'C', kind: 'barrage', power: 30, range: 18, ct: 3, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '無属性の力の弾を5連射' });
M({ id: 'nor_22', name: 'スピードスター', type: 'normal', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '無属性の力の弾を5連射' });
M({ id: 'nor_23', name: 'エコーボイス', type: 'normal', cat: 'spec', rank: 'C', kind: 'beam', power: 44, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '無属性の力の波動で一直線の敵をまとめて貫く' });
M({ id: 'nor_24', name: 'ラピッドショット', type: 'normal', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 5, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '無属性の力の弾を5連射' });
M({ id: 'nor_25', name: 'りんしょう', type: 'normal', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '無属性の力の弾を5連射' });
M({ id: 'nor_26', name: 'ソニックウェーブ', type: 'normal', cat: 'spec', rank: 'B', kind: 'beam', power: 60, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '無属性の力の波動で一直線の敵をまとめて貫く' });
M({ id: 'nor_27', name: 'トライアタック', type: 'normal', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 21.5, kb: 5, desc: '無属性の力の弾を高速で飛ばす' });
M({ id: 'nor_28', name: 'エアブラスト', type: 'normal', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '無属性の力の弾を飛ばし、着弾点で爆発' });
M({ id: 'nor_29', name: 'ニュートラルパルス', type: 'normal', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '無属性の力の波動で一直線の敵をまとめて貫く' });
M({ id: 'nor_30', name: 'ウェザーボール', type: 'normal', cat: 'spec', rank: 'B', kind: 'homing', power: 68, range: 23, ct: 9, n: 3, speed: 14, turn: 3.5, desc: '敵を追う無属性の力の魔力球を3発' });
M({ id: 'nor_31', name: 'キャノンボール', type: 'normal', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, desc: '無属性の力の弾を飛ばし、着弾点で爆発' });
M({ id: 'nor_32', name: 'パワーウェーブ', type: 'normal', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, desc: '無属性の力の波動で一直線の敵をまとめて貫く' });
M({ id: 'nor_33', name: 'スターダスト', type: 'normal', cat: 'spec', rank: 'A', kind: 'barrage', power: 90, range: 21, ct: 13, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '無属性の力の弾を5連射' });
M({ id: 'nor_34', name: 'プリズムビーム', type: 'normal', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '無属性の力の光線を一直線に発射' });
M({ id: 'nor_35', name: 'ハイパーボイス', type: 'normal', cat: 'spec', rank: 'A', kind: 'beam', power: 111, range: 28, ct: 16, width: 2.5, windup: 0.5, pierce: true, kb: 7, desc: '無属性の力の波動で一直線の敵をまとめて貫く' });
M({ id: 'nor_36', name: 'ばくおんぱ', type: 'normal', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '無属性の力の弾を飛ばし、着弾点で爆発' });
M({ id: 'nor_37', name: 'クリアレーザー', type: 'normal', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, desc: '無属性の力の光線を一直線に発射' });
M({ id: 'nor_38', name: 'フラッシュノヴァ', type: 'normal', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '無属性の力の弾を飛ばし、着弾点で爆発' });
M({ id: 'nor_39', name: 'はかいこうせん', type: 'normal', cat: 'spec', rank: 'S', kind: 'beam', power: 212, range: 28, ct: 28, width: 1.8, windup: 0.4, kb: 5, desc: '無属性の力の光線を一直線に発射' });
M({ id: 'nor_40', name: 'アルティメットレイ', type: 'normal', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, desc: '無属性の力の光線を一直線に発射' });
M({ id: 'nor_41', name: 'マジックミサイル', type: 'normal', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 31, range: 22, ct: 3, n: 3, speed: 13, turn: 3.5, desc: '敵を追う無属性の力の魔力球を3発' });
M({ id: 'nor_42', name: 'ヘイスト', type: 'normal', cat: 'support', rank: 'C', kind: 'buff', power: 37, range: 0, ct: 5, dur: 8.7, buffs: { spd: 1.16 }, desc: '無属性の力の加護で素早さが一時的に上がる' });
M({ id: 'nor_43', name: 'ブレイドオーラ', type: 'normal', cat: 'support', rank: 'B', kind: 'buff', power: 48, range: 0, ct: 7, dur: 8.8, buffs: { atk: 1.3, spa: 1.3 }, desc: '無属性の力の加護で攻撃・特攻が一時的に上がる' });
M({ id: 'nor_44', name: 'まもる', type: 'normal', cat: 'support', rank: 'B', kind: 'barrier', power: 100, range: 0, ct: 9, dur: 7.2, desc: '無属性の力の障壁がダメージを吸収' });
M({ id: 'nor_45', name: 'グラビティドーム', type: 'normal', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, desc: '無属性の力の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'nor_46', name: 'エコーロック', type: 'normal', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 14, dur: 4.5, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'nor_47', name: '衝撃波カウンター', type: 'normal', cat: 'support', rank: 'A', kind: 'barrier', power: 159, range: 0, ct: 17, dur: 8.4, desc: '無属性の力の障壁がダメージを吸収' });
M({ id: 'nor_48', name: 'ねむる', type: 'normal', cat: 'support', rank: 'S', kind: 'healZone', power: 219, range: 4.4, ct: 22, radius: 4.7, dur: 7.4, tick: 0.6, desc: '無属性の力の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'nor_49', name: 'マナチャージ', type: 'normal', cat: 'support', rank: 'S', kind: 'buff', power: 157, range: 0, ct: 28, dur: 13.2, buffs: { mag: 1.5, spd: 1.4 }, desc: '無属性の力の加護で魔法・素早さが一時的に上がる' });
M({ id: 'nor_50', name: 'コピーキャット', type: 'normal', cat: 'support', rank: 'SS', kind: 'buff', power: 216, range: 0, ct: 42, dur: 14, buffs: { all: 1.7 }, desc: '無属性の力の加護で全能力が一時的に上がる' });

// ======================== moves/02_fire.js ========================
/* =====================================================================
 * ほのお (fire) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'fir_01', name: 'ニトロチャージ', type: 'fire', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 38, range: 5.2, ct: 3, dash: 12.4, kb: 6, desc: '炎をまとって一気に踏み込み斬りつける' });
M({ id: 'fir_02', name: 'かえんぐるま', type: 'fire', cat: 'phys', rank: 'C', kind: 'combo', power: 40, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '炎をまとって4連撃' });
M({ id: 'fir_03', name: 'ほのおのキバ', type: 'fire', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, desc: '炎をまとって2連撃' });
M({ id: 'fir_04', name: 'ほのおのパンチ', type: 'fire', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.3, ct: 5, hits: 3, gap: 0.19, kb: 6, desc: '炎をまとって3連撃' });
M({ id: 'fir_05', name: 'ほのおのムチ', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, desc: '炎をまとって4連撃' });
M({ id: 'fir_06', name: 'ほのおのツノ', type: 'fire', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, desc: '炎をまとって一気に踏み込み斬りつける' });
M({ id: 'fir_07', name: 'やきつくすツメ', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '炎をまとって3連撃' });
M({ id: 'fir_08', name: 'たいまつぎり', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '炎をまとって4連撃' });
M({ id: 'fir_09', name: 'フレイムラッシュ', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '炎をまとって3連撃' });
M({ id: 'fir_10', name: 'バーンストライク', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 76, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, desc: '炎をまとって4連撃' });
M({ id: 'fir_11', name: 'ファイアスラスト', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '炎をまとって3連撃' });
M({ id: 'fir_12', name: 'ヒートスタンプ', type: 'fire', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, desc: '跳び上がって炎の衝撃波を叩きつける' });
M({ id: 'fir_13', name: 'ブレイズキック', type: 'fire', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, desc: '炎をまとって4連撃' });
M({ id: 'fir_14', name: 'イグニッション', type: 'fire', cat: 'phys', rank: 'A', kind: 'combo', power: 107, range: 3.6, ct: 14, hits: 4, gap: 0.18, kb: 8, desc: '炎をまとって4連撃' });
M({ id: 'fir_15', name: 'マグマナックル', type: 'fire', cat: 'phys', rank: 'A', kind: 'combo', power: 124, range: 3.5, ct: 16, hits: 3, gap: 0.19, kb: 8, desc: '炎をまとって3連撃' });
M({ id: 'fir_16', name: 'ようがんダイブ', type: 'fire', cat: 'phys', rank: 'A', kind: 'slam', power: 131, range: 6.2, ct: 17, jump: 13.4, kb: 10, desc: '跳び上がって炎の衝撃波を叩きつける' });
M({ id: 'fir_17', name: 'フレアドライブ', type: 'fire', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 148, range: 6.5, ct: 22, dash: 15.4, kb: 9, desc: '炎をまとって一気に踏み込み斬りつける' });
M({ id: 'fir_18', name: 'メテオタックル', type: 'fire', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, desc: '跳び上がって炎の衝撃波を叩きつける' });
M({ id: 'fir_19', name: 'せいなるほのお', type: 'fire', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '炎をまとって一気に踏み込み斬りつける' });
M({ id: 'fir_20', name: 'Ｖジェネレート', type: 'fire', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 390, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, desc: '炎の速さで長距離を突き抜ける' });
M({ id: 'fir_21', name: 'ひのこ', type: 'fire', cat: 'spec', rank: 'C', kind: 'barrage', power: 30, range: 18, ct: 3, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '炎の弾を5連射' });
M({ id: 'fir_22', name: 'はじけるほのお', type: 'fire', cat: 'spec', rank: 'C', kind: 'homing', power: 39, range: 22, ct: 4, n: 2, speed: 13, turn: 3.5, desc: '敵を追う炎の魔力球を2発' });
M({ id: 'fir_23', name: 'マジカルフレイム', type: 'fire', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, desc: '炎の光線を一直線に発射' });
M({ id: 'fir_24', name: 'ファイアボール', type: 'fire', cat: 'spec', rank: 'C', kind: 'homing', power: 49, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, desc: '敵を追う炎の魔力球を2発' });
M({ id: 'fir_25', name: 'ほむらのや', type: 'fire', cat: 'spec', rank: 'B', kind: 'homing', power: 63, range: 23, ct: 7, n: 1, speed: 14, turn: 3.5, desc: '敵を追う炎の魔力球を1発' });
M({ id: 'fir_26', name: 'かえんほうしゃ', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_27', name: 'ふんえん', type: 'fire', cat: 'spec', rank: 'B', kind: 'barrage', power: 57, range: 19, ct: 8, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '炎の弾を5連射' });
M({ id: 'fir_28', name: 'ヒートスフィア', type: 'fire', cat: 'spec', rank: 'B', kind: 'homing', power: 61, range: 23, ct: 8, n: 3, speed: 14, turn: 3.5, desc: '敵を追う炎の魔力球を3発' });
M({ id: 'fir_29', name: 'バーストフレイム', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 79, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_30', name: 'ねっぷう', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 83, range: 22, ct: 9, speed: 21.5, kb: 5, desc: '炎の弾を高速で飛ばす' });
M({ id: 'fir_31', name: 'ソルキャノン', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_32', name: 'だいもんじ', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_33', name: 'ようがんほう', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_34', name: 'クリムゾンブラスト', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 116, range: 24, ct: 14, speed: 17, radius: 1.2, aoe: 2.9, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_35', name: 'れんごく', type: 'fire', cat: 'spec', rank: 'A', kind: 'barrage', power: 99, range: 21, ct: 16, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '炎の弾を5連射' });
M({ id: 'fir_36', name: 'オーバーヒート', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 23, kb: 5, desc: '炎の弾を高速で飛ばす' });
M({ id: 'fir_37', name: 'インフェルノレイ', type: 'fire', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, desc: '炎の光線を一直線に発射' });
M({ id: 'fir_38', name: 'ふんか', type: 'fire', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_39', name: 'プロミネンス', type: 'fire', cat: 'spec', rank: 'S', kind: 'barrage', power: 169, range: 22, ct: 28, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '炎の弾を5連射' });
M({ id: 'fir_40', name: 'エターナルフレア', type: 'fire', cat: 'spec', rank: 'SS', kind: 'bolt', power: 390, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, desc: '炎の弾を飛ばし、着弾点で爆発' });
M({ id: 'fir_41', name: 'ウィルオウィスプ', type: 'fire', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う炎の魔力球を2発' });
M({ id: 'fir_42', name: 'ファイアウォール', type: 'fire', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, desc: '炎の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'fir_43', name: 'ブレイズリング', type: 'fire', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '炎の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'fir_44', name: 'サンライトフィールド', type: 'fire', cat: 'support', rank: 'B', kind: 'healZone', power: 100, range: 3.8, ct: 9, radius: 3.9, dur: 5.8, tick: 0.6, desc: '炎の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'fir_45', name: 'ファイアサーペント', type: 'fire', cat: 'atkMagic', rank: 'A', kind: 'homing', power: 90, range: 25, ct: 12, n: 4, speed: 15, turn: 3.5, desc: '敵を追う炎の魔力球を4発' });
M({ id: 'fir_46', name: 'オーバーヒート解除', type: 'fire', cat: 'support', rank: 'A', kind: 'buff', power: 87, range: 0, ct: 14, dur: 11, buffs: { spa: 1.4, spd: 1.32 }, desc: '炎の加護で特攻・素早さが一時的に上がる' });
M({ id: 'fir_47', name: 'イグニッションボム', type: 'fire', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, desc: '狙った地点に炎を降らせる' });
M({ id: 'fir_48', name: 'マグマサモン', type: 'fire', cat: 'support', rank: 'S', kind: 'summon', power: 219, range: 20, ct: 22, n: 4, dur: 18, desc: '使い魔を4体召喚して敵を追わせる' });
M({ id: 'fir_49', name: 'ヘルファイアゾーン', type: 'fire', cat: 'support', rank: 'S', kind: 'zone', power: 148, range: 18, ct: 28, radius: 5.1, dur: 7.1, tick: 0.5, pull: 3.9, desc: '炎の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'fir_50', name: 'メテオトラップ', type: 'fire', cat: 'support', rank: 'SS', kind: 'skyfall', power: 390, range: 34, ct: 42, radius: 6, rain: 9, delay: 1.4, height: 22, stagger: 0.18, kb: 8, desc: '炎の雨を降り注がせる' });

// ======================== moves/03_water.js ========================
/* =====================================================================
 * みず (water) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'wat_01', name: 'アクアジェット', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 38, range: 7.3, ct: 3, dash: 16.3, windup: 0.18, kb: 6, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_02', name: 'クイックターン', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 43, range: 5.5, ct: 4, dash: 13.2, kb: 6, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_03', name: 'ジェットパンチ', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 49, range: 7.8, ct: 4, dash: 17.2, windup: 0.18, kb: 6, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_04', name: 'スプラッシュラッシュ', type: 'water', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.3, ct: 5, hits: 3, gap: 0.19, kb: 6, desc: '水をまとって3連撃' });
M({ id: 'wat_05', name: 'シェルブレード', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '水をまとって3連撃' });
M({ id: 'wat_06', name: 'アクアテール', type: 'water', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_07', name: 'たきのぼり', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '水をまとって3連撃' });
M({ id: 'wat_08', name: 'ストリームキック', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 75, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '水をまとって3連撃' });
M({ id: 'wat_09', name: 'サーフダイブ', type: 'water', cat: 'phys', rank: 'B', kind: 'slam', power: 79, range: 5.5, ct: 8, jump: 12.7, kb: 9, desc: '跳び上がって水の衝撃波を叩きつける' });
M({ id: 'wat_10', name: 'レインスラッシュ', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, desc: '水をまとって5連撃' });
M({ id: 'wat_11', name: 'コーラルスピア', type: 'water', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 87, range: 8.3, ct: 9, dash: 18.5, windup: 0.18, kb: 7, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_12', name: 'アクアブレイク', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 93, range: 3.6, ct: 12, hits: 4, gap: 0.18, kb: 8, desc: '水をまとって4連撃' });
M({ id: 'wat_13', name: 'クラブハンマー', type: 'water', cat: 'phys', rank: 'A', kind: 'slam', power: 108, range: 5.8, ct: 13, jump: 13.4, kb: 10, desc: '跳び上がって水の衝撃波を叩きつける' });
M({ id: 'wat_14', name: 'タイダルスラッシュ', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 99, range: 3.7, ct: 14, hits: 5, gap: 0.17, kb: 8, desc: '水をまとって5連撃' });
M({ id: 'wat_15', name: 'シャークバイト', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 124, range: 3.5, ct: 16, hits: 3, gap: 0.19, kb: 8, desc: '水をまとって3連撃' });
M({ id: 'wat_16', name: 'アンカーストライク', type: 'water', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_17', name: 'ウェーブタックル', type: 'water', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 148, range: 6.5, ct: 22, dash: 15.4, kb: 9, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_18', name: 'ハイドロクラッシュ', type: 'water', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, desc: '跳び上がって水の衝撃波を叩きつける' });
M({ id: 'wat_19', name: 'アビスチャージ', type: 'water', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_20', name: 'リヴァイアサンファング', type: 'water', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 390, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_21', name: 'みずでっぽう', type: 'water', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_22', name: 'あわシャワー', type: 'water', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '水の弾を5連射' });
M({ id: 'wat_23', name: 'みずのはどう', type: 'water', cat: 'spec', rank: 'C', kind: 'beam', power: 44, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_24', name: 'バブルこうせん', type: 'water', cat: 'spec', rank: 'C', kind: 'beam', power: 54, range: 22, ct: 5, width: 1.5, windup: 0.2, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_25', name: 'レインキャノン', type: 'water', cat: 'spec', rank: 'B', kind: 'bolt', power: 63, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.4, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_26', name: 'ねっとう', type: 'water', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '水の弾を5連射' });
M({ id: 'wat_27', name: 'ミストレーザー', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_28', name: 'アクアビーム', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_29', name: 'なみのり', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_30', name: 'スチームブラスト', type: 'water', cat: 'spec', rank: 'B', kind: 'bolt', power: 83, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_31', name: 'マーメイドソング', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_32', name: 'だくりゅう', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_33', name: 'トレントウェーブ', type: 'water', cat: 'spec', rank: 'A', kind: 'beam', power: 97, range: 28, ct: 13, width: 2.4, windup: 0.5, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_34', name: 'ディープパルス', type: 'water', cat: 'spec', rank: 'A', kind: 'beam', power: 104, range: 28, ct: 14, width: 2.4, windup: 0.5, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_35', name: 'ハイドロポンプ', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_36', name: 'メイルシュトローム', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_37', name: 'しおふき', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_38', name: 'ハイドロカノン', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_39', name: 'ブルーノヴァ', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_40', name: 'ポセイドンレイ', type: 'water', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, desc: '水の光線を一直線に発射' });
M({ id: 'wat_41', name: 'サーフブースト', type: 'water', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { spd: 1.16 }, desc: '水の加護で素早さが一時的に上がる' });
M({ id: 'wat_42', name: 'クレンジング', type: 'water', cat: 'support', rank: 'C', kind: 'healZone', power: 62, range: 3.5, ct: 5, radius: 3.5, dur: 5, tick: 0.6, desc: '水の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'wat_43', name: 'レインフィールド', type: 'water', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '水の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'wat_44', name: 'うずしおトラップ', type: 'water', cat: 'support', rank: 'B', kind: 'zone', power: 61, range: 18, ct: 9, radius: 4.1, dur: 5.7, tick: 0.5, pull: 3.3, desc: '水の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'wat_45', name: 'ゲイザー', type: 'water', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, desc: '狙った地点に水を降らせる' });
M({ id: 'wat_46', name: 'いやしの泉', type: 'water', cat: 'support', rank: 'A', kind: 'healZone', power: 145, range: 4.1, ct: 14, radius: 4.3, dur: 6.6, tick: 0.6, desc: '水の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'wat_47', name: 'ウォーターミラー', type: 'water', cat: 'support', rank: 'A', kind: 'barrier', power: 159, range: 0, ct: 17, dur: 8.4, desc: '水の障壁がダメージを吸収' });
M({ id: 'wat_48', name: 'アシッドレイン陣', type: 'water', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '水の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'wat_49', name: 'タイダルウェーブ', type: 'water', cat: 'support', rank: 'S', kind: 'skyfall', power: 169, range: 28, ct: 28, radius: 5.1, delay: 0.9, rain: 5, kb: 8, desc: '水の雨を降り注がせる' });
M({ id: 'wat_50', name: 'バブルプリズン', type: 'water', cat: 'support', rank: 'SS', kind: 'freeze', power: 70, range: 14, ct: 42, dur: 6, maxTargets: 5, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });

// ======================== moves/04_grass.js ========================
/* =====================================================================
 * くさ (grass) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'gra_01', name: 'つるのムチ', type: 'grass', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '草木をまとって3連撃' });
M({ id: 'gra_02', name: 'グラススライダー', type: 'grass', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 43, range: 5.5, ct: 4, dash: 13.2, kb: 6, desc: '草木をまとって一気に踏み込み斬りつける' });
M({ id: 'gra_03', name: 'タネマシンガン', type: 'grass', cat: 'phys', rank: 'C', kind: 'combo', power: 45, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '草木をまとって4連撃' });
M({ id: 'gra_04', name: 'ニードルアーム', type: 'grass', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '草木をまとって一気に踏み込み斬りつける' });
M({ id: 'gra_05', name: 'タネばくだん', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, desc: '草木をまとって4連撃' });
M({ id: 'gra_06', name: 'トロピカルキック', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '草木をまとって3連撃' });
M({ id: 'gra_07', name: 'ウッドホーン', type: 'grass', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, desc: '草木をまとって一気に踏み込み斬りつける' });
M({ id: 'gra_08', name: 'ドラムアタック', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 75, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '草木をまとって3連撃' });
M({ id: 'gra_09', name: 'ソーンラッシュ', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '草木をまとって3連撃' });
M({ id: 'gra_10', name: 'バンブースピア', type: 'grass', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 8.2, ct: 9, dash: 18.3, windup: 0.18, kb: 7, desc: '草木の速さで長距離を突き抜ける' });
M({ id: 'gra_11', name: 'はなふぶき', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 80, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, desc: '草木をまとって4連撃' });
M({ id: 'gra_12', name: 'トリックフラワー', type: 'grass', cat: 'phys', rank: 'A', kind: 'combo', power: 101, range: 3.5, ct: 12, hits: 3, gap: 0.19, kb: 8, desc: '草木をまとって3連撃' });
M({ id: 'gra_13', name: 'リーフブレード', type: 'grass', cat: 'phys', rank: 'A', kind: 'combo', power: 92, range: 3.7, ct: 13, hits: 5, gap: 0.17, kb: 8, desc: '草木をまとって5連撃' });
M({ id: 'gra_14', name: 'フォレストスマッシュ', type: 'grass', cat: 'phys', rank: 'A', kind: 'slam', power: 116, range: 5.9, ct: 14, jump: 13.4, kb: 10, desc: '跳び上がって草木の衝撃波を叩きつける' });
M({ id: 'gra_15', name: 'ヴァインクラッシュ', type: 'grass', cat: 'phys', rank: 'A', kind: 'slam', power: 124, range: 6, ct: 16, jump: 13.4, kb: 10, desc: '跳び上がって草木の衝撃波を叩きつける' });
M({ id: 'gra_16', name: 'リーフストーム斬', type: 'grass', cat: 'phys', rank: 'A', kind: 'combo', power: 112, range: 3.7, ct: 17, hits: 5, gap: 0.17, kb: 8, desc: '草木をまとって5連撃' });
M({ id: 'gra_17', name: 'パワーウィップ', type: 'grass', cat: 'phys', rank: 'S', kind: 'combo', power: 130, range: 3.9, ct: 22, hits: 6, gap: 0.16, kb: 9, desc: '草木をまとって6連撃' });
M({ id: 'gra_18', name: 'ウッドハンマー', type: 'grass', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, desc: '跳び上がって草木の衝撃波を叩きつける' });
M({ id: 'gra_19', name: 'ソーラーブレード', type: 'grass', cat: 'phys', rank: 'S', kind: 'combo', power: 180, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, desc: '草木をまとって5連撃' });
M({ id: 'gra_20', name: 'ワールドツリーストライク', type: 'grass', cat: 'phys', rank: 'SS', kind: 'slam', power: 390, range: 9, ct: 42, jump: 16, kb: 12, desc: '跳び上がって草木の衝撃波を叩きつける' });
M({ id: 'gra_21', name: 'はっぱカッター', type: 'grass', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, desc: '草木の弾を飛ばし、着弾点で爆発' });
M({ id: 'gra_22', name: 'マジカルリーフ', type: 'grass', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 20, kb: 5, desc: '草木の弾を高速で飛ばす' });
M({ id: 'gra_23', name: 'メガドレイン', type: 'grass', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_24', name: 'ポレンシャワー', type: 'grass', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 5, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '草木の弾を5連射' });
M({ id: 'gra_25', name: 'りんごさん', type: 'grass', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '草木の弾を5連射' });
M({ id: 'gra_26', name: 'ギガドレイン', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 67, range: 24, ct: 7, width: 1.4, windup: 0.3, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_27', name: 'ヴァインパルス', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 64, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '草木の波動で一直線の敵をまとめて貫く' });
M({ id: 'gra_28', name: 'フラワービーム', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_29', name: 'エナジーボール', type: 'grass', cat: 'spec', rank: 'B', kind: 'homing', power: 65, range: 23, ct: 8, n: 3, speed: 14, turn: 3.5, desc: '敵を追う草木の魔力球を3発' });
M({ id: 'gra_30', name: 'グリーンレーザー', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_31', name: 'スポアバースト', type: 'grass', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, desc: '草木の弾を飛ばし、着弾点で爆発' });
M({ id: 'gra_32', name: 'スイカばくだん', type: 'grass', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '草木の弾を飛ばし、着弾点で爆発' });
M({ id: 'gra_33', name: 'いにしえのもり', type: 'grass', cat: 'spec', rank: 'A', kind: 'barrage', power: 90, range: 21, ct: 13, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '草木の弾を5連射' });
M({ id: 'gra_34', name: 'ナチュラルウェイブ', type: 'grass', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_35', name: 'ブロッサムストーム', type: 'grass', cat: 'spec', rank: 'A', kind: 'barrage', power: 99, range: 21, ct: 16, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '草木の弾を6連射' });
M({ id: 'gra_36', name: 'リーフストーム', type: 'grass', cat: 'spec', rank: 'A', kind: 'barrage', power: 105, range: 21, ct: 17, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '草木の弾を6連射' });
M({ id: 'gra_37', name: 'ソーラービーム', type: 'grass', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_38', name: 'ハードプラント', type: 'grass', cat: 'spec', rank: 'S', kind: 'beam', power: 180, range: 28, ct: 25, width: 1.7, windup: 0.4, kb: 5, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_39', name: 'エメラルドノヴァ', type: 'grass', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '草木の弾を飛ばし、着弾点で爆発' });
M({ id: 'gra_40', name: 'ユグドラシルレイ', type: 'grass', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, desc: '草木の光線を一直線に発射' });
M({ id: 'gra_41', name: 'カモフラージュ', type: 'grass', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { def: 1.2 }, desc: '草木の加護で防御が一時的に上がる' });
M({ id: 'gra_42', name: 'パラサイトシード', type: 'grass', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, desc: '草木の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gra_43', name: 'スリープミスト', type: 'grass', cat: 'support', rank: 'B', kind: 'freeze', power: 40, range: 14, ct: 7, dur: 3.8, maxTargets: 2, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'gra_44', name: 'ルートスラスト', type: 'grass', cat: 'atkMagic', rank: 'B', kind: 'skyfall', power: 87, range: 25, ct: 9, radius: 4.4, delay: 0.9, kb: 8, desc: '狙った地点に草木を降らせる' });
M({ id: 'gra_45', name: 'ソーンエリア', type: 'grass', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, desc: '草木の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gra_46', name: 'スポアボム', type: 'grass', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 116, range: 27, ct: 14, radius: 4.6, delay: 0.9, kb: 8, desc: '狙った地点に草木を降らせる' });
M({ id: 'gra_47', name: 'フォトシンセシス', type: 'grass', cat: 'support', rank: 'A', kind: 'healZone', power: 159, range: 4.1, ct: 17, radius: 4.3, dur: 6.6, tick: 0.6, desc: '草木の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'gra_48', name: 'ドレインフィールド', type: 'grass', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '草木の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gra_49', name: 'つるの檻', type: 'grass', cat: 'support', rank: 'S', kind: 'freeze', power: 60, range: 14, ct: 28, dur: 5.2, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'gra_50', name: 'トレントサモン', type: 'grass', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, desc: '使い魔を5体召喚して敵を追わせる' });

// ======================== moves/05_electric.js ========================
/* =====================================================================
 * でんき (electric) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'ele_01', name: 'スパーク', type: 'electric', cat: 'phys', rank: 'C', kind: 'combo', power: 35, range: 3.4, ct: 3, hits: 4, gap: 0.18, kb: 6, desc: '雷をまとって4連撃' });
M({ id: 'ele_02', name: 'かみなりのキバ', type: 'electric', cat: 'phys', rank: 'C', kind: 'combo', power: 43, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, desc: '雷をまとって3連撃' });
M({ id: 'ele_03', name: 'かみなりパンチ', type: 'electric', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, desc: '雷をまとって3連撃' });
M({ id: 'ele_04', name: 'びりびりちくちく', type: 'electric', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '雷をまとって一気に踏み込み斬りつける' });
M({ id: 'ele_05', name: 'エレキスラッシュ', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '雷をまとって3連撃' });
M({ id: 'ele_06', name: 'ショックナックル', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '雷をまとって3連撃' });
M({ id: 'ele_07', name: 'チャージキック', type: 'electric', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, desc: '雷をまとって一気に踏み込み斬りつける' });
M({ id: 'ele_08', name: 'ジグザグストライク', type: 'electric', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 75, range: 8, ct: 8, dash: 17.8, windup: 0.18, kb: 7, desc: '雷の速さで長距離を突き抜ける' });
M({ id: 'ele_09', name: 'サンダークロー', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '雷をまとって3連撃' });
M({ id: 'ele_10', name: 'ボルトラッシュ', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 83, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '雷をまとって3連撃' });
M({ id: 'ele_11', name: 'アークブレイド', type: 'electric', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 87, range: 6.5, ct: 9, dash: 15.6, kb: 7, desc: '雷をまとって一気に踏み込み斬りつける' });
M({ id: 'ele_12', name: 'ワイルドボルト', type: 'electric', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 101, range: 6.1, ct: 12, dash: 14.4, kb: 8, desc: '雷をまとって一気に踏み込み斬りつける' });
M({ id: 'ele_13', name: 'プラズマフィスト', type: 'electric', cat: 'phys', rank: 'A', kind: 'combo', power: 108, range: 3.5, ct: 13, hits: 3, gap: 0.19, kb: 8, desc: '雷をまとって3連撃' });
M({ id: 'ele_14', name: 'ライトニングスピア', type: 'electric', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 8.4, ct: 14, dash: 18.6, windup: 0.18, kb: 8, desc: '雷の速さで長距離を突き抜ける' });
M({ id: 'ele_15', name: 'サンダーダイブ', type: 'electric', cat: 'phys', rank: 'A', kind: 'slam', power: 124, range: 6, ct: 16, jump: 13.4, kb: 10, desc: '跳び上がって雷の衝撃波を叩きつける' });
M({ id: 'ele_16', name: 'オーバーロード突進', type: 'electric', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '雷をまとって一気に踏み込み斬りつける' });
M({ id: 'ele_17', name: 'らいげき', type: 'electric', cat: 'phys', rank: 'S', kind: 'combo', power: 137, range: 3.7, ct: 22, hits: 4, gap: 0.18, kb: 9, desc: '雷をまとって4連撃' });
M({ id: 'ele_18', name: 'ボルテッカー', type: 'electric', cat: 'phys', rank: 'S', kind: 'combo', power: 166, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, desc: '雷をまとって4連撃' });
M({ id: 'ele_19', name: 'レールガンタックル', type: 'electric', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '雷をまとって一気に踏み込み斬りつける' });
M({ id: 'ele_20', name: 'ライジン斬り', type: 'electric', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 390, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, desc: '雷の速さで長距離を突き抜ける' });
M({ id: 'ele_21', name: 'でんきショック', type: 'electric', cat: 'spec', rank: 'C', kind: 'homing', power: 31, range: 22, ct: 3, n: 3, speed: 13, turn: 3.5, desc: '敵を追う雷の魔力球を3発' });
M({ id: 'ele_22', name: 'エレキネット', type: 'electric', cat: 'spec', rank: 'C', kind: 'homing', power: 35, range: 22, ct: 4, n: 3, speed: 13, turn: 3.5, desc: '敵を追う雷の魔力球を3発' });
M({ id: 'ele_23', name: 'パラボラチャージ', type: 'electric', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 4, shots: 4, gap: 0.12, speed: 22, spread: 0.06, desc: '雷の弾を4連射' });
M({ id: 'ele_24', name: 'エレキボール', type: 'electric', cat: 'spec', rank: 'C', kind: 'homing', power: 45, range: 22, ct: 5, n: 3, speed: 13, turn: 3.5, desc: '敵を追う雷の魔力球を3発' });
M({ id: 'ele_25', name: 'ボルトチェンジ', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 63, range: 24, ct: 7, width: 1.4, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_26', name: 'テスラコイル弾', type: 'electric', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '雷の弾を5連射' });
M({ id: 'ele_27', name: 'ほうでん', type: 'electric', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '雷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ele_28', name: 'インパルスウェーブ', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 68, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '雷の波動で一直線の敵をまとめて貫く' });
M({ id: 'ele_29', name: '10まんボルト', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 79, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_30', name: 'ライトニングボルト', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_31', name: 'アークレーザー', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_32', name: 'プラズマビーム', type: 'electric', cat: 'spec', rank: 'A', kind: 'beam', power: 101, range: 26, ct: 12, width: 1.5, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_33', name: 'ボルトノヴァ', type: 'electric', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '雷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ele_34', name: 'サンダーストーム', type: 'electric', cat: 'spec', rank: 'A', kind: 'barrage', power: 93, range: 21, ct: 14, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '雷の弾を5連射' });
M({ id: 'ele_35', name: 'かみなり', type: 'electric', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_36', name: 'らいめい', type: 'electric', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 23, kb: 5, desc: '雷の弾を高速で飛ばす' });
M({ id: 'ele_37', name: 'でんじほう', type: 'electric', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '雷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ele_38', name: 'レールガン', type: 'electric', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 24.5, kb: 5, desc: '雷の弾を高速で飛ばす' });
M({ id: 'ele_39', name: 'ゼウスキャノン', type: 'electric', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '雷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ele_40', name: 'ギガボルトレイ', type: 'electric', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_41', name: 'ボルトチャージ', type: 'electric', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { atk: 1.2, spa: 1.2 }, desc: '雷の加護で攻撃・特攻が一時的に上がる' });
M({ id: 'ele_42', name: 'マグネットジャマー', type: 'electric', cat: 'support', rank: 'C', kind: 'freeze', power: 30, range: 14, ct: 5, dur: 3, maxTargets: 2, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'ele_43', name: 'エレキフィールド', type: 'electric', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '雷の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'ele_44', name: 'スパークトラップ', type: 'electric', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 61, range: 18, ct: 9, radius: 4.1, dur: 5.7, tick: 0.5, desc: '雷の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'ele_45', name: 'サンダーステップ', type: 'electric', cat: 'support', rank: 'A', kind: 'warp', power: 60, range: 18, ct: 12, strike: 60, strikeRange: 3.5, desc: '長距離ワープし、到着と同時に斬撃' });
M({ id: 'ele_46', name: 'サンダーチェイン', type: 'electric', cat: 'atkMagic', rank: 'A', kind: 'homing', power: 90, range: 25, ct: 14, n: 4, speed: 15, turn: 3.5, desc: '敵を追う雷の魔力球を4発' });
M({ id: 'ele_47', name: 'レールパルス', type: 'electric', cat: 'atkMagic', rank: 'A', kind: 'beam', power: 131, range: 26, ct: 17, width: 1.7, windup: 0.3, kb: 5, desc: '雷の光線を一直線に発射' });
M({ id: 'ele_48', name: 'スタティックバースト', type: 'electric', cat: 'atkMagic', rank: 'S', kind: 'skyfall', power: 148, range: 28, ct: 22, radius: 4.9, delay: 0.9, kb: 8, desc: '狙った地点に雷を降らせる' });
M({ id: 'ele_49', name: 'テスラタワー', type: 'electric', cat: 'support', rank: 'S', kind: 'summon', power: 261, range: 20, ct: 28, n: 4, dur: 18, desc: '使い魔を4体召喚して敵を追わせる' });
M({ id: 'ele_50', name: 'オーバークロック', type: 'electric', cat: 'support', rank: 'SS', kind: 'buff', power: 216, range: 0, ct: 42, dur: 14, buffs: { all: 1.7 }, desc: '雷の加護で全能力が一時的に上がる' });

// ======================== moves/06_ice.js ========================
/* =====================================================================
 * こおり (ice) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'ice_01', name: 'こおりのつぶて', type: 'ice', cat: 'phys', rank: 'C', kind: 'combo', power: 35, range: 3.4, ct: 3, hits: 4, gap: 0.18, kb: 6, desc: '氷をまとって4連撃' });
M({ id: 'ice_02', name: 'こおりのキバ', type: 'ice', cat: 'phys', rank: 'C', kind: 'combo', power: 43, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, desc: '氷をまとって2連撃' });
M({ id: 'ice_03', name: 'つららばり', type: 'ice', cat: 'phys', rank: 'C', kind: 'combo', power: 45, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '氷をまとって4連撃' });
M({ id: 'ice_04', name: 'フロストアロー', type: 'ice', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '氷をまとって一気に踏み込み斬りつける' });
M({ id: 'ice_05', name: 'しもやけのて', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '氷をまとって3連撃' });
M({ id: 'ice_06', name: 'れいとうパンチ', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '氷をまとって3連撃' });
M({ id: 'ice_07', name: 'ゆきなだれ', type: 'ice', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, desc: '氷をまとって一気に踏み込み斬りつける' });
M({ id: 'ice_08', name: 'アイススピナー', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 75, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '氷をまとって3連撃' });
M({ id: 'ice_09', name: 'しもばしら', type: 'ice', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.2, ct: 8, dash: 14.8, kb: 7, desc: '氷をまとって一気に踏み込み斬りつける' });
M({ id: 'ice_10', name: 'ひょうがのツメ', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, desc: '氷をまとって5連撃' });
M({ id: 'ice_11', name: '氷剣スラッシュ', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '氷をまとって3連撃' });
M({ id: 'ice_12', name: 'つららおとし', type: 'ice', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, desc: '跳び上がって氷の衝撃波を叩きつける' });
M({ id: 'ice_13', name: 'トリプルアクセル', type: 'ice', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 108, range: 6.3, ct: 13, dash: 15, kb: 8, desc: '氷をまとって一気に踏み込み斬りつける' });
M({ id: 'ice_14', name: 'アイスランス', type: 'ice', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 8.4, ct: 14, dash: 18.6, windup: 0.18, kb: 8, desc: '氷の速さで長距離を突き抜ける' });
M({ id: 'ice_15', name: 'クリスタルブレイド', type: 'ice', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, desc: '氷をまとって一気に踏み込み斬りつける' });
M({ id: 'ice_16', name: 'アイスハンマー', type: 'ice', cat: 'phys', rank: 'A', kind: 'slam', power: 131, range: 6.2, ct: 17, jump: 13.4, kb: 10, desc: '跳び上がって氷の衝撃波を叩きつける' });
M({ id: 'ice_17', name: 'ひょうざんおとし', type: 'ice', cat: 'phys', rank: 'S', kind: 'slam', power: 148, range: 6.1, ct: 22, jump: 14.1, kb: 11, desc: '跳び上がって氷の衝撃波を叩きつける' });
M({ id: 'ice_18', name: 'グレイシャースマッシュ', type: 'ice', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, desc: '跳び上がって氷の衝撃波を叩きつける' });
M({ id: 'ice_19', name: 'こおりのとっしん', type: 'ice', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '氷をまとって一気に踏み込み斬りつける' });
M({ id: 'ice_20', name: 'ゼロスラスト', type: 'ice', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 390, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, desc: '氷の速さで長距離を突き抜ける' });
M({ id: 'ice_21', name: 'こなゆき', type: 'ice', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, desc: '氷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ice_22', name: 'こごえるかぜ', type: 'ice', cat: 'spec', rank: 'C', kind: 'beam', power: 39, range: 24, ct: 4, width: 2.1, windup: 0.4, pierce: true, kb: 7, desc: '氷の波動で一直線の敵をまとめて貫く' });
M({ id: 'ice_23', name: 'こおりのいぶき', type: 'ice', cat: 'spec', rank: 'C', kind: 'beam', power: 44, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '氷の波動で一直線の敵をまとめて貫く' });
M({ id: 'ice_24', name: 'オーロラビーム', type: 'ice', cat: 'spec', rank: 'C', kind: 'beam', power: 54, range: 22, ct: 5, width: 1.5, windup: 0.2, kb: 5, desc: '氷の光線を一直線に発射' });
M({ id: 'ice_25', name: 'チルパルス', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '氷の波動で一直線の敵をまとめて貫く' });
M({ id: 'ice_26', name: 'フリーズドライ', type: 'ice', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 21.5, kb: 5, desc: '氷の弾を高速で飛ばす' });
M({ id: 'ice_27', name: 'アイシクルレイ', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, desc: '氷の光線を一直線に発射' });
M({ id: 'ice_28', name: 'クリスタルシャワー', type: 'ice', cat: 'spec', rank: 'B', kind: 'barrage', power: 60, range: 19, ct: 8, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '氷の弾を6連射' });
M({ id: 'ice_29', name: 'コールドウェーブ', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '氷の波動で一直線の敵をまとめて貫く' });
M({ id: 'ice_30', name: 'ダイヤモンドダスト', type: 'ice', cat: 'spec', rank: 'B', kind: 'barrage', power: 75, range: 19, ct: 9, shots: 4, gap: 0.12, speed: 22, spread: 0.06, desc: '氷の弾を4連射' });
M({ id: 'ice_31', name: 'れいとうビーム', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, desc: '氷の光線を一直線に発射' });
M({ id: 'ice_32', name: 'アイスボール', type: 'ice', cat: 'spec', rank: 'A', kind: 'homing', power: 90, range: 25, ct: 12, n: 3, speed: 15, turn: 3.5, desc: '敵を追う氷の魔力球を3発' });
M({ id: 'ice_33', name: 'めいかいのふぶき', type: 'ice', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, desc: '氷の光線を一直線に発射' });
M({ id: 'ice_34', name: 'フロストノヴァ', type: 'ice', cat: 'spec', rank: 'A', kind: 'bolt', power: 116, range: 24, ct: 14, speed: 17, radius: 1.2, aoe: 2.9, size: 0.9, kb: 8, desc: '氷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ice_35', name: 'グレイシャービーム', type: 'ice', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, desc: '氷の光線を一直線に発射' });
M({ id: 'ice_36', name: 'ふぶき', type: 'ice', cat: 'spec', rank: 'A', kind: 'beam', power: 131, range: 26, ct: 17, width: 1.7, windup: 0.3, kb: 5, desc: '氷の光線を一直線に発射' });
M({ id: 'ice_37', name: 'スノーストーム', type: 'ice', cat: 'spec', rank: 'S', kind: 'barrage', power: 130, range: 22, ct: 22, shots: 7, gap: 0.12, speed: 22, spread: 0.06, desc: '氷の弾を7連射' });
M({ id: 'ice_38', name: 'ブリザードキャノン', type: 'ice', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '氷の弾を飛ばし、着弾点で爆発' });
M({ id: 'ice_39', name: 'アブソリュートゼロ', type: 'ice', cat: 'spec', rank: 'S', kind: 'barrage', power: 169, range: 22, ct: 28, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '氷の弾を5連射' });
M({ id: 'ice_40', name: 'ぜったいれいど', type: 'ice', cat: 'spec', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺）' });
M({ id: 'ice_41', name: 'アイスブリッジ', type: 'ice', cat: 'support', rank: 'C', kind: 'warp', power: 0, range: 12, ct: 3, desc: '視線方向へ瞬間移動(一瞬無敵)' });
M({ id: 'ice_42', name: 'クリアミスト', type: 'ice', cat: 'support', rank: 'C', kind: 'healZone', power: 62, range: 3.5, ct: 5, radius: 3.5, dur: 5, tick: 0.6, desc: '氷の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'ice_43', name: 'スノーフィールド', type: 'ice', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '氷の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'ice_44', name: 'フローズンパス', type: 'ice', cat: 'support', rank: 'B', kind: 'freeze', power: 40, range: 14, ct: 9, dur: 3.8, maxTargets: 2, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'ice_45', name: 'フロストノヴァ', type: 'ice', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, desc: '狙った地点に氷を降らせる' });
M({ id: 'ice_46', name: 'オーロラベール', type: 'ice', cat: 'support', rank: 'A', kind: 'barrier', power: 145, range: 0, ct: 14, dur: 8.4, desc: '氷の障壁がダメージを吸収' });
M({ id: 'ice_47', name: 'アイシクルドロップ', type: 'ice', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, desc: '狙った地点に氷を降らせる' });
M({ id: 'ice_48', name: 'ブリザードゾーン', type: 'ice', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '氷の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'ice_49', name: 'ゼログラシア', type: 'ice', cat: 'support', rank: 'S', kind: 'skyfall', power: 169, range: 28, ct: 28, radius: 5.1, delay: 0.9, rain: 5, kb: 8, desc: '氷の雨を降り注がせる' });
M({ id: 'ice_50', name: '氷漬け', type: 'ice', cat: 'support', rank: 'SS', kind: 'freeze', power: 70, range: 14, ct: 42, dur: 6, maxTargets: 5, cone: 0.6, desc: '前方の敵を拘束して動きを封じる（フリーズ）' });

// ======================== moves/07_rock.js ========================
/* =====================================================================
 * いわ (rock) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'roc_01', name: 'アクセルロック', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '岩をまとって3連撃' });
M({ id: 'roc_02', name: 'いわおとし', type: 'rock', cat: 'phys', rank: 'C', kind: 'slam', power: 43, range: 4.8, ct: 4, jump: 12, kb: 8, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_03', name: 'うちおとす', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 45, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '岩をまとって4連撃' });
M({ id: 'roc_04', name: 'ロックブラスト', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 50, range: 3.4, ct: 5, hits: 4, gap: 0.18, kb: 6, desc: '岩をまとって4連撃' });
M({ id: 'roc_05', name: 'しおづけ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 63, range: 5.6, ct: 7, dash: 13.4, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_06', name: 'がんせきふうじ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_07', name: 'がんせきアックス', type: 'rock', cat: 'phys', rank: 'B', kind: 'slam', power: 71, range: 5.3, ct: 8, jump: 12.7, kb: 9, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_08', name: 'いわなだれ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 75, range: 6.1, ct: 8, dash: 14.5, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_09', name: 'すいしょうのやり', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.2, ct: 8, dash: 14.8, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_10', name: 'いわのツノ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 6.4, ct: 9, dash: 15.2, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_11', name: 'いわくだきパンチ', type: 'rock', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '岩をまとって3連撃' });
M({ id: 'roc_12', name: 'おおいわころがし', type: 'rock', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_13', name: 'らくせき', type: 'rock', cat: 'phys', rank: 'A', kind: 'slam', power: 108, range: 5.8, ct: 13, jump: 13.4, kb: 10, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_14', name: 'たたりいし', type: 'rock', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_15', name: 'ストーンエッジ', type: 'rock', cat: 'phys', rank: 'A', kind: 'combo', power: 114, range: 3.6, ct: 16, hits: 4, gap: 0.18, kb: 8, desc: '岩をまとって4連撃' });
M({ id: 'roc_16', name: 'ダイヤストーム', type: 'rock', cat: 'phys', rank: 'A', kind: 'combo', power: 131, range: 3.5, ct: 17, hits: 3, gap: 0.19, kb: 8, desc: '岩をまとって3連撃' });
M({ id: 'roc_17', name: 'クエイクスマッシュ', type: 'rock', cat: 'phys', rank: 'S', kind: 'slam', power: 148, range: 6.1, ct: 22, jump: 14.1, kb: 11, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_18', name: 'もろはのずつき', type: 'rock', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 180, range: 6.9, ct: 25, dash: 16.5, kb: 9, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_19', name: 'がんせきほう', type: 'rock', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_20', name: 'タイタンハンマー', type: 'rock', cat: 'phys', rank: 'SS', kind: 'slam', power: 390, range: 9, ct: 42, jump: 16, kb: 12, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_21', name: 'げんしのちから', type: 'rock', cat: 'spec', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う岩の魔力球を2発' });
M({ id: 'roc_22', name: 'サンドブラスト', type: 'rock', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 15, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_23', name: 'クォーツレーザー', type: 'rock', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_24', name: 'ストーンシャワー', type: 'rock', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 5, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '岩の弾を6連射' });
M({ id: 'roc_25', name: 'ジオパルス', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '岩の波動で一直線の敵をまとめて貫く' });
M({ id: 'roc_26', name: 'パワージェム', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_27', name: 'マグマストーン弾', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_28', name: 'クリスタルビーム', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_29', name: 'サファイアショット', type: 'rock', cat: 'spec', rank: 'B', kind: 'barrage', power: 71, range: 19, ct: 8, shots: 4, gap: 0.12, speed: 22, spread: 0.06, desc: '岩の弾を4連射' });
M({ id: 'roc_30', name: 'ルビーレイ', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_31', name: 'エメラルドバースト', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_32', name: 'アースウェーブ', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, desc: '岩の波動で一直線の敵をまとめて貫く' });
M({ id: 'roc_33', name: 'グラナイトノヴァ', type: 'rock', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_34', name: 'オニキスビーム', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_35', name: 'メテオビーム', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_36', name: 'アステロイド', type: 'rock', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_37', name: 'テラキャノン', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_38', name: 'モノリスインパクト', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_39', name: 'スターフォール', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_40', name: 'ギガメテオ', type: 'rock', cat: 'spec', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺級）' });
M({ id: 'roc_41', name: 'メテオジャンプ', type: 'rock', cat: 'support', rank: 'C', kind: 'warp', power: 0, range: 12, ct: 3, desc: '視線方向へ瞬間移動(一瞬無敵)' });
M({ id: 'roc_42', name: 'ロックウォール', type: 'rock', cat: 'support', rank: 'C', kind: 'barrier', power: 62, range: 0, ct: 5, dur: 6, desc: '岩の障壁がダメージを吸収' });
M({ id: 'roc_43', name: 'サンドストーム', type: 'rock', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '岩の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'roc_44', name: 'スタンレジスト', type: 'rock', cat: 'support', rank: 'B', kind: 'barrier', power: 100, range: 0, ct: 9, dur: 7.2, desc: '岩の障壁がダメージを吸収' });
M({ id: 'roc_45', name: 'サンドトラップ', type: 'rock', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, desc: '岩の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'roc_46', name: 'スパイクフィールド', type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 14, radius: 4.4, dur: 6.4, tick: 0.5, desc: '岩の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'roc_47', name: 'グラビティクラッシュ', type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, desc: '狙った地点に岩を降らせる' });
M({ id: 'roc_48', name: 'ボーダータックル', type: 'rock', cat: 'support', rank: 'S', kind: 'warp', power: 70, range: 20, ct: 22, strike: 89, strikeRange: 3.5, desc: '長距離ワープし、到着と同時に斬撃' });
M({ id: 'roc_49', name: 'アースクエイク陣', type: 'rock', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 148, range: 18, ct: 28, radius: 5.1, dur: 7.1, tick: 0.5, desc: '岩の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'roc_50', name: 'ケイブゴーレム召喚', type: 'rock', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, desc: '使い魔を5体召喚して敵を追わせる' });

// ======================== moves/08_steel.js ========================
/* =====================================================================
 * はがね (steel) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'ste_01', name: 'バレットパンチ', type: 'steel', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '鋼をまとって3連撃' });
M({ id: 'ste_02', name: 'メタルクロー', type: 'steel', cat: 'phys', rank: 'C', kind: 'combo', power: 43, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, desc: '鋼をまとって3連撃' });
M({ id: 'ste_03', name: 'やのあめ', type: 'steel', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 49, range: 5.8, ct: 4, dash: 13.8, kb: 6, desc: '鋼をまとって一気に踏み込み斬りつける' });
M({ id: 'ste_04', name: 'スマートホーン', type: 'steel', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '鋼をまとって一気に踏み込み斬りつける' });
M({ id: 'ste_05', name: 'はがねのキバ', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 55, range: 3.6, ct: 7, hits: 5, gap: 0.17, kb: 7, desc: '鋼をまとって5連撃' });
M({ id: 'ste_06', name: 'くさりがま', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '鋼をまとって3連撃' });
M({ id: 'ste_07', name: 'アイアンヘッド', type: 'steel', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, desc: '鋼をまとって一気に踏み込み斬りつける' });
M({ id: 'ste_08', name: 'アンカーショット', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '鋼をまとって4連撃' });
M({ id: 'ste_09', name: 'ボディプレス', type: 'steel', cat: 'phys', rank: 'B', kind: 'slam', power: 79, range: 5.5, ct: 8, jump: 12.7, kb: 9, desc: '跳び上がって鋼の衝撃波を叩きつける' });
M({ id: 'ste_10', name: 'ジャンプぎり', type: 'steel', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 6.4, ct: 9, dash: 15.2, kb: 7, desc: '鋼をまとって一気に踏み込み斬りつける' });
M({ id: 'ste_11', name: 'クロスソード', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 80, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, desc: '鋼をまとって4連撃' });
M({ id: 'ste_12', name: 'コメットパンチ', type: 'steel', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 101, range: 8.1, ct: 12, dash: 17.9, windup: 0.18, kb: 8, desc: '鋼の速さで長距離を突き抜ける' });
M({ id: 'ste_13', name: 'ぼうれいのけん', type: 'steel', cat: 'phys', rank: 'A', kind: 'combo', power: 108, range: 3.5, ct: 13, hits: 3, gap: 0.19, kb: 8, desc: '鋼をまとって3連撃' });
M({ id: 'ste_14', name: 'こがねのつの', type: 'steel', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, desc: '鋼をまとって一気に踏み込み斬りつける' });
M({ id: 'ste_15', name: 'アイアンテール', type: 'steel', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, desc: '鋼をまとって一気に踏み込み斬りつける' });
M({ id: 'ste_16', name: 'ヘビーボンバー', type: 'steel', cat: 'phys', rank: 'A', kind: 'slam', power: 131, range: 6.2, ct: 17, jump: 13.4, kb: 10, desc: '跳び上がって鋼の衝撃波を叩きつける' });
M({ id: 'ste_17', name: 'ダブルパンツァー', type: 'steel', cat: 'phys', rank: 'S', kind: 'combo', power: 130, range: 3.9, ct: 22, hits: 6, gap: 0.16, kb: 9, desc: '鋼をまとって6連撃' });
M({ id: 'ste_18', name: 'ジャイロボール', type: 'steel', cat: 'phys', rank: 'S', kind: 'combo', power: 166, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, desc: '鋼をまとって4連撃' });
M({ id: 'ste_19', name: 'ギガブレード', type: 'steel', cat: 'phys', rank: 'S', kind: 'combo', power: 180, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, desc: '鋼をまとって5連撃' });
M({ id: 'ste_20', name: 'エクスカリバー', type: 'steel', cat: 'phys', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺級）' });
M({ id: 'ste_21', name: 'マグネットボム', type: 'steel', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_22', name: 'ミラーショット', type: 'steel', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '鋼の弾を5連射' });
M({ id: 'ste_23', name: 'ギアショット', type: 'steel', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 4, shots: 4, gap: 0.12, speed: 22, spread: 0.06, desc: '鋼の弾を4連射' });
M({ id: 'ste_24', name: 'クロムパルス', type: 'steel', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 24, ct: 5, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '鋼の波動で一直線の敵をまとめて貫く' });
M({ id: 'ste_25', name: 'シルバーウェーブ', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '鋼の波動で一直線の敵をまとめて貫く' });
M({ id: 'ste_26', name: 'ラスターカノン', type: 'steel', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_27', name: 'スチールレーザー', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, desc: '鋼の光線を一直線に発射' });
M({ id: 'ste_28', name: 'アロイブラスト', type: 'steel', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_29', name: 'メカニックビーム', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 79, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '鋼の光線を一直線に発射' });
M({ id: 'ste_30', name: 'サイバーレイ', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '鋼の光線を一直線に発射' });
M({ id: 'ste_31', name: 'プラズマソード波', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 78, range: 26, ct: 9, width: 2.4, windup: 0.4, pierce: true, kb: 7, desc: '鋼の波動で一直線の敵をまとめて貫く' });
M({ id: 'ste_32', name: 'こがねのほうじょう', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_33', name: 'ゴールドノヴァ', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_34', name: 'リフレクトレーザー', type: 'steel', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '鋼の光線を一直線に発射' });
M({ id: 'ste_35', name: 'チタンキャノン', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_36', name: 'メタルバースト', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_37', name: 'レールスピア', type: 'steel', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, desc: '鋼の光線を一直線に発射' });
M({ id: 'ste_38', name: 'アイアンストーム', type: 'steel', cat: 'spec', rank: 'S', kind: 'barrage', power: 130, range: 22, ct: 25, shots: 7, gap: 0.12, speed: 22, spread: 0.06, desc: '鋼の弾を7連射' });
M({ id: 'ste_39', name: 'てっていこうせん', type: 'steel', cat: 'spec', rank: 'S', kind: 'beam', power: 212, range: 28, ct: 28, width: 1.8, windup: 0.4, kb: 5, desc: '鋼の光線を一直線に発射' });
M({ id: 'ste_40', name: 'オメガカノン', type: 'steel', cat: 'spec', rank: 'SS', kind: 'bolt', power: 390, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, desc: '鋼の弾を飛ばし、着弾点で爆発' });
M({ id: 'ste_41', name: 'メタルノイズ', type: 'steel', cat: 'support', rank: 'C', kind: 'freeze', power: 30, range: 14, ct: 3, dur: 3, maxTargets: 2, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'ste_42', name: 'リペルスラスト', type: 'steel', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 49, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, desc: '敵を追う鋼の魔力球を2発' });
M({ id: 'ste_43', name: 'イージスシールド', type: 'steel', cat: 'support', rank: 'B', kind: 'barrier', power: 80, range: 0, ct: 7, dur: 7.2, desc: '鋼の障壁がダメージを吸収' });
M({ id: 'ste_44', name: 'オーバーギア', type: 'steel', cat: 'support', rank: 'B', kind: 'buff', power: 60, range: 0, ct: 9, dur: 10.2, buffs: { atk: 1.3, spd: 1.24 }, desc: '鋼の加護で攻撃・素早さが一時的に上がる' });
M({ id: 'ste_45', name: 'マグネットプル', type: 'steel', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, desc: '鋼の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'ste_46', name: 'リペアマジック', type: 'steel', cat: 'support', rank: 'A', kind: 'healZone', power: 145, range: 4.1, ct: 14, radius: 4.3, dur: 6.6, tick: 0.6, desc: '鋼の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'ste_47', name: 'ギアカッター', type: 'steel', cat: 'atkMagic', rank: 'A', kind: 'homing', power: 99, range: 25, ct: 17, n: 4, speed: 15, turn: 3.5, desc: '敵を追う鋼の魔力球を4発' });
M({ id: 'ste_48', name: 'ブレードフィールド', type: 'steel', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '鋼の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'ste_49', name: 'アイアンフォートレス', type: 'steel', cat: 'support', rank: 'S', kind: 'barrier', power: 261, range: 0, ct: 28, dur: 9.6, desc: '鋼の障壁がダメージを吸収' });
M({ id: 'ste_50', name: 'ソードダンス', type: 'steel', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, desc: '使い魔を5体召喚して敵を追わせる（浮遊剣）' });

// ======================== moves/09_dark.js ========================
/* =====================================================================
 * あく (dark) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'dar_01', name: 'かみつく', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '闇をまとって3連撃' });
M({ id: 'dar_02', name: 'どろぼう', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 40, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '闇をまとって4連撃' });
M({ id: 'dar_03', name: 'むれでおそう', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, desc: '闇をまとって2連撃' });
M({ id: 'dar_04', name: 'はたきおとす', type: 'dark', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '闇をまとって一気に踏み込み斬りつける' });
M({ id: 'dar_05', name: 'しっぺがえし', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_06', name: 'つじぎり', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_07', name: 'ふいうち', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 65, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '闇をまとって4連撃' });
M({ id: 'dar_08', name: 'くさったツメ', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '闇をまとって4連撃' });
M({ id: 'dar_09', name: 'かじりつく', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.6, ct: 8, hits: 5, gap: 0.17, kb: 7, desc: '闇をまとって5連撃' });
M({ id: 'dar_10', name: 'むれがり', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 83, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_11', name: 'ダブルクロー', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_12', name: 'かみくだく', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 93, range: 3.6, ct: 12, hits: 4, gap: 0.18, kb: 8, desc: '闇をまとって4連撃' });
M({ id: 'dar_13', name: 'ドゲザン', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, desc: '闇をまとって4連撃' });
M({ id: 'dar_14', name: 'DDラリアット', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 99, range: 3.7, ct: 14, hits: 5, gap: 0.17, kb: 8, desc: '闇をまとって5連撃' });
M({ id: 'dar_15', name: 'くらやみのキバ', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 105, range: 3.7, ct: 16, hits: 5, gap: 0.17, kb: 8, desc: '闇をまとって5連撃' });
M({ id: 'dar_16', name: 'たましいがり', type: 'dark', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '闇をまとって一気に踏み込み斬りつける' });
M({ id: 'dar_17', name: 'イカサマ', type: 'dark', cat: 'phys', rank: 'S', kind: 'combo', power: 148, range: 3.6, ct: 22, hits: 3, gap: 0.19, kb: 9, desc: '闇をまとって3連撃' });
M({ id: 'dar_18', name: 'つけあがる', type: 'dark', cat: 'phys', rank: 'S', kind: 'combo', power: 166, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, desc: '闇をまとって4連撃' });
M({ id: 'dar_19', name: 'ダークアサルト', type: 'dark', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 9, ct: 28, dash: 20.1, windup: 0.18, kb: 9, desc: '闇の速さで長距離を突き抜ける' });
M({ id: 'dar_20', name: 'ナイトメアスラッシュ', type: 'dark', cat: 'phys', rank: 'SS', kind: 'combo', power: 304, range: 4, ct: 42, hits: 6, gap: 0.16, kb: 10, desc: '闇をまとって6連撃' });
M({ id: 'dar_21', name: 'バークアウト', type: 'dark', cat: 'spec', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う闇の魔力球を2発' });
M({ id: 'dar_22', name: 'ダーティブラスト', type: 'dark', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 15, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_23', name: 'デビルショット', type: 'dark', cat: 'spec', rank: 'C', kind: 'barrage', power: 39, range: 18, ct: 4, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '闇の弾を6連射' });
M({ id: 'dar_24', name: 'ねらいうち', type: 'dark', cat: 'spec', rank: 'C', kind: 'bolt', power: 54, range: 20, ct: 5, speed: 20, kb: 5, desc: '闇の弾を高速で飛ばす' });
M({ id: 'dar_25', name: 'あくのはどう', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_26', name: 'ナイトバースト', type: 'dark', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_27', name: 'シャドウレイ', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_28', name: 'よるのさけび', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 68, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_29', name: 'アビスパルス', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_30', name: 'マリスレーザー', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_31', name: 'グラビティパルス', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 78, range: 26, ct: 9, width: 2.4, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_32', name: 'ナイトメアレイ', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 101, range: 26, ct: 12, width: 1.5, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_33', name: 'ダークホール弾', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_34', name: 'ブラッドムーン波', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 104, range: 28, ct: 14, width: 2.4, windup: 0.5, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_35', name: 'ブラックノヴァ', type: 'dark', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_36', name: 'ヴォイドキャノン', type: 'dark', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_37', name: 'カオスウェーブ', type: 'dark', cat: 'spec', rank: 'S', kind: 'beam', power: 134, range: 30, ct: 22, width: 2.5, windup: 0.5, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_38', name: 'エクリプスビーム', type: 'dark', cat: 'spec', rank: 'S', kind: 'beam', power: 180, range: 28, ct: 25, width: 1.7, windup: 0.4, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_39', name: 'ドレッドストーム', type: 'dark', cat: 'spec', rank: 'S', kind: 'barrage', power: 144, range: 22, ct: 28, shots: 7, gap: 0.12, speed: 22, spread: 0.06, desc: '闇の弾を7連射' });
M({ id: 'dar_40', name: 'エンドオブナイト', type: 'dark', cat: 'spec', rank: 'SS', kind: 'beam', power: 351, range: 32, ct: 42, width: 2.8, windup: 0.5, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_41', name: 'ダークミスト', type: 'dark', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 30, range: 18, ct: 3, radius: 3.3, dur: 5, tick: 0.5, desc: '闇の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'dar_42', name: 'スティールバフ', type: 'dark', cat: 'support', rank: 'C', kind: 'buff', power: 37, range: 0, ct: 5, dur: 8.7, buffs: { atk: 1.2 }, desc: '闇の加護で攻撃が一時的に上がる' });
M({ id: 'dar_43', name: 'シャドウステップ', type: 'dark', cat: 'support', rank: 'B', kind: 'warp', power: 50, range: 16, ct: 7, strike: 38, strikeRange: 3.5, desc: '長距離ワープし、到着と同時に斬撃' });
M({ id: 'dar_44', name: 'シャドウクローン', type: 'dark', cat: 'support', rank: 'B', kind: 'summon', power: 100, range: 20, ct: 9, n: 2, dur: 14, desc: '使い魔を2体召喚して敵を追わせる' });
M({ id: 'dar_45', name: 'カースボム', type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, desc: '狙った地点に闇を降らせる' });
M({ id: 'dar_46', name: 'サイレンス', type: 'dark', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 14, dur: 4.5, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'dar_47', name: 'ウィークネスフレア', type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 92, range: 18, ct: 17, radius: 4.6, dur: 6.4, tick: 0.5, desc: '闇の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'dar_48', name: 'ライフドレイン', type: 'dark', cat: 'support', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, pull: 3.9, desc: '闇の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'dar_49', name: 'ナイトメアバインド', type: 'dark', cat: 'support', rank: 'S', kind: 'freeze', power: 60, range: 14, ct: 28, dur: 5.2, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'dar_50', name: 'ナイトサモン', type: 'dark', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, desc: '使い魔を5体召喚して敵を追わせる（闇騎士召喚）' });

// ======================== moves/10_ghost.js ========================
/* =====================================================================
 * ゴースト (ghost) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'gho_01', name: 'したでなめる', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '霊をまとって3連撃' });
M({ id: 'gho_02', name: 'おどろかす', type: 'ghost', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 43, range: 5.5, ct: 4, dash: 13.2, kb: 6, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_03', name: 'かげうち', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, desc: '霊をまとって3連撃' });
M({ id: 'gho_04', name: 'シャドーパンチ', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.2, ct: 5, hits: 2, gap: 0.2, kb: 6, desc: '霊をまとって2連撃' });
M({ id: 'gho_05', name: 'ホネブーメラン', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, desc: '霊をまとって4連撃' });
M({ id: 'gho_06', name: 'シャドークロー', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '霊をまとって3連撃' });
M({ id: 'gho_07', name: 'ゆうれいのて', type: 'ghost', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_08', name: 'かげぬい', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '霊をまとって4連撃' });
M({ id: 'gho_09', name: 'ゆうれいぎり', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '霊をまとって3連撃' });
M({ id: 'gho_10', name: 'シャドーボーン', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 83, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '霊をまとって3連撃' });
M({ id: 'gho_11', name: 'ソウルリープ', type: 'ghost', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 87, range: 6.5, ct: 9, dash: 15.6, kb: 7, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_12', name: 'ゴーストダイブ', type: 'ghost', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, desc: '跳び上がって霊の衝撃波を叩きつける' });
M({ id: 'gho_13', name: 'ファントムスラッシュ', type: 'ghost', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, desc: '霊をまとって4連撃' });
M({ id: 'gho_14', name: 'スピリットファング', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_15', name: 'れいじゅうのいちげき', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_16', name: 'ゴーストブースト', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_17', name: 'ポルターガイスト', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 137, range: 3.7, ct: 22, hits: 4, gap: 0.18, kb: 9, desc: '霊をまとって4連撃' });
M({ id: 'gho_18', name: '呪いのツメ', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 140, range: 3.9, ct: 25, hits: 6, gap: 0.16, kb: 9, desc: '霊をまとって6連撃' });
M({ id: 'gho_19', name: 'リーパーサイズ', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 180, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, desc: '霊をまとって5連撃' });
M({ id: 'gho_20', name: 'デスストライク', type: 'ghost', cat: 'phys', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺）' });
M({ id: 'gho_21', name: 'あやしいかぜ', type: 'ghost', cat: 'spec', rank: 'C', kind: 'beam', power: 34, range: 24, ct: 3, width: 2, windup: 0.4, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_22', name: 'ぶきみなうめき', type: 'ghost', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 20, kb: 5, desc: '霊の弾を高速で飛ばす' });
M({ id: 'gho_23', name: 'エクトプラズム弾', type: 'ghost', cat: 'spec', rank: 'C', kind: 'homing', power: 44, range: 22, ct: 4, n: 2, speed: 13, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_24', name: 'ナイトヘッド', type: 'ghost', cat: 'spec', rank: 'C', kind: 'homing', power: 49, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_25', name: 'ひとだま', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 57, range: 23, ct: 7, n: 2, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_26', name: 'たたりめ', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 67, range: 23, ct: 7, n: 1, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を1発' });
M({ id: 'gho_27', name: 'ひゃっきやこう', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 64, range: 23, ct: 8, n: 2, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_28', name: 'ボーンアロー', type: 'ghost', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_29', name: 'シャドーボール', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 71, range: 23, ct: 8, n: 2, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_30', name: 'たましいすい', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 68, range: 23, ct: 9, n: 3, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を3発' });
M({ id: 'gho_31', name: 'スピリットレイ', type: 'ghost', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, desc: '霊の光線を一直線に発射' });
M({ id: 'gho_32', name: 'れいこんのうた', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_33', name: 'ゴーストレーザー', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, desc: '霊の光線を一直線に発射' });
M({ id: 'gho_34', name: 'れいきのうず', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '霊の光線を一直線に発射' });
M({ id: 'gho_35', name: 'バンシーシャウト', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 111, range: 28, ct: 16, width: 2.5, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_36', name: 'ネクロパルス', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 118, range: 28, ct: 17, width: 2.6, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_37', name: 'ファントムノヴァ', type: 'ghost', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_38', name: 'アンダーワールド波', type: 'ghost', cat: 'spec', rank: 'S', kind: 'beam', power: 162, range: 30, ct: 25, width: 2.6, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_39', name: 'ソウルバースト', type: 'ghost', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_40', name: 'レクイエムキャノン', type: 'ghost', cat: 'spec', rank: 'SS', kind: 'bolt', power: 390, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_41', name: 'コンフューズライト', type: 'ghost', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_42', name: 'ファントムハンド', type: 'ghost', cat: 'support', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, pull: 3, desc: '霊の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'gho_43', name: 'ファントムベール', type: 'ghost', cat: 'support', rank: 'B', kind: 'barrier', power: 80, range: 0, ct: 7, dur: 7.2, desc: '霊の障壁がダメージを吸収' });
M({ id: 'gho_44', name: 'ディメンションワープ', type: 'ghost', cat: 'support', rank: 'B', kind: 'warp', power: 0, range: 14, ct: 9, desc: '視線方向へ瞬間移動(一瞬無敵)' });
M({ id: 'gho_45', name: 'グラッジチェーン', type: 'ghost', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 12, dur: 4.5, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'gho_46', name: 'ポルターガイスト陣', type: 'ghost', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 14, radius: 4.4, dur: 6.4, tick: 0.5, desc: '霊の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gho_47', name: 'ソウルイーター', type: 'ghost', cat: 'support', rank: 'A', kind: 'zone', power: 92, range: 18, ct: 17, radius: 4.6, dur: 6.4, tick: 0.5, pull: 3.6, desc: '霊の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'gho_48', name: 'デスリンク', type: 'ghost', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '霊の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gho_49', name: 'スピリットサモン', type: 'ghost', cat: 'support', rank: 'S', kind: 'summon', power: 261, range: 20, ct: 28, n: 4, dur: 18, desc: '使い魔を4体召喚して敵を追わせる' });
M({ id: 'gho_50', name: 'レクイエムカウント', type: 'ghost', cat: 'support', rank: 'SS', kind: 'skyfall', power: 390, range: 34, ct: 42, radius: 6, rain: 9, delay: 1.4, height: 22, stagger: 0.18, kb: 8, desc: '霊の雨を降り注がせる' });

// ======================== 06_progress.js ========================
/* =====================================================================
 * 特殊・魔法PvP  06_progress.js
 *   成長要素: コイン / ガチャ(3種) / 技レベル(Lv1〜5) / ランク / データ保存
 *
 *   Eco   コインの増減           Gacha  ガチャ抽選          Lv   技の強化
 *   Rank  木〜ムーンオーブ(各Ⅰ〜Ⅲ)  Store  永続保存(コイン/所持技/技Lv/タイプ/配分/ランク)
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * Eco: コイン
 * ------------------------------------------------------------------- */
var Eco = {};

Eco.add = function (P, n, why) {
  n = Math.round(n);
  if (!n) return;
  P.coins = Math.max(0, (P.coins || 0) + n);
  Store.touch(P);
};
Eco.can = function (P, n) { return (P.coins || 0) >= n; };
Eco.pay = function (P, n) {
  if (!Eco.can(P, n)) return false;
  P.coins -= n;
  Store.touch(P);
  return true;
};
Eco.fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

/* ---------------------------------------------------------------------
 * Lv: 技レベル Lv1〜Lv5
 *   威力 +8%/Lv ・ CT -5%/Lv ・ 魔法の効果時間 +10%/Lv  (Moves.at が反映)
 * ------------------------------------------------------------------- */
var Lv = {};

Lv.get = function (P, mid) { return Moves.lvOf(P, mid); };
Lv.isMax = function (P, mid) { return Lv.get(P, mid) >= CFG.ECON.MAX_LV; };
Lv.cost = function (P, mid) {
  var mv = Moves.byId[mid];
  return CFG.ECON.LV_COST[mv.rank] * Lv.get(P, mid);
};

/* 次のLvで何が良くなるか(表示用) */
Lv.effectText = function (mv, lv) {
  var E = CFG.ECON, a = Moves.at(mv, lv), b = Moves.at(mv, Math.min(CFG.ECON.MAX_LV, lv + 1));
  var parts = [];
  if (mv.kind !== 'ohko') parts.push((mv.cat === 'support' ? '効果' : '威力') + ' ' + a.power + '→' + b.power);
  parts.push('CT ' + a.ct + 's→' + b.ct + 's');
  if (mv.dur && CATS[mv.cat].magic) parts.push('持続 ' + a.dur + 's→' + b.dur + 's');
  return parts.join(' / ');
};

Lv.up = function (P, mid) {
  var mv = Moves.byId[mid];
  if (!mv || P.moves.indexOf(mid) < 0) return { ok: false, msg: 'その技は未所持です' };
  if (Lv.isMax(P, mid)) return { ok: false, msg: mv.name + ' はすでに最大(Lv' + CFG.ECON.MAX_LV + ')です' };
  var cost = Lv.cost(P, mid);
  if (!Eco.can(P, cost)) return { ok: false, msg: 'コイン不足: 必要 ' + Eco.fmt(cost) + ' / 所持 ' + Eco.fmt(P.coins) };
  var cur = Lv.get(P, mid);
  Eco.pay(P, cost);
  P.lv[mid] = cur + 1;
  return { ok: true, msg: mv.name + ' が Lv' + (cur + 1) + ' に強化！ (-' + Eco.fmt(cost) + 'コイン) ' + Lv.effectText(mv, cur + 1) };
};

/* ---------------------------------------------------------------------
 * Gacha: 技ガチャ(物理・特殊) / 魔法ガチャ(攻撃魔法・補助魔法) / ミックス
 * ------------------------------------------------------------------- */
var Gacha = {};

Gacha.kinds = function () { return Object.keys(CFG.ECON.GACHA); };

Gacha.rollRank = function (minRank) {
  var R = CFG.ECON.RATE, total = 0, k, i;
  for (i = 0; i < RANK_ORDER.length; i++) total += R[RANK_ORDER[i]];
  var x = Math.random() * total;
  var got = 'C';
  for (i = 0; i < RANK_ORDER.length; i++) {
    k = RANK_ORDER[i];
    if (x < R[k]) { got = k; break; }
    x -= R[k];
  }
  if (minRank && RANK_ORDER.indexOf(got) < RANK_ORDER.indexOf(minRank)) got = minRank;
  return got;
};

/* そのランクの排出候補。空なら 一段下 → 一段上 の順に探す(技が増えるまでの暫定措置) */
Gacha.pool = function (kind, rank) {
  var cats = CFG.ECON.GACHA[kind].cats;
  var at = function (r) { return Moves.list.filter(function (m) { return m.rank === r && cats.indexOf(m.cat) >= 0; }); };
  var idx = RANK_ORDER.indexOf(rank), i, l;
  for (i = idx; i >= 0; i--) { l = at(RANK_ORDER[i]); if (l.length) return l; }
  for (i = idx + 1; i < RANK_ORDER.length; i++) { l = at(RANK_ORDER[i]); if (l.length) return l; }
  return [];
};

Gacha.price = function (kind, n) {
  var g = CFG.ECON.GACHA[kind];
  return n >= 10 ? g.ten : g.cost * n;
};

/* 抽選して付与。n=1 or 10。10連は B以上を1つ保証。 */
Gacha.pull = function (P, kind, n) {
  var g = CFG.ECON.GACHA[kind];
  if (!g) return { ok: false, msg: '不明なガチャ' };
  n = n >= 10 ? 10 : 1;
  var price = Gacha.price(kind, n);
  if (!Eco.can(P, price)) return { ok: false, msg: 'コイン不足: 必要 ' + Eco.fmt(price) + ' / 所持 ' + Eco.fmt(P.coins) };
  Eco.pay(P, price);
  var results = [], i, anyB = false;
  for (i = 0; i < n; i++) {
    var need = (n === 10 && i === 9 && !anyB) ? 'B' : null;
    var rank = Gacha.rollRank(need);
    var pool = Gacha.pool(kind, rank);
    if (!pool.length) continue;
    var mv = U.pick(pool);
    if (RANK_ORDER.indexOf(mv.rank) >= 1) anyB = true;
    var r = { mv: mv, isNew: false, lvUp: false, refund: 0 };
    if (P.moves.indexOf(mv.id) < 0) {
      P.moves.push(mv.id);
      r.isNew = true;
    } else if (Lv.get(P, mv.id) < CFG.ECON.MAX_LV) {
      P.lv[mv.id] = Lv.get(P, mv.id) + 1;      // 重複 → 技レベル+1
      r.lvUp = true;
    } else {
      r.refund = Math.round(g.cost * CFG.ECON.DUP_REFUND);   // Lv最大の重複 → コイン還元
      P.coins += r.refund;
    }
    results.push(r);
  }
  P.pulls = (P.pulls || 0) + results.length;
  Store.touch(P);
  return { ok: true, kind: kind, n: n, price: price, results: results };
};

Gacha.resultLine = function (r, P) {
  var mv = r.mv, t = TYPE_BY_ID[mv.type];
  var tag = r.isNew ? 'NEW! ' : (r.lvUp ? 'Lv UP→' + Lv.get(P, mv.id) + ' ' : '重複 +' + r.refund + 'c ');
  return '[' + mv.rank + '] ' + mv.name + ' (' + t.name + '・' + CATS[mv.cat].name + ') ' + tag;
};

/* 結果をチャット/画面に出し、ショップ表示用の短い要約を返す */
Gacha.announce = function (P, res) {
  var best = null, i, lines = [];
  for (i = 0; i < res.results.length; i++) {
    var r = res.results[i];
    if (!best || RANK_ORDER.indexOf(r.mv.rank) > RANK_ORDER.indexOf(best.mv.rank)) best = r;
    var showAll = res.results.length === 1 || RANK_ORDER.indexOf(r.mv.rank) >= 2 || r.isNew;
    if (showAll) A.msg(P.id, Gacha.resultLine(r, P), RANKS[r.mv.rank].color);
    lines.push(r.mv.name);
  }
  if (res.results.length > 1) {
    var cnt = {};
    res.results.forEach(function (r) { cnt[r.mv.rank] = (cnt[r.mv.rank] || 0) + 1; });
    A.msg(P.id, '10連結果: ' + RANK_ORDER.map(function (k) { return k + '×' + (cnt[k] || 0); }).join(' '), '#ffffff');
  }
  if (best) {
    A.fly(P.id, '[' + best.mv.rank + '] ' + best.mv.name + (best.isNew ? ' 入手！' : ''), RANKS[best.mv.rank].color, 1400);
    if (RANK_ORDER.indexOf(best.mv.rank) >= 3) A.broadcast('★ ' + A.name(P.id) + ' が [' + best.mv.rank + '] ' + best.mv.name + ' を引き当てた！', RANKS[best.mv.rank].color);
  }
  A.msg(P.id, '所持コイン ' + Eco.fmt(P.coins), '#ffe070');
  var b = best;
  return b ? '[' + b.mv.rank + '] ' + b.mv.name + (b.isNew ? ' NEW!' : (b.lvUp ? ' Lv UP' : ' 重複')) + (res.results.length > 1 ? ' ほか' + (res.results.length - 1) + '個' : '') : '排出なし';
};

/* ---------------------------------------------------------------------
 * Rank: 木 → 石 → 鉄 → 金 → ダイヤ → ムーンオーブ (各 Ⅰ〜Ⅲ)  100pt ごとに1段階
 * ------------------------------------------------------------------- */
var RANK_TIERS = [
  { id: 'wood',    name: '木',           color: '#c8a070' },
  { id: 'stone',   name: '石',           color: '#b0b0b0' },
  { id: 'iron',    name: '鉄',           color: '#d8dce8' },
  { id: 'gold',    name: '金',           color: '#ffd040' },
  { id: 'diamond', name: 'ダイヤ',       color: '#60e8ff' },
  { id: 'moon',    name: 'ムーンオーブ', color: '#d8a0ff' }
];
var RANK_ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
var RANK_STEP = 100;

var Rank = {};
Rank.MAX_IDX = RANK_TIERS.length * 3 - 1;
Rank.idx = function (pts) { return U.clamp(Math.floor(Math.max(0, pts) / RANK_STEP), 0, Rank.MAX_IDX); };
Rank.tier = function (pts) { return RANK_TIERS[Math.floor(Rank.idx(pts) / 3)]; };
Rank.name = function (pts) { return Rank.tier(pts).name + RANK_ROMAN[Rank.idx(pts) % 3]; };
Rank.label = function (pts) {
  var i = Rank.idx(pts);
  if (i >= Rank.MAX_IDX) return Rank.name(pts) + ' (' + Math.round(pts) + 'pt MAX)';
  return Rank.name(pts) + ' (' + (Math.round(pts) - i * RANK_STEP) + '/' + RANK_STEP + ')';
};
Rank.color = function (pts) { return Rank.tier(pts).color; };

/* 勝敗の結果を適用。戻り値: { pts, coin, before, after } */
Rank.apply = function (P, outcome, oppPts) {
  var C = CFG.MODE, base = outcome === 'win' ? C.RANKED_WIN : (outcome === 'lose' ? C.RANKED_LOSE : C.RANKED_DRAW);
  var diff = U.clamp(Rank.idx(oppPts || 0) - Rank.idx(P.pts), -4, 4);        // 格上に勝つと多め/格下に負けると痛い
  var dp = base.pts;
  if (outcome === 'win') dp += diff * 3;
  else if (outcome === 'lose') dp -= diff * 2;
  var before = P.pts;
  P.pts = Math.max(0, P.pts + dp);
  if (outcome === 'win') P.wins++; else if (outcome === 'lose') P.losses++;
  Eco.add(P, base.coin);
  return { pts: P.pts - before, coin: base.coin, before: before, after: P.pts };
};

/* ---------------------------------------------------------------------
 * Store: 永続保存
 *   保存対象: コイン / 所持技 / 技レベル / タイプ / ステータス配分 / 技の編成 / ランク / 戦績
 *   書き込み先(上から順に試し、使えたものを全て更新。読み込みは最初に見つかったもの):
 *     1. Bloxd のプレイヤー永続データAPI(名前が不確かなため CFG.SAVE.NATIVE_* の候補を試す)
 *     2. インベントリの非表示スロットのセーブアイテム(入室時に全アイテムを消す前に読む)
 *     3. サーバーメモリ(同じサーバー稼働中の再入室用)
 *   !save でセーブコードを表示 / !load <コード> で復元(どのAPIも使えない環境の保険)
 *   ※ 技IDは Moves.list の並び順(インデックス)で保存する。新しい技は必ず末尾(SSの手前でも可だが既存順を崩さない)に追加すること。
 * ------------------------------------------------------------------- */
var Store = { mem: {}, last: {} };

Store.key = function (id) { return A.dbId(id) || ('n:' + A.name(id)); };

Store.encode = function (P) {
  var idx = {}, i;
  Moves.list.forEach(function (m, k) { idx[m.id] = k; });
  /* 所持技は500技でも短く済むようビット列(16進)で保存。Lv2以上だけ「番号.Lv」を別に並べる */
  var bits = [], lvs = [];
  for (i = 0; i < Moves.list.length; i += 4) bits.push(0);
  P.moves.forEach(function (m) {
    var k = idx[m];
    if (k === undefined) return;
    bits[k >> 2] |= (1 << (k & 3));
    var lv = Moves.lvOf(P, m);
    if (lv > 1) lvs.push(k.toString(36) + '.' + lv);
  });
  var owned = bits.map(function (b) { return b.toString(16); }).join('');
  var slots = P.slots.map(function (m) { return m && idx[m] !== undefined ? idx[m].toString(36) : ''; }).join(',');
  var o = {
    v: 2, c: Math.round(P.coins), t: TYPE_IDS.indexOf(P.type),
    s: STAT_KEYS.map(function (k) { return P.stats[k]; }),
    m: owned, l: lvs.join(','), q: slots, r: Math.round(P.pts), w: [P.wins, P.losses, P.kills, P.cpuWins, P.pulls, P.bestWave]
  };
  return JSON.stringify(o);
};

/* 文字列 → P に反映。壊れた/改ざんされた値は安全な値に丸める。成功で true */
Store.decode = function (P, str) {
  var o;
  try { o = JSON.parse(str); } catch (e) { return false; }
  if (!o || o.v !== 2) return false;
  var i;
  if (typeof o.c === 'number' && o.c >= 0 && o.c < 1e9) P.coins = Math.floor(o.c);
  if (typeof o.t === 'number' && TYPE_IDS[o.t]) P.type = TYPE_IDS[o.t];
  if (o.s && o.s.length === STAT_KEYS.length) {
    var st = {}, sum = 0, okS = true;
    for (i = 0; i < STAT_KEYS.length; i++) {
      var v = Math.floor(o.s[i]);
      if (!(v >= 0 && v <= CFG.STAT_MAX)) okS = false;
      st[STAT_KEYS[i]] = v; sum += v;
    }
    if (okS && sum <= CFG.STAT_TOTAL) P.stats = st;
  }
  if (typeof o.m === 'string') {
    var owned = [], lv = {}, k;
    for (k = 0; k < o.m.length * 4 && k < Moves.list.length; k++) {
      var d = parseInt(o.m.charAt(k >> 2), 16);
      if (!isNaN(d) && (d & (1 << (k & 3)))) owned.push(Moves.list[k].id);
    }
    var parts = typeof o.l === 'string' && o.l ? o.l.split(',') : [];
    for (i = 0; i < parts.length; i++) {
      var pp = parts[i].split('.'), mv = Moves.list[parseInt(pp[0], 36)];
      var l = parseInt(pp[1], 10);
      if (mv && owned.indexOf(mv.id) >= 0 && l > 1) lv[mv.id] = U.clamp(l, 1, CFG.ECON.MAX_LV);
    }
    if (owned.length) { P.moves = owned; P.lv = lv; }
  }
  if (typeof o.q === 'string') {
    var sl = o.q.split(','), slots = [];
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var mm = sl[i] ? Moves.list[parseInt(sl[i], 36)] : null;
      slots.push(mm && P.moves.indexOf(mm.id) >= 0 ? mm.id : null);
    }
    P.slots = slots;
    if (!slots.some(function (x) { return !!x; })) Loadout.setDefault(P);
  }
  if (typeof o.r === 'number' && o.r >= 0 && o.r < 1e6) P.pts = Math.floor(o.r);
  if (o.w && o.w.length >= 5) {
    P.wins = Math.max(0, o.w[0] | 0); P.losses = Math.max(0, o.w[1] | 0); P.kills = Math.max(0, o.w[2] | 0);
    P.cpuWins = Math.max(0, o.w[3] | 0); P.pulls = Math.max(0, o.w[4] | 0); P.bestWave = Math.max(0, o.w[5] | 0);
  }
  return true;
};

Store.PREFIX = 'SAVE1:';

Store._nativeRead = function (id) {
  var names = CFG.SAVE.NATIVE_GET;
  for (var i = 0; i < names.length; i++) {
    if (!A.has(names[i])) continue;
    try {
      var v = api[names[i]](id);
      if (v && typeof v === 'object') v = v.save || v.data || null;
      if (typeof v === 'string' && v.indexOf('{') === 0) return v;
    } catch (e) { Dbg.fail(names[i]); }
  }
  return null;
};

Store._nativeWrite = function (id, str) {
  var names = CFG.SAVE.NATIVE_SET;
  for (var i = 0; i < names.length; i++) {
    if (!A.has(names[i])) continue;
    try { api[names[i]](id, str); return true; } catch (e) { Dbg.fail(names[i]); }
  }
  return false;
};

Store._stashRead = function (id) {
  var it = A.getItemSlot(id, CFG.SAVE.SLOT);
  if (!it) return null;
  var at = it.attributes || it;
  var d = at && (at.customDescription || at.description);
  if (typeof d === 'string' && d.indexOf(Store.PREFIX) === 0) return d.slice(Store.PREFIX.length);
  return null;
};

Store._stashWrite = function (id, str) {
  return !!A.setItemAny(id, CFG.SAVE.SLOT, CFG.SAVE.ITEM, 1,
    { customDisplayName: 'セーブデータ(動かさないで)', customDescription: Store.PREFIX + str });
};

/* 読み込み: P に反映して true / 保存データ無しなら false */
Store.load = function (P) {
  var id = P.id, str = Store._nativeRead(id) || Store._stashRead(id) || Store.mem[Store.key(id)] || null;
  if (!str) return false;
  var ok = Store.decode(P, str);
  Store.last[id] = ok ? str : null;
  return ok;
};

Store.touch = function (P) { P.dirty = true; };

Store.save = function (P, force) {
  var str = Store.encode(P), id = P.id;
  P.savedAt = U.now();
  if (!force && Store.last[id] === str) { P.dirty = false; return; }
  Store.last[id] = str;
  Store.mem[Store.key(id)] = str;
  Store._nativeWrite(id, str);
  Store._stashWrite(id, str);
  P.dirty = false;
};

/* tick から呼ぶ: 変更があれば間隔を空けて保存 */
Store.pump = function () {
  var t = U.now();
  for (var id in Players) {
    var P = Players[id];
    if (P.dirty && t - (P.savedAt || 0) >= 3000) Store.save(P);
    else if (t - (P.savedAt || 0) >= CFG.SAVE.AUTOSAVE_MS) Store.save(P);
  }
};

Store.saveAll = function () { for (var id in Players) Store.save(Players[id], true); };

// ======================== 07_modes.js ========================
/* =====================================================================
 * 特殊・魔法PvP  07_modes.js
 *   3つのバトルモード
 *     ranked : ランクマッチ(1vs1)  参加→マッチング→カウントダウン→勝敗でポイント&コイン
 *     brawl  : 大乱闘(全員参加のフリーアリーナ)  キルでコイン(連続キルボーナス)
 *     colosseum : コロシアム(ソロ可)  ウェーブ連戦 → 3ウェーブごとにボス。敵は進むほど強く、コインも増える。
 *                 いつでも退出でき、稼いだコインと最高到達ウェーブはそのまま持ち帰れる。ダミーでの試し撃ちも兼ねる。
 *   P.mode = 'lobby' | 'ranked' | 'brawl' | 'colosseum'   (colosseum で P.col があれば連戦中、無ければ練習場)
 *   PvPダメージが通るのは「大乱闘の参加者同士」と「ランクマッチの対戦相手同士(開始後)」だけ。
 * ===================================================================== */

var Mode = { queue: [], matches: [], tickN: 0, venueAt: 0 };

Mode.NAMES = { lobby: 'ロビー', ranked: 'ランクマッチ', brawl: '大乱闘', colosseum: 'コロシアム' };

/* ---------------------------------------------------------------------
 * 判定
 * ------------------------------------------------------------------- */
Mode.pvpOk = function (a, b) {
  var Pa = Players[a], Pb = Players[b];
  if (!Pa || !Pb) return false;
  if (Pa.mode === 'brawl' && Pb.mode === 'brawl') return true;
  if (Pa.mode === 'ranked' && Pb.mode === 'ranked' && Pa.match && Pa.match === Pb.match && Pa.match.state === 'fight') return true;
  return false;
};

/* 照準/範囲の対象に入れてよいか(t は Eng.snap の要素) */
Mode.targetOk = function (src, t) {
  var S = Players[src];
  if (!S) return true;                       // 発信元がモブ
  if (t.isP) return Mode.pvpOk(src, t.id);
  return S.mode !== 'lobby';
};

/* ---------------------------------------------------------------------
 * 位置
 * ------------------------------------------------------------------- */
Mode.spot = function (mode) {
  var C = CFG.MODE.BRAWL, a;
  if (mode === 'brawl') {
    a = U.rand(0, Math.PI * 2);
    var rr = U.rand(4, C.r - 5);
    return [C.x + 0.5 + Math.cos(a) * rr, C.y + 1, C.z + 0.5 + Math.sin(a) * rr];
  }
  return [CFG.ARENA.x + 0.5, CFG.ARENA.y + 1, CFG.ARENA.z + 0.5];
};

Mode.protect = function (id, ms) {
  Status.get(id).invuln = U.now() + ms;
};

Mode.fresh = function (P) {
  Game.resetStatus(P.id);
  P.cd = {};
  A.healFull(P.id);
  Eng.applyEffects(P.id);
  UI.render(P);
};

/* ---------------------------------------------------------------------
 * モード切替(離脱処理を一箇所に集約)
 * ------------------------------------------------------------------- */
Mode.leave = function (P) {
  var qi = Mode.queue.indexOf(P.id);
  if (qi >= 0) Mode.queue.splice(qi, 1);
  P.queued = false;
  if (P.match && P.match.state !== 'done') Mode.endMatch(P.match, P.match.a === P.id ? P.match.b : P.match.a, false, true);
  P.match = null;
  Colo.end(P);
  P.streak = 0;
};

/* mode を変更(ロビー以外へ移る時は呼び出し側が移動する) */
Mode.set = function (P, mode) {
  if (P.mode !== mode || mode === 'lobby') Mode.leave(P);
  P.mode = mode;
  P.lockUntil = 0;
  UI.render(P);
  UI.shopBuild(P, CFG.SHOP.CAT.battle);
};

Mode.requireLobby = function (P) {
  if (P.mode !== 'lobby' || P.queued) {
    A.fly(P.id, 'まずロビーへ戻ってください (!lobby)', '#ff9a9a', 1200);
    return false;
  }
  return true;
};

/* ---------------------------------------------------------------------
 * 大乱闘
 * ------------------------------------------------------------------- */
Mode.joinBrawl = function (P) {
  if (P.mode === 'brawl') { A.fly(P.id, 'すでに大乱闘に参加中', '#aaaaaa', 800); return false; }
  if (P.mode !== 'lobby' || P.queued) Game.toLobby(P.id);
  Mode.set(P, 'brawl');
  A.setPos(P.id, Mode.spot('brawl'));
  A.stop(P.id);
  Mode.fresh(P);
  Mode.protect(P.id, 3000);
  A.fly(P.id, '大乱闘！ キル1つにつき コイン獲得', '#ff9a60', 1400);
  A.msg(P.id, '[大乱闘] 全員が敵。倒すとコイン(連続キルでボーナス)。倒されるとロビーへ戻る', '#ffcc88');
  return true;
};

/* ---------------------------------------------------------------------
 * コロシアム: ウェーブ連戦 → ボス戦
 *   P.col = { wave, state:'prep'|'fight', nextAt, mobs:[], earned, spawnFail }
 * ------------------------------------------------------------------- */
var Colo = {};

Colo.isBoss = function (w) { return w % CFG.COLOSSEUM.BOSS_EVERY === 0; };

/* ウェーブ n の敵が使う技ランクの上限(0=C .. 4=SS)。ボス戦は一段上 */
Colo.rankMax = function (w, boss) {
  return U.clamp(Math.floor((w - 1) / 3) + (boss ? 1 : 0), 0, RANK_ORDER.length - 1);
};

/* ウェーブ n の編成: [{ role:'grunt'|'elite'|'boss', hpMul, atkMul }]  (種類を変えて飽きさせない) */
Colo.compose = function (w) {
  var C = CFG.COLOSSEUM, out = [], i;
  var base = U.clamp(2 + Math.floor((w - 1) / 2), 2, 5);
  var add = function (role, n, hpMul, atkMul) { for (var k = 0; k < n; k++) out.push({ role: role, hpMul: hpMul, atkMul: atkMul }); };
  if (Colo.isBoss(w)) {
    out.push({ role: 'boss', hpMul: 1, atkMul: 1 });
    add('grunt', U.clamp(Math.floor(w / C.BOSS_EVERY) - 1, 0, 3), 0.8, 1);          // 取り巻き(ウェーブが進むほど増える)
    return { pattern: 'boss', list: out.slice(0, C.MAX_MOBS) };
  }
  var pats = ['swarm', 'duo', 'mixed', 'elite'];
  var pat = w === 1 ? 'swarm' : pats[(w + U.irand(0, 3)) % pats.length];
  if (pat === 'swarm') add('grunt', base + 1, 0.6, 0.9);                                   // 小物の群れ
  else if (pat === 'duo') add('elite', 2, 1.4, 1.15);                                      // 精鋭2体
  else if (pat === 'mixed') { add('grunt', base - 1, 0.9, 1); add('elite', 1, 1.5, 1.2); } // 混成
  else { add('elite', 1, 2.2, 1.3); add('grunt', base - 1, 0.8, 1); }                      // 精鋭1+お供
  return { pattern: pat, list: out.slice(0, C.MAX_MOBS) };
};

Colo.PAT_NAME = { swarm: '群れ', duo: '精鋭ペア', mixed: '混成部隊', elite: '精鋭+お供', boss: 'ボス戦' };

Colo.spec = function (w, e) {
  var C = CFG.COLOSSEUM, boss = e.role === 'boss', n = w - 1;
  var hp = boss ? C.BOSS_HP * (1 + C.BOSS_HP_PER_WAVE * n) : (e.role === 'elite' ? C.ELITE_HP : C.GRUNT_HP) * (1 + C.HP_PER_WAVE * n) * e.hpMul;
  var atk = (C.ATK_BASE + C.ATK_PER_WAVE * w) * e.atkMul * (boss ? 1.15 : 1);
  var def = (C.DEF_BASE + C.DEF_PER_WAVE * w) * (boss ? 1.2 : 1);
  var reward = boss ? 150 + 50 * w : (e.role === 'elite' ? 35 + 9 * w : 20 + 6 * w);
  var gap = boss ? Math.max(1100, 2100 - 60 * w) : Math.max(1500, 3500 - 90 * w);
  return {
    hp: Math.round(hp), reward: Math.round(reward),
    stats: { hp: 100, atk: atk, spa: atk, mag: atk, def: def, spd: 100 },
    ai: { rankMax: Colo.rankMax(w, boss), powMult: Math.min(1.5, 0.6 + 0.03 * w) * (boss ? 1.1 : 1), gapMs: gap, range: C.ATK_RANGE, boss: boss }
  };
};

/* 練習場(ダミー)へ。連戦は始めない */
Mode.toPractice = function (P) {
  if (P.mode !== 'colosseum') { Mode.leave(P); Game.toArena(P.id); }
  else Colo.end(P);
  UI.render(P);
};

/* コロシアム開始(ウェーブ1から)。すでに連戦中なら false */
Mode.startColosseum = function (P) {
  if (P.queued || P.mode === 'ranked') { A.fly(P.id, 'ランクマッチ中/待機中は挑戦できません', '#ff9a9a', 1200); return false; }
  if (P.col) { A.fly(P.id, 'すでにコロシアム挑戦中(退出: ロビーへ戻る)', '#aaaaaa', 900); return false; }
  if (P.mode !== 'colosseum') { Mode.leave(P); Game.toArena(P.id); }
  var Ar = CFG.ARENA;
  Mode.fresh(P);
  A.setPos(P.id, [Ar.x - 6 + 0.5, Ar.y + 1, Ar.z + 0.5]);
  A.stop(P.id);
  Mode.protect(P.id, 2500);
  P.col = { wave: 1, state: 'prep', nextAt: U.now() + 2500, mobs: [], earned: 0, spawnFail: 0 };
  A.fly(P.id, 'コロシアム開始！', '#ffcc88', 1400);
  A.msg(P.id, '[コロシアム] ウェーブ連戦。' + CFG.COLOSSEUM.BOSS_EVERY + 'ウェーブごとにボス。進むほど敵が強くなりコインも増える。' +
    'いつでも退出OK(稼いだコインと最高W' + P.bestWave + 'はそのまま持ち帰れる): ホットバー7番 / !exit', '#ffcc88');
  return true;
};

Colo.spawnWave = function (P) {
  var c = P.col, w = c.wave, comp = Colo.compose(w), Ar = CFG.ARENA, made = [], i;
  for (i = 0; i < comp.list.length; i++) {
    var e = comp.list[i], sp = Colo.spec(w, e), ty = TYPE_BY_ID[U.pick(TYPE_IDS)];
    var ang = U.rand(0, Math.PI * 2), rr = e.role === 'boss' ? 7 : U.rand(6, 10);
    var role = e.role === 'boss' ? '【BOSS】' : (e.role === 'elite' ? '精鋭' : '');
    var m = Mobs.spawn({
      kind: e.role === 'boss' ? 'boss' : 'cpu', type: ty.id, owner: P.id, once: true, run: c, role: e.role,
      pos: [Ar.x + 0.5 + Math.cos(ang) * rr, Ar.y + 1, Ar.z + 0.5 + Math.sin(ang) * rr],
      hp: sp.hp, stats: sp.stats, reward: sp.reward, ai: sp.ai, label: 'W' + w + ' ' + role + ty.name
    });
    if (m.id) made.push(m); else Mobs.drop(m);
  }
  c.mobs = made;
  if (!made.length) { c.spawnFail++; c.nextAt = U.now() + 3000; return; }
  c.spawnFail = 0; c.state = 'fight';
  if (w > P.bestWave) { P.bestWave = w; Store.touch(P); }
  var boss = Colo.isBoss(w);
  A.fly(P.id, boss ? 'WAVE ' + w + '  BOSS出現！' : 'WAVE ' + w + '  ' + Colo.PAT_NAME[comp.pattern], boss ? '#ff6060' : '#ffe070', 1600);
  A.msg(P.id, '[コロシアム] WAVE ' + w + (boss ? ' ★ボス戦' : '') + ' (' + Colo.PAT_NAME[comp.pattern] + ') 敵' + made.length + '体: ' +
    made.map(function (m) { return TYPE_BY_ID[m.type].name; }).join('・') + ' / 最高到達 W' + P.bestWave, boss ? '#ff9090' : '#ffcc88');
};

Colo.update = function (P) {
  var c = P.col, t = U.now();
  if (!c) return;
  if (c.state === 'prep') {
    if (t < c.nextAt) return;
    if (c.spawnFail >= 3) { A.msg(P.id, '[コロシアム] 敵を出現できません。退出します', '#ff9a9a'); Game.toLobby(P.id); return; }
    Colo.spawnWave(P);
    return;
  }
  var alive = 0;
  for (var i = 0; i < c.mobs.length; i++) if (!c.mobs[i].gone && !c.mobs[i].dead) alive++;
  if (alive > 0) return;
  /* ウェーブクリア */
  var w = c.wave, boss = Colo.isBoss(w), bonus = 25 + 8 * w + (boss ? 100 : 0);
  Eco.add(P, bonus); c.earned += bonus;
  A.fly(P.id, 'WAVE ' + w + ' クリア！ +' + bonus + 'コイン', '#ffe070', 1500);
  A.msg(P.id, '[コロシアム] WAVE ' + w + ' クリア！ ボーナス +' + bonus + ' / 今回の獲得 ' + c.earned + 'コイン(所持 ' + Eco.fmt(P.coins) + ')。次は WAVE ' + (w + 1) +
    (Colo.isBoss(w + 1) ? ' ★ボス戦' : '') + '。退出するなら 7番/!exit', '#ffe070');
  var mx = A.maxHealth(P.id);
  A.hpChange(P.id, mx * CFG.COLOSSEUM.HEAL_ON_CLEAR, P.id);
  c.wave = w + 1; c.state = 'prep'; c.nextAt = t + CFG.COLOSSEUM.PREP_MS; c.mobs = [];
};

/* 連戦を終える(退出/死亡/モード変更/離脱の全経路で呼ばれる)。獲得コインは既に加算済みなのでそのまま残る */
Colo.end = function (P) {
  var c = P.col;
  if (!c) return;
  for (var i = 0; i < c.mobs.length; i++) Mobs.drop(c.mobs[i]);
  P.col = null;
  Store.touch(P);
  A.msg(P.id, '[コロシアム] 終了  到達 WAVE ' + c.wave + ' / 最高到達 W' + P.bestWave + ' / 今回の獲得 ' + c.earned + 'コイン → 所持 ' + Eco.fmt(P.coins) + '（すべて持ち帰り）', '#ffcc88');
};

/* モブ撃破: 報酬は倒した本人へ */
Mode.onMobDie = function (m, src) {
  var P = src ? Players[src] : null;
  if (!P || m.reward <= 0) return;
  Eco.add(P, m.reward);
  P.cpuWins++;
  if (P.col && m.run === P.col) P.col.earned += m.reward;
  A.msg(P.id, '[コロシアム] ' + m.label + ' を撃破！ +' + m.reward + 'コイン (所持 ' + Eco.fmt(P.coins) + ')', '#ffe070');
  A.fly(P.id, '+' + m.reward + ' コイン', '#ffe070', 900);
};

/* ---------------------------------------------------------------------
 * ランクマッチ(1vs1)
 * ------------------------------------------------------------------- */
Mode.enterQueue = function (P) {
  if (P.queued) { A.fly(P.id, 'すでにマッチング待機中', '#aaaaaa', 800); return false; }
  if (P.mode !== 'lobby') Game.toLobby(P.id);
  P.queued = true;
  P.queuedAt = U.now();
  Mode.queue.push(P.id);
  A.fly(P.id, 'ランクマッチ: 対戦相手を探しています…', '#9fd0ff', 1400);
  A.msg(P.id, '[ランクマッチ] 待機中(' + Rank.label(P.pts) + ')。ロビーで待てます。一人ならコロシアムでコイン稼ぎ！ 取り消し: !cancel', '#9fd0ff');
  return true;
};

Mode.cancelQueue = function (P) {
  if (!P.queued) return false;
  var qi = Mode.queue.indexOf(P.id);
  if (qi >= 0) Mode.queue.splice(qi, 1);
  P.queued = false;
  if (!Game.inLobby(P.id)) Game.toLobby(P.id);       // コードブロックで会場に入って待っていた場合はロビーへ戻す
  A.fly(P.id, 'マッチングを取り消した', '#aaaaaa', 800);
  return true;
};

Mode.makeMatch = function (a, b) {
  var R = CFG.MODE.RANKED, t = U.now();
  var m = { a: a, b: b, state: 'count', t0: t, until: t + CFG.MODE.RANKED_COUNTDOWN_MS, end: 0, shown: -1 };
  Mode.matches.push(m);
  [a, b].forEach(function (id, k) {
    var P = Players[id], Q = Players[k === 0 ? b : a];
    P.queued = false;
    var qi = Mode.queue.indexOf(id);
    if (qi >= 0) Mode.queue.splice(qi, 1);
    Colo.end(P);
    P.mode = 'ranked';
    P.match = m;
    P.lockUntil = m.until;
    Mode.fresh(P);
    A.setPos(id, [R.x + 0.5 + (k === 0 ? -8 : 8), R.y + 1, R.z + 0.5]);
    A.stop(id);
    Mode.protect(id, CFG.MODE.RANKED_COUNTDOWN_MS + 500);
    A.msg(id, '[ランクマッチ] 対戦相手: ' + A.name(Q.id) + ' (' + Rank.name(Q.pts) + ')  ／ 制限時間 ' + (CFG.MODE.RANKED_MAX_MS / 1000) + '秒(時間切れはHP割合で判定)', Rank.color(Q.pts));
  });
};

Mode.endMatch = function (m, winnerId, draw, forfeit) {
  if (m.state === 'done') return;
  m.state = 'done';
  m.end = U.now() + 3500;
  var ids = [m.a, m.b];
  ids.forEach(function (id) {
    var P = Players[id];
    if (!P) return;
    var opp = Players[id === m.a ? m.b : m.a];
    var outcome = draw ? 'draw' : (id === winnerId ? 'win' : 'lose');
    var r = Rank.apply(P, outcome, opp ? opp.pts : P.pts);
    var before = Rank.name(r.before), after = Rank.name(r.after);
    var head = outcome === 'win' ? '勝利！' : (outcome === 'lose' ? '敗北…' : '引き分け');
    A.fly(id, head + ' ' + (r.pts >= 0 ? '+' : '') + r.pts + 'pt  +' + r.coin + 'コイン', outcome === 'win' ? '#ffe070' : '#aaaaaa', 2200);
    A.msg(id, '[ランクマッチ] ' + head + (forfeit ? '(相手の離脱)' : '') + '  ' + (r.pts >= 0 ? '+' : '') + r.pts + 'pt / +' + r.coin + 'コイン  → ' + Rank.label(P.pts), Rank.color(P.pts));
    if (before !== after) {
      var up = r.after > r.before;
      A.broadcast('★ ' + A.name(id) + ' が ' + (up ? '昇格！ ' : '降格… ') + before + ' → ' + after, up ? Rank.color(P.pts) : '#aaaaaa');
    }
    P.lockUntil = 0;
    Store.touch(P);
  });
};

Mode.updateMatches = function () {
  var t = U.now(), i;
  for (i = Mode.matches.length - 1; i >= 0; i--) {
    var m = Mode.matches[i], Pa = Players[m.a], Pb = Players[m.b];
    if (m.state === 'done') {
      if (t >= m.end) {
        [m.a, m.b].forEach(function (id) {
          var P = Players[id];
          if (P && P.match === m) { P.match = null; if (P.mode === 'ranked') Game.toLobby(id); }
        });
        Mode.matches.splice(i, 1);
      }
      continue;
    }
    if (!Pa || !Pb || Pa.mode !== 'ranked' || Pb.mode !== 'ranked') {          // どちらかが離脱/移動
      Mode.endMatch(m, Pa && Pa.mode === 'ranked' ? m.a : m.b, false, true);
      continue;
    }
    if (m.state === 'count') {
      var left = Math.ceil((m.until - t) / 1000);
      if (left !== m.shown) {
        m.shown = left;
        if (left > 0) { A.fly(m.a, String(left), '#ffe070', 600); A.fly(m.b, String(left), '#ffe070', 600); }
      }
      if (t >= m.until) {
        m.state = 'fight';
        m.fightAt = t;
        A.fly(m.a, 'FIGHT!', '#ff7070', 900); A.fly(m.b, 'FIGHT!', '#ff7070', 900);
      }
      continue;
    }
    var la = Ent.alive(m.a), lb = Ent.alive(m.b);
    if (!la || !lb) {
      if (!la && !lb) Mode.endMatch(m, null, true);
      else Mode.endMatch(m, la ? m.a : m.b, false);
    } else if (t - m.fightAt >= CFG.MODE.RANKED_MAX_MS) {
      var ha = Ent.hpRatio(m.a), hb = Ent.hpRatio(m.b);
      if (Math.abs(ha - hb) < 0.02) Mode.endMatch(m, null, true);
      else Mode.endMatch(m, ha > hb ? m.a : m.b, false);
    }
  }
};

/* 待機列のマッチング: ランクが近い順に2人ずつ */
Mode.matchmake = function () {
  var q = Mode.queue.filter(function (id) { return Players[id] && Players[id].queued; });
  if (q.length < 2) return;
  q.sort(function (x, y) { return Players[x].pts - Players[y].pts; });
  var i = 0;
  while (i + 1 < q.length) { Mode.makeMatch(q[i], q[i + 1]); i += 2; }
};

/* ---------------------------------------------------------------------
 * キー入力: キル/撃破
 * ------------------------------------------------------------------- */
Mode.onKill = function (src, id) {
  var S = Players[src], V_ = Players[id];
  if (V_) V_.streak = 0;
  if (!S || !V_) return;
  if (S.mode === 'brawl' && V_.mode === 'brawl') {
    S.streak = (S.streak || 0) + 1;
    S.kills++;
    var bonus = Math.min(6, S.streak - 1) * CFG.MODE.BRAWL_STREAK_BONUS;
    var coin = CFG.MODE.BRAWL_KILL_COIN + bonus;
    Eco.add(S, coin);
    A.fly(src, 'KILL +' + coin + 'コイン' + (S.streak > 1 ? '  ' + S.streak + '連続！' : ''), '#ffe070', 1200);
    A.msg(src, '[大乱闘] ' + A.name(id) + ' を撃破 +' + coin + 'コイン (所持 ' + Eco.fmt(S.coins) + ')', '#ffe070');
  }
};

/* ---------------------------------------------------------------------
 * 毎tick(6tickごと)
 * ------------------------------------------------------------------- */
Mode.update = function () {
  Mode.tickN++;
  if (Mode.tickN % 6 !== 0) return;
  safe(Mode.matchmake, null, 'matchmake');
  safe(Mode.updateMatches, null, 'matches');
  /* 持ち主が居なくなった/モードを抜けたCPUを片付ける */
  for (var i = Mobs.list.length - 1; i >= 0; i--) {
    var m = Mobs.list[i];
    if (m.once && (!m.owner || !Players[m.owner] || Players[m.owner].mode !== 'colosseum' || Players[m.owner].col !== m.run)) Mobs.drop(m);
  }
  for (var id in Players) if (Players[id].col) safe(function () { Colo.update(Players[id]); }, null, 'colo');
  if (U.now() - Mode.venueAt >= CFG.VENUE.DETECT_MS) { Mode.venueAt = U.now(); safe(Mode.venueWatch, null, 'venue'); }
};

/* ---------------------------------------------------------------------
 * 会場の自動検知(コードブロック連携)
 *   ロビーのコードブロックで 会場の座標(CFG.VENUE のコメント参照)へテレポートしてきた「ロビー状態」のプレイヤーを
 *   検知して、その会場のモードを即開始する。
 * ------------------------------------------------------------------- */
Mode.venues = function () {
  var Ar = CFG.ARENA, B = CFG.MODE.BRAWL, R = CFG.MODE.RANKED;
  return [
    { id: 'colosseum', c: [Ar.x, Ar.y + 1, Ar.z], start: function (P) { return Mode.startColosseum(P); } },
    { id: 'brawl',     c: [B.x, B.y + 1, B.z],    start: function (P) { return Mode.joinBrawl(P); } },
    { id: 'ranked',    c: [R.x, R.y + 1, R.z],    start: function (P) { return Mode.enterQueue(P); } }
  ];
};

Mode.venueWatch = function () {
  var vs = Mode.venues(), t = U.now(), R = CFG.VENUE.R;
  for (var id in Players) {
    var P = Players[id];
    if (P.mode !== 'lobby' || P.queued || P.dead || t < (P.venueCool || 0)) continue;
    var p = A.pos(id);
    if (!p) continue;
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      if (V.dist2(p, v.c) <= R && Math.abs(p[1] - v.c[1]) <= 6) {
        P.venueCool = t + 3000;
        A.fly(id, Mode.NAMES[v.id] + 'へ入場', '#ffe070', 800);
        v.start(P);
        break;
      }
    }
  }
};

// ======================== 08_ui.js ========================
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
  var mv0 = Moves.byId[mid], lv = Moves.lvOf(P, mid), mv = Moves.at(mv0, lv);
  var rem = Math.ceil(((P.cd[mid] || 0) - t) / 1000);
  var amt = rem > 0 ? Math.min(rem, 64) : 1;
  var name = (slot + 1) + ':' + mv.name + ' [' + mv.rank + '] Lv' + lv + (rem > 0 ? ' CT' + rem : '');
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
  var s, T = TYPE_BY_ID[P.type], lobby = P.mode === 'lobby';
  for (s = 0; s < CFG.SKILL_SLOTS; s++) UI.drawMove(P, s);
  UI.put(P, 5, CFG.ITEM.info, 1, T.name + ' | ' + Eco.fmt(P.coins) + 'コイン | ' + Rank.name(P.pts),
    'モード: ' + Mode.NAMES[P.mode] + ' | パッシブ【' + T.passive.name + '】' + T.passive.desc + ' | 右クリックで詳細をチャットに表示');
  if (lobby) {
    UI.put(P, 6, CFG.ITEM.warp, 1, 'コロシアムに挑戦 (最高W' + P.bestWave + ')', '右クリックで1人でも遊べるウェーブ連戦へ。3ウェーブごとにボス。いつでも退出OK');
    UI.put(P, 7, CFG.ITEM.warp, 1, '大乱闘に参加', '全員が敵のフリーアリーナ。キルでコイン');
    UI.put(P, 9, CFG.ITEM.warp, 1, P.queued ? 'ランクマッチ待機中…(右クリックで取消)' : 'ランクマッチに参加', '1vs1 / 現在 ' + Rank.label(P.pts));
  } else {
    UI.put(P, 6, CFG.ITEM.warp, 1,
      P.mode === 'ranked' ? '降参してロビーへ(2回押す)' : (P.col ? 'コロシアム退出 (W' + P.col.wave + ' 獲得' + P.col.earned + 'c)' : 'ロビーへ戻る'),
      P.col ? '右クリックでいつでも退出。稼いだコインと最高ウェーブはそのまま持ち帰れる' : '右クリックでロビーへ');
    if (CFG.TEST_MODE) UI.put(P, 7, CFG.ITEM.ui, 1, '[テスト] CTを全てリセット', '右クリックで全技のクールタイムを0に');
    else A.clearSlot(P.id, 7);
    A.clearSlot(P.id, 9);
  }
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.menu, 1, 'メニュー (Bキー / 右クリック)', 'バトル / ガチャ / 技強化 / 編成 / ステータス / タイプ');
};

UI.renderMain = function (P) {
  UI.clear(P, 0, 9);
  UI.put(P, 0, CFG.ITEM.ui, 1, '技の編成', '所持技から5枠に自由にセット');
  UI.put(P, 1, CFG.ITEM.ui, 1, 'ステータス振り (合計' + CFG.STAT_TOTAL + 'pt)', '6ステータスを自由に配分');
  UI.put(P, 2, CFG.ITEM.ui, 1, 'タイプ選択 (現在:' + TYPE_BY_ID[P.type].name + ')', 'ロビー(安全地帯)でのみ変更可');
  UI.put(P, 3, CFG.ITEM.info, 1, '所持技の一覧をチャットに出す', '!moves でも可。ガチャ/強化/バトルは Bキー か !gacha !up !battle');
  UI.put(P, 4, CFG.ITEM.info, 1, 'ヘルプ', '!help でも可');
  UI.put(P, 5, CFG.ITEM.warp, 1, 'ロビーへ移動', '安全地帯');
  UI.put(P, 6, CFG.ITEM.warp, 1, '練習場へ移動', '試し撃ち用ダミーあり(コロシアム会場)');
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
  var d = Moves.defaultLoadout(P.type, P.moves);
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
    if (P.mode === 'lobby') {
      if (slot === 6) Mode.startColosseum(P);
      else if (slot === 7) Mode.joinBrawl(P);
      else if (slot === 9) { if (P.queued) { Mode.cancelQueue(P); UI.render(P); } else Mode.enterQueue(P); UI.render(P); }
      return;
    }
    if (slot === 6) {
      var t0 = U.now();
      if (P.mode === 'ranked' && P.match && P.match.state !== 'done' && !(P.leaveAt > t0)) {
        P.leaveAt = t0 + 3000;
        A.fly(id, 'ランクマッチ中！ もう一度押すと降参(敗北)', '#ff9a9a', 1500);
        return;
      }
      Game.toLobby(id);
      return;
    }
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
    '1〜5番=技(選んで右クリックで発動)。★Bキー(ショップ画面)= バトル / ガチャ / 技強化 / 編成 / ステータス / タイプ。',
    'バトル: ランクマッチ(1vs1・ランク制) / 大乱闘(キルでコイン) / コロシアム(ソロOK・ウェーブ連戦→ボス・いつでも退出)。コインはバトルで稼いで ガチャ・技強化 に使う。',
    '!battle !ranked !brawl !col(コロシアム) !exit(退出) !cancel / !gacha <move|magic|mix> [10] / !up <枠1-5> / !coin / !rank / !save',
    '!menu = Bキーと同じ画面 / !hotbar = ホットバー型メニュー(予備)' + (CFG.MENU_LOBBY_ONLY ? ' / 変更はロビーで' : ''),
    '!status 状態  !stat <hp|atk|spa|mag|def|spd> <値>  !preset <balance|phys|spec|magic|tank|speed>',
    '!type <タイプ名>  !moves [タイプ/種別]  !equip <枠1-5> <技ID>  !lobby  !arena',
    '合計' + CFG.STAT_TOTAL + 'ptを6ステータスに自由配分。タイプ一致の技は威力1.5倍、相性は抜群2倍/半減0.5倍(無効なし)。'
  ];
  if (CFG.TEST_MODE) lines.push('テスト: !cd (CT全リセット)  !dummies  !mesh  !debug  !clear  !give <コイン>  !load <セーブコード>');
  for (var i = 0; i < lines.length; i++) A.msg(id, lines[i], '#cfe8ff');
};

UI.printStatus = function (id) {
  var P = Players[id];
  if (!P) return;
  var T = TYPE_BY_ID[P.type];
  A.msg(id, '== ステータス ==  タイプ: ' + T.name + ' / パッシブ「' + T.passive.name + '」' + T.passive.desc, T.color);
  A.msg(id, STAT_KEYS.map(function (k) { return STAT_LABEL[k] + ' ' + P.stats[k]; }).join(' / ') + '  (プール ' + StatUtil.pool(P.stats) + ')', '#ffffff');
  A.msg(id, 'コイン ' + Eco.fmt(P.coins) + ' / ランク ' + Rank.label(P.pts) + ' / ' + P.wins + '勝' + P.losses + '敗 / キル' + P.kills + ' / コロシアム最高W' + P.bestWave + '・撃破' + P.cpuWins + ' / 所持技' + P.moves.length + ' / ガチャ' + P.pulls + '回', Rank.color(P.pts));
  for (var i = 0; i < CFG.SKILL_SLOTS; i++) {
    var mv = P.slots[i] ? Moves.at(Moves.byId[P.slots[i]], Lv.get(P, P.slots[i])) : null;
    A.msg(id, '枠' + (i + 1) + ': ' + (mv ? 'Lv' + Lv.get(P, mv.id) + ' ' + moveLine(mv) : '(空)'), mv ? TYPE_BY_ID[mv.type].color : '#888888');
  }
};

UI.printSave = function (id) {
  var P = Players[id];
  if (!P) return;
  Store.save(P, true);
  A.msg(id, 'セーブコード(コイン/所持技/技Lv/タイプ/配分/ランク): ' + Store.encode(P), '#cfe8ff');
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
  else if (cmd === 'lobby') {
    if (P.mode === 'ranked' && P.match && P.match.state !== 'done' && !(P.leaveAt > U.now())) { P.leaveAt = U.now() + 3000; A.msg(id, 'ランクマッチ中です。もう一度 !lobby で降参(敗北)', '#ff9a9a'); }
    else Game.toLobby(id);
  }
  else if (cmd === 'arena' || cmd === 'practice') { Mode.leave(P); Game.toArena(id); }
  else if (cmd === 'battle') {
    A.msg(id, '== バトルモード ==  !ranked ランクマッチ(1vs1)  /  !brawl 大乱闘  /  !col コロシアム(ソロOK・退出 !exit)  /  !arena 練習場', '#ffe070');
  }
  else if (cmd === 'ranked') { if (!Mode.enterQueue(P)) { /* メッセージ済み */ } UI.render(P); }
  else if (cmd === 'cancel') { if (!Mode.cancelQueue(P)) A.msg(id, '待機していません', '#aaaaaa'); UI.render(P); }
  else if (cmd === 'brawl') Mode.joinBrawl(P);
  else if (cmd === 'col' || cmd === 'colosseum' || cmd === 'coliseum') Mode.startColosseum(P);
  else if (cmd === 'exit' || cmd === 'quit') {
    if (P.mode === 'lobby' && !P.queued) A.msg(id, 'いまはロビーです', '#aaaaaa');
    else if (P.mode === 'ranked') A.msg(id, 'ランクマッチ中は !lobby を2回押すと降参', '#ff9a9a');
    else Game.toLobby(id);
  }
  else if (cmd === 'coin' || cmd === 'coins') A.msg(id, 'コイン ' + Eco.fmt(P.coins) + ' / ガチャ: 技' + CFG.ECON.GACHA.move.cost + ' 魔法' + CFG.ECON.GACHA.magic.cost + ' ミックス' + CFG.ECON.GACHA.mix.cost, '#ffe070');
  else if (cmd === 'rank') A.msg(id, 'ランク ' + Rank.label(P.pts) + ' / ' + P.wins + '勝' + P.losses + '敗', Rank.color(P.pts));
  else if (cmd === 'gacha') {
    var gk = (args[0] || '').toLowerCase();
    if (!CFG.ECON.GACHA[gk]) A.msg(id, '使い方: !gacha <move|magic|mix> [10]   move=技(物理/特殊) magic=魔法 mix=両方', '#ff9a9a');
    else {
      var gr = Gacha.pull(P, gk, args[1] === '10' ? 10 : 1);
      if (!gr.ok) A.msg(id, gr.msg, '#ff9a9a'); else { Gacha.announce(P, gr); UI.render(P); }
    }
  }
  else if (cmd === 'up') {
    var us = parseInt(args[0], 10) - 1;
    if (!(us >= 0 && us < CFG.SKILL_SLOTS)) A.msg(id, '使い方: !up <枠1-5>  (編成中の技を強化)', '#ff9a9a');
    else if (!P.slots[us]) A.msg(id, 'その枠は空です', '#ff9a9a');
    else { var ur2 = Lv.up(P, P.slots[us]); A.msg(id, ur2.msg, ur2.ok ? '#ffe070' : '#ff9a9a'); UI.render(P); }
  }
  else if (cmd === 'save') UI.printSave(id);
  else if (cmd === 'load' && CFG.TEST_MODE) {
    if (Store.decode(P, args.join(' '))) { Store.touch(P); UI.render(P); UI.shopBuild(P); A.msg(id, 'セーブコードを読み込んだ', '#ffe070'); }
    else A.msg(id, 'セーブコードが不正です', '#ff9a9a');
  }
  else if (cmd === 'give' && CFG.TEST_MODE) { Eco.add(P, parseInt(args[0], 10) || 1000); UI.render(P); A.msg(id, 'コイン ' + Eco.fmt(P.coins), '#ffe070'); }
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
/* ショップのドロップダウン用ラベル。同名の技(例: フロストノヴァ=特殊/魔法)は タイプ+分類 を付けて区別する */
UI._dup = null;
UI.moveLabel = function (mv) {
  if (!UI._dup) {
    var cnt = {};
    Moves.list.forEach(function (m) { cnt[m.name] = (cnt[m.name] || 0) + 1; });
    UI._dup = cnt;
  }
  return '[' + mv.rank + ']' + mv.name + (UI._dup[mv.name] > 1 ? '・' + TYPE_BY_ID[mv.type].name + CATS[mv.cat].name : '');
};
UI.STEP_OPTS = ['+1', '+5', '+10', '+25', '+50', '-1', '-5', '-10', '-25', '-50'];

UI.lvLabel = function (P, mid) {
  var mv = Moves.byId[mid], lv = Lv.get(P, mid);
  return '[' + mv.rank + ']' + mv.name + ' Lv' + lv + '→' + (lv + 1) + ' (' + Lv.cost(P, mid) + 'c)';
};

UI.shopInit = function () {
  if (UI.shopReady || !A.has('createShopItemForPlayer')) return;
  UI.shopReady = true;
  var C = CFG.SHOP.CAT;
  A.shopCategory(C.battle, { customTitle: 'バトル', sortPriority: 70, description: 'ランクマッチ / 大乱闘 / コロシアム(ソロ可)' });
  A.shopCategory(C.gacha,  { customTitle: 'ガチャ', sortPriority: 60, description: 'コインで技・魔法を入手' });
  A.shopCategory(C.up,     { customTitle: '技強化', sortPriority: 50, description: 'コインで技Lv1〜5' });
  A.shopCategory(C.moves,  { customTitle: '技の編成', sortPriority: 40, description: '所持技から5枠にセット' });
  A.shopCategory(C.stats,  { customTitle: 'ステータス', sortPriority: 30, description: '合計' + CFG.STAT_TOTAL + 'ptを自由に配分' });
  A.shopCategory(C.type,   { customTitle: 'タイプ', sortPriority: 20, description: 'タイプを選ぶ(ロビーのみ)' });
  A.shopCategory(C.info,   { customTitle: '情報', sortPriority: 10, description: '状態 / ヘルプ / セーブコード' });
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

  var coinLine = '所持コイン ' + Eco.fmt(P.coins);

  if (!only || only === C.battle) {
    var nq = Mode.queue.length, nb = 0, pid;
    for (pid in Players) if (Players[pid].mode === 'brawl') nb++;
    put(C.battle, 'b_ranked', {
      image: img, customTitle: 'ランクマッチ(1vs1) : ' + Rank.label(P.pts), sortPriority: 100, canBuy: true,
      buyButtonText: P.queued ? '取り消す' : '参加する',
      description: '木→石→鉄→金→ダイヤ→ムーンオーブ(各Ⅰ〜Ⅲ)。勝利 +' + CFG.MODE.RANKED_WIN.pts + 'pt/+' + CFG.MODE.RANKED_WIN.coin + 'コイン、敗北 ' +
        CFG.MODE.RANKED_LOSE.pts + 'pt/+' + CFG.MODE.RANKED_LOSE.coin + 'コイン。待機中 ' + nq + '人 / 戦績 ' + P.wins + '勝' + P.losses + '敗\n' +
        (P.queued ? '★ 対戦相手を探しています' : '参加するとロビーで待機→相手が見つかり次第カウントダウン開始')
    });
    put(C.battle, 'b_brawl', {
      image: img, customTitle: '大乱闘(全員参加)', sortPriority: 90, canBuy: true, buyButtonText: '参加する',
      description: '全員が敵のフリーアリーナ。キル +' + CFG.MODE.BRAWL_KILL_COIN + 'コイン(連続キルでボーナス)。参加中 ' + nb + '人 / 通算キル ' + P.kills + '\n倒されるとロビーへ戻る'
    });
    put(C.battle, 'b_col', {
      image: img, customTitle: 'コロシアム(ソロOK) : 最高 W' + P.bestWave + (P.col ? ' / 挑戦中 W' + P.col.wave : ''), sortPriority: 80, canBuy: !P.col, buyButtonText: '挑戦する',
      description: 'タイプ持ちCPUとのウェーブ連戦。' + CFG.COLOSSEUM.BOSS_EVERY + 'ウェーブごとにボス戦。進むほど敵のHP・攻撃・技ランクが上がり、獲得コインも増える。\n' +
        'いつでも退出OK(稼いだコインと最高ウェーブはそのまま持ち帰り)。撃破数 ' + P.cpuWins
    });
    put(C.battle, 'b_dummy', {
      image: img, customTitle: '練習場(ダミーに試し撃ち)', sortPriority: 70, canBuy: true, buyButtonText: '移動する',
      description: '10タイプのダミーが居るコロシアム会場。報酬なし。ビルドの威力確認用' });
    put(C.battle, 'b_lobby', {
      image: img, customTitle: P.col ? 'コロシアムを退出してロビーへ' : 'ロビーへ戻る', sortPriority: 60, canBuy: true, buyButtonText: P.col ? '退出する' : '戻る',
      description: '現在: ' + Mode.NAMES[P.mode] + (P.col ? '  (W' + P.col.wave + ' / 今回の獲得 ' + P.col.earned + 'コイン → そのまま持ち帰れます)' : '') +
        (P.mode === 'ranked' ? '  ※ランクマッチ中は降参(敗北)になります' : '') });
  }

  if (!only || only === C.gacha) {
    var rates = RANK_ORDER.map(function (r) { return r + ' ' + CFG.ECON.RATE[r] + '%'; }).join(' / ');
    Gacha.kinds().forEach(function (kd, gi) {
      var g = CFG.ECON.GACHA[kd];
      put(C.gacha, 'g_' + kd, {
        image: img, customTitle: g.name + ' : ' + g.cost + 'コイン', sortPriority: 100 - gi, canBuy: true, buyButtonText: '引く',
        description: g.desc + '\n排出率 ' + rates + '\n10連は ' + g.ten + 'コイン(B以上1つ保証)。重複は技Lv+1(Lv5ならコイン還元)\n' + coinLine,
        userInput: { type: 'dropdown', dropdownOptions: ['1回 (' + g.cost + ')', '10連 (' + g.ten + ')'] }
      });
    });
  }

  if (!only || only === C.up) {
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var sm = P.slots[i] ? Moves.byId[P.slots[i]] : null;
      var slv = sm ? Lv.get(P, sm.id) : 0;
      put(C.up, 'u_slot_' + i, {
        image: img, sortPriority: 100 - i, canBuy: !!sm && slv < CFG.ECON.MAX_LV, buyButtonText: '強化',
        customTitle: sm ? '枠' + (i + 1) + ' ' + sm.name + ' Lv' + slv + (slv < CFG.ECON.MAX_LV ? ' → Lv' + (slv + 1) + ' (' + Lv.cost(P, sm.id) + 'c)' : ' (MAX)') : '枠' + (i + 1) + ' : (空)',
        description: sm ? Lv.effectText(sm, slv) + '\n威力+' + (CFG.ECON.LV_POWER * 100) + '% / CT-' + (CFG.ECON.LV_CT * 100) + '% / 魔法の効果時間+' + (CFG.ECON.LV_DUR * 100) + '% (Lvごと)\n' + coinLine : '技を編成してください'
      });
    }
    var cand = P.moves.filter(function (m) { return !Lv.isMax(P, m); });
    cand.sort(function (a, b) { return RANK_ORDER.indexOf(Moves.byId[b].rank) - RANK_ORDER.indexOf(Moves.byId[a].rank); });
    put(C.up, 'u_any', {
      image: img, customTitle: '所持技から選んで強化 (' + cand.length + '技)', sortPriority: 50, canBuy: cand.length > 0, buyButtonText: '強化',
      description: '強化できる技(最大Lv未満)の一覧。' + coinLine + '\n費用 = ランク基本額(C100/B200/A400/S800/SS1500) × 現在Lv',
      userInput: { type: 'dropdown', dropdownOptions: cand.length ? cand.slice(0, 70).map(function (m) { return UI.lvLabel(P, m); }) : ['(強化できる技なし)'] }
    });
  }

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
    /* 500技ぶんの選択肢は一度に送れないので、タイプで絞ったリスト(最大50技)から選ぶ */
    var ft = TYPE_BY_ID[P.ui.mvType] ? P.ui.mvType : P.type;
    var fl = P.moves.map(function (mid) { return Moves.byId[mid]; }).filter(function (m) { return m && m.type === ft; });
    fl.sort(function (a, b) { return RANK_ORDER.indexOf(b.rank) - RANK_ORDER.indexOf(a.rank); });
    var opts = fl.map(UI.moveLabel);
    put(C.moves, 'slot_filter', {
      image: img, customTitle: '① 表示するタイプ : ' + TYPE_BY_ID[ft].name + ' (所持' + fl.length + '/' + Moves.ofType(ft).length + '技)', sortPriority: 110, canBuy: true, buyButtonText: '切替',
      description: '下の各枠の選択肢に出す技のタイプを選ぶ(所持技はランクの高い順)。別タイプの技も装備できる',
      userInput: { type: 'dropdown', dropdownOptions: TYPES.map(function (t) { return t.name; }) }
    });
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var mv = P.slots[i] ? Moves.byId[P.slots[i]] : null;
      put(C.moves, 'slot_' + i, {
        image: img, customTitle: '② 枠' + (i + 1) + ' : ' + (mv ? mv.name + ' [' + mv.rank + '] Lv' + Lv.get(P, mv.id) : '(空)'), sortPriority: 100 - i, canBuy: opts.length > 0,
        buyButtonText: '装備',
        description: (mv ? moveLine(mv) + '\n' + mv.desc : '技が未設定') + '\n↓ ' + TYPE_BY_ID[ft].name + 'タイプの所持技から選んで「装備」(同じ技が他の枠にあれば入れ替え)' + gate,
        userInput: { type: 'dropdown', dropdownOptions: opts.length ? opts : ['(このタイプの所持技なし)'] }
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
    put(C.info, 'info_save', { image: img, customTitle: 'セーブコードを表示', sortPriority: 90, canBuy: true, buyButtonText: '表示',
      description: 'データは自動保存。念のため引き継ぎ用コードをチャットに表示' });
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

  if (cat === C.battle) {
    if (key === 'b_ranked') {
      if (P.queued) { Mode.cancelQueue(P); res = 'マッチングを取り消した'; }
      else if (Mode.enterQueue(P)) res = 'ランクマッチの待機を開始(相手が見つかると自動で転送)';
      else res = '参加できません';
    }
    else if (key === 'b_brawl') res = Mode.joinBrawl(P) ? '大乱闘に参加！' : '参加できません';
    else if (key === 'b_col') res = Mode.startColosseum(P) ? 'コロシアム開始！' : '開始できません';
    else if (key === 'b_dummy') { Mode.toPractice(P); res = '練習場へ移動'; }
    else if (key === 'b_lobby') {
      if (P.mode === 'ranked' && P.match && P.match.state !== 'done') res = 'ランクマッチ中です。ホットバー7番を2回押すと降参できます';
      else { var had = !!P.col; Game.toLobby(id); res = had ? 'コロシアムを退出(コインと記録はそのまま)' : 'ロビーへ戻った'; }
    }
    UI.shopBuild(P, C.battle);
  }
  else if (cat === C.gacha) {
    var kd = key.slice(2), ten = text.indexOf('10連') === 0;
    var gr = Gacha.pull(P, kd, ten ? 10 : 1);
    if (!gr.ok) res = gr.msg;
    else { res = Gacha.announce(P, gr); UI.shopBuild(P, C.moves); if (P.ui.mode === 'battle') UI.renderBattle(P); }
    UI.shopBuild(P, C.gacha); UI.shopBuild(P, C.up);
  }
  else if (cat === C.up) {
    var umid = null;
    if (key.indexOf('u_slot_') === 0) umid = P.slots[parseInt(key.slice(7), 10)];
    else if (key === 'u_any') {
      for (i = 0; i < P.moves.length; i++) if (!Lv.isMax(P, P.moves[i]) && UI.lvLabel(P, P.moves[i]) === text) umid = P.moves[i];
    }
    if (!umid) res = '強化する技を選んでください';
    else { var ur = Lv.up(P, umid); res = ur.msg; if (ur.ok) A.fly(id, 'Lv' + Lv.get(P, umid) + ' ' + Moves.byId[umid].name, TYPE_BY_ID[Moves.byId[umid].type].color, 1200); }
    UI.shopBuild(P, C.up); UI.shopBuild(P, C.gacha); UI.shopBuild(P, C.moves);
    if (P.ui.mode === 'battle') UI.renderBattle(P);
  }
  else if (cat === C.stats) {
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
    if (key === 'slot_filter') {
      var ftid = null;
      TYPES.forEach(function (T) { if (T.name === text) ftid = T.id; });
      if (ftid) { P.ui.mvType = ftid; res = TYPE_BY_ID[ftid].name + 'タイプの技を表示'; } else res = 'タイプを選んでください';
    }
    else if (!UI.editOk(id, '技の編成')) res = 'ロビーで変更してください';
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
    else if (key === 'info_save') { UI.printSave(id); res = 'セーブコードをチャットに表示した'; }
    else if (key === 'info_help') { UI.printHelp(id); res = 'チャットに表示した'; }
    else if (key === 'info_cd' && CFG.TEST_MODE) { P.cd = {}; UI.render(P); res = 'CTをリセット'; }
  }
  if (res) { A.shopInfo(id, res); A.msg(id, '[メニュー] ' + res, '#cfe8ff'); }
  Store.touch(P);
};

// ======================== 09_main.js ========================
/* =====================================================================
 * 特殊・魔法PvP  07_main.js
 *   ゲーム進行 / ロビー・アリーナ自動生成 / ダミー・CPUモブ / Bloxd コールバック
 *
 * ロビー(安全地帯: ダメージ無効) ──橋── コロシアム会場(練習ダミー + ウェーブ連戦)  /  大乱闘アリーナ / ランクアリーナ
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
  Dbg.log('[Game] init v' + CFG.VERSION + ' meshMode=' + Mesh.mode + ' moves=' + Moves.list.length);
};

/* ---------------------------------------------------------------------
 * プレイヤー状態
 * ------------------------------------------------------------------- */
Game.newPlayer = function (id) {
  var P = {
    id: id, type: 'normal', stats: StatUtil.copy(STAT_PRESETS.balance),
    moves: Moves.initialOwned(), lv: {}, slots: [null, null, null, null, null], cd: {}, shown: [],
    ui: { mode: 'battle', page: 0, filter: 0, target: 0, step: 1, sign: 1, typePage: 0, mvType: null },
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
  if (s) { s.burn = null; s.bindUntil = 0; s.bindPos = null; s.barrier = null; s.buffs = []; s.invuln = 0; }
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
  A.fly(id, 'コロシアム会場(練習場)  ダミーに技を試そう', '#ffcc88', 900);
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
    A.survivalAdventure(playerId);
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
    A.msg(playerId, '操作: 技=1〜5番を選んで右クリック / ホットバー7番=コロシアム 8番=大乱闘 0番=ランクマッチ / !help', '#cfe8ff');
  }, null, 'onPlayerJoin');
};

onPlayerLeave = function (playerId, serverIsShuttingDown) {
  safe(function () {
    var P = Players[playerId];
    if (P) { Mode.leave(P); Store.save(P, true); }
    Eng.purge(playerId);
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
};
