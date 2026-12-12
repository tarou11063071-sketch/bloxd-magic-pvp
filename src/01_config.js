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
