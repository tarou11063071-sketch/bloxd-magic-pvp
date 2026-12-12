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
    THIN_TO: 280,        // SOFT超過時、装飾(破片)をこの数まで間引く(コア演出 prio2 は残す)
    DEFAULT_TTL: 2000,   // 既定の強制寿命(ms)
    MAX_TTL: 9000,       // どんな指定でもこれ以上は生きない
    BLOCK_MAX: 110,      // ブロック代替描画時の最大数
    SPAWN_PER_TICK: 30   // 装飾メッシュの1tick生成予算
  },

  /* ---- 演出エンジン(Anim: 04_move_engine.js / Vfx: 04b_vfx.js) ----
   * 全技は 3段階: ①発動・予備動作(PRECAST / SSは SS_CHARGE) ②展開・飛翔 ③命中・炸裂。
   * 実際のダメージ判定は ②の開始時に行う(予備動作中に向きを変えれば照準も追従)。 */
  FX: {
    PRECAST: { C: 90, B: 120, A: 160, S: 200, SS: 1000 },   // ①の長さ(ms)。SSは低音チャージ1秒
    PRECAST_SUPPORT: 0,          // 補助魔法(バリア/ワープ/バフ/回復/拘束/召喚)は即時(SSを除く)
    ULT_SCALE: 2.5,              // SS の解放演出は通常技の2.5倍スケール
    MAX_TRACKS: 340,             // 補間アニメーションの同時トラック数上限
    XFORM_PER_TICK: 140,         // 1tickに動かすパーツ数の目安。超えたら装飾/外殻を間引いて交互に更新(コアは毎tick)
    BLOCK_ANIM_EVERY: 2,         // ブロック代替描画時は2tickに1回だけ動かす(setBlock負荷対策)
    SEG_MIN: 1.3,                // これ以上細長いパーツはブロック代替時に複数セルで描く
    SEG_MAX: 3,                  // 1パーツあたりの最大セル数(ブロック代替時)
    BLOCK_CELLS: 150,            // ブロック代替描画で同時に使うセル数の上限(超えたら1パーツ1セル)
    BLOCK_QUALITY: 0.45,         // ブロック代替時の粒子数倍率
    LIGHT_QUALITY: 0.5,          // 軽量化モード時の粒子数倍率
    SHAKE_R: 12,                 // カメラ揺れを届ける半径
    /* 実在が確認できていないエンティティ変形API(有れば使う・無ければ位置だけ動かす) */
    ENT_ROT: ['setEntityRotation', 'setEntityHeading'],
    ENT_SCALE: ['setEntityScale', 'setEntityMeshScale'],
    SHAKE_API: ['shakeCamera', 'setCameraShake']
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
  /* 効果音。確認済みの名前は hitHurt(公式ドキュメントの例) と rpgMetalClick(はがね用)。
   * 音色の差は pitch(rate) と音量で付ける(タイプ別の基準ピッチは TYPES[].fx.pitch)。 */
  SOUND: {
    hit:    ['hitHurt'],
    heavy:  ['hitHurt'],
    cast:   ['hitHurt'],
    dash:   ['hitHurt'],
    ice:    ['hitHurt'],
    heal:   ['hitHurt'],
    metal:  ['rpgMetalClick', 'hitHurt'],
    charge: ['hitHurt'],
    boom:   ['hitHurt']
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
  floor: function (a) { return [Math.floor(a[0]), Math.floor(a[1]), Math.floor(a[2])]; },
  cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
  /* 回転 [rx(ピッチ), ry(ヨー), rz(ロール)] を R = Ry·Rx·Rz としてローカルベクトルに掛ける */
  rot: function (v, r) {
    var x = v[0], y = v[1], z = v[2], c, s, t;
    if (r[2]) { c = Math.cos(r[2]); s = Math.sin(r[2]); t = x * c - y * s; y = x * s + y * c; x = t; }
    if (r[0]) { c = Math.cos(r[0]); s = Math.sin(r[0]); t = y * c - z * s; z = y * s + z * c; y = t; }
    if (r[1]) { c = Math.cos(r[1]); s = Math.sin(r[1]); t = x * c + z * s; z = -x * s + z * c; x = t; }
    return [x, y, z];
  },
  /* ローカルX軸を ax、ローカルY軸を ay(おおよそ) に向ける回転 [rx,ry,rz] */
  euler: function (ax, ay) {
    var x = V.norm(ax), z = V.norm(V.cross(x, ay || [0, 1, 0]));
    if (V.len(z) < 1e-6 || isNaN(z[0])) z = V.norm(V.cross(x, [0, 0, 1]));
    var y = V.cross(z, x);
    return [Math.asin(U.clamp(-z[1], -1, 1)), Math.atan2(z[0], z[2]), Math.atan2(x[1], y[1])];
  },
  /* 視線 d から 前(f)・右(r)・上(u) の直交基底 */
  basis: function (d) {
    var f = V.norm(d), r = V.cross(f, [0, 1, 0]);
    if (V.len(r) < 1e-4) r = [1, 0, 0];
    r = V.norm(r);
    return { f: f, r: r, u: V.cross(r, f) };
  }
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
  var s = spec.scl || [spec.size, spec.size, spec.size];
  return api.createEntity(spec.pos, {
    mesh: 'BloxdBlock', blockName: spec.block, scale: s[0],
    width: s[0], height: s[1], depth: s[2], rotation: spec.rot || [0, 0, 0],
    emissiveColor: spec.e || null, diffuseColor: spec.d || null,
    physics: false, hideDist: CFG.MESH.HIDE_DIST
  });
};

/* メッシュの回転/拡縮(API名が未確認なので候補を順に試し、無ければ何もしない=位置だけ動く) */
var _meshApi = { rot: undefined, scl: undefined };
A._firstApi = function (list) {
  for (var i = 0; i < list.length; i++) if (A.has(list[i])) return list[i];
  return null;
};
A.meshXform = function (id, rot, scl) {
  if (_meshApi.rot === undefined) { _meshApi.rot = A._firstApi(CFG.FX.ENT_ROT); _meshApi.scl = A._firstApi(CFG.FX.ENT_SCALE); }
  if (rot && _meshApi.rot) { try { api[_meshApi.rot](id, rot[0], rot[1], rot[2]); } catch (e) { Dbg.fail(_meshApi.rot); _meshApi.rot = null; } }
  if (scl && _meshApi.scl) { try { api[_meshApi.scl](id, scl[0], scl[1], scl[2]); } catch (e2) { Dbg.fail(_meshApi.scl); _meshApi.scl = null; } }
};

/* カメラ揺れ(API が有れば)。無い環境では何もしない(演出側で地面の衝撃波を厚くして補う) */
var _shakeApi;
A.shake = function (id, power, ms) {
  if (_shakeApi === undefined) _shakeApi = A._firstApi(CFG.FX.SHAKE_API);
  if (!_shakeApi) return false;
  try { api[_shakeApi](id, power, ms); return true; } catch (e) { Dbg.fail(_shakeApi); _shakeApi = null; return false; }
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

/* ---- タイプ別の演出設計(04b_vfx.js が使う) ----
 *  core  = 芯カラー(emissiveColor: 発光)   shell = 外殻カラー(diffuseColor)   acc = 差し色
 *  cb/sb/db = ブロック代替描画時の 芯/外殻/破片 ブロック候補(先頭から実在するものを使う)
 *  mote  = 漂う粒子の質感(ember 火の粉が上昇 / drop 水滴が跳ねて波紋 / leaf 葉が舞う / bolt 折れ線の稲妻 /
 *          crystal 菱形の結晶と雪片 / rock 重い岩塊 / glint 鋭い金属片 / void 吸い込まれる闇 / wisp 揺れる霊火 / prism 虹のプリズム)
 *  pitch = 専用SEの基準ピッチ   snd = 命中時の高音レイヤーに使う音   heavy = 地響き(低音を強く) */
var TYPE_FX = {
  normal:   { core: '#ffffff', shell: '#d8d8c8', acc: '#ffd6ff', mote: 'prism',   pitch: 1.05, snd: 'hit',   heavy: 0,
              cb: ['White Wool', 'Marble', 'Stone'], sb: ['Marble', 'Stone'], db: ['Glass', 'Marble', 'Stone'] },
  fire:     { core: '#fff3b0', shell: '#ff4a12', acc: '#ff9a1a', mote: 'ember',   pitch: 0.95, snd: 'hit',   heavy: 0,
              cb: ['Yellow Wool', 'Gold Block', 'Sand'], sb: ['Red Wool', 'Orange Wool', 'Gold Block'], db: ['Orange Wool', 'Gold Block', 'Sand'] },
  water:    { core: '#bff4ff', shell: '#1250c8', acc: '#4ad0ff', mote: 'drop',    pitch: 1.1,  snd: 'hit',   heavy: 0,
              cb: ['Light Blue Wool', 'Diamond Block', 'Glass'], sb: ['Blue Wool', 'Diamond Block', 'Glass'], db: ['Glass', 'Diamond Block'] },
  grass:    { core: '#b6ff4a', shell: '#1d6b1d', acc: '#7aff9a', mote: 'leaf',    pitch: 1.15, snd: 'hit',   heavy: 0,
              cb: ['Lime Wool', 'Oak Leaves', 'Grass Block'], sb: ['Green Wool', 'Oak Leaves', 'Grass Block'], db: ['Oak Leaves', 'Grass Block'] },
  electric: { core: '#ffffff', shell: '#ffe000', acc: '#fff7a0', mote: 'bolt',    pitch: 1.4,  snd: 'hit',   heavy: 0,
              cb: ['White Wool', 'Gold Block', 'Sand'], sb: ['Yellow Wool', 'Gold Block', 'Sand'], db: ['Gold Block', 'Sand'] },
  ice:      { core: '#ffffff', shell: '#8fe8ff', acc: '#d8f8ff', mote: 'crystal', pitch: 1.3,  snd: 'ice',   heavy: 0,
              cb: ['White Wool', 'Glass', 'Ice'], sb: ['Ice', 'Glass'], db: ['Ice', 'Glass'] },
  rock:     { core: '#ffa040', shell: '#6e6458', acc: '#a89880', mote: 'rock',    pitch: 0.7,  snd: 'heavy', heavy: 1,
              cb: ['Orange Wool', 'Gold Block', 'Sand'], sb: ['Cobblestone', 'Stone'], db: ['Stone', 'Cobblestone', 'Dirt'] },
  steel:    { core: '#ffffff', shell: '#8a8f99', acc: '#e0c060', mote: 'glint',   pitch: 1.2,  snd: 'metal', heavy: 0,
              cb: ['White Wool', 'Iron Block', 'Marble'], sb: ['Iron Block', 'Stone'], db: ['Iron Block', 'Gold Block', 'Stone'] },
  dark:     { core: '#ff2a8a', shell: '#120814', acc: '#7a1aa0', mote: 'void',    pitch: 0.8,  snd: 'hit',   heavy: 0,
              cb: ['Magenta Wool', 'Pink Wool', 'Obsidian'], sb: ['Black Wool', 'Obsidian', 'Bedrock'], db: ['Obsidian', 'Bedrock'] },
  ghost:    { core: '#8a7aff', shell: '#3a1a5a', acc: '#c0a0ff', mote: 'wisp',    pitch: 0.9,  snd: 'hit',   heavy: 0,
              cb: ['Purple Wool', 'Glass', 'Marble'], sb: ['Black Wool', 'Obsidian', 'Glass'], db: ['Glass', 'Marble'] }
};

var TYPE_BY_ID = {};
var TYPE_IDS = [];
(function () {
  for (var i = 0; i < TYPES.length; i++) { TYPE_BY_ID[TYPES[i].id] = TYPES[i]; TYPES[i].fx = TYPE_FX[TYPES[i].id]; TYPE_IDS.push(TYPES[i].id); }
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
    if (m > 1.5) return 'ばつぐん！';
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
 *  layer: 'core'(芯・発光) / 'shell'(外殻) / 'debris'(破片・残像) … 04b_vfx.js の演出パーツの層。
 *         SOFT 超過時は debris から間引き、core は絶対に消さない(寿命切れのみ)。
 *  変形: pos / rot[rx,ry,rz] / scl[w,h,d]。Mesh.xform() で毎tick補間更新(Anim が呼ぶ)。
 *        ブロック代替描画では細長いパーツ(scl の最大辺 >= FX.SEG_MIN)を長軸に沿って最大 FX.SEG_MAX セルで描く。
 * ===================================================================== */

var Mesh = {
  mode: 'none',
  h: [],            // 生存ハンドル
  cells: {},        // ブロック代替時の占有セル "x,y,z" -> handle
  cellN: 0,         // 使用中のセル数
  budget: 0,        // 今tickの装飾生成予算
  near: 0,          // プレイヤー近傍(hideDist内)にあるメッシュ数
  _nearTick: 0,
  entFail: 0,
  retry: [],        // deleteEntity に失敗したエンティティID(再試行キュー)
  _verified: false,
  stat: { spawned: 0, removed: 0, evicted: 0, skipped: 0, entErr: 0, ttlKill: 0, thinned: 0, peak: 0 }
};

Mesh.init = function () {
  var m = CFG.MESH.MODE;
  if (m === 'auto') m = A.has('createEntity') ? 'entity' : 'block';
  if (m === 'entity' && !A.has('createEntity')) m = 'block';
  Mesh.mode = m;
};

Mesh.total = function () { return Mesh.h.length; };
Mesh.cap = function () { return Mesh.mode === 'block' ? Math.min(CFG.MESH.BLOCK_MAX, CFG.MESH.HARD) : CFG.MESH.HARD; };

/* 軽量化モードか(300個超 / 近傍100個超 / ブロック代替で上限の75%超) */
Mesh.isLight = function () {
  return Mesh.h.length >= CFG.MESH.SOFT || Mesh.near >= CFG.MESH.MAX_RENDER ||
    (Mesh.mode === 'block' && (Mesh.h.length >= CFG.MESH.BLOCK_MAX * 0.75 || Mesh.cellN >= CFG.FX.BLOCK_CELLS));
};

Mesh._key = function (c) { return c[0] + ',' + c[1] + ',' + c[2]; };

/* エンジンのブロック衝突判定用: そのセルが演出ブロックか */
Mesh.isFxCell = function (x, y, z) { return !!Mesh.cells[x + ',' + y + ',' + z]; };

/* ブロック代替: このハンドルが占めるべきセル一覧 */
Mesh._cellsFor = function (h) {
  var p = h.pos, s = h.scl, F = CFG.FX, L = Math.max(s[0], s[1], s[2]);
  if (L < F.SEG_MIN || Mesh.cellN >= F.BLOCK_CELLS) return [V.floor(p)];
  var ax = s[0] === L ? [1, 0, 0] : (s[1] === L ? [0, 1, 0] : [0, 0, 1]);
  var d = V.rot(ax, h.rot), k = Math.min(F.SEG_MAX, Math.ceil(L)), out = [], seen = {};
  for (var i = 0; i < k; i++) {
    var c = V.floor(V.add(p, V.mul(d, L * (i / (k - 1) - 0.5) * 0.9))), kk = Mesh._key(c);
    if (!seen[kk]) { seen[kk] = 1; out.push(c); }
  }
  return out;
};

/* ブロック代替: 差分だけ setBlock する(動かないセルは触らない) */
Mesh._raster = function (h) {
  var want = Mesh._cellsFor(h), keep = {}, i, k, c;
  for (i = 0; i < want.length; i++) keep[Mesh._key(want[i])] = want[i];
  var mine = h.cells || [];
  var next = [];
  for (i = 0; i < mine.length; i++) {
    k = Mesh._key(mine[i]);
    if (keep[k]) { next.push(mine[i]); delete keep[k]; }
    else Mesh._clearCell(h, mine[i]);
  }
  for (k in keep) {
    c = keep[k];
    if (Mesh.cells[k] && Mesh.cells[k] !== h) continue;
    if (A.block(c[0], c[1], c[2]) !== 'Air') continue;
    if (!A.setBlock(c[0], c[1], c[2], h.block)) continue;
    Mesh.cells[k] = h; Mesh.cellN++;
    next.push(c);
  }
  h.cells = next;
  h.cell = next.length ? next[0] : null;
  return next.length > 0;
};

Mesh._clearCell = function (h, c) {
  var k = Mesh._key(c);
  if (Mesh.cells[k] !== h) return;
  delete Mesh.cells[k]; Mesh.cellN--;
  if (A.block(c[0], c[1], c[2]) === h.block) A.setBlock(c[0], c[1], c[2], 'Air');
};

/* 互換: 1点にブロックを置く */
Mesh._placeBlock = function (h, pos) { h.pos = pos; return Mesh._raster(h); };

Mesh._clearBlock = function (h) {
  var cs = h.cells || [];
  for (var i = 0; i < cs.length; i++) Mesh._clearCell(h, cs[i]);
  h.cells = [];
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
 * spec: { pos:[x,y,z], block:'Ice', size:0.5 | scl:[w,h,d], rot:[rx,ry,rz], e:'#芯色', d:'#外殻色',
 *         layer:'core'|'shell'|'debris', ttl:ms, prio:0|1|2, owner:id, follow:id, offset:[x,y,z],
 *         moving:true(直後に Anim で動かす: ブロック代替で初期セルが塞がっていても生成する) }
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

  if (Mesh.h.length >= Mesh.cap()) {
    if (!Mesh._evict(prio)) { Mesh.stat.skipped++; return null; }
  }

  var ttl = U.clamp(spec.ttl || M.DEFAULT_TTL, 80, M.MAX_TTL);
  if (Mesh.isLight() && prio < 2) ttl = Math.max(80, ttl * 0.5);
  var t = U.now(), sz = spec.size || 0.5;
  var h = {
    id: null, cell: null, cells: [], pos: spec.pos.slice(), block: spec.block || 'Stone',
    size: sz, scl: spec.scl ? spec.scl.slice() : [sz, sz, sz], rot: spec.rot ? spec.rot.slice() : [0, 0, 0],
    e: spec.e || null, d: spec.d || null, layer: spec.layer || null,
    born: t, expire: t + ttl, prio: prio,
    owner: spec.owner || null, follow: spec.follow || null, offset: spec.offset || [0, 0, 0]
  };

  if (Mesh.mode === 'entity') {
    h.id = Mesh._entSpawn({ pos: h.pos, block: h.block, size: sz, scl: h.scl, rot: h.rot, e: h.e, d: h.d, ttl: ttl });
    if (h.id === null) {
      if (Mesh.mode !== 'block') return null;     // まだ entity モード: この1個は諦める
    }
  }
  if (Mesh.mode === 'block' && h.id === null) {
    /* 置けなかった(他の演出と同じセル等): 動く予定のパーツ(moving)は生かしておき、動いた先で描く */
    if (!Mesh._raster(h) && !h.follow && !spec.moving && prio < 2) { Mesh.stat.skipped++; return null; }
  }
  Mesh.h.push(h);
  Mesh.stat.spawned++;
  if (Mesh.h.length > Mesh.stat.peak) Mesh.stat.peak = Mesh.h.length;
  return h;
};

/* 位置・回転・拡縮をまとめて更新(null の項目は据え置き) */
Mesh.xform = function (h, pos, rot, scl) {
  if (!h || h.dead) return;
  var moved = false, turned = false;
  if (pos) {
    var dp = Math.abs(pos[0] - h.pos[0]) + Math.abs(pos[1] - h.pos[1]) + Math.abs(pos[2] - h.pos[2]);
    if (dp > 0.004) { h.pos = pos; moved = true; }
  }
  if (rot) {
    var dr = Math.abs(rot[0] - h.rot[0]) + Math.abs(rot[1] - h.rot[1]) + Math.abs(rot[2] - h.rot[2]);
    if (dr > 0.01) { h.rot = rot; turned = true; }
  }
  if (scl) {
    var ds = Math.abs(scl[0] - h.scl[0]) + Math.abs(scl[1] - h.scl[1]) + Math.abs(scl[2] - h.scl[2]);
    if (ds > 0.01) { h.scl = scl; turned = true; }
  }
  if (!moved && !turned) return;
  if (h.id !== null) {
    if (moved) { var P = h.pos, id = h.id; A.call('setPosition', null, function () { api.setPosition(id, P[0], P[1], P[2]); }); }
    if (turned) A.meshXform(h.id, h.rot, h.scl);
  } else if (Mesh.mode === 'block') {
    Mesh._raster(h);
  }
};

Mesh.move = function (h, pos) { Mesh.xform(h, pos, null, null); };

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
  Mesh.cellN = 0;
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

/* SOFT 超過時: 破片(prio0)を古い順に THIN_TO まで間引く。足りなければ外殻(prio1)。コア(prio2)は触らない */
Mesh.thin = function () {
  var M = CFG.MESH, lim = Mesh.mode === 'block' ? Math.floor(M.BLOCK_MAX * 0.7) : M.THIN_TO;
  if (Mesh.h.length <= (Mesh.mode === 'block' ? Math.floor(M.BLOCK_MAX * 0.85) : M.SOFT)) return;
  for (var pr = 0; pr <= 1 && Mesh.h.length > lim; pr++) {
    var list = [];
    for (var i = 0; i < Mesh.h.length; i++) if (Mesh.h[i].prio === pr) list.push(Mesh.h[i]);
    list.sort(function (a, b) { return a.born - b.born; });
    for (var k = 0; k < list.length && Mesh.h.length > lim; k++) { Mesh.remove(list[k]); Mesh.stat.thinned++; }
  }
};

/* 毎tick: 予算リセット / follow 追従 / TTL 切れ削除 / 間引き / 描画圧の計測 */
Mesh.update = function () {
  var t = U.now();
  Mesh.budget = CFG.MESH.SPAWN_PER_TICK;
  if (Mesh.retry.length) Mesh._flushRetry(10);
  var i, h;
  for (i = Mesh.h.length - 1; i >= 0; i--) {
    h = Mesh.h[i];
    if (t >= h.expire) { Mesh.stat.ttlKill++; Mesh._kill(i); continue; }
    if (h.follow && !h.anim) {
      var p = A.pos(h.follow);
      if (!p) { Mesh._kill(i); continue; }
      Mesh.move(h, [p[0] + h.offset[0], p[1] + h.offset[1], p[2] + h.offset[2]]);
    }
  }
  Mesh.thin();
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
  return 'mesh mode=' + Mesh.mode + ' alive=' + Mesh.h.length + ' cells=' + Mesh.cellN + ' near=' + Mesh.near +
    ' light=' + (Mesh.isLight() ? 'ON' : 'off') + ' peak=' + s.peak +
    ' spawned=' + s.spawned + ' removed=' + s.removed + ' ttl=' + s.ttlKill +
    ' evicted=' + s.evicted + ' thinned=' + s.thinned + ' skipped=' + s.skipped + ' entErr=' + s.entErr +
    ' tracks=' + (typeof Anim !== 'undefined' ? Anim.list.length : 0);
};

/* ---------------------------------------------------------------------
 * Fx: 汎用の簡易演出(すべて Mesh.spawn 経由 = 上限管理の対象)。
 *   技ごとの本格演出は 04b_vfx.js の Vfx(12モチーフ) が担当。ここは CPU攻撃・やけど等の共通部品。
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

Fx.sound = function (kind, pos, vol, rate) { A.sound(kind, pos, vol, rate); };

/* 火花(ヒットスパーク): タイプの質感の粒が飛び散る */
Fx.spark = function (pos, type, n) { Vfx.motes(Vfx.style0(type), pos, n || 3, 3.5); };

/* 剣閃 */
Fx.slash = function (pos, dir, type, reach, big) {
  var S = Vfx.style0(type, big ? 1.2 : 0.9);
  Vfx.blade(S, [pos[0], pos[1] + 1.1, pos[2]], dir, (reach || 2.2) * 0.9, -1.0, 1.0, big ? 160 : 130, 0.5, 0);
};

/* 地面の衝撃波リング */
Fx.ring = function (pos, r, type, ttl, n, prio) {
  Vfx.ring(Vfx.style0(type), pos, r * 0.3, r, Math.min(ttl || 400, 900), n || 10, 0.15, prio === undefined ? 'debris' : (prio >= 1 ? 'shell' : 'debris'));
};

/* 直線(簡易ビーム) */
Fx.line = function (a, b, type, step, ttl) { Vfx.bar(Vfx.style0(type), a, b, 0.22, 'core', ttl || 260, 4); };

/* 着弾 */
Fx.impact = function (pos, r, type) { Vfx.impact(Vfx.style0(type), pos, r, {}); };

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
  if (!s) s = St[id] = { burn: null, dots: {}, bindUntil: 0, bindPos: null, barrier: null, buffs: [], invuln: 0, hurtAt: 0, reflect: null };
  return s;
};
Status.clear = function (id) { delete St[id]; };

/* バフ(mult>1)とデバフ(mult<1)は別枠で重ねがけ。同じ枠・同じ能力は上書き */
Status.addBuff = function (id, key, mult, ms) {
  var s = Status.get(id), t = U.now(), i, de = mult < 1;
  for (i = s.buffs.length - 1; i >= 0; i--) if (s.buffs[i].until <= t || (s.buffs[i].k === key && (s.buffs[i].m < 1) === de)) s.buffs.splice(i, 1);
  s.buffs.push({ k: key, m: mult, until: t + ms });
};

/* 有効なバフ(>1)の数 / デバフ(<1)の有無 */
Status.buffCount = function (id) {
  var s = St[id], t = U.now(), n = 0;
  if (!s) return 0;
  for (var i = 0; i < s.buffs.length; i++) if (s.buffs[i].until > t && s.buffs[i].m > 1) n++;
  return n;
};
/* 状態異常(継続ダメージ/拘束/能力ダウン)を受けているか */
Status.ailing = function (id) {
  var s = St[id], t = U.now();
  if (!s) return false;
  if (s.bindUntil > t) return true;
  for (var k in s.dots) if (s.dots[k] && s.dots[k].until > t) return true;
  for (var i = 0; i < s.buffs.length; i++) if (s.buffs[i].until > t && s.buffs[i].m < 1) return true;
  return false;
};
/* 強化(バフ・バリア)を剥がす。剥がした数を返す */
Status.strip = function (id) {
  var s = St[id], t = U.now(), n = 0;
  if (!s) return 0;
  for (var i = s.buffs.length - 1; i >= 0; i--) if (s.buffs[i].m > 1 && s.buffs[i].until > t) { s.buffs.splice(i, 1); n++; }
  if (s.barrier) { s.barrier = null; n++; }
  if (s.reflect) s.reflect = null;
  return n;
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

/* 継続ダメージ(やけど/どく/のろい/出血)。kind ごとに1つ、上書き */
Status.dot = function (id, src, ms, kind, pts) {
  var s = Status.get(id), t = U.now(), k = kind || 'burn';
  s.dots[k] = { until: t + ms, next: t + 1000, src: src, pts: pts || 5 };
  if (k === 'burn') s.burn = s.dots[k];
};
Status.burn = function (id, src, ms) { Status.dot(id, src, ms, 'burn', 5); };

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
  if (Ent.exists(id)) Status.get(id).hurtAt = U.now();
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
  var fxm = HitFx.mods(src, tgt, mv, A_, D_);
  var pts = power * CFG.BAL.DMG_K * Calc.atkF(fxm.a) / Calc.defF(fxm.d) * tm * stab * fxm.m;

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
  if (blocked) HitFx.reflect(tgt, src, before - pts);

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

  /* 追加効果(やけど/まひ/吸収/連鎖…) */
  var tags = fxm.tags;
  if ((pts > 0.01 || blocked) && mv.fx) tags = tags.concat(HitFx.after(src, tgt, mv, power, pts, opt, tpos) || []);

  /* 演出: 閃光+火花+2層ヒット音(連続ヒットでピッチ上昇) */
  if (tc) safe(function () { Vfx.onHit(mv, src, tc, tm, stab > 1); }, null, 'vfx.hit');

  /* 通知: ダメージ数値 + ばつぐん/いまひとつ + タイプ一致 を即座に返す */
  if (!opt.quiet || tm !== 1 || tags.length) {
    var lab = Chart.label(tm);
    var txt = (lab ? lab + ' ' : '') + (stab > 1 ? '[タイプ一致] ' : '') + (blocked ? 'バリア吸収 ' : '') + '-' + U.r0(pts) +
              (tags.length ? ' ' + tags.join(' ') : '') + '  [' + Ent.label(tgt) + ' ' + U.r0(Ent.hpRatio(tgt) * 100) + '%]';
    Msg.toast(src, txt, tm > 1 ? '#ffe070' : (tm < 1 ? '#aab4c0' : (stab > 1 ? '#ffd0a0' : '#ffffff')), 'hit', tm !== 1 ? 120 : 380);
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
Combat.dot = function (id, pts, src, label) {
  if (!Ent.alive(id)) return;
  var tp = A.pos(id);
  if (Players[id] && tp && Eng.inSafe(tp)) return;
  Combat.applyDamage(id, pts, src, label || 'やけど');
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
 * HitFx: 技ごとの追加効果(mv.fx)と挙動フラグ
 *   mv.fx = [{ k, ch(発動率%・省略で100), v(強さ), t(秒), n(連鎖数), s(自己強化する能力) }, ...]
 *   mod:true の効果はダメージ計算時の補正、それ以外は命中後に発動。
 *   連撃の途中段・陣の継続ダメージ・連射は opt.procScale で発動率が下がる。
 * ------------------------------------------------------------------- */
var HitFx = {};
HitFx.DEF = {
  burn:      { name: 'やけど',   dot: true, fxType: 'fire' },
  poison:    { name: 'どく',     dot: true, fxType: 'grass' },
  curse:     { name: 'のろい',   dot: true, fxType: 'ghost' },
  bleed:     { name: '出血',     dot: true, fxType: 'dark' },
  slow:      { name: '鈍足' },
  para:      { name: 'まひ' },
  frost:     { name: 'こおり' },
  flinch:    { name: 'ひるみ' },
  defDown:   { name: '防御ダウン' },
  atkDown:   { name: '攻撃ダウン' },
  drain:     { name: '吸収' },
  recoil:    { name: '反動' },
  launch:    { name: '打ち上げ' },
  pull:      { name: '引き寄せ' },
  chain:     { name: '連鎖' },
  selfBuff:  { name: '自己強化' },
  strip:     { name: '強化解除' },
  steal:     { name: '強化奪取' },
  crit:      { name: '急所',     mod: true },
  execute:   { name: 'とどめ',   mod: true },
  hex:       { name: 'たたり',   mod: true },
  revenge:   { name: '倍返し',   mod: true },
  desperate: { name: '背水',     mod: true },
  pierceDef: { name: '防御貫通', mod: true },
  foul:      { name: 'イカサマ', mod: true },
  speedy:    { name: '速さ比例', mod: true },
  gyro:      { name: '遅さ比例', mod: true },
  stored:    { name: '強化比例', mod: true }
};
/* 挙動フラグ: キー → 使える kind ('*' は全て) と表示名 */
HitFx.FLAGS = {
  quick:   { kinds: '*', name: '先制(予備動作なし)' },
  spin:    { kinds: ['combo', 'dashSlash'], name: '全周囲' },
  fin:     { kinds: ['combo'], name: '渾身の締め' },
  back:    { kinds: ['dashSlash', 'combo', 'bolt', 'barrage', 'beam', 'homing'], name: 'ヒット&アウェイ' },
  boom:    { kinds: ['bolt'], name: 'ブーメラン' },
  fan:     { kinds: ['barrage'], name: '扇状一斉射' },
  reflect: { kinds: ['barrier'], name: '反射' },
  heal:    { kinds: ['buff', 'barrier'], name: '即時回復' },
  rear:    { kinds: ['warp'], name: '後退' }
};
HitFx.STAT_OK = { atk: 1, spa: 1, mag: 1, def: 1, spd: 1, all: 1 };

/* 技定義の検証 */
HitFx.check = function (d) {
  var errs = [], k;
  if (d.fx !== undefined) {
    if (!Array.isArray(d.fx) || d.fx.length > 3) errs.push('fx は3つまでの配列');
    else d.fx.forEach(function (f) {
      if (!f || !HitFx.DEF[f.k]) errs.push('fx不明:' + (f && f.k));
      else {
        if (f.ch !== undefined && !(f.ch > 0 && f.ch <= 100)) errs.push('fx.ch範囲外:' + f.k);
        if (f.k === 'selfBuff' && !HitFx.STAT_OK[f.s || 'atk']) errs.push('fx.s不正');
      }
    });
  }
  for (k in HitFx.FLAGS) {
    if (d[k] === undefined) continue;
    var ks = HitFx.FLAGS[k].kinds;
    if (ks !== '*' && ks.indexOf(d.kind) < 0) errs.push(k + ' は ' + d.kind + ' に使えない');
  }
  if (d.fin !== undefined && !(d.fin > 0 && d.fin < 1)) errs.push('fin は 0〜1');
  return errs;
};

HitFx.has = function (mv, k) {
  if (!mv.fx) return null;
  for (var i = 0; i < mv.fx.length; i++) if (mv.fx[i].k === k) return mv.fx[i];
  return null;
};

/* 短い効果表示(UIのラベル用): "やけど30% / 先制" */
HitFx.tags = function (mv) {
  var out = [], i, k;
  if (mv.fx) for (i = 0; i < mv.fx.length; i++) {
    var f = mv.fx[i], D = HitFx.DEF[f.k];
    out.push(D.name + (f.ch !== undefined && f.ch < 100 ? f.ch + '%' : ''));
  }
  for (k in HitFx.FLAGS) if (mv[k]) out.push(HitFx.FLAGS[k].name);
  return out;
};
HitFx.text = function (mv) { var t = HitFx.tags(mv); return t.length ? t.join(' / ') : ''; };

/* ダメージ補正: { a:攻撃側の能力値, d:防御値, m:倍率, tags:[表示] } */
HitFx.mods = function (src, tgt, mv, A_, D_) {
  var r = { a: A_, d: D_, m: 1, tags: [] };
  if (!mv.fx) return r;
  for (var i = 0; i < mv.fx.length; i++) {
    var f = mv.fx[i], v = f.v;
    if (!HitFx.DEF[f.k].mod) continue;
    if (f.ch !== undefined && Math.random() * 100 >= f.ch) continue;
    if (f.k === 'crit') { r.m *= v || 1.5; r.tags.push('急所！'); }
    else if (f.k === 'execute') { if (Ent.hpRatio(tgt) <= 0.5) { r.m *= v || 1.5; r.tags.push('とどめ！'); } }
    else if (f.k === 'hex') { if (Status.ailing(tgt)) { r.m *= v || 1.8; r.tags.push('たたり！'); } }
    else if (f.k === 'revenge') { var ss = St[src]; if (ss && ss.hurtAt > U.now() - 3000) { r.m *= v || 1.6; r.tags.push('倍返し！'); } }
    else if (f.k === 'desperate') { if (Ent.hpRatio(src) <= 0.4) { r.m *= v || 1.6; r.tags.push('背水！'); } }
    else if (f.k === 'pierceDef') r.d = D_ * (1 - (v || 40) / 100);
    else if (f.k === 'foul') { r.a = Ent.stat(tgt, CATS[mv.cat].stat); r.tags.push('イカサマ'); }
    else if (f.k === 'speedy') r.m *= U.clamp(Ent.stat(src, 'spd') / Math.max(30, Ent.stat(tgt, 'spd')), 0.8, v || 1.6);
    else if (f.k === 'gyro') r.m *= U.clamp(Ent.stat(tgt, 'spd') / Math.max(30, Ent.stat(src, 'spd')), 0.8, v || 1.6);
    else if (f.k === 'stored') { var bc = Status.buffCount(src); if (bc) { r.m *= Math.min(v || 2, 1 + 0.3 * bc); r.tags.push('強化×' + bc); } }
  }
  return r;
};

/* 命中後の追加効果。表示用タグの配列を返す */
HitFx.after = function (src, tgt, mv, power, pts, opt, tpos) {
  var tags = [], ps = opt.procScale === undefined ? 1 : opt.procScale, now = U.now();
  for (var i = 0; i < mv.fx.length; i++) {
    var f = mv.fx[i], D = HitFx.DEF[f.k], v = f.v, ms = (f.t || 3) * 1000;
    if (D.mod) continue;
    if (Math.random() * 100 >= (f.ch === undefined ? 100 : f.ch) * ps) continue;
    if (!Ent.exists(tgt) && f.k !== 'drain' && f.k !== 'recoil' && f.k !== 'selfBuff') continue;
    var tp = tpos || A.pos(tgt);
    if (D.dot) { Status.dot(tgt, src, ms, f.k, v || 5); tags.push(D.name); }
    else if (f.k === 'slow') { Status.addBuff(tgt, 'spd', v || 0.6, ms); Eng.applyEffects(tgt); tags.push('鈍足'); }
    else if (f.k === 'para') { Status.addBuff(tgt, 'spd', 0.75, ms); Eng.applyEffects(tgt); if (tp) Status.bind(tgt, 300, tp); tags.push('まひ'); }
    else if (f.k === 'frost') {
      if (tp) {
        Status.bind(tgt, ms, tp);
        if (ms >= 800) safe(function () { Vfx.bind(Vfx.ctx(mv, src), tp, ms); }, null, 'vfx.frost');
      }
      tags.push('こおり！');
    }
    else if (f.k === 'flinch') { if (tp) Status.bind(tgt, f.t ? ms : 450, tp); tags.push('ひるみ'); }
    else if (f.k === 'defDown') { Status.addBuff(tgt, 'def', v || 0.8, ms); tags.push('防御↓'); }
    else if (f.k === 'atkDown') { Status.addBuff(tgt, 'all', v || 0.85, ms); tags.push('攻撃↓'); }
    else if (f.k === 'drain') { if (Players[src]) { Combat.heal(src, pts * (v || 50) / 100); tags.push('吸収'); } }
    else if (f.k === 'recoil') {
      if (Players[src] && Ent.alive(src)) {
        var real = Combat.toReal(src, pts * (v || 25) / 100), h = A.health(src);
        if (h !== null) real = Math.min(real, h - 1);
        if (real >= 1) { A.hpChange(src, -real, src); Msg.toast(src, '反動ダメージ', '#ff9a9a', 'recoil', 600); }
      }
    }
    else if (f.k === 'launch') { var sp0 = A.pos(src); Ent.knock(tgt, sp0 && tp ? V.sub(tp, sp0) : [0, 0, 1], 1, v || 9); tags.push('打ち上げ'); }
    else if (f.k === 'pull') { var sp1 = A.pos(src); if (sp1 && tp) Ent.knock(tgt, V.sub(sp1, tp), v || 8, 1); tags.push('引き寄せ'); }
    else if (f.k === 'chain') {
      if (!opt.chained && tp) {
        var near = Eng.radius(src, tp, f.r || 6), cnt = 0, F = Vfx.ctx(mv, src), c0 = [tp[0], tp[1] + 0.9, tp[2]];
        for (var j = 0; j < near.length && cnt < (f.n || 2); j++) {
          if (near[j].id === tgt) continue;
          cnt++;
          Vfx.bar(F, c0, near[j].center, 0.14, 'core', 200, 3);
          Combat.hit(src, near[j].id, mv, power * (v || 50) / 100, { quiet: true, chained: true, kb: 1, procScale: 0.5 });
        }
        if (cnt) tags.push('連鎖×' + cnt);
      }
    }
    else if (f.k === 'selfBuff') {
      var st = f.s || 'atk';
      Status.addBuff(src, st, v || 1.2, (f.t || 5) * 1000);
      if (st === 'spd') Eng.applyEffects(src);
      tags.push((STAT_LABEL[st] || '全能力') + '↑');
    }
    else if (f.k === 'strip') { if (Status.strip(tgt)) tags.push('強化解除'); }
    else if (f.k === 'steal') { if (Status.strip(tgt)) { Status.addBuff(src, 'all', 1.2, 6000); tags.push('強化奪取'); } }
  }
  return tags;
};

/* 反射バリア: 吸収した分の一部を攻撃者に返す */
HitFx.reflect = function (tgt, src, absorbed) {
  var s = St[tgt];
  if (!s || !s.reflect || s.reflect.until <= U.now() || src === tgt || !Ent.alive(src)) return;
  if (!Combat.canHit(tgt, src)) return;
  Combat.applyDamage(src, absorbed * s.reflect.v / 100, tgt, '反射');
  Msg.toast(tgt, '反射！ ' + U.r0(absorbed * s.reflect.v / 100), '#9ff0ff', 'reflect', 300);
};

/* 最大HPの pct% を回復(プレイヤーのみ) */
HitFx.selfHeal = function (id, pct) {
  if (!Players[id] || !Ent.alive(id)) return;
  A.hpChange(id, A.maxHealth(id) * pct / 100, id);
};

/* ヒット&アウェイ: 技の後に後ろへ跳び退く */
HitFx.retreat = function (id, dir, delay) {
  Sched.at(delay || 160, function () {
    if (!Ent.alive(id) || Status.isBound(id)) return;
    var d = V.hdir(dir || A.facing(id));
    A.impulse(id, [-d[0] * 11, 3.2, -d[2] * 11]);
  }, id);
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
  if (!ai || t < m.atkAt || Status.isBound(m.id)) return;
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
    var F = Vfx.ctx(mv, null), mz = [p[0], p[1] + 1.4, p[2]];
    Vfx.flash(F, mz, 0.8, 140);
    Vfx.bar(F, mz, best.center, 0.16 * (ai.boss ? 1.6 : 1), 'core', 260, 4);
    Vfx.bar(F, mz, best.center, 0.4 * (ai.boss ? 1.6 : 1), 'debris', 200, 4);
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
 * Anim: 毎tick(20fps)の補間アニメーション = エフェクト・タイムライン機構
 *
 *   静的な箱を置いて消すのではなく、メッシュハンドル(Mesh.spawn の戻り値)ごとに「トラック」を張り、
 *   毎tick 位置・回転・スケールを経過時間から閉形式で計算して Mesh.xform() に流す(dt 誤差が積もらない)。
 *
 *   Anim.add(h, o)  o の主な項目:
 *     dur   トラックの長さ(ms)           at    開始遅延(ms)          ease  'lin'|'out'|'in'|'io'|'back'|'snap'
 *     位置(どれか1つ):
 *       p0,p1          直線補間
 *       vel,grav       放物線(破片)。grav<0 で上昇(火の粉)
 *       orb:{c|follow,off,r0,r1,a0,w,y0,y1,axis}   周回・螺旋(半径 r0→r1, 角速度 w rad/s, 高さ y0→y1)
 *       fn(e,el,u)     任意(e=イージング後の進捗, el=経過秒, u=線形進捗) → [x,y,z] または {p:[x,y,z], r:[rx,ry,rz]}
 *     回転: r0[3] + spin[3](rad/s)×経過秒、または r0→r1 補間 / face: 進行方向へ向ける
 *     拡縮: s0[3]→s1[3](sEase で別イージング)
 *     kill  終了時にメッシュも消す     then(h)  終了時コールバック
 *
 *   Anim.seq(owner, [[ms, fn], ...])  3段階フェーズ(予備動作→展開→炸裂)をタイムラインとして予約する。
 * ------------------------------------------------------------------- */
var Anim = { list: [], stat: { added: 0, dropped: 0, peak: 0 } };

Anim.E = {
  lin: function (u) { return u; },
  out: function (u) { var v = 1 - u; return 1 - v * v * v; },
  'in': function (u) { return u * u * u; },
  io: function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
  back: function (u) { var c = 1.70158, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; },
  snap: function (u) { return u < 0.25 ? u * 3.2 : 0.8 + (u - 0.25) * 0.2667; }
};

Anim.add = function (h, o) {
  if (!h || h.dead) return null;
  if (Anim.list.length >= CFG.FX.MAX_TRACKS) {
    if (h.prio < 2) { Anim.stat.dropped++; return null; }
    Anim.list.shift();
  }
  var t = U.now();
  var tr = { h: h, t0: t + (o.at || 0), dur: Math.max(1, o.dur || 300), o: o, p0: o.p0 || h.pos.slice(),
             r0: o.r0 || h.rot.slice(), s0: o.s0 || h.scl.slice(), last: null };
  h.anim = true;
  Anim.list.push(tr);
  Anim.stat.added++;
  if (Anim.list.length > Anim.stat.peak) Anim.stat.peak = Anim.list.length;
  return tr;
};

Anim._pos = function (tr, e, el, u) {
  var o = tr.o, p0 = tr.p0;
  if (o.fn) return o.fn(e, el, u);
  if (o.vel) {
    var g = o.grav === undefined ? 14 : o.grav;
    return [p0[0] + o.vel[0] * el, p0[1] + o.vel[1] * el - 0.5 * g * el * el, p0[2] + o.vel[2] * el];
  }
  if (o.orb) {
    var b = o.orb, c = b.c;
    if (b.follow) { var fp = A.pos(b.follow); if (!fp) return null; c = V.add(fp, b.off || [0, 1, 0]); }
    var r = b.r0 + ((b.r1 === undefined ? b.r0 : b.r1) - b.r0) * e, a = (b.a0 || 0) + (b.w || 6) * el;
    var y = (b.y0 || 0) + ((b.y1 === undefined ? (b.y0 || 0) : b.y1) - (b.y0 || 0)) * e;
    if (b.axis) {   // 任意平面(axis = {r,u} 基底)での周回
      var ax = b.axis;
      return V.add(c, V.add(V.add(V.mul(ax.r, Math.cos(a) * r), V.mul(ax.u, Math.sin(a) * r)), V.mul(ax.f, y)));
    }
    return [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
  }
  if (o.p1) return V.lerp(p0, o.p1, e);
  return null;
};

Anim.update = function () {
  if (!Anim.list.length) return;
  if (Mesh.mode === 'block' && (Eng.tickN % CFG.FX.BLOCK_ANIM_EVERY) !== 0) return;
  var t = U.now();
  /* 負荷上限: 多すぎる時は prio<2 のトラックを stride 本に1本ずつ交互に更新(位置は経過時間から求めるので遅れは出ない) */
  var stride = Math.max(1, Math.ceil(Anim.list.length / CFG.FX.XFORM_PER_TICK));
  Anim._rr = (Anim._rr || 0) + 1;
  for (var i = Anim.list.length - 1; i >= 0; i--) {
    var tr = Anim.list[i], h = tr.h, o = tr.o;
    if (h.dead) { Anim.list.splice(i, 1); continue; }
    if (t < tr.t0) continue;
    var u = Math.min(1, (t - tr.t0) / tr.dur), el = (t - tr.t0) / 1000;
    if (stride > 1 && h.prio < 2 && u < 1 && (i + Anim._rr) % stride !== 0) continue;
    var e = (Anim.E[o.ease || 'out'] || Anim.E.out)(u);
    var pos = Anim._pos(tr, e, el, u);
    var rot = null, scl = null;
    if (pos && pos.p) { rot = pos.r; pos = pos.p; }      // fn が {p:位置, r:回転} を返す形
    else if (o.spin) rot = [tr.r0[0] + o.spin[0] * el, tr.r0[1] + o.spin[1] * el, tr.r0[2] + o.spin[2] * el];
    else if (o.r1) rot = V.lerp(tr.r0, o.r1, e);
    else if (o.face && pos && tr.last) {
      var mv = V.sub(pos, tr.last);
      if (V.len(mv) > 0.02) rot = V.euler(mv, [0, 1, 0]);
    }
    if (o.s1) scl = V.lerp(tr.s0, o.s1, (Anim.E[o.sEase || 'lin'] || Anim.E.lin)(u));
    tr.last = pos;
    Mesh.xform(h, pos, rot, scl);
    if (u >= 1) {
      Anim.list.splice(i, 1);
      h.anim = false;
      if (o.kill) Mesh.remove(h);
      if (o.then) safe(function () { o.then(h); }, null, 'anim.then');
    }
  }
};

/* 3段階フェーズのタイムライン予約 */
Anim.seq = function (owner, steps) {
  for (var i = 0; i < steps.length; i++) {
    if (steps[i][0] <= 0) safe(steps[i][1], null, 'anim.seq');
    else Sched.at(steps[i][0], steps[i][1], owner);
  }
};

Anim.clearOwner = function (owner) {
  for (var i = Anim.list.length - 1; i >= 0; i--) if (Anim.list[i].h.owner === owner) Anim.list.splice(i, 1);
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
    pierce: !!o.pierce, homing: !!o.homing, turn: o.turn || 3, kb: o.kb, fall: !!o.fall, boom: !!o.boom, back: false, life0: o.life || 1.5,
    groundY: o.groundY, procScale: o.procScale, hit: {}, tgt: null, reacq: 0, mesh: null, vis: null, size: o.size || 0.5
  };
  var F = o.F || Vfx.ctx(o.mv, o.owner);
  p.vis = safe(function () { return Vfx.projNew(F, p); }, null, 'vfx.proj');
  if (p.fall) safe(function () { Vfx.fallStart(F, p); }, null, 'vfx.fall');
  Proj.list.push(p);
  return p;
};

Proj._end = function (i, explode) {
  var p = Proj.list[i];
  if (explode && p.aoe > 0) Proj._explode(p);
  if (p.mesh) Mesh.remove(p.mesh);
  if (p.vis) safe(function () { Vfx.projEnd(p, explode); }, null, 'vfx.projEnd');
  Proj.list.splice(i, 1);
};

Proj._explode = function (p) {
  var c = p.fall && p.groundY !== undefined ? [p.pos[0], Math.max(p.groundY, p.pos[1] - 0.5), p.pos[2]] : p.pos;
  if (!p.vis) Fx.impact(c, p.aoe, p.mv.type);
  Combat.aoe(p.owner, p.mv, c, p.aoe, p.power, { kb: p.kb === undefined ? (p.mv.kb || 6) : p.kb, up: 4, quiet: false, procScale: p.procScale });
};

Proj.update = function (dt) {
  for (var i = Proj.list.length - 1; i >= 0; i--) {
    var p = Proj.list[i];
    if (!Ent.exists(p.owner)) { Proj._end(i, false); continue; }
    p.life -= dt;
    if (p.life <= 0) { Proj._end(i, p.fall); continue; }

    /* ブーメラン: 往路の半分を過ぎたら持ち主へ戻る(復路でもう一度当たる) */
    if (p.boom) {
      var op0 = A.pos(p.owner);
      if (!p.back && (p.life <= p.life0 * 0.55 || Eng.solid(p.pos[0], p.pos[1], p.pos[2]))) { p.back = true; p.hit = {}; }
      if (p.back && op0) {
        var home = [op0[0], op0[1] + 1.2, op0[2]];
        if (V.dist(home, p.pos) < 1.4) { Proj._end(i, false); continue; }
        p.dir = V.norm(V.sub(home, p.pos));
      }
    }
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
      if (!p.fall && !p.boom && Eng.solid(p.pos[0], p.pos[1], p.pos[2])) { Proj._end(i, true); done = true; break; }
      for (var j = 0; j < Eng.snap.length; j++) {
        var t = Eng.snap[j];
        if (t.id === p.owner || !t.ok || p.hit[t.id]) continue;
        if (V.dist(p.pos, t.center) < p.radius + 0.55) {
          if (p.aoe > 0) { Proj._end(i, true); done = true; break; }
          p.hit[t.id] = true;
          Combat.hit(p.owner, t.id, p.mv, p.power, { dir: p.dir, kb: p.kb, up: 1.5, procScale: p.procScale });
          if (!p.pierce) { if (p.vis) p.vis.hitAt = t.center; Proj._end(i, true); done = true; break; }
        }
      }
    }
    if (!done && p.mesh) Mesh.move(p.mesh, p.pos);
    if (!done && p.vis) Vfx.projStep(p);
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
            next: t + o.tick * 1000, per: o.per, kind: o.kind, pull: o.pull || 0, F: o.F || Vfx.ctx(o.mv, o.owner), n: 0 };
  Zone.list.push(z);
  safe(function () { Vfx.field(z.F, z); }, null, 'vfx.field');
  return z;
};

Zone.update = function () {
  var t = U.now();
  for (var i = Zone.list.length - 1; i >= 0; i--) {
    var z = Zone.list[i];
    if (t >= z.until || !Ent.exists(z.owner)) { Zone.list.splice(i, 1); continue; }
    if (t < z.next) continue;
    z.next += z.tickMs;
    z.n++;
    Vfx.fieldTick(z.F, z, 2);
    /* 陣は寿命(最大9秒)が長いので、効果が続く間は魔法陣を張り直す */
    if (z.n % Math.max(1, Math.round(CFG.MESH.MAX_TTL * 0.8 / z.tickMs)) === 0 && z.until - t > 600) Vfx.field(z.F, z);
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
      }
    }
  }
};

/* ---------------------------------------------------------------------
 * Fam: 召喚した使い魔（エンジン内で簡易シミュレーション。HP無し・時間制）
 * ------------------------------------------------------------------- */
var Fam = { list: [] };

Fam.spawn = function (owner, mv, idx, total, F) {
  var mine = Fam.list.filter(function (f) { return f.owner === owner; });
  while (mine.length >= CFG.ENG.MAX_FAM_PER_OWNER) {
    var old = mine.shift();
    Vfx.famEnd(old);
    Fam.list.splice(Fam.list.indexOf(old), 1);
  }
  var op = A.pos(owner);
  if (!op) return null;
  var a = (idx / Math.max(1, total)) * Math.PI * 2;
  var pos = [op[0] + Math.cos(a) * 2, op[1] + 1.8, op[2] + Math.sin(a) * 2];
  var dur = (mv.dur || 14) * 1000, t = U.now();
  var f = { owner: owner, mv: mv, pos: pos, until: t + dur, next: t + 800, per: mv.power * 0.18, body: null, F: F || Vfx.ctx(mv, owner) };
  /* 召喚陣の光が収束した瞬間(0.38秒後)に姿を現す */
  Sched.at(380, function () { if (Fam.list.indexOf(f) >= 0) f.body = Vfx.famBody(f.F, f.pos, Math.max(200, f.until - U.now())); }, owner);
  Fam.list.push(f);
  return f;
};

Fam.update = function (dt) {
  var t = U.now();
  for (var i = Fam.list.length - 1; i >= 0; i--) {
    var f = Fam.list[i];
    if (t >= f.until || !Ent.exists(f.owner)) {
      Vfx.famEnd(f);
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
    Vfx.famStep(f);
    if (near && bd < 2.8 && t >= f.next) {
      f.next = t + 1200;
      Combat.hit(f.owner, near.id, f.mv, f.per, { dir: V.sub(near.center, f.pos), kb: 3, up: 1, quiet: true });
      Vfx.blade(f.F, f.pos, V.sub(near.center, f.pos), 1.4, -1, 1, 140, 0.9, 0, 0.8);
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
  errs = errs.concat(Vfx.check(d)).concat(HitFx.check(d));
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
  var F = Vfx.ctx(mv, id);
  var ctx = { src: id, P: P, mv: mv, slot: slot, pos: pos, eye: A.eye(id) || [pos[0], pos[1] + 1.6, pos[2]], dir: A.facing(id), F: F, pre: 0 };
  var pre = Eng.precastMs(mv);

  /* ① 予備動作 → ② 展開(Kinds) → ③ 炸裂(各 Kinds/Vfx が命中時に) */
  if (pre <= 0) {
    var ok = safe(function () { return Kinds[mv.kind](ctx); }, false, 'cast:' + mv.id);
    if (ok === false) return false;
    if (mv.back && mv.kind !== 'dashSlash' && mv.kind !== 'combo') HitFx.retreat(id, ctx.dir, 200);
    safe(function () { Vfx.charge(F, ctx, 160); }, null, 'vfx.charge');
  } else {
    ctx.pre = pre;
    safe(function () { Vfx.charge(F, ctx, pre); }, null, 'vfx.charge');
    Sched.at(pre, function () {
      var refund = function (why) { if (P.cd[mid] === cdAt) delete P.cd[mid]; if (why) A.fly(id, why, '#aaaaaa', 700); };
      if (!Ent.alive(id)) return refund();
      if (Status.isBound(id)) return refund(mv.name + ' の詠唱が中断された');
      var p2 = A.pos(id);
      if (!p2) return refund();
      ctx.pos = p2; ctx.eye = A.eye(id) || [p2[0], p2[1] + 1.6, p2[2]]; ctx.dir = A.facing(id);   // 予備動作中の向き変更に追従
      if (t - Eng.stamp > 120) Eng.refresh();
      var r = safe(function () { return Kinds[mv.kind](ctx); }, false, 'cast:' + mv.id);
      if (r === false) refund();
      else if (mv.back && mv.kind !== 'dashSlash' && mv.kind !== 'combo') HitFx.retreat(id, ctx.dir, 200);
    }, id);
  }

  var cdAt = t + Eng.ctMs(P, mv);
  P.cd[mid] = cdAt;     // CTは技IDごと(枠入れ替えでの回避を防ぐ)
  A.fly(id, mv.name + '！', TYPE_BY_ID[mv.type].color, 700);
  return true;
};

/* 予備動作の長さ。補助魔法は即時(SSは全て1秒チャージ) */
Eng.precastMs = function (mv) {
  if (mv.quick && mv.rank !== 'SS') return 0;
  if (mv.rank !== 'SS' && mv.cat === 'support') return CFG.FX.PRECAST_SUPPORT;
  return CFG.FX.PRECAST[mv.rank] || 0;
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
  var mv = c.mv, F = c.F, d = Eng.assist(c.src, c.pos, c.dir, mv.range + 3), f = mv.dash || 13, wu = (mv.windup || 0.22) * 1000;
  A.impulse(c.src, [d[0] * f, 2.0, d[2] * f]);
  Vfx.dash(F, c, d, wu + 150);
  Sched.at(wu, function () {
    if (!Ent.alive(c.src)) return;
    var p = A.pos(c.src);
    if (!p) return;
    var hits = Eng.cone(c.src, p, d, mv.range, mv.spin ? -1 : (mv.cone === undefined ? 0.0 : mv.cone)), n = 0;
    Vfx.strike(F, p, d, mv.range, 0, 1, true);
    if (mv.spin) Vfx.strike(F, p, V.mul(d, -1), mv.range, 1, 2, false);   // 回転斬りは背後にも剣閃
    for (var i = 0; i < hits.length; i++) {
      if (Combat.hit(c.src, hits[i].id, mv, mv.power, { dir: mv.spin ? undefined : d, kb: mv.kb || 7, up: 3 }) > 0) n++;
    }
    if (n) Vfx.shake(p, 0.35); else Vfx.snd(F, 'dash', p, 0.7, 1.2);
    if (mv.back) HitFx.retreat(c.src, d, 120);
  }, c.src);
  return true;
};

/* 2. 連撃: 踏み込みながらN連続斬り */
Kinds.combo = function (c) {
  var mv = c.mv, n = mv.hits || 3, gap = (mv.gap || 0.22) * 1000, per = mv.power / n;
  /* fin: 最後の一撃に威力を集中(例 0.5 = 総威力の半分を締めの一撃に) */
  var perLast = per;
  if (mv.fin && n > 1) { perLast = mv.power * mv.fin; per = mv.power * (1 - mv.fin) / (n - 1); }
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * gap, function () {
        if (!Ent.alive(c.src) || Status.isBound(c.src)) return;
        var p = A.pos(c.src);
        if (!p) return;
        var d = Eng.assist(c.src, p, A.facing(c.src), mv.range + 2), last = (i === n - 1);
        if (!mv.spin) A.impulse(c.src, [d[0] * (mv.lunge || 5), 0.7, d[2] * (mv.lunge || 5)]);
        var hits = Eng.cone(c.src, p, d, mv.range, mv.spin ? -1 : 0.15);
        /* spin: 剣閃が自分の周りを一周する / 通常: 左右交互 */
        var sd = mv.spin ? V.rotY(d, (i / n) * Math.PI * 2) : V.rotY(d, (i % 2 ? 0.2 : -0.2));
        Vfx.strike(c.F, p, sd, mv.range, i, n, last);
        for (var k = 0; k < hits.length; k++) {
          Combat.hit(c.src, hits[k].id, mv, last ? perLast : per, { dir: mv.spin ? undefined : d, kb: last ? (mv.kb || 8) * (mv.fin ? 1.8 : 1.4) : 1.5, up: last ? 4 : 0.5, quiet: !last, procScale: last ? 1 : 0.5 });
        }
        if (!hits.length) Vfx.snd(c.F, 'hit', p, 0.45, 1 + i * 0.1);
        if (last && mv.back) HitFx.retreat(c.src, d, 120);
      }, c.src);
    })(i);
  }
  return true;
};

/* 3. ジャンプ叩きつけ: 跳躍→急降下→着地衝撃波 */
Kinds.slam = function (c) {
  var mv = c.mv, d = Eng.assist(c.src, c.pos, c.dir, 9), fwd = mv.fwd || 5;
  A.impulse(c.src, [d[0] * fwd, mv.jump || 14, d[2] * fwd]);
  Vfx.leap(c.F, c);
  Sched.at(380, function () { if (Ent.alive(c.src)) A.impulse(c.src, [d[0] * 2, -(mv.dive || 18), d[2] * 2]); }, c.src);
  function land(p) {
    Eng.refresh();
    Vfx.slamLand(c.F, p, mv.range);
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
  Proj.spawn({ owner: c.src, mv: mv, pos: muzzle(c, d), dir: d, speed: sp, life: mv.range / sp * (mv.boom ? 2.2 : 1), radius: mv.radius || 0.9,
               power: mv.power, aoe: mv.boom ? 0 : mv.aoe, kb: mv.kb, size: mv.size || 0.55, F: c.F, boom: !!mv.boom, pierce: !!mv.boom });
  Vfx.snd(c.F, 'cast', c.pos, 0.9, 1);
  return true;
};

/* 5. 連射弾 */
Kinds.barrage = function (c) {
  var mv = c.mv, n = mv.shots || 5, gap = mv.fan ? 0 : (mv.gap || 0.14) * 1000, sp = mv.speed || 22, per = mv.power / n;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * gap, function () {
        if (!Ent.alive(c.src) || Status.isBound(c.src)) return;
        var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
        d = Eng.aimAssist(c.src, eye, d, mv.range, 0.95);
        if (mv.fan) d = V.rotY(d, (i - (n - 1) / 2) * mv.fan);     // 扇状に一斉発射
        else d = V.norm(V.add(d, [U.rand(-1, 1) * (mv.spread || 0.05), U.rand(-1, 1) * (mv.spread || 0.05) * 0.6, U.rand(-1, 1) * (mv.spread || 0.05)]));
        Proj.spawn({ owner: c.src, mv: mv, pos: V.add(V.add(eye, V.mul(d, 1.8)), Vfx.muzzleOff(d, i)), dir: d, speed: sp, life: mv.range / sp,
                     radius: mv.radius || 0.8, power: per, aoe: mv.aoe, kb: mv.kb === undefined ? 2 : mv.kb, size: 0.4, F: c.F, procScale: Math.min(1, 2 / n) });
        Vfx.snd(c.F, 'cast', eye, 0.55, 1 + Math.min(i, 4) * 0.08);   // 連射はテンポよくピッチを上げる
      }, c.src);
    })(i);
  }
  return true;
};

/* 6. ビーム: 照準線上の全員に命中(貫通) */
Kinds.beam = function (c) {
  var mv = c.mv, wu = (mv.windup || 0.2) * 1000;
  if (c.pre) wu = Math.max(80, wu - c.pre);          // 予備動作の分だけ詠唱を短縮(合計は従来通り)
  Vfx.ring(c.F, c.pos, 0.3, 1.5, wu + 120, 6, 0.1, 'debris');
  Sched.at(wu, function () {
    if (!Ent.alive(c.src)) return;
    var eye = A.eye(c.src) || c.eye, d = Eng.aimAssist(c.src, eye, A.facing(c.src), mv.range, 0.97);
    var e = Eng.rayEnd(eye, d, mv.range), len = e.dist;
    Vfx.beam(c.F, V.add(eye, V.mul(d, 1.2)), e.pos, mv.width || 1.3);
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
  }, c.src);
  return true;
};

/* 7. 頭上落下: 照準点に予兆リング→隕石/氷柱などが落下(複数可) */
Kinds.skyfall = function (c) {
  var mv = c.mv, ctr = aimPoint(c), rad = mv.radius || 3.5, rain = mv.rain || 1;
  var delay = (mv.delay || 0.8) * 1000, h = mv.height || 14;
  var per = rain > 1 ? mv.power / rain * (mv.rainBoost || 1.6) : mv.power;
  Vfx.fallWarn(c.F, ctr, rad, delay);
  Vfx.snd(c.F, 'cast', c.pos, 0.9, 0.8);
  for (var i = 0; i < rain; i++) {
    (function (i) {
      var off = rain > 1 ? [U.rand(-1, 1) * rad * 1.2, U.rand(-1, 1) * rad * 1.2] : [0, 0];
      var cx = ctr[0] + off[0], cz = ctr[2] + off[1];
      Sched.at(delay + i * (mv.stagger || 0.14) * 1000, function () {
        if (!Ent.exists(c.src)) return;
        var gy = Eng.groundY(cx, ctr[1] + h, cz, h + 20);
        Proj.spawn({ owner: c.src, mv: mv, pos: [cx, gy + h, cz], dir: [0, -1, 0], speed: 24, life: 2.5,
                     radius: 0.8, power: per, aoe: rain > 1 ? Math.max(2.2, rad * 0.55) : rad,
                     kb: mv.kb === undefined ? 7 : mv.kb, fall: true, groundY: gy, size: rain > 1 ? 0.7 : 1.1, F: c.F, procScale: rain > 1 ? Math.min(1, 2 / rain) : 1 });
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
                     radius: 0.9, power: per, homing: true, turn: mv.turn || 3.5, aoe: mv.aoe, kb: mv.kb, size: 0.55, F: c.F, procScale: Math.min(1, 1.5 / n) });
        Vfx.snd(c.F, 'cast', eye, 0.6, 1.1 + i * 0.06);
      }, c.src);
    })(i);
  }
  return true;
};

/* 9. モブ召喚(使い魔) */
Kinds.summon = function (c) {
  var mv = c.mv, n = mv.n || 2, made = 0;
  for (var i = 0; i < n; i++) if (Fam.spawn(c.src, mv, i, n, c.F)) made++;
  if (!made) return false;
  Vfx.summon(c.F, c.pos);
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
    var p = t.pos;
    Vfx.bind(c.F, p, ms);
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
               per: mv.power * tick / dur, kind: 'dmg', pull: mv.pull || 0, F: c.F });
  return true;
};

/* 12. 回復エリア */
Kinds.healZone = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), dur = mv.dur || 6, tick = mv.tick || 0.6;
  var total = mv.power * 0.8 * Calc.magF(mag);
  Zone.spawn({ owner: c.src, mv: mv, pos: [c.pos[0], c.pos[1], c.pos[2]], r: mv.radius || 3.5, dur: dur, tick: tick,
               per: total * tick / dur, kind: 'heal', F: c.F });
  Vfx.snd(c.F, 'heal', c.pos, 0.9, 1);
  return true;
};

/* 13. バリア: ダメージを吸収 */
Kinds.barrier = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), dur = (mv.dur || 6) * 1000;
  Status.addBarrier(c.src, mv.power * 0.8 * Calc.magF(mag), dur);
  if (mv.reflect) Status.get(c.src).reflect = { until: U.now() + dur, v: mv.reflect };
  if (mv.heal) HitFx.selfHeal(c.src, mv.heal);
  Vfx.shield(c.F, c.src, c.pos, dur);
  return true;
};

/* 14. ワープ: 視線方向へ瞬間移動(任意で到着時に斬撃) */
Kinds.warp = function (c) {
  var mv = c.mv, d = V.hdir(c.dir), best = 0, y = c.pos[1];
  if (mv.rear) d = V.mul(d, -1);          // 後退ワープ: 視線と逆へ跳ぶ
  for (var k = 1; k <= mv.range; k++) {
    var x = c.pos[0] + d[0] * k, z = c.pos[2] + d[2] * k;
    if (Eng.solid(x, y + 0.2, z) || Eng.solid(x, y + 1.2, z)) break;
    if (!Eng.solid(x, y - 1, z) && !Eng.solid(x, y - 2, z)) { if (!Eng.solid(x, y - 3, z)) break; }
    best = k;
  }
  if (best < 2) { A.fly(c.src, '進めない', '#aaaaaa', 600); return false; }
  var dest = [c.pos[0] + d[0] * best, c.pos[1], c.pos[2] + d[2] * best];
  Vfx.blink(c.F, c.pos, dest);
  A.setPos(c.src, dest);
  A.stop(c.src);
  Status.get(c.src).invuln = U.now() + 350;
  if (mv.strike) {
    Sched.at(140, function () {
      if (!Ent.alive(c.src)) return;
      Eng.refresh();
      var hits = Eng.cone(c.src, dest, d, mv.strikeRange || 3.5, 0.0);
      Vfx.strike(c.F, dest, d, mv.strikeRange || 3.5, 0, 1, true);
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
  Vfx.aura(c.F, { owner: c.src, pos: c.pos });
  if (mv.heal) { HitFx.selfHeal(c.src, mv.heal); msgs.push('HP+' + mv.heal + '%'); }
  A.fly(c.src, msgs.join(' ') + ' (' + (ms / 1000) + '秒)', TYPE_BY_ID[mv.type].color, 1100);
  Eng.applyEffects(c.src);
  return true;
};

/* 16. SS 一撃必殺: 予兆(照準線)→狭い範囲の最寄りの敵を即死 */
Kinds.ohko = function (c) {
  var mv = c.mv, wind = (mv.windup || 0.9) * 1000;
  if (c.pre) wind = Math.max(120, wind - c.pre);     // SSの1秒チャージが詠唱を兼ねる
  Vfx.bar(c.F, V.add(c.eye, V.mul(c.dir, 1.5)), V.add(c.eye, V.mul(c.dir, mv.range)), 0.08, 'shell', wind + 150, 4);
  if (!c.pre) A.fly(c.src, '…' + mv.name + '、詠唱中', TYPE_BY_ID[mv.type].color, wind);
  Sched.at(wind, function () {
    if (!Ent.alive(c.src)) return;
    var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
    var list = Eng.cone3(c.src, eye, d, mv.range, mv.cone || 0.93);
    var cc = { src: c.src, pos: A.pos(c.src) || c.pos, eye: eye, dir: d };
    Vfx.ult(c.F, cc, list.length ? list[0].pos : null);
    if (!list.length) { A.fly(c.src, '外れた…', '#aaaaaa', 800); return; }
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
    for (var dk in s.dots) {
      var dd = s.dots[dk];
      if (!dd) continue;
      if (t >= dd.until) { s.dots[dk] = null; if (dk === 'burn') s.burn = null; continue; }
      if (t >= dd.next) {
        dd.next += 1000;
        Combat.dot(id, dd.pts, dd.src, HitFx.DEF[dk] ? HitFx.DEF[dk].name : 'やけど');
        var bp = A.pos(id);
        if (bp) Fx.spark([bp[0], bp[1] + 1, bp[2]], HitFx.DEF[dk] ? HitFx.DEF[dk].fxType : 'fire', 2);
      }
    }
    if (s.reflect && s.reflect.until <= t) s.reflect = null;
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
  safe(Anim.update, null, 'anim');
  safe(Mesh.update, null, 'mesh');
};

/* 参加者が抜けた/倒れた時の後始末 */
Eng.purge = function (id) {
  Sched.clearOwner(id);
  Anim.clearOwner(id);
  Mesh.clearOwner(id);
  var i;
  for (i = Proj.list.length - 1; i >= 0; i--) if (Proj.list[i].owner === id) Proj._end(i, false);
  for (i = Zone.list.length - 1; i >= 0; i--) if (Zone.list[i].owner === id) Zone.list.splice(i, 1);
  for (i = Fam.list.length - 1; i >= 0; i--) {
    if (Fam.list[i].owner === id) { Vfx.famEnd(Fam.list[i]); Fam.list.splice(i, 1); }
  }
  Status.clear(id);
  Msg.forget(id);
};

// ======================== 04b_vfx.js ========================
/* =====================================================================
 * 特殊・魔法PvP  04b_vfx.js
 *   技の演出ライブラリ Vfx: 12モチーフ × バリエーション × 10タイプの質感
 *
 *  ・全演出は Mesh.spawn(上限・TTL・hideDist 管理)で作り、Anim(毎tick補間)で動かす。
 *  ・全技は3段階: ①予備動作 Vfx.charge  ②展開・飛翔(各モチーフの main 関数)  ③命中・炸裂 Vfx.impact
 *  ・パーツの層: core=芯(白〜発光・prio2=絶対に残す) / shell=外殻(タイプ色・prio1) / debris=破片・残像(prio0=軽量化で間引く)
 *  ・各技の見た目は技データの animStyle で決まる(src/moves/*.js):
 *      m  モチーフ(下の VFX_MOTIFS のキー)     v  バリエーション(モチーフごとの形)
 *      sp 回転速度倍率   sc サイズ倍率   n 枚数/本数/粒数   tn 色味(0標準/1差し色外殻/2差し色芯)
 *      sh カメラ揺れ(1=有り)   bp 炸裂パターン(VFX_BURST)   u SSアルティメット(1秒チャージ+2.5倍)
 * ===================================================================== */

var VFX_MOTIFS = {
  slash:    { name: '斬撃',       kinds: ['dashSlash', 'combo'],  v: ['arc', 'x', 'cross', 'fang', 'claw', 'whip', 'spin', 'thrust', 'crescent'] },
  rush:     { name: '突進',       kinds: ['dashSlash', 'warp'],   v: ['charge', 'comet', 'zigzag', 'spiral', 'horn', 'roll', 'blink', 'phase'] },
  impact:   { name: '打撃',       kinds: ['combo', 'slam'],       v: ['punch', 'kick', 'stomp', 'quake', 'crater', 'pillar', 'hammer', 'body'] },
  beam:     { name: 'ビーム',     kinds: ['beam'],                v: ['laser', 'wide', 'twin', 'spiral', 'wave', 'prism'] },
  orb:      { name: '弾',         kinds: ['bolt', 'homing'],      v: ['ball', 'bomb', 'shard', 'bubble', 'spinner', 'star', 'disc', 'skull', 'wisp', 'seek', 'gem'] },
  multi:    { name: '連射',       kinds: ['barrage', 'homing'],   v: ['needle', 'arrow', 'pellet', 'star', 'seed', 'spark', 'leaf', 'bone', 'swarm'] },
  fall:     { name: '落下',       kinds: ['skyfall'],             v: ['meteor', 'thunder', 'icicle', 'rain', 'geyser', 'erupt', 'rock', 'spear', 'star', 'curse'] },
  breath:   { name: 'ブレス',     kinds: ['beam'],                v: ['flame', 'blizzard', 'wind', 'sonic', 'mist', 'stream', 'spore'] },
  field:    { name: '設置陣',     kinds: ['zone', 'healZone', 'barrier', 'buff'],
              v: ['circle', 'storm', 'spike', 'vortex', 'mist', 'thorn', 'static', 'frost', 'curse', 'quake', 'heal', 'aura', 'shield'] },
  bind:     { name: '拘束',       kinds: ['freeze'],              v: ['ice', 'vine', 'chain', 'web', 'shadow', 'stone', 'magnet'] },
  summon:   { name: '召喚',       kinds: ['summon'],              v: ['gate', 'swarm', 'golem', 'spirit'] },
  ultimate: { name: 'アルティメット', kinds: ['ohko'],            v: ['zero', 'meteor', 'sword', 'scythe'] }
};
var VFX_BURST = ['ring', 'star', 'cross', 'x', 'dai', 'flower', 'spiral', 'dome', 'column', 'shards'];
/* field の専用バリエーションと kind の対応(回復=heal / バリア=shield / バフ=aura) */
var VFX_FIELD_KIND = { heal: 'healZone', shield: 'barrier', aura: 'buff' };

var Vfx = { _cache: {}, _blk: {}, _s0: {}, _combo: {}, stat: { charge: 0, main: 0, impact: 0, hit: 0 } };
Vfx.RS = { C: 0.85, B: 1, A: 1.15, S: 1.35, SS: 1.6 };
Vfx.TAU = Math.PI * 2;

/* ---- 技データ検証(defineMove から呼ぶ) ---- */
Vfx.check = function (d) {
  var a = d.animStyle, e = [];
  if (!a || typeof a !== 'object') return ['animStyle必須'];
  var M = VFX_MOTIFS[a.m];
  if (!M) return ['animStyle.m不正:' + a.m];
  if (M.kinds.indexOf(d.kind) < 0) e.push('animStyle.m=' + a.m + ' は kind=' + d.kind + ' に使えない');
  if (M.v.indexOf(a.v) < 0) e.push('animStyle.v不正:' + a.v);
  if (a.m === 'field') {
    var need = VFX_FIELD_KIND[a.v];
    if (need && need !== d.kind) e.push('animStyle.v=' + a.v + ' は kind=' + need + ' 専用');
    if (!need && d.kind !== 'zone') e.push('kind=' + d.kind + ' の field は heal/shield/aura');
  }
  if (a.bp !== undefined && VFX_BURST.indexOf(a.bp) < 0) e.push('animStyle.bp不正:' + a.bp);
  if (a.sp !== undefined && !(a.sp >= 0.3 && a.sp <= 3)) e.push('animStyle.sp範囲外');
  if (a.sc !== undefined && !(a.sc >= 0.5 && a.sc <= 2.5)) e.push('animStyle.sc範囲外');
  if (a.n !== undefined && !(a.n >= 1 && a.n <= 12)) e.push('animStyle.n範囲外');
  if ((d.rank === 'SS') !== !!a.u) e.push('animStyle.u はSSランクだけ1');
  return e;
};

/* ---- スタイル解決(技ごとにキャッシュ) ---- */
Vfx.style = function (mv) {
  var c = Vfx._cache[mv.id];
  if (c) return c;
  var a = mv.animStyle || {}, T = TYPE_FX[mv.type] || TYPE_FX.normal, tn = a.tn || 0;
  c = {
    id: mv.id, type: mv.type, rank: mv.rank, kind: mv.kind, T: T, mote: T.mote,
    m: a.m || 'orb', v: a.v || 'ball', sp: a.sp || 1, sc: (a.sc || 1) * (Vfx.RS[mv.rank] || 1), n: a.n || 3,
    bp: a.bp || 'ring', sh: a.sh || 0, u: a.u || 0, big: a.u ? CFG.FX.ULT_SCALE : 1,
    c0: tn === 2 ? T.acc : T.core, c1: tn === 1 ? T.acc : T.shell, c2: tn === 1 ? T.shell : T.acc,
    pitch: T.pitch * (1 + ((a.n || 3) % 3 - 1) * 0.04)
  };
  Vfx._cache[mv.id] = c;
  return c;
};

/* タイプだけ分かる共通演出(CPU攻撃・やけど等)用のスタイル */
Vfx.style0 = function (type, sc) {
  var k = type + '@' + (sc || 1);
  if (Vfx._s0[k]) return Vfx._s0[k];
  var T = TYPE_FX[type] || TYPE_FX.normal;
  return (Vfx._s0[k] = { id: '_' + type, type: type, rank: 'B', T: T, mote: T.mote, m: 'orb', v: 'ball', sp: 1, sc: sc || 1, n: 3,
                         bp: 'ring', sh: 0, u: 0, big: 1, c0: T.core, c1: T.shell, c2: T.acc, pitch: T.pitch });
};

/* 1回の発動ごとの文脈(スタイル + 持ち主)。Object.create でキャッシュを汚さない */
Vfx.ctx = function (mv, owner) {
  var F = Object.create(Vfx.style(mv));
  F.own = owner || null;
  return F;
};

/* 層ごとのブロック(ブロック代替描画用) */
Vfx.blk = function (type, layer) {
  var k = type + ':' + layer;
  if (Vfx._blk[k]) return Vfx._blk[k];
  var T = TYPE_FX[type], list = T ? (layer === 'core' ? T.cb : (layer === 'shell' ? T.sb : T.db)) : null, name = null;
  if (list) for (var i = 0; i < list.length && !name; i++) if (A.blockOk(list[i])) name = list[i];
  return (Vfx._blk[k] = name || Fx.blk(type));
};

/* 粒子数の品質係数(ブロック代替/軽量化時は減らす。コアは別扱いで減らさない) */
Vfx.k = function (n) {
  var q = (Mesh.mode === 'block' ? CFG.FX.BLOCK_QUALITY : 1) * (Mesh.isLight() ? CFG.FX.LIGHT_QUALITY : 1);
  return Math.max(1, Math.round(n * q));
};

/* ---- パーツ生成(全演出の唯一の入口) ---- */
Vfx.part = function (F, layer, pos, scl, rot, ttl, prio, moving) {
  return Mesh.spawn({ moving: !!moving,
    pos: pos, block: Vfx.blk(F.type, layer), scl: scl, size: scl[0], rot: rot || [0, 0, 0], ttl: ttl,
    prio: prio === undefined ? (layer === 'core' ? 2 : (layer === 'shell' ? 1 : 0)) : prio,
    owner: F.own || null, layer: layer,
    e: layer === 'debris' ? F.c2 : F.c0, d: layer === 'core' ? F.c0 : F.c1
  });
};

/* 生成 + トラック。h が作れなかった(上限/距離)ときは何もしない */
Vfx.anim = function (F, layer, pos, scl, rot, ttl, o, prio) {
  var h = Vfx.part(F, layer, pos, scl, rot, ttl, prio, !!o);
  if (h && o) { o.dur = o.dur || ttl; Anim.add(h, o); }
  return h;
};

/* ---- 音 ---- */
Vfx.snd = function (F, kind, pos, vol, rate) { A.sound(kind, pos, vol || 1, (rate || 1) * F.pitch); };

/* 命中音: 低音(重み)+高音(タイプの音色)の2層。連続ヒットはピッチが 1.0→1.15→1.3 と上がる */
Vfx.hitSnd = function (F, pos, src) {
  var t = U.now(), cb = Vfx._combo[src];
  if (!cb || t - cb.t > 450) cb = Vfx._combo[src] = { t: t, k: 0 };
  else { cb.k = Math.min(2, cb.k + 1); cb.t = t; }
  A.sound('heavy', pos, 1, (F.T.heavy ? 0.45 : 0.6));
  A.sound(F.T.snd, pos, 0.8, F.pitch * (1 + 0.15 * cb.k) * 1.25);
  return cb.k;
};

/* カメラ揺れ(APIが有る環境のみ)。近くのプレイヤー全員 */
Vfx.shake = function (pos, power) {
  for (var i = 0; i < Eng.players.length; i++) {
    var p = Eng.players[i];
    if (p && p.pos && V.dist(p.pos, pos) <= CFG.FX.SHAKE_R) A.shake(p.id, power, 260);
  }
};

/* =====================================================================
 * 基本部品
 * ===================================================================== */

/* 中心へ一瞬膨らんで消える閃光(コア) */
Vfx.flash = function (F, pos, s, dur, layer) {
  return Vfx.anim(F, layer || 'core', pos, [s * 0.3, s * 0.3, s * 0.3], [0, 0.7, 0.7], dur || 160,
                  { s1: [s, s, s], spin: [0, 9, 6], ease: 'out', kill: true });
};

/* タイプの質感をもった粒子 n 個(火の粉/水滴/葉/稲妻/結晶/岩/金属片/闇/霊火/プリズム) */
Vfx.motes = function (F, pos, n, spd, bias) {
  n = Vfx.k(n);
  var s = 0.22 * Math.sqrt(F.sc), m = F.mote;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Vfx.TAU, h = Math.cos(a), z = Math.sin(a), v = spd * U.rand(0.6, 1.2);
    var b = bias || [0, 0, 0], ttl = U.rand(380, 720), p0 = [pos[0], pos[1], pos[2]];
    var vel = [h * v + b[0], U.rand(1.5, 4) + b[1], z * v + b[2]];
    switch (m) {
      case 'ember':
        Vfx.anim(F, 'debris', p0, [s, s, s], [0, a, 0.6], ttl, { vel: [vel[0] * 0.5, U.rand(1.5, 3.5), vel[2] * 0.5], grav: -4, spin: [3, 5, 0], s1: [0.04, 0.04, 0.04], kill: true });
        break;
      case 'drop':
        Vfx.anim(F, 'debris', p0, [s * 0.8, s * 1.2, s * 0.8], [0, 0, 0], ttl, { vel: vel, grav: 20, face: true, s1: [0.05, 0.08, 0.05], kill: true,
          then: i < 2 ? function (hh) { Vfx.ring(F, [hh.pos[0], hh.pos[1] - 0.2, hh.pos[2]], 0.2, 0.9, 260, 6, 0, 'debris'); } : null });
        break;
      case 'leaf':
        (function (ph, dx, dz) {
          Vfx.anim(F, 'debris', p0, [s * 1.4, 0.05, s * 0.9], [0, ph, 0], ttl + 300, { dur: ttl + 300, ease: 'lin', spin: [2.5, 4, 1.5], s1: [0.05, 0.03, 0.05], kill: true,
            fn: function (e, el) { return [p0[0] + dx * el + Math.sin(el * 9 + ph) * 0.45, p0[1] + 2.2 * el - 2.4 * el * el, p0[2] + dz * el + Math.cos(el * 7 + ph) * 0.45]; } });
        })(a, vel[0] * 0.6, vel[2] * 0.6);
        break;
      case 'bolt':
        Vfx.anim(F, i % 2 ? 'shell' : 'debris', p0, [U.rand(0.5, 0.9), 0.06, 0.06], [U.rand(-1, 1), a, U.rand(-1, 1)], 160,
          { p1: V.add(p0, [h * v * 0.22, U.rand(-0.3, 0.6), z * v * 0.22]), ease: 'snap', s1: [0.1, 0.03, 0.03], kill: true }, 0);
        break;
      case 'crystal':
        Vfx.anim(F, 'debris', p0, [s, s * 1.4, s], [0, a, Math.PI / 4], ttl, { vel: vel, grav: 11, spin: [0, 12, 0], s1: [0.05, 0.08, 0.05], kill: true });
        break;
      case 'rock':
        Vfx.anim(F, 'debris', p0, [s * 1.7, s * 1.5, s * 1.6], [a, a, 0], ttl, { vel: [vel[0] * 0.8, vel[1] * 1.2, vel[2] * 0.8], grav: 26, spin: [3, 2, 4], s1: [s, s, s], kill: true });
        break;
      case 'glint':
        Vfx.anim(F, 'debris', p0, [s * 1.8, 0.04, s * 0.5], [0, a, 0], ttl * 0.8, { vel: [vel[0] * 1.4, vel[1], vel[2] * 1.4], grav: 9, spin: [0, 20, 14], s1: [0.05, 0.02, 0.05], kill: true });
        break;
      case 'void':
        var r0 = U.rand(1.6, 2.6);
        Vfx.anim(F, 'debris', [p0[0] + h * r0, p0[1] + U.rand(-0.4, 1.2), p0[2] + z * r0], [s * 1.2, s * 1.2, s * 1.2], [0, a, 0], ttl,
          { p1: p0, ease: 'in', spin: [0, -9, 0], s1: [0.05, 0.05, 0.05], kill: true });
        break;
      case 'wisp':
        (function (ph) {
          Vfx.anim(F, 'debris', p0, [s, s * 1.3, s], [0, 0, 0], ttl + 400, { dur: ttl + 400, ease: 'lin', spin: [0, 3, 0], s1: [0.04, 0.12, 0.04], kill: true,
            fn: function (e, el) { return [p0[0] + Math.sin(el * 5 + ph) * 0.5 + h * el * 0.8, p0[1] + el * 1.6, p0[2] + Math.cos(el * 4 + ph) * 0.5 + z * el * 0.8]; } });
        })(a);
        break;
      default:   /* prism: 芯/外殻/差し色を順番に使って虹色に散る */
        Vfx.anim(F, i % 3 === 0 ? 'shell' : 'debris', p0, [s, s, s], [0, a, 0.78], ttl, { vel: vel, grav: 12, spin: [8, 6, 0], s1: [0.04, 0.04, 0.04], kill: true }, 0);
    }
  }
};

/* 拡大する衝撃波リング(接線方向に寝かせた板 n 枚)。ax で任意の平面({r,u,f}基底)に立てられる */
Vfx.ring = function (F, c, r0, r1, dur, n, y, layer, ax, prio) {
  n = layer === 'core' ? n : Vfx.k(n);
  ax = ax || { r: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0] };
  var out = [];
  for (var i = 0; i < n; i++) {
    (function (a) {
      var tg = V.add(V.mul(ax.r, -Math.sin(a)), V.mul(ax.u, Math.cos(a)));
      var w0 = Math.max(0.15, Vfx.TAU * r0 / n * 0.8), w1 = Math.max(0.2, Vfx.TAU * r1 / n * 0.8);
      var base = V.add(c, V.mul(ax.f, y || 0));
      out.push(Vfx.anim(F, layer || 'shell', V.add(base, V.add(V.mul(ax.r, Math.cos(a) * r0), V.mul(ax.u, Math.sin(a) * r0))),
        [w0, 0.08, 0.24], V.euler(tg, ax.f), dur + 60,
        { dur: dur, ease: 'out', s1: [w1, 0.04, 0.14], kill: true,
          fn: function (e) { var r = r0 + (r1 - r0) * e; return V.add(base, V.add(V.mul(ax.r, Math.cos(a) * r), V.mul(ax.u, Math.sin(a) * r))); } }, prio));
    })(i / n * Vfx.TAU);
  }
  return out;
};

/* 2点間の棒(ビームの柱・稲妻の節)。chunk ごとに分割(ブロック代替でも途切れない) */
Vfx.bar = function (F, a, b, thick, layer, ttl, chunk, o) {
  var d = V.sub(b, a), L = V.len(d);
  if (L < 0.2) return [];
  var u = V.mul(d, 1 / L), rot = V.euler(u, Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]);
  var k = Math.max(1, Math.ceil(L / (chunk || 4))), seg = L / k, out = [];
  for (var i = 0; i < k; i++) {
    var c = V.add(a, V.mul(u, seg * (i + 0.5)));
    var h = Vfx.part(F, layer, c, [seg, thick, thick], rot, ttl);
    if (h) {
      out.push(h);
      if (o) Anim.add(h, { dur: o.dur || ttl, spin: o.spin ? [o.spin, 0, 0] : null, s1: o.s1 ? [seg, o.s1, o.s1] : null, ease: 'out' });
    }
  }
  return out;
};

/* 剣閃: 3枚重ね(芯=白 細 / 外殻=タイプ色 ×2 を少し遅らせる)の発光板が弧を描きながら拡大して振り抜く
 *   c 中心 / dir 向き / len 刃の長さ / a0→a1 振り角(rad) / dur ms / roll 刃の面の傾き(0=水平, π/2=縦) / off 横ずらし */
Vfx.blade = function (F, c, dir, len, a0, a1, dur, roll, off, thickMul) {
  var B = V.basis(V.hdir(dir)), ax = V.add(V.mul(B.r, Math.cos(roll)), V.mul(B.u, Math.sin(roll)));
  var N = V.cross(B.f, ax), base = off ? V.add(c, V.mul(B.r, off)) : c, tk = thickMul || 1;
  var layers = [['core', 0, 0.12, 1], ['shell', 0.16, 0.2, 1.08], ['shell', 0.32, 0.28, 1.16]];
  for (var i = 0; i < layers.length; i++) {
    (function (L) {
      function at(th) {
        var w = V.add(V.mul(B.f, Math.cos(th)), V.mul(ax, Math.sin(th)));
        var t = V.add(V.mul(B.f, -Math.sin(th)), V.mul(ax, Math.cos(th)));
        return { p: V.add(base, V.mul(w, len * 0.55)), r: V.euler(t, N) };
      }
      var s0 = at(a0 - L[1] * (a1 > a0 ? 1 : -1));
      var h = Vfx.part(F, L[0], s0.p, [len * 0.4 * L[3], L[2] * tk, 0.3 * tk], s0.r, dur + 90, L[0] === 'core' ? 2 : 1);
      if (!h) return;
      Anim.add(h, { dur: dur, ease: 'out', s1: [len * 1.15 * L[3], L[2] * 0.6 * tk, 0.3 * tk], kill: true,
        fn: function (e) { var q = at(a0 + (a1 - a0) * e - L[1] * (a1 > a0 ? 1 : -1) * (1 - e)); return { p: q.p, r: q.r }; } });
      if (L[0] !== 'core') return;
      /* 刃が通った軌跡に残像の光片を置いていく(外へ流れながら縮む) */
      for (var j = 1; j <= 3; j++) {
        (function (j) {
          Sched.at(dur * j / 4, function () {
            var q = at(a0 + (a1 - a0) * j / 4), out = V.mul(V.norm(V.sub(q.p, base)), 1.2);
            Vfx.anim(F, 'debris', q.p, [len * 0.35, 0.06, 0.18], q.r, 260, { p1: V.add(q.p, out), ease: 'out', s1: [0.08, 0.03, 0.05], kill: true }, 0);
          }, F.own);
        })(j);
      }
    })(layers[i]);
  }
};

/* 周囲8方向から中心へ光の粒が吸い込まれる(チャージ) */
Vfx.converge = function (F, c, n, r, dur, layer) {
  n = Vfx.k(n);
  for (var i = 0; i < n; i++) {
    var a = i / n * Vfx.TAU + Math.random() * 0.3, y = U.rand(-0.8, 1.2) * r * 0.4;
    var p0 = [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
    Vfx.anim(F, layer || 'debris', p0, [0.5, 0.07, 0.07], V.euler(V.sub(c, p0), [0, 1, 0]), dur + 40,
             { dur: dur, p1: c, ease: 'in', s1: [0.12, 0.05, 0.05], kill: true }, layer === 'shell' ? 1 : 0);
  }
};

/* 魔法陣: 正方形2枚を45度ずらした8芒星を地面スレスレで回転 + 外周から立ち上る光の柱 + 中心の宝珠 */
Vfx.circle = function (F, c, r, dur, spin, pillars, layer2) {
  var y = 0.12, edge = r * 1.414, out = [];
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < 4; i++) {
      (function (base, lay) {
        var p0 = [c[0] + Math.cos(base) * r * 0.707, c[1] + y, c[2] + Math.sin(base) * r * 0.707];
        var h = Vfx.part(F, lay, p0, [edge, 0.06, 0.16], [0, -base + Math.PI / 2, 0], dur, lay === 'core' ? 2 : 1);
        if (!h) return;
        out.push(h);
        Anim.add(h, { dur: dur, ease: 'lin', kill: true,
          fn: function (e, el) {
            var a = base + spin * (k ? -1 : 1) * el;
            return { p: [c[0] + Math.cos(a) * r * 0.707, c[1] + y + k * 0.04, c[2] + Math.sin(a) * r * 0.707], r: [0, -a + Math.PI / 2, 0] };
          } });
      })(i * Math.PI / 2 + k * Math.PI / 4, k ? (layer2 || 'shell') : 'core');
    }
  }
  /* 中心の宝珠(回転) */
  Vfx.anim(F, 'shell', [c[0], c[1] + 0.5, c[2]], [0.35, 0.35, 0.35], [0.6, 0, 0.6], dur, { spin: [0, spin * 2, 0], ease: 'lin', kill: true });
  /* 外周の光の柱: 立ち上がる → ゆっくり明滅 */
  var np = pillars === undefined ? 4 : pillars;
  for (var j = 0; j < np; j++) {
    var a = j / np * Vfx.TAU;
    var pb = [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r];
    Vfx.anim(F, 'shell', [pb[0], c[1] + 0.2, pb[2]], [0.16, 0.2, 0.16], [0, a, 0], Math.min(dur, 1400),
      { dur: 420, ease: 'back', s1: [0.16, 2.6, 0.16], fn: (function (pb) { return function (e) { return [pb[0], c[1] + 1.3 * e + 0.1, pb[2]]; }; })(pb) });
  }
  return out;
};

/* 立ち上がる柱(間欠泉・光柱・岩柱) */
Vfx.pillar = function (F, base, h, w, dur, layer) {
  return Vfx.anim(F, layer || 'shell', [base[0], base[1] + 0.1, base[2]], [w, 0.2, w], [0, 0.4, 0], dur + 80,
    { dur: dur, ease: 'back', s1: [w * 0.7, h, w * 0.7], kill: true, fn: function (e) { return [base[0], base[1] + h * 0.5 * e, base[2]]; } });
};

/* 折れ線の稲妻(カクカク) */
Vfx.zig = function (F, a, b, segs, jit, ttl, thick) {
  var pts = [a], B = V.basis(V.sub(b, a));
  for (var i = 1; i < segs; i++) {
    var p = V.lerp(a, b, i / segs);
    pts.push(V.add(p, V.add(V.mul(B.r, U.rand(-jit, jit)), V.mul(B.u, U.rand(-jit, jit) * 0.6))));
  }
  pts.push(b);
  for (var k = 0; k < pts.length - 1; k++) {
    Vfx.bar(F, pts[k], pts[k + 1], thick || 0.16, 'core', ttl, 5);
    if (k % 2 === 0) Vfx.bar(F, pts[k], pts[k + 1], (thick || 0.16) * 2.2, 'debris', ttl * 0.7, 5);
  }
};

/* 炸裂パターン(破片の飛び方): ring/star/cross/x/dai(大の字)/flower/spiral/dome/column/shards */
Vfx.burst = function (F, c, r, pat, n) {
  var dirs = [], i, a;
  n = n || 8;
  switch (pat) {
    case 'star':   for (i = 0; i < 5; i++) { a = i / 5 * Vfx.TAU; dirs.push([Math.cos(a), 0.15, Math.sin(a), 1.4]); } break;
    case 'cross':  dirs = [[1, 0.1, 0, 1.5], [-1, 0.1, 0, 1.5], [0, 0.1, 1, 1.5], [0, 0.1, -1, 1.5], [0, 1, 0, 1.2]]; break;
    case 'x':      dirs = [[0.7, 0.1, 0.7, 1.5], [-0.7, 0.1, 0.7, 1.5], [0.7, 0.1, -0.7, 1.5], [-0.7, 0.1, -0.7, 1.5]]; break;
    case 'dai':    dirs = [[1, 0.55, 0, 1.6], [-1, 0.55, 0, 1.6], [0, 1, 0, 1.6], [0.6, -0.6, 0.1, 1.4], [-0.6, -0.6, 0.1, 1.4]]; break;
    case 'flower': for (i = 0; i < 6; i++) { a = i / 6 * Vfx.TAU; dirs.push([Math.cos(a), 0.55, Math.sin(a), 0.9]); } break;
    case 'spiral': for (i = 0; i < n; i++) { a = i * 0.9; dirs.push([Math.cos(a), i / n * 0.8, Math.sin(a), 0.6 + i / n]); } break;
    case 'dome':   for (i = 0; i < n; i++) { a = i / n * Vfx.TAU; dirs.push([Math.cos(a) * 0.6, 0.9, Math.sin(a) * 0.6, 1.1]); } break;
    case 'column': for (i = 0; i < 4; i++) { a = i / 4 * Vfx.TAU; dirs.push([Math.cos(a) * 0.15, 1, Math.sin(a) * 0.15, 1.6 + i * 0.2]); } break;
    case 'shards': for (i = 0; i < n; i++) { a = Math.random() * Vfx.TAU; dirs.push([Math.cos(a), U.rand(0, 0.9), Math.sin(a), U.rand(0.8, 1.5)]); } break;
    default:       for (i = 0; i < n; i++) { a = i / n * Vfx.TAU; dirs.push([Math.cos(a), 0.25, Math.sin(a), 1]); }
  }
  var cnt = Vfx.k(dirs.length) < dirs.length && pat !== 'dai' && pat !== 'cross' ? Vfx.k(dirs.length) : dirs.length;
  for (i = 0; i < cnt; i++) {
    var d = V.norm([dirs[i][0], dirs[i][1], dirs[i][2]]), L = r * dirs[i][3];
    /* 放射状に伸びる光条(外殻) + 先端の破片 */
    Vfx.anim(F, i % 2 ? 'shell' : 'debris', V.add(c, V.mul(d, 0.3)), [0.3, 0.1, 0.1], V.euler(d, [0, 1, 0]), 320,
      { p1: V.add(c, V.mul(d, L * 0.6)), ease: 'out', s1: [L * 0.6, 0.05, 0.05], kill: true }, i % 2 ? 1 : 0);
  }
};

/* =====================================================================
 * ③ 命中・炸裂: 閃光 + 衝撃波リング + 破片飛散 + 音 (+ 揺れ)
 *   o: { big:倍率, ring2:2段リング, ground:地面基準, quiet:音なし }
 * ===================================================================== */
Vfx.impact = function (F, pos, r, o) {
  o = o || {};
  Vfx.stat.impact++;
  var big = (o.big || 1), R = Math.max(1, Math.min(r * big, 14)), s = F.sc * big;
  var g = [pos[0], pos[1] + (o.ground ? 0.1 : 0), pos[2]];
  Vfx.flash(F, [pos[0], pos[1] + 0.6, pos[2]], Math.min(3.5, 0.9 * s + r * 0.15), 180 + 40 * big);
  Vfx.ring(F, g, 0.3, R, 300 + 60 * big, Math.min(16, 8 + Math.round(R)), 0.15, 'shell');
  if (o.ring2 || F.sh || big > 1) Vfx.ring(F, g, 0.2, R * 0.6, 420 + 60 * big, 8, 0.3, 'debris');
  Vfx.burst(F, [pos[0], pos[1] + 0.5, pos[2]], Math.min(6, 1.2 + r * 0.4) * Math.sqrt(big), F.bp, 8);
  Vfx.motes(F, [pos[0], pos[1] + 0.6, pos[2]], Math.round(4 + r + (big > 1 ? 6 : 0)), 3 + r * 0.4);
  if (!o.quiet) {
    A.sound('boom', pos, 1, (F.T.heavy ? 0.5 : 0.7) / Math.sqrt(big));
    Vfx.snd(F, F.T.snd, pos, 0.8, 1.1);
  }
  if (F.sh || F.T.heavy || big > 1) Vfx.shake(pos, 0.4 * big + (F.T.heavy ? 0.3 : 0));
};

/* 命中の瞬間(Combat.hit から): 閃光 + 火花4〜6 + 抜群なら差し色のリング + 2層ヒット音 */
Vfx.onHit = function (mv, src, tc, tm, stab) {
  var F = Vfx.style(mv);
  Vfx.stat.hit++;
  Vfx.flash(F, tc, 0.7 * Math.sqrt(F.sc), 130);
  Vfx.motes(F, tc, 4 + (tm > 1 ? 2 : 0), 3.2);
  if (F.m === 'slash' || F.m === 'rush') Vfx.burst(F, tc, 1.1, 'x');
  if (tm > 1) Vfx.ring(F, [tc[0], tc[1] - 0.4, tc[2]], 0.3, 1.6, 240, 6, 0, 'shell');
  if (stab) Vfx.ring(F, [tc[0], tc[1] + 0.2, tc[2]], 1.2, 0.2, 200, 4, 0, 'debris');
  return Vfx.hitSnd(F, tc, src);
};

/* =====================================================================
 * ① 予備動作(全技共通の入口)。c = Kinds の ctx(src,pos,eye,dir)。ms = 予備動作の長さ
 * ===================================================================== */
Vfx.hand = function (c) {
  var B = V.basis(c.dir);
  return V.add(V.add(c.eye, V.mul(B.f, 0.9)), V.add(V.mul(B.r, 0.35), V.mul(B.u, -0.3)));
};

Vfx.charge = function (F, c, ms) {
  Vfx.stat.charge++;
  var hand = Vfx.hand(c), feet = c.pos, d = Math.max(140, ms);
  if (F.u) return Vfx.ultCharge(F, c, ms);
  switch (F.m) {
    case 'slash':   /* 手元で刃がきらめく */
      Vfx.anim(F, 'core', hand, [0.1, 0.08, 0.08], [0, 0, 0], d + 60, { dur: d, s1: [1.2 * F.sc, 0.08, 0.1], spin: [0, 0, 8 * F.sp], ease: 'out', kill: true });
      Vfx.converge(F, hand, 3, 1.2, d);
      break;
    case 'rush':    /* 足元に属性オーラのリング2重 + 踏み込みの砂煙 */
      Vfx.ring(F, feet, 1.4, 0.6, d, 6, 0.15, 'shell');
      Vfx.ring(F, feet, 0.6, 1.5, d, 6, 0.9, 'debris');
      Vfx.motes(F, feet, 3, 1.5, V.mul(V.hdir(c.dir), -2));
      break;
    case 'impact':  /* 拳に光が溜まる */
      Vfx.anim(F, 'core', hand, [0.2, 0.2, 0.2], [0.5, 0.5, 0], d + 60, { dur: d, s1: [0.55 * F.sc, 0.55 * F.sc, 0.55 * F.sc], spin: [6, 9, 0], kill: true });
      Vfx.ring(F, feet, 0.3, 1.2, d, 6, 0.1, 'debris');
      break;
    case 'beam': case 'orb':   /* 発射口に回転する収束光球 */
      Vfx.anim(F, 'core', hand, [0.15, 0.15, 0.15], [0.6, 0, 0.6], d + 300, { dur: d + 250, s1: [0.45 * F.sc, 0.45 * F.sc, 0.45 * F.sc], spin: [0, 14 * F.sp, 7], kill: true });
      Vfx.anim(F, 'shell', hand, [0.7, 0.7, 0.7], [0, 0, 0], d + 300, { dur: d + 250, s1: [0.25, 0.25, 0.25], spin: [0, -10 * F.sp, -6], kill: true });
      Vfx.converge(F, hand, F.m === 'beam' ? 6 : 3, 1.6, d + 200);
      break;
    case 'multi':   /* 手元を小粒が周回 */
      for (var i = 0; i < Math.min(5, F.n); i++) {
        Vfx.anim(F, i % 2 ? 'shell' : 'debris', hand, [0.15, 0.15, 0.15], [0, 0, 0], d + 80,
          { dur: d, orb: { c: hand, r0: 0.6, r1: 0.15, a0: i * 1.3, w: 14 * F.sp }, spin: [0, 9, 0], kill: true });
      }
      break;
    case 'fall':    /* 手を天に掲げる: 細い光柱が空へ */
      Vfx.bar(F, hand, V.add(hand, [0, 9, 0]), 0.12, 'core', d + 150, 4);
      Vfx.ring(F, V.add(c.pos, [0, 2.6, 0]), 0.3, 1.2, d, 6, 0, 'debris');
      break;
    case 'breath':  /* 口元が光る + 前方から粒が吸い込まれる */
      Vfx.flash(F, V.add(c.eye, V.mul(c.dir, 0.8)), 0.6, d);
      Vfx.converge(F, V.add(c.eye, V.mul(c.dir, 0.8)), 4, 1.4, d);
      break;
    default:        /* field / bind / summon: 足元に小さな魔法陣が高速回転 */
      Vfx.circle(F, feet, 1.1, d + 200, 7 * F.sp, 0);
  }
  Vfx.snd(F, 'cast', c.pos, 0.6, 1.15);
};

/* SS: 約1秒、周囲8方向から光の粒が猛スピードで吸い込まれる + 低音チャージSE(ピッチが上がる3段) */
Vfx.ultCharge = function (F, c, ms) {
  var core = [c.pos[0], c.pos[1] + 1.1, c.pos[2]], waves = 3, own = c.src;
  Vfx.circle(F, c.pos, 2.6, ms + 400, 3 * F.sp, 6);
  Vfx.anim(F, 'core', core, [0.2, 0.2, 0.2], [0.7, 0, 0.7], ms + 120, { dur: ms, s1: [1.1, 1.1, 1.1], spin: [0, 16, 9], ease: 'in', kill: true });
  for (var w = 0; w < waves; w++) {
    (function (w) {
      Sched.at(w * ms / waves, function () {
        Vfx.converge(F, core, 8, 4.5 - w, ms / waves + 60, w === waves - 1 ? 'shell' : 'debris');
        A.sound('charge', c.pos, 1, 0.45 + w * 0.12);
      }, own);
    })(w);
  }
};

/* =====================================================================
 * ② 展開・飛翔: モチーフ別
 * ===================================================================== */

/* --- 斬撃: バリエーションごとの「振り」の組み合わせ(ρ=刃面の傾き, a0→a1, 遅延, 横ずらし) --- */
Vfx.STROKES = {
  arc:      [[0.6, -1.3, 1.3, 0, 0]],
  x:        [[0.85, -1.2, 1.2, 0, 0], [-0.85, -1.2, 1.2, 60, 0]],
  cross:    [[0, -1.2, 1.2, 0, 0], [Math.PI / 2, -1.2, 1.2, 70, 0]],
  fang:     [[Math.PI / 2, 1.3, 0.1, 0, 0], [Math.PI / 2, -1.3, -0.1, 0, 0]],
  claw:     [[1.25, -1.1, 1.1, 0, -0.38], [1.25, -1.1, 1.1, 25, 0], [1.25, -1.1, 1.1, 50, 0.38]],
  whip:     [[0.25, -1.6, 1.4, 0, 0]],
  spin:     [[0, -Math.PI, Math.PI, 0, 0]],
  crescent: [[Math.PI / 2, -1.45, 1.45, 0, 0]]
};

/* 近接ヒット1回分の見た目(dashSlash / combo / warp斬り)。i=何撃目 n=全撃数 */
Vfx.strike = function (F, p, d, reach, i, n, last) {
  Vfx.stat.main++;
  var c = [p[0], p[1] + 1.05, p[2]], big = last ? 1.25 * (F.u ? F.big * 0.6 : 1) : 1, mir = (i % 2) ? -1 : 1;
  var len = reach * 0.85 * Math.sqrt(F.sc) * big, dur = Math.round(150 / F.sp);
  if (F.m === 'impact') return Vfx.punch(F, p, d, reach, i, last);
  if (F.m === 'rush') {     /* 体当たり: 前方に衝撃の板 + 縦リング */
    var tip = V.add(c, V.mul(V.hdir(d), reach * 0.6));
    Vfx.ring(F, tip, 0.3, 1.3 * big, 220, 8, 0, 'shell', { r: V.basis(d).r, u: [0, 1, 0], f: V.hdir(d) });
    Vfx.flash(F, tip, 0.9 * big, 150);
    return;
  }
  if (F.v === 'thrust') {   /* 突き: 手元から前方へ一直線に伸びる光の刃 + 先端リング */
    var B = V.basis(V.hdir(d)), a = V.add(c, V.mul(B.f, 0.5));
    Vfx.anim(F, 'core', a, [0.3, 0.1, 0.1], V.euler(B.f, [0, 1, 0]), dur + 120,
      { dur: dur, s1: [len * 1.3, 0.12, 0.12], fn: function (e) { return V.add(a, V.mul(B.f, len * 0.65 * e)); }, kill: true });
    Vfx.anim(F, 'shell', a, [0.3, 0.24, 0.24], V.euler(B.f, [0, 1, 0]), dur + 160,
      { dur: dur + 40, s1: [len * 1.2, 0.22, 0.22], fn: function (e) { return V.add(a, V.mul(B.f, len * 0.6 * e)); }, kill: true });
    Vfx.ring(F, V.add(a, V.mul(B.f, len)), 0.2, 0.9 * big, 200, 6, 0, 'debris', { r: B.r, u: B.u, f: B.f });
    return;
  }
  var S = Vfx.STROKES[F.v] || Vfx.STROKES.arc;
  for (var k = 0; k < S.length; k++) {
    (function (st) {
      var go = function () {
        var a0 = st[1] * mir, a1 = st[2] * mir;
        if (F.v === 'whip') {   /* ムチ: 長くしなる。刃先が波打つ */
          Vfx.blade(F, [c[0], c[1] + Math.sin(i) * 0.3, c[2]], d, len * 1.5, a0, a1, dur * 1.4, st[0] * mir, st[4], 0.7);
        } else {
          Vfx.blade(F, c, d, F.v === 'spin' ? len * 1.1 : len, a0, a1, F.v === 'spin' ? dur * 1.6 : dur, st[0] * mir, st[4], F.v === 'crescent' ? 1.6 : 1);
        }
      };
      if (st[3]) Sched.at(st[3], go, F.own); else go();
    })(S[k]);
  }
  if (last) Vfx.motes(F, V.add(c, V.mul(V.hdir(d), reach * 0.6)), 3, 3);
};

/* 打撃(拳・蹴り): 前方へ突き出す拳 + 拳を囲む縦リング */
Vfx.punch = function (F, p, d, reach, i, last) {
  var B = V.basis(V.hdir(d)), low = F.v === 'kick' ? 0.55 : 1.15, side = (i % 2 ? -0.35 : 0.35);
  var a = V.add([p[0], p[1] + low, p[2]], V.mul(B.r, side)), b = V.add(a, V.mul(B.f, reach * 0.8));
  var s = 0.45 * Math.sqrt(F.sc) * (last ? 1.4 : 1);
  if (F.v === 'kick') {     /* 蹴り: 足元で弧を描く太い軌跡 */
    Vfx.blade(F, [p[0], p[1] + 0.6, p[2]], d, reach * 0.9, -1.1 * (i % 2 ? -1 : 1), 1.1 * (i % 2 ? -1 : 1), 160 / F.sp, 0.35, 0, 1.8);
  } else {
    Vfx.anim(F, 'core', a, [s, s, s], [0, 0, 0], 200, { dur: 110, p1: b, ease: 'out', spin: [0, 0, 18 * F.sp], kill: true });
    Vfx.anim(F, 'shell', a, [s * 1.5, s * 1.5, s * 1.5], [0.4, 0, 0.4], 240, { dur: 140, p1: b, ease: 'out', spin: [0, 0, -12 * F.sp], s1: [s * 0.8, s * 0.8, s * 0.8], kill: true });
  }
  Vfx.ring(F, b, 0.2, (last ? 1.5 : 0.9), 200, 6, 0, last ? 'shell' : 'debris', { r: B.r, u: B.u, f: B.f });
  if (last) Vfx.burst(F, b, 1.6, F.bp, 6);
};

/* 突進中: プレイヤー周囲に属性オーラのリングを2重展開して高速追従 + 後方に残像 */
Vfx.dash = function (F, c, d, dur) {
  Vfx.stat.main++;
  var off = [0, 0.9, 0], own = c.src, B = V.basis(V.hdir(d)), n = F.v === 'zigzag' ? 6 : 8;
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < Vfx.k(n); i++) {
      Vfx.anim(F, k ? 'debris' : 'shell', V.add(c.pos, off), [0.5, 0.08, 0.2], [0, 0, 0], dur + 80,
        { dur: dur, ease: 'lin', orb: { follow: own, off: [0, 0.5 + k * 0.8, 0], r0: 1.0 + k * 0.35, r1: 1.3 + k * 0.2, a0: i / n * Vfx.TAU, w: (k ? -14 : 16) * F.sp },
          spin: [0, (k ? 14 : -16) * F.sp, 0], kill: true }, k ? 0 : 1);
    }
  }
  /* 形の個性 */
  if (F.v === 'horn' || F.v === 'comet') {
    Vfx.anim(F, 'core', V.add(c.pos, [0, 1.2, 0]), [1.4, 0.18, 0.18], V.euler(B.f, [0, 1, 0]), dur + 60,
      { dur: dur, ease: 'lin', orb: { follow: own, off: V.add([0, 1.2, 0], V.mul(B.f, 1.1)), r0: 0, a0: 0, w: 0 }, kill: true });
  }
  if (F.v === 'spiral' || F.v === 'roll') {
    for (var j = 0; j < 3; j++) {
      Vfx.anim(F, 'core', V.add(c.pos, off), [0.25, 0.25, 0.25], [0, 0, 0], dur + 60,
        { dur: dur, ease: 'lin', orb: { follow: own, off: [0, 0.2, 0], r0: 0.9, a0: j * 2.1, w: 22 * F.sp, y0: 0, y1: 1.8 }, kill: true });
    }
  }
  /* 後方へ流れる残像(2tickおき) */
  for (var t = 0; t < 4; t++) {
    Sched.at(t * 90, function () {
      var p = A.pos(own);
      if (p) Vfx.anim(F, 'debris', [p[0], p[1] + 0.9, p[2]], [0.6, 1.2, 0.2], [0, Math.atan2(d[0], d[2]), 0], 260,
        { s1: [0.05, 0.4, 0.05], ease: 'in', kill: true }, 0);
    }, own);
  }
  Vfx.snd(F, F.type === 'steel' ? 'metal' : 'dash', c.pos, 0.9, 0.9);
};

/* ジャンプ叩きつけ: 跳躍(足元リング+砂煙)→降下中の軌跡 */
Vfx.leap = function (F, c) {
  Vfx.stat.main++;
  Vfx.ring(F, c.pos, 0.4, 1.8, 260, 8, 0.1, 'shell');
  Vfx.motes(F, c.pos, 4, 2);
  for (var t = 1; t < 6; t++) {
    Sched.at(80 * t, function () {
      var p = A.pos(c.src);
      if (p) Vfx.anim(F, 'debris', [p[0], p[1] + 0.8, p[2]], [0.5, 0.5, 0.5], [0.7, 0.7, 0], 240, { s1: [0.05, 0.05, 0.05], spin: [6, 6, 0], kill: true }, 0);
    }, c.src);
  }
};

/* 着地: 放射8方向の岩・光片 + 同心円の衝撃波2段 (+ 形の個性) */
Vfx.slamLand = function (F, p, r) {
  var g = [p[0], p[1], p[2]], big = F.u ? F.big : 1, R = r * Math.min(big, 1.6), i, a;
  for (i = 0; i < 8; i++) {   /* 放射状の破片 */
    a = i / 8 * Vfx.TAU;
    var dv = [Math.cos(a), 0, Math.sin(a)];
    Vfx.anim(F, i % 2 ? 'shell' : 'debris', [g[0], g[1] + 0.4, g[2]], [0.45, 0.45, 0.45], [a, a, 0], 520,
      { vel: [dv[0] * R * 1.6, 5.5, dv[2] * R * 1.6], grav: 22, spin: [6, 4, 0], s1: [0.15, 0.15, 0.15], kill: true }, i % 2 ? 1 : 0);
  }
  Vfx.ring(F, g, 0.4, R, 300, 12, 0.12, 'shell');
  Sched.at(120, function () { Vfx.ring(F, g, 0.3, R * 1.35, 380, 10, 0.18, 'debris'); }, F.own);
  switch (F.v) {
    case 'quake':   /* 地割れ: 地面を走る亀裂 */
      for (i = 0; i < 6; i++) { a = i / 6 * Vfx.TAU + 0.3; Vfx.bar(F, [g[0], g[1] + 0.06, g[2]], [g[0] + Math.cos(a) * R, g[1] + 0.06, g[2] + Math.sin(a) * R], 0.12, 'core', 700, 3); }
      break;
    case 'crater':  Vfx.burst(F, [g[0], g[1] + 0.3, g[2]], R * 0.8, 'dome', 10); break;
    case 'pillar':  /* 周囲から柱が突き出す */
      for (i = 0; i < 6; i++) { a = i / 6 * Vfx.TAU; Vfx.pillar(F, [g[0] + Math.cos(a) * R * 0.7, g[1], g[2] + Math.sin(a) * R * 0.7], 2.5 * F.sc, 0.6, 520, i % 2 ? 'shell' : 'core'); }
      break;
    case 'hammer':  /* 天から巨大な槌が落ちる */
      Vfx.anim(F, 'core', [g[0], g[1] + 7, g[2]], [1.6 * F.sc, 1.6 * F.sc, 1.6 * F.sc], [0, 0.6, 0], 330, { dur: 140, p1: [g[0], g[1] + 0.8, g[2]], ease: 'in', kill: true });
      break;
    case 'body':    Vfx.anim(F, 'shell', [g[0], g[1] + 0.2, g[2]], [0.5, 0.1, 0.5], [0, 0, 0], 300, { s1: [R * 1.4, 0.06, R * 1.4], kill: true }); break;
    default:        Vfx.burst(F, [g[0], g[1] + 0.3, g[2]], R * 0.6, 'ring', 8);
  }
  Vfx.impact(F, g, r, { big: big, ring2: true, ground: true });
};

/* --- 弾: 内外逆回転の2重キューブ + 形のバリエーション。Proj が毎tick動かす --- */
Vfx.projNew = function (F, p) {
  Vfx.stat.main++;
  var s = (p.size || 0.5) * Math.sqrt(F.sc) * (p.fall && F.u ? F.big * 0.8 : 1), pos = p.pos, v = F.v, parts = [], sp = F.sp;
  var ttl = p.life * 1000 + 500;
  function add(layer, scl, rot, spin, prio) {
    var h = Vfx.part(F, layer, pos, scl, rot || [0, 0, 0], ttl, prio === undefined ? (layer === 'core' ? 2 : 1) : prio, true);
    if (h) { parts.push({ h: h, spin: spin || [0, 0, 0], r0: (rot || [0, 0, 0]).slice(), face: false }); }
    return h;
  }
  var long = (v === 'needle' || v === 'arrow' || v === 'shard' || v === 'spear' || v === 'icicle' || v === 'bone');
  if (long) {
    add('core', [s * 2.2, s * 0.3, s * 0.3], null, [v === 'bone' ? 0 : 0, 0, v === 'bone' ? 14 * sp : 0]);
    add('shell', [s * 1.6, s * 0.55, s * 0.55], null, [0, 0, 0]);
    if (v === 'arrow') add('debris', [s * 0.4, s * 0.8, s * 0.1], null, [0, 0, 0], 1);
    parts.forEach(function (q) { q.face = (v !== 'bone'); });
  } else if (v === 'spinner' || v === 'disc') {
    add('core', [s * 1.6, s * 0.12, s * 1.6], [0, 0, 0], [0, 22 * sp, 0]);
    add('shell', [s * 0.5, s * 0.5, s * 0.5], [0.7, 0, 0.7], [0, -14 * sp, 8]);
  } else if (v === 'star' || v === 'leaf') {
    add('core', [s * 1.5, s * 0.12, s * 0.5], [0, 0, 0], [0, 0, 16 * sp]);
    add('shell', [s * 0.5, s * 0.12, s * 1.5], [0, 0, 0], [0, 0, 16 * sp]);
  } else if (v === 'bubble') {
    add('debris', [s * 1.6, s * 1.6, s * 1.6], [0, 0, 0], [0, 2 * sp, 0], 1);
    add('core', [s * 0.4, s * 0.4, s * 0.4], [0.7, 0.7, 0], [0, 6, 0]);
  } else if (v === 'meteor' || v === 'rock' || v === 'bomb') {
    add('shell', [s * 1.6, s * 1.6, s * 1.6], [0.4, 0.4, 0], [3 * sp, 2 * sp, 0]);       // 赤黒の岩殻
    add('core', [s * 0.9, s * 0.9, s * 0.9], [0, 0.7, 0.7], [-6 * sp, -5 * sp, 0]);       // 橙の発光芯(逆回転)
  } else {      /* ball / gem / wisp / seek / skull / pellet / seed / spark / swarm / 落下物の既定: 逆回転2重キューブ */
    add('core', [s * 0.6, s * 0.6, s * 0.6], [0.6, 0, 0.6], [9 * sp, 13 * sp, 0]);
    add('shell', [s * 1.15, s * 1.15, s * 1.15], [0, 0.78, 0], [-7 * sp, -10 * sp, 5]);
  }
  if (v === 'seek' || v === 'swarm' || v === 'disc') {   /* 周回する衛星 */
    for (var k = 0; k < 3; k++) parts.push({ h: Vfx.part(F, 'debris', pos, [s * 0.3, s * 0.3, s * 0.3], [0, 0, 0], ttl, 1, true), orb: k * 2.1, spin: [0, 9, 0], r0: [0, 0, 0] });
  }
  return { parts: parts.filter(function (q) { return !!q.h; }), t0: U.now(), tick: 0, F: F, last: pos.slice() };
};

/* 毎tick: 位置・回転を反映 + 2tickごとに縮小しながら消える残像 */
Vfx.projStep = function (p) {
  var vis = p.vis;
  if (!vis) return;
  var F = vis.F, el = (U.now() - vis.t0) / 1000, d = p.dir, pos = p.pos;
  if (F.v === 'wisp' || F.v === 'skull') pos = V.add(pos, [Math.sin(el * 9) * 0.3, Math.cos(el * 7) * 0.2, 0]);
  for (var i = 0; i < vis.parts.length; i++) {
    var q = vis.parts[i], rot;
    if (q.face) rot = V.add(V.euler(d, [0, 1, 0]), [0, 0, q.spin[2] * el]);
    else rot = [q.r0[0] + q.spin[0] * el, q.r0[1] + q.spin[1] * el, q.r0[2] + q.spin[2] * el];
    var pp = pos;
    if (q.orb !== undefined) { var a = q.orb + el * 12; pp = V.add(pos, [Math.cos(a) * 0.7, Math.sin(a * 0.5) * 0.3, Math.sin(a) * 0.7]); }
    if (F.v === 'bubble' && i === 0) { var w = 1 + Math.sin(el * 14) * 0.12; Mesh.xform(q.h, pp, rot, [q.h.scl[0], q.h.scl[0] * w, q.h.scl[0]]); continue; }
    Mesh.xform(q.h, pp, rot, null);
  }
  if ((++vis.tick) % 2 === 0) {
    var s = vis.parts.length ? vis.parts[0].h.scl[0] * 0.9 : 0.4;
    Vfx.anim(F, 'debris', vis.last, [s, s, s], [0.5, Math.atan2(d[0], d[2]), 0.5], 220, { s1: [0.04, 0.04, 0.04], ease: 'in', spin: [0, 6, 0], kill: true }, 0);
    if (F.mote === 'ember' || F.mote === 'wisp' || F.mote === 'leaf') { if (vis.tick % 6 === 0) Vfx.motes(F, vis.last, 1, 0.6); }
  }
  vis.last = pos.slice();
};

/* 弾の終わり: 本体を消し、着弾なら十字スパーク + 破片 (爆発弾は大きく) */
Vfx.projEnd = function (p, explode) {
  var vis = p.vis;
  if (!vis) return;
  for (var i = 0; i < vis.parts.length; i++) Mesh.remove(vis.parts[i].h);
  p.vis = null;
  var F = vis.F, c = p.pos;
  if (p.fall && p.groundY !== undefined) c = [p.pos[0], Math.max(p.groundY, p.pos[1] - 0.5), p.pos[2]];
  if (p.fall) return Vfx.fallLand(F, c, p.aoe || 2);
  if (explode && p.aoe > 0) return Vfx.impact(F, c, p.aoe, { big: F.u ? F.big : 1 });
  /* 十字スパーク */
  Vfx.burst(F, c, 0.9 * Math.sqrt(F.sc), 'cross');
  Vfx.flash(F, c, 0.6 * Math.sqrt(F.sc), 110);
  Vfx.motes(F, c, 2, 2.5);
};

/* 連射の発射口ずらし(左右上下にテンポよく) */
Vfx.MUZ = [[-0.35, 0], [0.35, 0.12], [0, 0.35], [0.2, -0.2], [-0.2, 0.25], [0.4, -0.05], [-0.4, 0.15]];
Vfx.muzzleOff = function (dir, i) {
  var B = V.basis(dir), o = Vfx.MUZ[i % Vfx.MUZ.length];
  return V.add(V.mul(B.r, o[0]), V.mul(B.u, o[1]));
};

/* --- ビーム: 白コア+属性色アウターの2重極太柱 → 周囲を光リングが螺旋 → 着弾点で球状の大爆発 --- */
Vfx.beam = function (F, a, b, w) {
  Vfx.stat.main++;
  if (F.m === 'breath') return Vfx.breath(F, a, b, w);
  var d = V.norm(V.sub(b, a)), L = V.dist(a, b), B = V.basis(d), big = F.u ? Math.min(F.big, 2) : 1;
  var cw = 0.35 * w * big, ow = 0.85 * w * big, ttl = 380 + 80 * big, grow = 120;
  function column(off, thick, layer, delay) {
    var a2 = V.add(a, off), segs = Math.max(1, Math.ceil(L / 5)), seg = L / segs;
    for (var i = 0; i < segs; i++) {
      (function (i) {
        var c0 = V.add(a2, V.mul(d, seg * (i + 0.5)));
        Vfx.anim(F, layer, a2, [0.2, thick, thick], V.euler(d, B.u), ttl + delay,
          { at: delay, dur: grow + i * 25, ease: 'out', s1: [seg, thick, thick], fn: function (e) { return V.lerp(a2, c0, e); } });
      })(i);
    }
  }
  var v = F.v;
  if (v === 'twin') { column(V.mul(B.r, 0.45), cw * 0.7, 'core', 0); column(V.mul(B.r, -0.45), cw * 0.7, 'core', 40); column([0, 0, 0], ow, 'debris', 0); }
  else if (v === 'wave') { column([0, 0, 0], cw * 0.5, 'core', 0); }
  else if (v === 'prism') { column([0, 0, 0], cw, 'core', 0); column(V.mul(B.u, 0.3), ow * 0.6, 'shell', 30); column(V.mul(B.u, -0.3), ow * 0.6, 'debris', 60); }
  else { column([0, 0, 0], cw, 'core', 0); column([0, 0, 0], ow * (v === 'wide' ? 1.4 : 1), 'shell', 20); }
  /* 螺旋する光リング / 進む波動リング */
  var nr = v === 'wave' ? 5 : (v === 'spiral' ? 4 : 3);
  for (var k = 0; k < nr; k++) {
    (function (k) {
      if (v === 'wave') {
        Sched.at(k * 50, function () { Vfx.ring(F, V.add(a, V.mul(d, L * (k + 1) / (nr + 1))), 0.3, w * 1.4, 260, 6, 0, k % 2 ? 'shell' : 'debris', { r: B.r, u: B.u, f: d }); }, F.own);
        return;
      }
      var st = v === 'spiral' ? 3 : 1;
      for (var j = 0; j < st; j++) {
        Vfx.anim(F, 'debris', a, [0.3, 0.3, 0.3], [0, 0, 0], ttl + 60, { dur: ttl, ease: 'lin', spin: [0, 12, 0], kill: true,
          fn: (function (ph) { return function (e, el) { var ang = ph + el * 26 * F.sp, rr = ow + 0.35; return V.add(V.add(a, V.mul(d, L * e)), V.add(V.mul(B.r, Math.cos(ang) * rr), V.mul(B.u, Math.sin(ang) * rr))); }; })(k * 2.1 + j * 2.09) }, 1);
      }
      Vfx.ring(F, V.add(a, V.mul(d, L * (0.25 + 0.25 * k))), ow + 0.2, ow + 0.9, ttl, 6, 0, 'debris', { r: B.r, u: B.u, f: d });
    })(k);
  }
  Sched.at(grow, function () {
    Vfx.burst(F, b, 1.8 * big, 'dome', 8);
    Vfx.impact(F, b, 2 * Math.sqrt(F.sc), { big: big });
  }, F.own);
};

/* --- ブレス: 前方へ扇状に広がる半透明の風・炎・雪シートを連続展開し、うねりながら前進 --- */
Vfx.breath = function (F, a, b, w) {
  var d = V.norm(V.sub(b, a)), L = V.dist(a, b), B = V.basis(d), v = F.v, n = Vfx.k(Math.max(4, F.n + 2)), big = F.u ? 1.6 : 1;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * 45, function () {
        var ph = i * 0.9, yaw = (i % 2 ? 1 : -1) * 0.18, dur = 300 + i * 20;
        if (v === 'sonic') {   /* 音波: 同心の縦リングが前進しながら拡大 */
          Vfx.ring(F, V.add(a, V.mul(d, L * 0.15 * (i + 1) / n * 5)), 0.3, w * (0.5 + i / n) * big, 260, 8, 0, i % 2 ? 'shell' : 'debris', { r: B.r, u: B.u, f: d });
          return;
        }
        if (v === 'stream') {  /* 水流: 細く速い連続の水塊 */
          Vfx.anim(F, i % 2 ? 'core' : 'shell', a, [0.5, 0.35, 0.35], V.euler(d, B.u), 260, { p1: b, ease: 'lin', s1: [0.9, 0.5, 0.5], kill: true });
          return;
        }
        var wid = (v === 'wind' ? 0.6 : 1) * w * big, layer = i % 3 === 0 ? 'core' : (i % 3 === 1 ? 'shell' : 'debris');
        Vfx.anim(F, layer, a, [0.4, 0.06, 0.6], [0, 0, 0], dur + 60, { dur: dur, ease: v === 'mist' ? 'lin' : 'out', kill: true,
          s1: [wid * 2.2, v === 'mist' ? 0.4 : 0.06, v === 'wind' ? 1.6 : 0.8], spin: v === 'wind' ? [0, 0, 9 * F.sp] : null,
          fn: function (e, el) {
            var side = Math.sin(el * 12 + ph) * 0.6 * e, dd = V.rot(d, [0, yaw * e, 0]);
            return V.add(V.add(a, V.mul(dd, L * e)), V.add(V.mul(B.r, side), V.mul(B.u, Math.cos(el * 9 + ph) * 0.25)));
          } });
        if (v === 'flame' || v === 'blizzard' || v === 'spore') Vfx.motes(F, V.add(a, V.mul(d, L * (0.3 + 0.1 * i))), 1, 1.5);
      }, F.own);
    })(i);
  }
  Sched.at(n * 45 + 200, function () { Vfx.impact(F, b, 1.6, { quiet: true, big: big }); }, F.own);
  Vfx.snd(F, 'cast', a, 0.8, 0.8);
};

/* --- 頭上落下: 赤い着弾予告リング → 上空から急降下 --- */
Vfx.fallWarn = function (F, ctr, rad, delay) {
  Vfx.stat.main++;
  var W = Object.create(F);
  W.c0 = '#ff2020'; W.c1 = '#ff4040'; W.c2 = '#ff8080';     /* 予告は赤 */
  var R = rad * (F.u ? 1.25 : 1);
  for (var k = 0; k < 2; k++) {
    Vfx.ring(W, ctr, R * (k ? 0.5 : 1.05), R * (k ? 0.45 : 0.95), delay + 300, k ? 6 : 12, 0.1, k ? 'shell' : 'core');
  }
  Vfx.anim(W, 'core', [ctr[0], ctr[1] + 0.12, ctr[2]], [0.3, 0.05, 0.3], [0, 0, 0], delay + 300, { dur: delay, ease: 'io', s1: [R * 1.4, 0.05, R * 1.4], spin: [0, 3, 0], kill: true });
  if (F.v === 'erupt' || F.v === 'geyser') {   /* 噴火/間欠泉: 先に地面から火柱・水柱が噴き上がる */
    Sched.at(delay * 0.5, function () {
      Vfx.pillar(F, ctr, 7 * F.sc, 1.1, 420, 'core');
      Vfx.pillar(F, ctr, 6 * F.sc, 1.8, 480, 'shell');
      Vfx.burst(F, [ctr[0], ctr[1] + 1, ctr[2]], 3, 'column', 6);
      Vfx.shake(ctr, 0.5);
    }, F.own);
  }
};

/* 落下物の出現(Proj 生成時): 雷はジグザグの稲妻柱が一瞬で落ちる */
Vfx.fallStart = function (F, p) {
  if (F.v === 'thunder') Vfx.zig(F, p.pos, [p.pos[0], p.groundY + 0.2, p.pos[2]], 6, 0.8, 260, 0.18 * Math.sqrt(F.sc));
  if (F.v === 'curse') Vfx.motes(F, [p.pos[0], p.groundY + 1, p.pos[2]], 3, 1);
};

/* 着弾: 爆風リング + 砕け散る破片(形ごとに個性) */
Vfx.fallLand = function (F, c, r) {
  var big = F.u ? F.big : 1;
  switch (F.v) {
    case 'icicle': case 'spear': Vfx.burst(F, [c[0], c[1] + 0.4, c[2]], r * 0.7, 'shards', 10); break;
    case 'thunder': Vfx.zig(F, [c[0], c[1] + 6, c[2]], c, 4, 0.6, 180, 0.24); break;
    case 'geyser': case 'erupt': Vfx.pillar(F, c, 4 * F.sc, 0.9, 360, 'core'); break;
    case 'rain': Vfx.ring(F, c, 0.2, r * 0.6, 260, 6, 0.1, 'debris'); break;
    default: break;
  }
  Vfx.impact(F, c, r, { big: big, ring2: true, ground: true });
};

/* --- 設置陣・フィールド --- */
Vfx.field = function (F, z) {
  Vfx.stat.main++;
  var c = z.pos, r = z.r, dur = Math.min(z.until - U.now(), CFG.MESH.MAX_TTL), v = F.v;
  Vfx.circle(F, c, r, dur, 1.6 * F.sp, Math.min(8, 3 + Math.round(r)));
  if (v === 'storm' || v === 'vortex') {   /* 陣の中を周回する流れ(渦は内側へ縮む) */
    for (var i = 0; i < Vfx.k(6); i++) {
      Vfx.anim(F, i % 2 ? 'shell' : 'debris', c, [0.9, 0.08, 0.2], [0, 0, 0], dur,
        { dur: dur, ease: 'lin', orb: { c: c, r0: r * 0.85, r1: v === 'vortex' ? r * 0.2 : r * 0.7, a0: i, w: (v === 'vortex' ? 5 : 3.5) * F.sp, y0: 0.3 + i * 0.25, y1: v === 'vortex' ? 0.2 : 1.6 },
          spin: [0, -4 * F.sp, 0], kill: true }, i % 2 ? 1 : 0);
    }
  } else if (v === 'mist' || v === 'curse') {
    for (var j = 0; j < Vfx.k(4); j++) {
      Vfx.anim(F, 'debris', [c[0] + U.rand(-r, r) * 0.5, c[1] + 0.5, c[2] + U.rand(-r, r) * 0.5], [1.4, 0.3, 1.4], [0, j, 0], dur,
        { dur: dur, ease: 'lin', orb: { c: c, r0: r * 0.4, a0: j * 1.6, w: 0.8, y0: 0.4, y1: 1 }, spin: [0, 0.8, 0], kill: true }, 1);
    }
  } else if (v === 'aura') {
    Vfx.stat.main--;
    return Vfx.aura(F, z);
  } else if (v === 'heal') {
    Vfx.pillar(F, c, 4, 0.5, 500, 'core');
  }
  Vfx.snd(F, 'cast', c, 0.8, 0.85);
};

/* 陣の継続中(ダメージ/回復の各tick) */
Vfx.fieldTick = function (F, z, n) {
  var c = z.pos, r = z.r, p = [c[0] + U.rand(-r, r) * 0.7, c[1], c[2] + U.rand(-r, r) * 0.7];
  switch (F.v) {
    case 'spike': case 'thorn': case 'frost':
      Vfx.pillar(F, p, F.v === 'thorn' ? 1.4 : 1.8, 0.35, 280, F.v === 'frost' ? 'core' : 'shell'); break;
    case 'static': {
      var a = Math.random() * Vfx.TAU;
      Vfx.zig(F, [c[0] + Math.cos(a) * r, c[1] + 2, c[2] + Math.sin(a) * r], [c[0] - Math.cos(a) * r * 0.3, c[1] + 0.3, c[2] - Math.sin(a) * r * 0.3], 4, 0.5, 160, 0.1);
      break;
    }
    case 'quake': Vfx.ring(F, c, 0.3, r, 300, 8, 0.1, 'debris'); break;
    case 'heal': Vfx.anim(F, 'shell', [p[0], p[1] + 0.3, p[2]], [0.45, 0.12, 0.12], [0, 0, 0], 700, { p1: [p[0], p[1] + 2.2, p[2]], ease: 'out', s1: [0.1, 0.1, 0.1], kill: true });
      Vfx.anim(F, 'shell', [p[0], p[1] + 0.3, p[2]], [0.12, 0.45, 0.12], [0, 0, 0], 700, { p1: [p[0], p[1] + 2.2, p[2]], ease: 'out', s1: [0.1, 0.1, 0.1], kill: true }); break;
    default: Vfx.motes(F, [p[0], p[1] + 0.4, p[2]], n || 2, 1.2);
  }
};

/* バフ: 体の周りを螺旋に昇るリング + 光柱 */
Vfx.aura = function (F, o) {
  Vfx.stat.main++;
  var own = o.owner || F.own, c = o.pos, dur = Math.min(1600, CFG.MESH.MAX_TTL);
  for (var i = 0; i < Vfx.k(8); i++) {
    Vfx.anim(F, i % 2 ? 'shell' : 'debris', c, [0.4, 0.08, 0.16], [0, 0, 0], dur,
      { dur: dur, ease: 'lin', orb: { follow: own, off: [0, 0, 0], r0: 1.1, r1: 0.5, a0: i * 0.8, w: 7 * F.sp, y0: 0, y1: 2.4 }, spin: [0, -7, 0], kill: true }, i % 2 ? 1 : 0);
  }
  Vfx.pillar(F, c, 3.5, 0.5, 500, 'core');
  Vfx.ring(F, c, 0.4, 1.8, 400, 8, 0.1, 'shell');
  Vfx.snd(F, 'heal', c, 0.9, 1.1);
};

/* バリア: 六角の障壁板が体の周りを周回(追従) */
Vfx.shield = function (F, src, pos, dur) {
  Vfx.stat.main++;
  var n = 6, T = Math.min(dur, CFG.MESH.MAX_TTL);
  for (var i = 0; i < n; i++) {
    var a = i / n * Vfx.TAU;
    Vfx.anim(F, i % 2 ? 'shell' : 'core', pos, [0.9, 1.0, 0.08], [0, -a, 0], T,
      { dur: T, ease: 'lin', orb: { follow: src, off: [0, 0.2 + (i % 2) * 0.9, 0], r0: 1.6, a0: a, w: 1.3 * F.sp }, spin: [0, -1.3 * F.sp, 0], kill: true }, 2);
  }
  Vfx.ring(F, pos, 2.2, 0.6, 300, 8, 1, 'debris');
  Vfx.snd(F, F.type === 'steel' ? 'metal' : 'heal', pos, 0.9, 1);
};

/* --- 拘束: 足元に魔法陣 → 氷柱/ツタ/鎖などが下から一気にせり上がって囲い込む --- */
Vfx.bind = function (F, p, ms) {
  Vfx.stat.main++;
  var T = Math.min(ms, CFG.MESH.MAX_TTL), v = F.v, n = 6, i, a;
  Vfx.circle(F, p, 1.3, Math.min(T, 1200), 4, 0);
  for (i = 0; i < n; i++) {
    a = i / n * Vfx.TAU;
    var bp = [p[0] + Math.cos(a) * 1.05, p[1], p[2] + Math.sin(a) * 1.05];
    if (v === 'ice' || v === 'stone' || v === 'shadow') {   /* 内側へ傾いた結晶/岩/闇の柱 */
      (function (bp, a) {
        var tilt = v === 'ice' ? 0.28 : 0.12, lay = (i % 2 || v === 'shadow') ? 'shell' : 'core';
        var h = Vfx.part(F, lay, [bp[0], p[1] - 1, bp[2]], [0.45, 2.2, 0.45], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt], T, 2);
        if (h) Anim.add(h, { dur: 160, ease: 'back', p1: [bp[0], p[1] + 1, bp[2]] });
      })(bp, a);
    } else if (v === 'vine' || v === 'chain' || v === 'magnet') {   /* 螺旋に巻き付く */
      Vfx.anim(F, i % 2 ? 'shell' : 'core', bp, [0.35, 0.35, 0.35], [0, a, 0], T,
        { dur: Math.min(T, 2200), ease: 'out', orb: { c: p, r0: 1.0, r1: v === 'magnet' ? 1.2 : 0.8, a0: a, w: (v === 'magnet' ? 6 : 2.5) * F.sp, y0: 0.1, y1: 0.3 + (i % 3) * 0.7 }, spin: [0, 4, 0] }, 2);
    } else {   /* web: 交差する糸 */
      Vfx.bar(F, [p[0] + Math.cos(a) * 1.2, p[1] + 0.3 + (i % 3) * 0.6, p[2] + Math.sin(a) * 1.2],
        [p[0] - Math.cos(a) * 1.2, p[1] + 1.8 - (i % 3) * 0.6, p[2] - Math.sin(a) * 1.2], 0.08, i % 2 ? 'shell' : 'core', T, 3);
    }
  }
  Vfx.flash(F, [p[0], p[1] + 1, p[2]], 1.2, 200);
  Vfx.snd(F, F.type === 'ice' ? 'ice' : 'cast', p, 1, 0.9);
};

/* --- 召喚: 大きな魔法陣 → 光の柱が天へ → 収束と同時に出現、出現衝撃波 --- */
Vfx.summon = function (F, c) {
  Vfx.stat.main++;
  Vfx.circle(F, c, 2.6, 1400, 2.2 * F.sp, 6);
  Vfx.bar(F, [c[0], c[1] + 0.2, c[2]], [c[0], c[1] + 14, c[2]], 0.5, 'core', 600, 4, { s1: 0.08 });
  Vfx.converge(F, [c[0], c[1] + 1.5, c[2]], 8, 3, 380, 'shell');
  Sched.at(380, function () { Vfx.ring(F, c, 0.4, 3.4, 320, 12, 0.15, 'shell'); Vfx.burst(F, [c[0], c[1] + 1, c[2]], 2.2, F.bp, 8); }, F.own);
  Vfx.snd(F, 'cast', c, 1, 0.7);
};

/* 使い魔の体(2重キューブ。バリエーションで大きさ・形を変える) */
Vfx.famBody = function (F, pos, dur) {
  var big = F.v === 'golem' ? 1.4 : (F.v === 'swarm' ? 0.6 : 1), s = 0.6 * big;
  return {
    a: Vfx.part(F, 'core', pos, F.v === 'spirit' ? [s * 0.5, s, s * 0.5] : [s * 0.6, s * 0.6, s * 0.6], [0.6, 0, 0.6], dur, 2, true),
    b: Vfx.part(F, 'shell', pos, [s, s, s], [0, 0.78, 0], dur, 2, true), t0: U.now()
  };
};
Vfx.famStep = function (f) {
  var b = f.body;
  if (!b) return;
  var el = (U.now() - b.t0) / 1000, bob = Math.sin(el * 4) * 0.2, pos = [f.pos[0], f.pos[1] + bob, f.pos[2]];
  if (b.a) Mesh.xform(b.a, pos, [0.6 + el * 5, el * 7, 0.6], null);
  if (b.b) Mesh.xform(b.b, pos, [0, 0.78 - el * 4, el * 2], null);
};
Vfx.famEnd = function (f) {
  if (!f.body) return;
  if (f.body.a) Mesh.remove(f.body.a);
  if (f.body.b) Mesh.remove(f.body.b);
  f.body = null;
};

/* --- ワープ: 元の位置に縮む残像柱 → 光の軌跡 → 到着点で炸裂 --- */
Vfx.blink = function (F, a, b) {
  Vfx.stat.main++;
  Vfx.anim(F, 'shell', [a[0], a[1] + 1, a[2]], [0.7, 2, 0.7], [0, 0, 0], 360, { s1: [0.05, 2.6, 0.05], ease: 'in', kill: true });
  Vfx.bar(F, [a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.18, 'core', 200, 4, { s1: 0.02 });
  Vfx.motes(F, [a[0], a[1] + 1, a[2]], 3, 2);
  Vfx.ring(F, b, 1.6, 0.3, 220, 8, 0.1, 'shell');
  Vfx.flash(F, [b[0], b[1] + 1, b[2]], 1.1, 160);
  Vfx.snd(F, 'dash', b, 1, 1.3);
};

/* =====================================================================
 * SS アルティメット解放(一撃必殺4種は専用、他のSSは各モチーフを ULT_SCALE 倍で)
 * ===================================================================== */
Vfx.ult = function (F, c, tgt) {
  Vfx.stat.main++;
  var B = V.basis(V.hdir(c.dir)), p = tgt || V.add(c.pos, V.mul(B.f, 8)), g = [p[0], p[1], p[2]], X = F.big, i, a;
  switch (F.v) {
    case 'zero':    /* 巨大な氷晶の檻 + 極寒ドーム */
      for (i = 0; i < 10; i++) {
        a = i / 10 * Vfx.TAU;
        (function (a, i) {
          var bp = [g[0] + Math.cos(a) * 2.6, g[1] - 2, g[2] + Math.sin(a) * 2.6];
          var h = Vfx.part(F, i % 2 ? 'shell' : 'core', bp, [0.6, 1.6 * X, 0.6], [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35], 2400, 2);
          if (h) Anim.add(h, { dur: 220, ease: 'back', p1: [bp[0], g[1] + 1.6, bp[2]] });
        })(a, i);
      }
      for (i = 0; i < 3; i++) Vfx.ring(F, g, 3.4 - i * 0.9, 3.2 - i * 0.9, 2000, 10, 0.6 + i * 1.3, i ? 'debris' : 'shell');
      Vfx.motes(F, [g[0], g[1] + 2, g[2]], 12, 4);
      break;
    case 'meteor':  /* 超巨大隕石 */
      var top = [g[0] + B.f[0] * -6, g[1] + 24, g[2] + B.f[2] * -6];
      Vfx.anim(F, 'shell', top, [1.6 * X, 1.6 * X, 1.6 * X], [0.4, 0.4, 0], 700, { dur: 380, p1: g, ease: 'in', spin: [3, 2, 1] });
      Vfx.anim(F, 'core', top, [0.9 * X, 0.9 * X, 0.9 * X], [0, 0.7, 0.7], 700, { dur: 380, p1: g, ease: 'in', spin: [-4, 3, 0] });
      Sched.at(380, function () { Vfx.impact(F, g, 6, { big: X, ring2: true, ground: true }); Vfx.burst(F, [g[0], g[1] + 1, g[2]], 7, 'dome', 12); }, F.own);
      break;
    case 'sword':   /* 天を裂く黄金の巨大剣閃 */
      Vfx.bar(F, [g[0], g[1] + 18, g[2]], [g[0], g[1], g[2]], 0.5 * X, 'core', 700, 4, { s1: 0.1 });
      Vfx.blade(F, [c.pos[0], c.pos[1] + 3, c.pos[2]], c.dir, 6 * X, 1.5, -0.3, 260, Math.PI / 2, 0, 2.2);
      Sched.at(240, function () { Vfx.impact(F, g, 5, { big: X, ring2: true, ground: true }); Vfx.burst(F, [g[0], g[1] + 1, g[2]], 6, 'column', 6); }, F.own);
      break;
    default:        /* scythe: 紫黒の死神の鎌が周囲を薙ぐ */
      for (i = 0; i < 6; i++) {   /* 弧状に並んだ刃 = 鎌の形 */
        (function (i) {
          var ph = i * 0.22, rr = 2.2 + i * 0.5;
          Vfx.anim(F, i < 2 ? 'core' : 'shell', c.pos, [1.4, 0.16, 0.5], [0, 0, 0], 700, { dur: 520, ease: 'io', kill: true,
            fn: function (e) {
              var ang = -1.6 + e * 3.6 + ph, w = V.rot(B.f, [0, ang, 0]);
              return V.add([c.pos[0], c.pos[1] + 1.2 + i * 0.1, c.pos[2]], V.mul(w, rr));
            }, spin: [0, 6.9, 0] });
        })(i);
      }
      Vfx.motes(F, [g[0], g[1] + 1, g[2]], 10, 3);
      Sched.at(300, function () { Vfx.impact(F, g, 4.5, { big: X, ring2: true }); }, F.own);
  }
  A.sound('boom', g, 1, 0.4);
  Vfx.shake(g, 1.2);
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

M({ id: 'nor_01', name: 'たいあたり', type: 'normal', cat: 'phys', rank: 'C', kind: 'combo', power: 35, range: 3.4, ct: 3, hits: 4, gap: 0.18, kb: 6, fx: [{ k: 'flinch', ch: 20 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, sc: 1.05, n: 4, tn: 2, bp: 'x' }, desc: '体当たりで4回続けてぶつかる。20%でひるませる' });
M({ id: 'nor_02', name: 'でんこうせっか', type: 'normal', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 39, range: 7.5, ct: 4, dash: 16.8, windup: 0.18, kb: 6, quick: true, animStyle: { m: 'rush', v: 'comet', sp: 1.7, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '目にも止まらぬ速さで約9.2m先まで一瞬で駆け抜け、すれ違いざまに弾き飛ばす。予備動作なしで即座に出る' });
M({ id: 'nor_03', name: 'れんぞくパンチ', type: 'normal', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, fin: 0.4, animStyle: { m: 'impact', v: 'punch', sp: 1.5, n: 2, tn: 2, bp: 'star' }, desc: '拳で2連打を叩き込む。最後の一撃に威力の40%を込める' });
M({ id: 'nor_04', name: 'とっしん', type: 'normal', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 60, range: 6.1, ct: 5, dash: 14.6, kb: 6, fx: [{ k: 'recoil', v: 20 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '闘気をまとった体当たりで約8m突っ込む。威力が高い代わりに与ダメージの20%を反動で受ける' });
M({ id: 'nor_05', name: 'きりさく', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'crit', ch: 35, v: 1.5 }], animStyle: { m: 'slash', v: 'arc', sp: 1.1, n: 3, bp: 'x' }, desc: '刃で3連続で斬りつける。最後の一撃に威力の40%を込める。35%で急所に当たり1.5倍' });
M({ id: 'nor_06', name: 'メガトンパンチ', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 62, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'impact', v: 'punch', sp: 0.8, sc: 1.25, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '拳で4連打を叩き込む。30%でひるませる' });
M({ id: 'nor_07', name: 'メガトンキック', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 65, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'launch', v: 10 }], animStyle: { m: 'impact', v: 'kick', sp: 0.6, sc: 1.35, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '蹴りで4連続で蹴り込む。相手を高く打ち上げる' });
M({ id: 'nor_08', name: 'ブレイククロー', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 64, range: 3.6, ct: 8, hits: 5, gap: 0.17, kb: 7, fx: [{ k: 'defDown', ch: 40, t: 4, v: 0.8 }], animStyle: { m: 'slash', v: 'claw', sp: 1.05, n: 5, tn: 2, bp: 'x' }, desc: '爪で5回引き裂く。40%で相手の防御を4秒下げる' });
M({ id: 'nor_09', name: 'ねこだまし', type: 'normal', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 6.2, ct: 8, dash: 14.8, kb: 7, quick: true, fx: [{ k: 'flinch', t: 0.9 }], animStyle: { m: 'rush', v: 'charge', sc: 0.7, n: 5, tn: 2, bp: 'ring' }, desc: '闘気をまとった体当たりで約8.1m突っ込む。予備動作なしで即座に出る。命中すると0.9秒ひるませる' });
M({ id: 'nor_10', name: 'のしかかり', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 76, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'para', ch: 30, t: 3 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, sc: 1.05, n: 4, bp: 'x' }, desc: '渾身の打撃で4連撃を浴びせる。30%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'nor_11', name: 'スピンスラッシュ', type: 'normal', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, spin: true, animStyle: { m: 'impact', v: 'punch', sp: 2.1, sc: 1.05, n: 5, tn: 2, bp: 'star' }, desc: '刃で自分の周りを5回転し、全方向を攻撃する' });
M({ id: 'nor_12', name: 'からげんき', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 91, range: 6.1, ct: 12, dash: 14.4, kb: 8, fx: [{ k: 'desperate', v: 1.7 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '闘気をまとった体当たりで約7.9m突っ込む。自分のHPが4割以下だと威力1.7倍' });
M({ id: 'nor_13', name: 'ロケットずつき', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 108, range: 6.3, ct: 13, dash: 15, kb: 8, fx: [{ k: 'selfBuff', s: 'def', v: 1.3, t: 6 }, { k: 'flinch', ch: 20 }], animStyle: { m: 'rush', v: 'horn', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '頭突きを突き出して約8.2m突進する。命中すると自分の防御が6秒上がる。20%でひるませる' });
M({ id: 'nor_14', name: 'しんそく', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 104, range: 8.4, ct: 14, dash: 18.6, windup: 0.18, kb: 8, quick: true, animStyle: { m: 'rush', v: 'comet', sp: 1.55, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '目にも止まらぬ速さで約10.2m先まで一瞬で駆け抜け、すれ違いざまに弾き飛ばす。予備動作なしで即座に出る' });
M({ id: 'nor_15', name: 'すてみタックル', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 139, range: 6.7, ct: 16, dash: 16, kb: 8, fx: [{ k: 'recoil', v: 33 }], animStyle: { m: 'rush', v: 'charge', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '闘気をまとった体当たりで約8.8m突っ込む。威力が高い代わりに与ダメージの33%を反動で受ける' });
M({ id: 'nor_16', name: 'がむしゃら', type: 'normal', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 118, range: 7, ct: 17, dash: 16.6, kb: 8, fx: [{ k: 'desperate', v: 2 }], animStyle: { m: 'rush', v: 'charge', sc: 0.95, n: 5, bp: 'ring' }, desc: '闘気をまとった体当たりで約9.1m突っ込む。自分のHPが4割以下だと威力2倍' });
M({ id: 'nor_17', name: 'スタンピード', type: 'normal', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 141, range: 6.5, ct: 22, dash: 15.4, kb: 9, spin: true, fx: [{ k: 'launch', v: 8 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, n: 5, bp: 'ring' }, desc: '闘気をまといながら約8.5m突進し、回転して周囲をまとめて薙ぎ払う。相手を高く打ち上げる' });
M({ id: 'nor_18', name: 'ギガインパクト', type: 'normal', cat: 'phys', rank: 'S', kind: 'slam', power: 202, range: 6.4, ct: 25, jump: 14.1, kb: 11, fx: [{ k: 'recoil', v: 25 }, { k: 'launch', v: 10 }], animStyle: { m: 'impact', v: 'hammer', sp: 0.65, sc: 1.35, n: 5, tn: 2, sh: 1, bp: 'star' }, desc: '高く跳び上がって全体重を叩きつけ、半径6.4mに衝撃波を起こす。威力が高い代わりに与ダメージの25%を反動で受ける。相手を高く打ち上げる' });
M({ id: 'nor_19', name: 'じばく', type: 'normal', cat: 'phys', rank: 'S', kind: 'slam', power: 230, range: 6.7, ct: 28, jump: 14.1, kb: 11, fx: [{ k: 'recoil', v: 50 }], animStyle: { m: 'impact', v: 'crater', sc: 1.05, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって全体重を叩きつけ、半径6.7mに衝撃波を起こす。威力が高い代わりに与ダメージの50%を反動で受ける' });
M({ id: 'nor_20', name: 'だいばくはつ', type: 'normal', cat: 'phys', rank: 'SS', kind: 'slam', power: 437, range: 9, ct: 42, jump: 16, kb: 12, fx: [{ k: 'recoil', v: 60 }, { k: 'launch', v: 12 }], animStyle: { m: 'impact', v: 'crater', sc: 1.25, n: 5, tn: 2, sh: 1, bp: 'dome', u: 1 }, desc: '高く跳び上がって全体重を叩きつけ、半径9mに衝撃波を起こす。威力が高い代わりに与ダメージの60%を反動で受ける。相手を高く打ち上げる' });
M({ id: 'nor_21', name: 'こだまショット', type: 'normal', cat: 'spec', rank: 'C', kind: 'barrage', power: 30, range: 18, ct: 3, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'stored', v: 1.8 }], animStyle: { m: 'multi', v: 'spark', sp: 1.1, sc: 0.7, n: 5, tn: 1, bp: 'shards' }, desc: '弾を5連射する。自分にかかっているバフ1つにつき威力+30%(最大1.8倍)' });
M({ id: 'nor_22', name: 'スピードスター', type: 'normal', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'multi', v: 'star', sp: 1.65, sc: 1.05, n: 5, tn: 1, bp: 'star' }, desc: '星屑を5連射する。25%で急所に当たり1.5倍' });
M({ id: 'nor_23', name: 'エコーボイス', type: 'normal', cat: 'spec', rank: 'C', kind: 'beam', power: 40, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'revenge', v: 1.6 }], animStyle: { m: 'breath', v: 'sonic', sp: 0.9, sc: 0.95, n: 3, bp: 'spiral' }, desc: '音波を前方へ扇状に放ち、直線上の敵をまとめて捉える。直前3秒以内に攻撃を受けていると威力1.6倍' });
M({ id: 'nor_24', name: 'ラピッドショット', type: 'normal', cat: 'spec', rank: 'C', kind: 'barrage', power: 40, range: 18, ct: 5, shots: 5, gap: 0.12, speed: 22, spread: 0.06, quick: true, animStyle: { m: 'multi', v: 'pellet', sp: 1.5, sc: 1.05, n: 5, tn: 1, bp: 'shards' }, desc: '弾を5連射する。予備動作なしで即座に出る' });
M({ id: 'nor_25', name: 'りんしょう', type: 'normal', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'chain', n: 2, v: 50 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.05, n: 5, tn: 2, bp: 'shards' }, desc: '声を5連射する。近くの別の敵2体にも威力50%で連鎖する' });
M({ id: 'nor_26', name: 'ソニックウェーブ', type: 'normal', cat: 'spec', rank: 'B', kind: 'beam', power: 60, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'slow', ch: 35, t: 3, v: 0.6 }], animStyle: { m: 'breath', v: 'sonic', sp: 1.55, n: 3, bp: 'spiral' }, desc: '波動を前方へ扇状に放ち、直線上の敵をまとめて捉える。35%で3秒鈍足にする' });
M({ id: 'nor_27', name: 'トライアタック', type: 'normal', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 21.5, kb: 5, fx: [{ k: 'burn', ch: 15, t: 3, v: 5 }, { k: 'para', ch: 15, t: 2 }, { k: 'frost', ch: 15, t: 1 }], animStyle: { m: 'orb', v: 'ball', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '気弾を高速で撃ち出す。15%でやけど状態に(3秒・毎秒5ダメージ)。15%でまひさせ、2秒動きを鈍らせる。15%で1秒凍りつかせる' });
M({ id: 'nor_28', name: 'エアブラスト', type: 'normal', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, fx: [{ k: 'launch', v: 10 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, n: 3, bp: 'ring' }, desc: '圧縮した空気を撃ち込み、着弾点で半径2.6mの爆発を起こす。相手を高く打ち上げる' });
M({ id: 'nor_29', name: 'ニュートラルパルス', type: 'normal', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'strip' }], animStyle: { m: 'beam', v: 'wave', sp: 0.9, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.3mの波動を放ち、一直線上の敵をまとめて貫く。相手のバフとバリアを剥がす' });
M({ id: 'nor_30', name: 'ウェザーボール', type: 'normal', cat: 'spec', rank: 'B', kind: 'homing', power: 61, range: 23, ct: 9, n: 3, speed: 14, turn: 3.5, fx: [{ k: 'hex', v: 1.8 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.9, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける球を3発放つ。状態異常の相手には威力1.8倍' });
M({ id: 'nor_31', name: 'キャノンボール', type: 'normal', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '砲弾を撃ち込み、着弾点で半径2.7mの爆発を起こす。30%でひるませる' });
M({ id: 'nor_32', name: 'パワーウェーブ', type: 'normal', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'defDown', ch: 35, t: 4, v: 0.8 }], animStyle: { m: 'beam', v: 'wave', sp: 0.95, n: 3, bp: 'dome' }, desc: '幅2.3mの波動を放ち、一直線上の敵をまとめて貫く。35%で相手の防御を4秒下げる' });
M({ id: 'nor_33', name: 'スターダスト', type: 'normal', cat: 'spec', rank: 'A', kind: 'barrage', power: 90, range: 21, ct: 13, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'multi', v: 'star', sp: 1.1, sc: 0.95, n: 5, tn: 1, bp: 'star' }, desc: '星屑を5発、扇状に一斉発射する。30%で急所に当たり1.5倍' });
M({ id: 'nor_34', name: 'プリズムビーム', type: 'normal', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'chain', n: 2, v: 45 }], animStyle: { m: 'beam', v: 'prism', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '光線を一直線に撃ち抜く(幅1.6m)。近くの別の敵2体にも威力45%で連鎖する' });
M({ id: 'nor_35', name: 'ハイパーボイス', type: 'normal', cat: 'spec', rank: 'A', kind: 'beam', power: 111, range: 28, ct: 16, width: 2.5, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'flinch', ch: 20 }], animStyle: { m: 'breath', v: 'sonic', sp: 1.05, sc: 1.3, n: 5, tn: 2, sh: 1, bp: 'spiral' }, desc: '音波を前方へ扇状に放ち、直線上の敵をまとめて捉える。20%でひるませる' });
M({ id: 'nor_36', name: 'ばくおんぱ', type: 'normal', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'atkDown', ch: 40, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '声を撃ち込み、着弾点で半径3mの爆発を起こす。40%で相手の攻撃系能力を4秒下げる' });
M({ id: 'nor_37', name: 'クリアレーザー', type: 'normal', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, fx: [{ k: 'pierceDef', v: 45 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, sc: 0.95, n: 3, sh: 1, bp: 'dome' }, desc: '光線を一直線に撃ち抜く(幅1.6m)。相手の防御を45%無視する' });
M({ id: 'nor_38', name: 'フラッシュノヴァ', type: 'normal', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, fx: [{ k: 'atkDown', ch: 35, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '気弾を撃ち込み、着弾点で半径3.2mの爆発を起こす。35%で相手の攻撃系能力を4秒下げる' });
M({ id: 'nor_39', name: 'はかいこうせん', type: 'normal', cat: 'spec', rank: 'S', kind: 'beam', power: 230, range: 28, ct: 28, width: 1.8, windup: 0.4, kb: 5, fx: [{ k: 'recoil', v: 20 }, { k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'beam', v: 'laser', sp: 0.95, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'dome' }, desc: '光線を一直線に撃ち抜く(幅1.8m)。威力が高い代わりに与ダメージの20%を反動で受ける。20%で急所に当たり1.5倍' });
M({ id: 'nor_40', name: 'アルティメットレイ', type: 'normal', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, fx: [{ k: 'pierceDef', v: 50 }], animStyle: { m: 'beam', v: 'wide', sc: 1.05, n: 3, sh: 1, bp: 'dome', u: 1 }, desc: '幅2.6mの光線を放ち、一直線上の敵をまとめて貫く。相手の防御を50%無視する' });
M({ id: 'nor_41', name: 'マジックミサイル', type: 'normal', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 31, range: 22, ct: 3, n: 3, speed: 13, turn: 3.5, fx: [{ k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'orb', v: 'seek', sc: 1.05, n: 3, bp: 'ring' }, desc: '敵を追いかける魔弾を3発放つ。20%で急所に当たり1.5倍' });
M({ id: 'nor_42', name: 'ヘイスト', type: 'normal', cat: 'support', rank: 'C', kind: 'buff', power: 37, range: 0, ct: 5, dur: 8.7, buffs: { spd: 1.16 }, heal: 5, animStyle: { m: 'field', v: 'aura', sp: 1.7, n: 3, bp: 'ring' }, desc: '8.7秒間、素早さを高める。発動時に最大HPの5%を回復' });
M({ id: 'nor_43', name: 'ブレイドオーラ', type: 'normal', cat: 'support', rank: 'B', kind: 'buff', power: 48, range: 0, ct: 7, dur: 8.8, buffs: { atk: 1.3, spa: 1.3 }, heal: 8, animStyle: { m: 'field', v: 'aura', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '8.8秒間、攻撃・特攻を高める。発動時に最大HPの8%を回復' });
M({ id: 'nor_44', name: 'まもる', type: 'normal', cat: 'support', rank: 'B', kind: 'barrier', power: 100, range: 0, ct: 9, dur: 7.2, heal: 5, animStyle: { m: 'field', v: 'shield', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '魔力の障壁を7.2秒まとい、受けるダメージを吸収する。発動時に最大HPの5%を回復' });
M({ id: 'nor_45', name: 'グラビティドーム', type: 'normal', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'field', v: 'vortex', sp: 0.7, sc: 1.05, n: 3, bp: 'ring' }, desc: '魔力の陣を半径4.3mに6.4秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。40%で3秒鈍足にする' });
M({ id: 'nor_46', name: 'エコーロック', type: 'normal', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 14, dur: 4.5, maxTargets: 3, cone: 0.6, fx: [{ k: 'atkDown', t: 4, v: 0.85 }], animStyle: { m: 'bind', v: 'chain', sp: 0.75, sc: 1.05, n: 4, tn: 1, bp: 'shards' }, desc: '前方の敵を最大3体、音で縛って4.5秒動けなくする。命中すると相手の攻撃系能力を4秒下げる' });
M({ id: 'nor_47', name: '衝撃波カウンター', type: 'normal', cat: 'support', rank: 'A', kind: 'barrier', power: 159, range: 0, ct: 17, dur: 8.4, reflect: 60, animStyle: { m: 'field', v: 'shield', sp: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '魔力の障壁を8.4秒まとい、受けるダメージを吸収する。障壁が吸収したダメージの60%を相手に跳ね返す' });
M({ id: 'nor_48', name: 'ねむる', type: 'normal', cat: 'support', rank: 'S', kind: 'healZone', power: 219, range: 4.4, ct: 22, radius: 4.7, dur: 7.4, tick: 0.6, animStyle: { m: 'field', v: 'heal', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '足元に光の癒やしの陣(半径4.7m・7.4秒)を広げ、中に居る間HPを回復する' });
M({ id: 'nor_49', name: 'マナチャージ', type: 'normal', cat: 'support', rank: 'S', kind: 'buff', power: 157, range: 0, ct: 28, dur: 13.2, buffs: { mag: 1.5, spd: 1.4 }, heal: 10, animStyle: { m: 'field', v: 'aura', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '13.2秒間、魔法・素早さを高める。発動時に最大HPの10%を回復' });
M({ id: 'nor_50', name: 'コピーキャット', type: 'normal', cat: 'support', rank: 'SS', kind: 'buff', power: 216, range: 0, ct: 42, dur: 14, buffs: { all: 1.7 }, heal: 20, animStyle: { m: 'field', v: 'aura', sp: 0.9, n: 5, tn: 2, bp: 'ring', u: 1 }, desc: '14秒間、全能力を高める。発動時に最大HPの20%を回復' });

// ======================== moves/02_fire.js ========================
/* =====================================================================
 * ほのお (fire) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'fir_01', name: 'ニトロチャージ', type: 'fire', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 38, range: 5.2, ct: 3, dash: 12.4, kb: 6, fx: [{ k: 'selfBuff', s: 'spd', v: 1.3, t: 6 }], animStyle: { m: 'rush', v: 'comet', sp: 1.5, sc: 0.95, n: 3, bp: 'ring' }, desc: '炎の力をまとった体当たりで約6.8m突っ込む。命中すると自分の素早さが6秒上がる' });
M({ id: 'fir_02', name: 'かえんぐるま', type: 'fire', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, spin: true, fx: [{ k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'spin', sp: 2.1, sc: 0.95, n: 4, tn: 1, bp: 'x' }, desc: '炎で自分の周りを4回転し、全方向を攻撃する。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_03', name: 'ほのおのキバ', type: 'fire', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, fx: [{ k: 'burn', ch: 20, t: 3, v: 5 }, { k: 'flinch', ch: 20 }], animStyle: { m: 'slash', v: 'fang', sp: 0.95, sc: 0.95, n: 2, tn: 1, bp: 'x' }, desc: '炎の牙で2回噛みつく。20%でやけど状態に(3秒・毎秒5ダメージ)。20%でひるませる' });
M({ id: 'fir_04', name: 'ほのおのパンチ', type: 'fire', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.3, ct: 5, hits: 3, gap: 0.19, kb: 6, fx: [{ k: 'burn', ch: 30, t: 3, v: 5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.05, n: 3, tn: 2, bp: 'star' }, desc: '炎の拳で3連打を叩き込む。30%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_05', name: 'ほのおのムチ', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'pull', v: 7 }, { k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'whip', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'x' }, desc: '炎のムチで4回しならせて打つ。相手を手元へ引き寄せる。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_06', name: 'ほのおのツノ', type: 'fire', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'rush', v: 'horn', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '炎の角を突き出して約7.6m突進する。25%で急所に当たり1.5倍' });
M({ id: 'fir_07', name: 'やきつくすツメ', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'strip' }, { k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'claw', sc: 1.05, n: 3, bp: 'x' }, desc: '炎の爪で3回引き裂く。最後の一撃に威力の40%を込める。相手のバフとバリアを剥がす。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_08', name: 'たいまつぎり', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'burn', ch: 35, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'x' }, desc: '炎の刃で4連続で斬りつける。35%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'fir_09', name: 'フレイムラッシュ', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fin: 0.45, fx: [{ k: 'burn', ch: 25, t: 3, v: 5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.1, n: 3, bp: 'star' }, desc: '炎の連打で3連撃を浴びせる。最後の一撃に威力の45%を込める。25%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_10', name: 'バーンストライク', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'execute', v: 1.5 }], animStyle: { m: 'impact', v: 'punch', sp: 0.9, n: 4, tn: 2, bp: 'star' }, desc: '炎の連打で4連撃を浴びせる。HPが半分以下の相手には威力1.5倍' });
M({ id: 'fir_11', name: 'ファイアスラスト', type: 'fire', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'slash', v: 'thrust', sp: 0.95, sc: 1.05, n: 3, tn: 2, bp: 'x' }, desc: '炎の槍で3回突き刺す。相手の防御を35%無視する' });
M({ id: 'fir_12', name: 'ヒートスタンプ', type: 'fire', cat: 'phys', rank: 'A', kind: 'slam', power: 93, range: 5.6, ct: 12, jump: 13.4, kb: 10, fx: [{ k: 'gyro', v: 1.6 }], animStyle: { m: 'impact', v: 'stomp', sp: 0.95, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'star' }, desc: '高く跳び上がって炎の力を叩きつけ、半径5.6mに衝撃波を起こす。相手より遅いほど威力が上がる(最大1.6倍)' });
M({ id: 'fir_13', name: 'ブレイズキック', type: 'fire', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, fx: [{ k: 'crit', ch: 30, v: 1.5 }, { k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'impact', v: 'kick', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'star' }, desc: '炎の蹴りで4連続で蹴り込む。30%で急所に当たり1.5倍。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_14', name: 'イグニッション', type: 'fire', cat: 'phys', rank: 'A', kind: 'combo', power: 107, range: 3.6, ct: 14, hits: 4, gap: 0.18, kb: 8, fin: 0.4, fx: [{ k: 'selfBuff', s: 'atk', v: 1.25, t: 6 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.95, n: 4, bp: 'x' }, desc: '炎で4連撃を浴びせる。最後の一撃に威力の40%を込める。命中すると自分の攻撃が6秒上がる' });
M({ id: 'fir_15', name: 'マグマナックル', type: 'fire', cat: 'phys', rank: 'A', kind: 'combo', power: 124, range: 3.5, ct: 16, hits: 3, gap: 0.19, kb: 8, fin: 0.4, fx: [{ k: 'burn', ch: 40, t: 4, v: 6 }], animStyle: { m: 'impact', v: 'punch', sc: 1.05, n: 3, bp: 'star' }, desc: '炎の拳で3連打を叩き込む。最後の一撃に威力の40%を込める。40%でやけど状態に(4秒・毎秒6ダメージ)' });
M({ id: 'fir_16', name: 'ようがんダイブ', type: 'fire', cat: 'phys', rank: 'A', kind: 'slam', power: 131, range: 6.2, ct: 17, jump: 13.4, kb: 10, fx: [{ k: 'burn', ch: 50, t: 4, v: 5 }], animStyle: { m: 'impact', v: 'crater', sp: 1.05, sc: 1.05, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '高く跳び上がって炎の力を叩きつけ、半径6.2mに衝撃波を起こす。50%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'fir_17', name: 'フレアドライブ', type: 'fire', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 166, range: 6.5, ct: 22, dash: 15.4, kb: 9, fx: [{ k: 'recoil', v: 33 }, { k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, n: 3, bp: 'ring' }, desc: '炎の力をまとった体当たりで約8.5m突っ込む。威力が高い代わりに与ダメージの33%を反動で受ける。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_18', name: 'メテオタックル', type: 'fire', cat: 'phys', rank: 'S', kind: 'slam', power: 202, range: 6.4, ct: 25, jump: 14.1, kb: 11, fx: [{ k: 'launch', v: 12 }, { k: 'recoil', v: 20 }], animStyle: { m: 'impact', v: 'crater', sp: 1.1, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって隕石を叩きつけ、半径6.4mに衝撃波を起こす。相手を高く打ち上げる。威力が高い代わりに与ダメージの20%を反動で受ける' });
M({ id: 'fir_19', name: 'せいなるほのお', type: 'fire', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, fx: [{ k: 'burn', ch: 50, t: 5, v: 5 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '炎の力をまとった体当たりで約9.7m突っ込む。50%でやけど状態に(5秒・毎秒5ダメージ)' });
M({ id: 'fir_20', name: 'Ｖジェネレート', type: 'fire', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 437, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, fx: [{ k: 'recoil', v: 25 }, { k: 'pierceDef', v: 40 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, n: 3, tn: 1, bp: 'ring', u: 1 }, desc: '炎の如き速さで約11.1m先まで一瞬で駆け抜け、すれ違いざまに斬る。威力が高い代わりに与ダメージの25%を反動で受ける。相手の防御を40%無視する' });
M({ id: 'fir_21', name: 'ひのこ', type: 'fire', cat: 'spec', rank: 'C', kind: 'barrage', power: 30, range: 18, ct: 3, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'burn', ch: 10, t: 3, v: 5 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.95, sc: 0.7, n: 5, tn: 1, bp: 'shards' }, desc: '火の粉を5連射する。10%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_22', name: 'はじけるほのお', type: 'fire', cat: 'spec', rank: 'C', kind: 'homing', power: 36, range: 22, ct: 4, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'orb', v: 'wisp', sp: 1.05, n: 2, tn: 2, bp: 'ring' }, desc: '敵を追いかける炎を2発放つ。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'fir_23', name: 'マジカルフレイム', type: 'fire', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, fx: [{ k: 'atkDown', ch: 35, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'laser', sc: 1.05, n: 3, bp: 'dome' }, desc: '炎を一直線に撃ち抜く(幅1.4m)。35%で相手の攻撃系能力を4秒下げる' });
M({ id: 'fir_24', name: 'ファイアボール', type: 'fire', cat: 'spec', rank: 'C', kind: 'homing', power: 49, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'orb', v: 'ball', sp: 0.95, sc: 0.95, n: 2, tn: 1, bp: 'ring' }, desc: '敵を追いかける炎の球を2発放つ。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_25', name: 'ほむらのや', type: 'fire', cat: 'spec', rank: 'B', kind: 'homing', power: 63, range: 23, ct: 7, n: 1, speed: 14, turn: 3.5, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'orb', v: 'wisp', sp: 0.9, sc: 0.95, n: 1, bp: 'ring' }, desc: '敵を追いかける炎の矢を1発放つ。30%で急所に当たり1.5倍' });
M({ id: 'fir_26', name: 'かえんほうしゃ', type: 'fire', cat: 'spec', rank: 'B', kind: 'beam', power: 67, range: 24, ct: 7, width: 1.4, windup: 0.3, kb: 5, fx: [{ k: 'burn', ch: 25, t: 4, v: 5 }], animStyle: { m: 'breath', v: 'flame', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'spiral' }, desc: '炎の風を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。25%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'fir_27', name: 'ふんえん', type: 'fire', cat: 'spec', rank: 'B', kind: 'barrage', power: 57, range: 19, ct: 8, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'burn', ch: 30, t: 3, v: 5 }, { k: 'flinch', ch: 15 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.9, sc: 0.95, n: 5, bp: 'shards' }, desc: '炎を5連射する。30%でやけど状態に(3秒・毎秒5ダメージ)。15%でひるませる' });
M({ id: 'fir_28', name: 'ヒートスフィア', type: 'fire', cat: 'spec', rank: 'B', kind: 'homing', power: 56, range: 23, ct: 8, n: 3, speed: 14, turn: 3.5, fx: [{ k: 'execute', v: 1.5 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.9, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける炎の球を3発放つ。HPが半分以下の相手には威力1.5倍' });
M({ id: 'fir_29', name: 'バーストフレイム', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 73, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, fx: [{ k: 'chain', n: 2, v: 50 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.95, n: 3, bp: 'dome' }, desc: '炎のエネルギー弾を撃ち込み、着弾点で半径2.6mの爆発を起こす。近くの別の敵2体にも威力50%で連鎖する' });
M({ id: 'fir_30', name: 'ねっぷう', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 83, range: 22, ct: 9, speed: 21.5, kb: 5, fx: [{ k: 'burn', ch: 20, t: 3, v: 5 }, { k: 'atkDown', ch: 20, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'ball', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '炎の風を高速で撃ち出す。20%でやけど状態に(3秒・毎秒5ダメージ)。20%で相手の攻撃系能力を4秒下げる' });
M({ id: 'fir_31', name: 'ソルキャノン', type: 'fire', cat: 'spec', rank: 'B', kind: 'bolt', power: 78, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, quick: true, animStyle: { m: 'orb', v: 'bomb', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '炎の砲弾を撃ち込み、着弾点で半径2.7mの爆発を起こす。予備動作なしで即座に出る' });
M({ id: 'fir_32', name: 'だいもんじ', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'burn', ch: 30, t: 5, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, sc: 1.25, n: 3, sh: 1, bp: 'dai' }, desc: '炎を撃ち込み、着弾点で半径2.8mの爆発を起こす。30%でやけど状態に(5秒・毎秒5ダメージ)' });
M({ id: 'fir_33', name: 'ようがんほう', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'burn', ch: 35, t: 4, v: 5 }, { k: 'defDown', ch: 20, t: 4, v: 0.8 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, sc: 0.95, n: 3, bp: 'ring' }, desc: '炎の砲弾を撃ち込み、着弾点で半径2.8mの爆発を起こす。35%でやけど状態に(4秒・毎秒5ダメージ)。20%で相手の防御を4秒下げる' });
M({ id: 'fir_34', name: 'クリムゾンブラスト', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 116, range: 24, ct: 14, speed: 17, radius: 1.2, aoe: 2.9, size: 0.9, kb: 8, fx: [{ k: 'crit', ch: 25, v: 1.5 }, { k: 'burn', ch: 20, t: 3, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '炎を撃ち込み、着弾点で半径2.9mの爆発を起こす。25%で急所に当たり1.5倍。20%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_35', name: 'れんごく', type: 'fire', cat: 'spec', rank: 'A', kind: 'barrage', power: 99, range: 21, ct: 16, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'burn', ch: 60, t: 5, v: 6 }], animStyle: { m: 'multi', v: 'swarm', sc: 1.05, n: 5, bp: 'shards' }, desc: '炎を5連射する。60%でやけど状態に(5秒・毎秒6ダメージ)' });
M({ id: 'fir_36', name: 'オーバーヒート', type: 'fire', cat: 'spec', rank: 'A', kind: 'bolt', power: 140, range: 24, ct: 17, speed: 23, kb: 5, fx: [{ k: 'recoil', v: 20 }, { k: 'burn', ch: 25, t: 3, v: 5 }], animStyle: { m: 'orb', v: 'ball', n: 4, tn: 1, bp: 'ring' }, desc: '炎を高速で撃ち出す。威力が高い代わりに与ダメージの20%を反動で受ける。25%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_37', name: 'インフェルノレイ', type: 'fire', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, fx: [{ k: 'burn', ch: 40, t: 5, v: 5 }], animStyle: { m: 'beam', v: 'laser', sp: 0.9, sc: 1.25, n: 3, sh: 1, bp: 'dome' }, desc: '炎の光線を一直線に撃ち抜く(幅1.6m)。40%でやけど状態に(5秒・毎秒5ダメージ)' });
M({ id: 'fir_38', name: 'ふんか', type: 'fire', cat: 'spec', rank: 'S', kind: 'skyfall', power: 180, range: 28, ct: 25, radius: 5, delay: 0.9, kb: 8, fx: [{ k: 'launch', v: 10 }, { k: 'burn', ch: 30, t: 4, v: 5 }], animStyle: { m: 'fall', v: 'erupt', sp: 1.1, n: 3, sh: 1, bp: 'column' }, desc: '狙った地点の地面から炎の柱が噴き上がり、上空から降り注ぐ。相手を高く打ち上げる。30%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'fir_39', name: 'プロミネンス', type: 'fire', cat: 'spec', rank: 'S', kind: 'barrage', power: 155, range: 22, ct: 28, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'burn', ch: 30, t: 4, v: 5 }, { k: 'execute', v: 1.4 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.95, n: 5, bp: 'shards' }, desc: '炎を5連射する。30%でやけど状態に(4秒・毎秒5ダメージ)。HPが半分以下の相手には威力1.4倍' });
M({ id: 'fir_40', name: 'エターナルフレア', type: 'fire', cat: 'spec', rank: 'SS', kind: 'bolt', power: 390, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, fx: [{ k: 'burn', t: 5, v: 8 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 0.95, n: 3, bp: 'ring', u: 1 }, desc: '炎を撃ち込み、着弾点で半径6.5mの爆発を起こす。命中するとやけど状態に(5秒・毎秒8ダメージ)' });
M({ id: 'fir_41', name: 'ウィルオウィスプ', type: 'fire', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'burn', ch: 60, t: 5, v: 5 }], animStyle: { m: 'orb', v: 'wisp', sp: 1.05, sc: 1.05, n: 2, tn: 1, bp: 'ring' }, desc: '敵を追いかける鬼火を2発放つ。60%でやけど状態に(5秒・毎秒5ダメージ)' });
M({ id: 'fir_42', name: 'ファイアウォール', type: 'fire', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, fx: [{ k: 'burn', ch: 30, t: 3, v: 5 }], animStyle: { m: 'field', v: 'storm', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '炎の陣を半径3.6mに5秒展開し、中の敵に継続ダメージ。30%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_43', name: 'ブレイズリング', type: 'fire', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, fx: [{ k: 'burn', ch: 25, t: 3, v: 5 }, { k: 'defDown', ch: 20, t: 4, v: 0.8 }], animStyle: { m: 'field', v: 'storm', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '炎の陣を半径3.8mに5.7秒展開し、中の敵に継続ダメージ。25%でやけど状態に(3秒・毎秒5ダメージ)。20%で相手の防御を4秒下げる' });
M({ id: 'fir_44', name: 'サンライトフィールド', type: 'fire', cat: 'support', rank: 'B', kind: 'healZone', power: 100, range: 3.8, ct: 9, radius: 3.9, dur: 5.8, tick: 0.6, animStyle: { m: 'field', v: 'heal', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '足元に炎の癒やしの陣(半径3.9m・5.8秒)を広げ、中に居る間HPを回復する' });
M({ id: 'fir_45', name: 'ファイアサーペント', type: 'fire', cat: 'atkMagic', rank: 'A', kind: 'homing', power: 90, range: 25, ct: 12, n: 4, speed: 15, turn: 3.5, fx: [{ k: 'burn', ch: 30, t: 4, v: 5 }], animStyle: { m: 'multi', v: 'swarm', sc: 0.95, n: 4, tn: 2, bp: 'shards' }, desc: '敵を追いかける炎を4発放つ。30%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'fir_46', name: 'オーバーヒート解除', type: 'fire', cat: 'support', rank: 'A', kind: 'buff', power: 87, range: 0, ct: 14, dur: 11, buffs: { spa: 1.4, spd: 1.32 }, heal: 10, animStyle: { m: 'field', v: 'aura', sp: 1.1, n: 3, bp: 'ring' }, desc: '11秒間、特攻・素早さを高める。発動時に最大HPの10%を回復' });
M({ id: 'fir_47', name: 'イグニッションボム', type: 'fire', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, fx: [{ k: 'burn', ch: 40, t: 4, v: 5 }, { k: 'launch', v: 9 }], animStyle: { m: 'fall', v: 'meteor', sp: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '狙った地点の上空から炎の砲弾を落とし、半径4.8mを押しつぶす。40%でやけど状態に(4秒・毎秒5ダメージ)。相手を高く打ち上げる' });
M({ id: 'fir_48', name: 'マグマサモン', type: 'fire', cat: 'support', rank: 'S', kind: 'summon', power: 219, range: 20, ct: 22, n: 4, dur: 18, fx: [{ k: 'burn', ch: 30, t: 3, v: 5 }], animStyle: { m: 'summon', v: 'golem', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'flower' }, desc: '使い魔を4体呼び出し、18秒間敵を追わせる。30%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'fir_49', name: 'ヘルファイアゾーン', type: 'fire', cat: 'support', rank: 'S', kind: 'zone', power: 148, range: 18, ct: 28, radius: 5.1, dur: 7.1, tick: 0.5, pull: 3.9, fx: [{ k: 'burn', ch: 50, t: 4, v: 5 }], animStyle: { m: 'field', v: 'vortex', sp: 1.1, n: 3, bp: 'ring' }, desc: '炎の陣を半径5.1mに7.1秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。50%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'fir_50', name: 'メテオトラップ', type: 'fire', cat: 'support', rank: 'SS', kind: 'skyfall', power: 390, range: 34, ct: 42, radius: 6, rain: 9, delay: 1.4, height: 22, stagger: 0.18, kb: 8, fx: [{ k: 'burn', ch: 30, t: 3, v: 5 }], animStyle: { m: 'fall', v: 'meteor', sp: 0.9, n: 9, tn: 2, sh: 1, bp: 'dome', u: 1 }, desc: '狙った一帯に隕石を9発降り注がせる。30%でやけど状態に(3秒・毎秒5ダメージ)' });

// ======================== moves/03_water.js ========================
/* =====================================================================
 * みず (water) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'wat_01', name: 'アクアジェット', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 34, range: 7.3, ct: 3, dash: 16.3, windup: 0.18, kb: 6, quick: true, animStyle: { m: 'rush', v: 'comet', sp: 1.65, sc: 0.95, n: 3, bp: 'ring' }, desc: '水の如き速さで約9m先まで一瞬で駆け抜け、すれ違いざまに弾き飛ばす。予備動作なしで即座に出る' });
M({ id: 'wat_02', name: 'クイックターン', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 41, range: 5.5, ct: 4, dash: 13.2, kb: 6, back: true, animStyle: { m: 'rush', v: 'spiral', sp: 1.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '水の力をまとった体当たりで約7.3m突っ込む。攻撃後すぐ後ろへ跳び退く' });
M({ id: 'wat_03', name: 'ジェットパンチ', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 44, range: 7.8, ct: 4, dash: 17.2, windup: 0.18, kb: 6, quick: true, fx: [{ k: 'crit', ch: 15, v: 1.5 }], animStyle: { m: 'rush', v: 'comet', sp: 1.55, n: 3, bp: 'ring' }, desc: '水の如き速さで約9.5m先まで一瞬で駆け抜け、すれ違いざまに拳を叩き込む。予備動作なしで即座に出る。15%で急所に当たり1.5倍' });
M({ id: 'wat_04', name: 'スプラッシュラッシュ', type: 'water', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.3, ct: 5, hits: 3, gap: 0.19, kb: 6, fin: 0.4, fx: [{ k: 'slow', ch: 20, t: 2, v: 0.6 }], animStyle: { m: 'impact', v: 'punch', sp: 0.95, n: 3, bp: 'star' }, desc: '水の連打で3連撃を浴びせる。最後の一撃に威力の40%を込める。20%で2秒鈍足にする' });
M({ id: 'wat_05', name: 'シェルブレード', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'defDown', ch: 40, t: 4, v: 0.8 }], animStyle: { m: 'slash', v: 'x', sp: 0.95, n: 3, bp: 'x' }, desc: '水の刃で3連続で斬りつける。最後の一撃に威力の40%を込める。40%で相手の防御を4秒下げる' });
M({ id: 'wat_06', name: 'アクアテール', type: 'water', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, fx: [{ k: 'launch', v: 9 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '水の力をまとった尾で約7.6m突っ込む。相手を高く打ち上げる' });
M({ id: 'wat_07', name: 'たきのぼり', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fx: [{ k: 'flinch', ch: 30 }, { k: 'launch', v: 7 }], animStyle: { m: 'slash', v: 'x', sp: 0.9, sc: 1.05, n: 3, tn: 1, bp: 'x' }, desc: '水流で3連撃を浴びせる。30%でひるませる。相手を高く打ち上げる' });
M({ id: 'wat_08', name: 'ストリームキック', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, back: true, fin: 0.4, animStyle: { m: 'impact', v: 'kick', sp: 0.95, n: 3, bp: 'star' }, desc: '水の蹴りで3連続で蹴り込む。最後の一撃に威力の40%を込める。攻撃後すぐ後ろへ跳び退く' });
M({ id: 'wat_09', name: 'サーフダイブ', type: 'water', cat: 'phys', rank: 'B', kind: 'slam', power: 79, range: 5.5, ct: 8, jump: 12.7, kb: 9, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'impact', v: 'crater', sp: 1.1, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'star' }, desc: '高く跳び上がって水の力を叩きつけ、半径5.5mに衝撃波を起こす。30%で3秒鈍足にする' });
M({ id: 'wat_10', name: 'レインスラッシュ', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'star' }, desc: '水の刃で5連続で斬りつける。30%で急所に当たり1.5倍' });
M({ id: 'wat_11', name: 'コーラルスピア', type: 'water', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 87, range: 8.3, ct: 9, dash: 18.5, windup: 0.18, kb: 7, fx: [{ k: 'bleed', ch: 30, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'thrust', n: 4, tn: 1, bp: 'x' }, desc: '水の如き速さで約10.2m先まで一瞬で駆け抜け、すれ違いざまに貫く。30%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'wat_12', name: 'アクアブレイク', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 93, range: 3.6, ct: 12, hits: 4, gap: 0.18, kb: 8, fx: [{ k: 'defDown', ch: 40, t: 4, v: 0.8 }], animStyle: { m: 'slash', v: 'crescent', sc: 0.95, n: 4, tn: 2, bp: 'x' }, desc: '水流で4連撃を浴びせる。40%で相手の防御を4秒下げる' });
M({ id: 'wat_13', name: 'クラブハンマー', type: 'water', cat: 'phys', rank: 'A', kind: 'slam', power: 108, range: 5.8, ct: 13, jump: 13.4, kb: 10, fx: [{ k: 'crit', ch: 35, v: 1.5 }], animStyle: { m: 'impact', v: 'hammer', sp: 0.65, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'star' }, desc: '高く跳び上がって水の大槌を叩きつけ、半径5.8mに衝撃波を起こす。35%で急所に当たり1.5倍' });
M({ id: 'wat_14', name: 'タイダルスラッシュ', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 94, range: 3.7, ct: 14, hits: 5, gap: 0.17, kb: 8, spin: true, fx: [{ k: 'pull', v: 5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.05, n: 5, tn: 2, bp: 'star' }, desc: '水の刃で自分の周りを5回転し、全方向を攻撃する。相手を手元へ引き寄せる' });
M({ id: 'wat_15', name: 'シャークバイト', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 118, range: 3.5, ct: 16, hits: 3, gap: 0.19, kb: 8, fin: 0.4, fx: [{ k: 'drain', v: 40 }, { k: 'bleed', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'fang', sp: 0.95, n: 3, bp: 'x' }, desc: '水流で3連撃を浴びせる。最後の一撃に威力の40%を込める。与えたダメージの40%を吸収して回復。20%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'wat_16', name: 'アンカーストライク', type: 'water', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 121, range: 7, ct: 17, dash: 16.6, kb: 8, fx: [{ k: 'pull', v: 9 }, { k: 'gyro', v: 1.5 }], animStyle: { m: 'rush', v: 'charge', n: 4, tn: 1, bp: 'ring' }, desc: '水の力をまとった体当たりで約9.1m突っ込む。相手を手元へ引き寄せる。相手より遅いほど威力が上がる(最大1.5倍)' });
M({ id: 'wat_17', name: 'ウェーブタックル', type: 'water', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 166, range: 6.5, ct: 22, dash: 15.4, kb: 9, fx: [{ k: 'recoil', v: 25 }, { k: 'launch', v: 9 }], animStyle: { m: 'rush', v: 'charge', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '水の力をまとった体当たりで約8.5m突っ込む。威力が高い代わりに与ダメージの25%を反動で受ける。相手を高く打ち上げる' });
M({ id: 'wat_18', name: 'ハイドロクラッシュ', type: 'water', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'impact', v: 'crater', sp: 1.1, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって水の力を叩きつけ、半径6.4mに衝撃波を起こす。30%でひるませる' });
M({ id: 'wat_19', name: 'アビスチャージ', type: 'water', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 201, range: 7.4, ct: 28, dash: 17.6, kb: 9, fx: [{ k: 'drain', v: 35 }], animStyle: { m: 'rush', v: 'charge', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '水の力をまとった体当たりで約9.7m突っ込む。与えたダメージの35%を吸収して回復' });
M({ id: 'wat_20', name: 'リヴァイアサンファング', type: 'water', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 370, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, fx: [{ k: 'drain', v: 40 }, { k: 'flinch', ch: 30 }], animStyle: { m: 'rush', v: 'charge', sp: 0.9, n: 5, bp: 'ring', u: 1 }, desc: '水の如き速さで約11.1m先まで一瞬で駆け抜け、すれ違いざまに噛み裂く。与えたダメージの40%を吸収して回復。30%でひるませる' });
M({ id: 'wat_21', name: 'みずでっぽう', type: 'water', cat: 'spec', rank: 'C', kind: 'bolt', power: 34, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, quick: true, animStyle: { m: 'orb', v: 'bubble', sp: 0.9, sc: 0.75, n: 5, tn: 2, bp: 'ring' }, desc: '水の弾を撃ち込み、着弾点で半径2.1mの爆発を起こす。予備動作なしで即座に出る' });
M({ id: 'wat_22', name: 'あわシャワー', type: 'water', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'slow', ch: 25, t: 2, v: 0.6 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.1, sc: 0.95, n: 5, tn: 1, bp: 'shards' }, desc: '泡を5発、扇状に一斉発射する。25%で2秒鈍足にする' });
M({ id: 'wat_23', name: 'みずのはどう', type: 'water', cat: 'spec', rank: 'C', kind: 'beam', power: 44, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'flinch', ch: 25 }], animStyle: { m: 'beam', v: 'wave', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '幅2.2mの水の波動を放ち、一直線上の敵をまとめて貫く。25%でひるませる' });
M({ id: 'wat_24', name: 'バブルこうせん', type: 'water', cat: 'spec', rank: 'C', kind: 'beam', power: 54, range: 22, ct: 5, width: 1.5, windup: 0.2, kb: 5, fx: [{ k: 'slow', ch: 35, t: 3, v: 0.6 }], animStyle: { m: 'beam', v: 'laser', n: 4, tn: 1, bp: 'dome' }, desc: '水の光線を一直線に撃ち抜く(幅1.5m)。35%で3秒鈍足にする' });
M({ id: 'wat_25', name: 'レインキャノン', type: 'water', cat: 'spec', rank: 'B', kind: 'bolt', power: 59, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.4, size: 0.9, kb: 8, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.95, n: 3, bp: 'ring' }, desc: '水の砲弾を撃ち込み、着弾点で半径2.4mの爆発を起こす。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'wat_26', name: 'ねっとう', type: 'water', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'burn', ch: 30, t: 4, v: 5 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'shards' }, desc: '水流を5連射する。30%でやけど状態に(4秒・毎秒5ダメージ)' });
M({ id: 'wat_27', name: 'ミストレーザー', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, fx: [{ k: 'atkDown', ch: 35, t: 4, v: 0.85 }], animStyle: { m: 'breath', v: 'mist', n: 4, tn: 1, bp: 'spiral' }, desc: '水の光線を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。35%で相手の攻撃系能力を4秒下げる' });
M({ id: 'wat_28', name: 'アクアビーム', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'pierceDef', v: 30 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, n: 3, bp: 'dome' }, desc: '水の光線を一直線に撃ち抜く(幅1.5m)。相手の防御を30%無視する' });
M({ id: 'wat_29', name: 'なみのり', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'launch', v: 7 }], animStyle: { m: 'breath', v: 'stream', sc: 1.05, n: 3, bp: 'spiral' }, desc: '水流を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。相手を高く打ち上げる' });
M({ id: 'wat_30', name: 'スチームブラスト', type: 'water', cat: 'spec', rank: 'B', kind: 'bolt', power: 83, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, fx: [{ k: 'burn', ch: 20, t: 3, v: 5 }, { k: 'slow', ch: 20, t: 3, v: 0.6 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '蒸気を撃ち込み、着弾点で半径2.6mの爆発を起こす。20%でやけど状態に(3秒・毎秒5ダメージ)。20%で3秒鈍足にする' });
M({ id: 'wat_31', name: 'マーメイドソング', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'atkDown', ch: 40, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '水の声を一直線に撃ち抜く(幅1.6m)。40%で相手の攻撃系能力を4秒下げる' });
M({ id: 'wat_32', name: 'だくりゅう', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }, { k: 'slow', ch: 20, t: 3, v: 0.6 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '水流を撃ち込み、着弾点で半径2.8mの爆発を起こす。30%で相手の攻撃系能力を4秒下げる。20%で3秒鈍足にする' });
M({ id: 'wat_33', name: 'トレントウェーブ', type: 'water', cat: 'spec', rank: 'A', kind: 'beam', power: 97, range: 28, ct: 13, width: 2.4, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'pull', v: 6 }], animStyle: { m: 'beam', v: 'wave', sc: 1.05, n: 3, bp: 'dome' }, desc: '幅2.4mの水の波動を放ち、一直線上の敵をまとめて貫く。相手を手元へ引き寄せる' });
M({ id: 'wat_34', name: 'ディープパルス', type: 'water', cat: 'spec', rank: 'A', kind: 'beam', power: 94, range: 28, ct: 14, width: 2.4, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'hex', v: 1.7 }], animStyle: { m: 'beam', v: 'wave', sp: 0.9, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.4mの水の波動を放ち、一直線上の敵をまとめて貫く。状態異常の相手には威力1.7倍' });
M({ id: 'wat_35', name: 'ハイドロポンプ', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'launch', v: 11 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '水流を撃ち込み、着弾点で半径3mの爆発を起こす。相手を高く打ち上げる' });
M({ id: 'wat_36', name: 'メイルシュトローム', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'pull', v: 9 }, { k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.95, n: 3, tn: 1, bp: 'ring' }, desc: '水流を撃ち込み、着弾点で半径3mの爆発を起こす。相手を手元へ引き寄せる。30%で3秒鈍足にする' });
M({ id: 'wat_37', name: 'しおふき', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 133, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, fx: [{ k: 'desperate', v: 1.7 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, n: 3, bp: 'ring' }, desc: '水流を撃ち込み、着弾点で半径3.1mの爆発を起こす。自分のHPが4割以下だと威力1.7倍' });
M({ id: 'wat_38', name: 'ハイドロカノン', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 202, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, fx: [{ k: 'recoil', v: 15 }, { k: 'flinch', ch: 30 }], animStyle: { m: 'orb', v: 'bomb', n: 4, tn: 1, bp: 'ring' }, desc: '水の砲弾を撃ち込み、着弾点で半径3.2mの爆発を起こす。威力が高い代わりに与ダメージの15%を反動で受ける。30%でひるませる' });
M({ id: 'wat_39', name: 'ブルーノヴァ', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 197, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, fx: [{ k: 'chain', n: 3, v: 45 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '水のエネルギー弾を撃ち込み、着弾点で半径3.4mの爆発を起こす。近くの別の敵3体にも威力45%で連鎖する' });
M({ id: 'wat_40', name: 'ポセイドンレイ', type: 'water', cat: 'spec', rank: 'SS', kind: 'beam', power: 370, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, fx: [{ k: 'drain', v: 35 }, { k: 'slow', ch: 50, t: 4, v: 0.6 }], animStyle: { m: 'beam', v: 'wide', sp: 1.1, n: 3, sh: 1, bp: 'dome', u: 1 }, desc: '幅2.6mの水の光線を放ち、一直線上の敵をまとめて貫く。与えたダメージの35%を吸収して回復。50%で4秒鈍足にする' });
M({ id: 'wat_41', name: 'サーフブースト', type: 'water', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { spd: 1.16 }, heal: 6, animStyle: { m: 'field', v: 'aura', sp: 1.7, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '7.3秒間、素早さを高める。発動時に最大HPの6%を回復' });
M({ id: 'wat_42', name: 'クレンジング', type: 'water', cat: 'support', rank: 'C', kind: 'healZone', power: 62, range: 3.5, ct: 5, radius: 3.5, dur: 5, tick: 0.6, animStyle: { m: 'field', v: 'heal', sp: 0.95, n: 3, bp: 'ring' }, desc: '足元に水の癒やしの陣(半径3.5m・5秒)を広げ、中に居る間HPを回復する' });
M({ id: 'wat_43', name: 'レインフィールド', type: 'water', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'field', v: 'vortex', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '水の陣を半径3.8mに5.7秒展開し、中の敵に継続ダメージ。30%で3秒鈍足にする' });
M({ id: 'wat_44', name: 'うずしおトラップ', type: 'water', cat: 'support', rank: 'B', kind: 'zone', power: 61, range: 18, ct: 9, radius: 4.1, dur: 5.7, tick: 0.5, pull: 3.3, fx: [{ k: 'slow', ch: 20, t: 2, v: 0.6 }], animStyle: { m: 'field', v: 'vortex', sp: 1.05, n: 5, tn: 2, bp: 'spiral' }, desc: '水の陣を半径4.1mに5.7秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。20%で2秒鈍足にする' });
M({ id: 'wat_45', name: 'ゲイザー', type: 'water', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, fx: [{ k: 'launch', v: 12 }], animStyle: { m: 'fall', v: 'geyser', sp: 0.9, n: 5, tn: 2, bp: 'column' }, desc: '狙った地点の上空から水流を落とし、半径4.5mを押しつぶす。相手を高く打ち上げる' });
M({ id: 'wat_46', name: 'いやしの泉', type: 'water', cat: 'support', rank: 'A', kind: 'healZone', power: 145, range: 4.1, ct: 14, radius: 4.3, dur: 6.6, tick: 0.6, animStyle: { m: 'field', v: 'heal', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '足元に水の癒やしの陣(半径4.3m・6.6秒)を広げ、中に居る間HPを回復する' });
M({ id: 'wat_47', name: 'ウォーターミラー', type: 'water', cat: 'support', rank: 'A', kind: 'barrier', power: 159, range: 0, ct: 17, dur: 8.4, reflect: 50, animStyle: { m: 'field', v: 'shield', n: 4, tn: 1, bp: 'ring' }, desc: '水の障壁を8.4秒まとい、受けるダメージを吸収する。障壁が吸収したダメージの50%を相手に跳ね返す' });
M({ id: 'wat_48', name: 'アシッドレイン陣', type: 'water', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }, { k: 'poison', ch: 20, t: 4, v: 5 }], animStyle: { m: 'field', v: 'vortex', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '水の陣を半径4.8mに7.1秒展開し、中の敵に継続ダメージ。30%で相手の防御を4秒下げる。20%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'wat_49', name: 'タイダルウェーブ', type: 'water', cat: 'support', rank: 'S', kind: 'skyfall', power: 169, range: 28, ct: 28, radius: 5.1, delay: 0.9, rain: 5, kb: 8, fx: [{ k: 'launch', v: 8 }], animStyle: { m: 'fall', v: 'rain', sp: 0.95, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '狙った一帯に水の波動を5発降り注がせる。相手を高く打ち上げる' });
M({ id: 'wat_50', name: 'バブルプリズン', type: 'water', cat: 'support', rank: 'SS', kind: 'freeze', power: 70, range: 14, ct: 42, dur: 6, maxTargets: 5, cone: 0.6, fx: [{ k: 'slow', t: 5, v: 0.6 }], animStyle: { m: 'bind', v: 'web', sc: 0.95, n: 5, tn: 2, bp: 'shards', u: 1 }, desc: '前方の敵を最大5体、泡に閉じ込めて6秒動けなくする。命中すると5秒鈍足にする' });

// ======================== moves/04_grass.js ========================
/* =====================================================================
 * くさ (grass) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'gra_01', name: 'つるのムチ', type: 'grass', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, fx: [{ k: 'pull', v: 6 }], animStyle: { m: 'slash', v: 'whip', sp: 1.1, sc: 0.95, n: 3, tn: 1, bp: 'x' }, desc: '草のムチで3回しならせて打つ。相手を手元へ引き寄せる' });
M({ id: 'gra_02', name: 'グラススライダー', type: 'grass', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 39, range: 5.5, ct: 4, dash: 13.2, kb: 6, quick: true, animStyle: { m: 'rush', v: 'charge', sp: 1.1, n: 3, bp: 'ring' }, desc: '草の力をまとった体当たりで約7.3m突っ込む。予備動作なしで即座に出る' });
M({ id: 'gra_03', name: 'タネマシンガン', type: 'grass', cat: 'phys', rank: 'C', kind: 'combo', power: 45, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, fin: 0.35, animStyle: { m: 'slash', v: 'crescent', sp: 1.55, sc: 0.95, n: 4, tn: 1, bp: 'x' }, desc: '種で4連撃を浴びせる。最後の一撃に威力の35%を込める' });
M({ id: 'gra_04', name: 'ニードルアーム', type: 'grass', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, fx: [{ k: 'flinch', ch: 25 }], animStyle: { m: 'rush', v: 'charge', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '草の力をまとった体当たりで約8m突っ込む。25%でひるませる' });
M({ id: 'gra_05', name: 'タネばくだん', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'poison', ch: 25, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.05, n: 4, tn: 2, bp: 'dome' }, desc: '草の砲弾で4連撃を浴びせる。25%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gra_06', name: 'トロピカルキック', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'atkDown', ch: 40, t: 4, v: 0.85 }], animStyle: { m: 'impact', v: 'kick', sp: 0.9, sc: 0.95, n: 3, bp: 'star' }, desc: '草の蹴りで3連続で蹴り込む。最後の一撃に威力の40%を込める。40%で相手の攻撃系能力を4秒下げる' });
M({ id: 'gra_07', name: 'ウッドホーン', type: 'grass', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.9, ct: 8, dash: 14.2, kb: 7, fx: [{ k: 'drain', v: 40 }], animStyle: { m: 'rush', v: 'horn', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '草の角を突き出して約7.8m突進する。与えたダメージの40%を吸収して回復' });
M({ id: 'gra_08', name: 'ドラムアタック', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 75, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'impact', v: 'punch', sp: 0.95, n: 3, bp: 'star' }, desc: '草の連打で3連撃を浴びせる。最後の一撃に威力の40%を込める。40%で3秒鈍足にする' });
M({ id: 'gra_09', name: 'ソーンラッシュ', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'bleed', ch: 30, t: 4, v: 5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.1, n: 3, bp: 'star' }, desc: '草の連打で3連撃を浴びせる。最後の一撃に威力の40%を込める。30%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gra_10', name: 'バンブースピア', type: 'grass', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 8.2, ct: 9, dash: 18.3, windup: 0.18, kb: 7, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'slash', v: 'thrust', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'x' }, desc: '草の如き速さで約10.1m先まで一瞬で駆け抜け、すれ違いざまに貫く。相手の防御を35%無視する' });
M({ id: 'gra_11', name: 'はなふぶき', type: 'grass', cat: 'phys', rank: 'B', kind: 'combo', power: 76, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, spin: true, fx: [{ k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'flower' }, desc: '吹雪で自分の周りを4回転し、全方向を攻撃する。20%で急所に当たり1.5倍' });
M({ id: 'gra_12', name: 'トリックフラワー', type: 'grass', cat: 'phys', rank: 'A', kind: 'combo', power: 101, range: 3.5, ct: 12, hits: 3, gap: 0.19, kb: 8, fx: [{ k: 'crit', v: 1.4 }], animStyle: { m: 'slash', v: 'x', sp: 1.05, n: 3, tn: 2, bp: 'flower' }, desc: '花びらで3回切り刻む。必ず急所に当たり1.4倍' });
M({ id: 'gra_13', name: 'リーフブレード', type: 'grass', cat: 'phys', rank: 'A', kind: 'combo', power: 92, range: 3.7, ct: 13, hits: 5, gap: 0.17, kb: 8, fx: [{ k: 'crit', ch: 35, v: 1.5 }], animStyle: { m: 'slash', v: 'arc', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'flower' }, desc: '草の刃で5連続で斬りつける。35%で急所に当たり1.5倍' });
M({ id: 'gra_14', name: 'フォレストスマッシュ', type: 'grass', cat: 'phys', rank: 'A', kind: 'slam', power: 116, range: 5.9, ct: 14, jump: 13.4, kb: 10, fx: [{ k: 'launch', v: 9 }], animStyle: { m: 'impact', v: 'pillar', sp: 0.9, sc: 0.95, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって草の力を叩きつけ、半径5.9mに衝撃波を起こす。相手を高く打ち上げる' });
M({ id: 'gra_15', name: 'ヴァインクラッシュ', type: 'grass', cat: 'phys', rank: 'A', kind: 'slam', power: 124, range: 6, ct: 16, jump: 13.4, kb: 10, fx: [{ k: 'pull', v: 6 }, { k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'impact', v: 'crater', sp: 1.05, sc: 1.05, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '高く跳び上がって草の力を叩きつけ、半径6mに衝撃波を起こす。相手を手元へ引き寄せる。30%で相手の防御を4秒下げる' });
M({ id: 'gra_16', name: 'リーフストーム斬', type: 'grass', cat: 'phys', rank: 'A', kind: 'combo', power: 106, range: 3.7, ct: 17, hits: 5, gap: 0.17, kb: 8, spin: true, fx: [{ k: 'selfBuff', s: 'spd', v: 1.3, t: 5 }], animStyle: { m: 'slash', v: 'x', sp: 0.9, n: 5, tn: 2, bp: 'flower' }, desc: '草の刃で自分の周りを5回転し、全方向を攻撃する。命中すると自分の素早さが5秒上がる' });
M({ id: 'gra_17', name: 'パワーウィップ', type: 'grass', cat: 'phys', rank: 'S', kind: 'combo', power: 130, range: 3.9, ct: 22, hits: 6, gap: 0.16, kb: 9, fx: [{ k: 'pull', v: 7 }, { k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'slash', v: 'whip', sp: 0.95, sc: 1.05, n: 6, tn: 2, bp: 'x' }, desc: '草のムチで6回しならせて打つ。相手を手元へ引き寄せる。20%で急所に当たり1.5倍' });
M({ id: 'gra_18', name: 'ウッドハンマー', type: 'grass', cat: 'phys', rank: 'S', kind: 'slam', power: 202, range: 6.4, ct: 25, jump: 14.1, kb: 11, fx: [{ k: 'recoil', v: 33 }], animStyle: { m: 'impact', v: 'hammer', sp: 0.7, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '高く跳び上がって草の大槌を叩きつけ、半径6.4mに衝撃波を起こす。威力が高い代わりに与ダメージの33%を反動で受ける' });
M({ id: 'gra_19', name: 'ソーラーブレード', type: 'grass', cat: 'phys', rank: 'S', kind: 'combo', power: 180, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'slash', v: 'cross', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'cross' }, desc: '草の刃で5連続で斬りつける。相手の防御を40%無視する' });
M({ id: 'gra_20', name: 'ワールドツリーストライク', type: 'grass', cat: 'phys', rank: 'SS', kind: 'slam', power: 370, range: 9, ct: 42, jump: 16, kb: 12, fx: [{ k: 'drain', v: 40 }, { k: 'launch', v: 12 }], animStyle: { m: 'impact', v: 'quake', sp: 1.05, sc: 1.3, n: 5, tn: 2, sh: 1, bp: 'star', u: 1 }, desc: '高く跳び上がって草の力を叩きつけ、半径9mに衝撃波を起こす。与えたダメージの40%を吸収して回復。相手を高く打ち上げる' });
M({ id: 'gra_21', name: 'はっぱカッター', type: 'grass', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'orb', v: 'spinner', sp: 0.95, n: 3, bp: 'flower' }, desc: '草の刃を撃ち込み、着弾点で半径2.1mの爆発を起こす。30%で急所に当たり1.5倍' });
M({ id: 'gra_22', name: 'マジカルリーフ', type: 'grass', cat: 'spec', rank: 'C', kind: 'bolt', power: 40, range: 20, ct: 4, speed: 20, kb: 5, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'orb', v: 'ball', sp: 0.9, sc: 0.95, n: 3, bp: 'flower' }, desc: '葉を高速で撃ち出す。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'gra_23', name: 'メガドレイン', type: 'grass', cat: 'spec', rank: 'C', kind: 'beam', power: 47, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, fx: [{ k: 'drain', v: 50 }], animStyle: { m: 'beam', v: 'wide', sp: 0.7, sc: 1.25, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '草の光線を一直線に撃ち抜く(幅1.4m)。与えたダメージの50%を吸収して回復' });
M({ id: 'gra_24', name: 'ポレンシャワー', type: 'grass', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 5, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'poison', ch: 20, t: 3, v: 5 }], animStyle: { m: 'multi', v: 'seed', sp: 0.95, sc: 0.95, n: 5, tn: 1, bp: 'shards' }, desc: '花びらを5発、扇状に一斉発射する。20%でどく状態に(3秒・毎秒5ダメージ)' });
M({ id: 'gra_25', name: 'りんごさん', type: 'grass', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'defDown', ch: 50, t: 4, v: 0.8 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.1, sc: 0.95, n: 5, tn: 1, bp: 'shards' }, desc: '草木の力を5連射する。50%で相手の防御を4秒下げる' });
M({ id: 'gra_26', name: 'ギガドレイン', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 64, range: 24, ct: 7, width: 1.4, windup: 0.3, kb: 5, fx: [{ k: 'drain', v: 60 }], animStyle: { m: 'beam', v: 'wide', sp: 0.65, sc: 1.35, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '草の光線を一直線に撃ち抜く(幅1.4m)。与えたダメージの60%を吸収して回復' });
M({ id: 'gra_27', name: 'ヴァインパルス', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 64, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'beam', v: 'wave', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.3mの草の波動を放ち、一直線上の敵をまとめて貫く。30%で3秒鈍足にする' });
M({ id: 'gra_28', name: 'フラワービーム', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, n: 5, tn: 2, bp: 'flower' }, desc: '草の光線を一直線に撃ち抜く(幅1.5m)。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'gra_29', name: 'エナジーボール', type: 'grass', cat: 'spec', rank: 'B', kind: 'homing', power: 65, range: 23, ct: 8, n: 3, speed: 14, turn: 3.5, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.05, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける草の球を3発放つ。30%で相手の防御を4秒下げる' });
M({ id: 'gra_30', name: 'グリーンレーザー', type: 'grass', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'beam', v: 'laser', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '草の光線を一直線に撃ち抜く(幅1.5m)。相手の防御を35%無視する' });
M({ id: 'gra_31', name: 'スポアバースト', type: 'grass', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, fx: [{ k: 'poison', ch: 35, t: 4, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, n: 3, bp: 'dome' }, desc: '胞子を撃ち込み、着弾点で半径2.7mの爆発を起こす。35%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gra_32', name: 'スイカばくだん', type: 'grass', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '草の砲弾を撃ち込み、着弾点で半径2.8mの爆発を起こす。30%でひるませる' });
M({ id: 'gra_33', name: 'いにしえのもり', type: 'grass', cat: 'spec', rank: 'A', kind: 'barrage', power: 90, range: 21, ct: 13, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'poison', ch: 25, t: 4, v: 5 }, { k: 'slow', ch: 25, t: 3, v: 0.6 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.95, sc: 0.95, n: 5, tn: 1, bp: 'shards' }, desc: '草木の力を5連射する。25%でどく状態に(4秒・毎秒5ダメージ)。25%で3秒鈍足にする' });
M({ id: 'gra_34', name: 'ナチュラルウェイブ', type: 'grass', cat: 'spec', rank: 'A', kind: 'beam', power: 104, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'hex', v: 1.7 }], animStyle: { m: 'beam', v: 'laser', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '草の波動を一直線に撃ち抜く(幅1.6m)。状態異常の相手には威力1.7倍' });
M({ id: 'gra_35', name: 'ブロッサムストーム', type: 'grass', cat: 'spec', rank: 'A', kind: 'barrage', power: 94, range: 21, ct: 16, shots: 6, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'drain', v: 30 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.1, sc: 1.05, n: 6, tn: 2, bp: 'shards' }, desc: '草の嵐を6連射する。与えたダメージの30%を吸収して回復' });
M({ id: 'gra_36', name: 'リーフストーム', type: 'grass', cat: 'spec', rank: 'A', kind: 'barrage', power: 118, range: 21, ct: 17, shots: 6, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'recoil', v: 15 }, { k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'multi', v: 'leaf', sp: 0.95, sc: 1.05, n: 6, tn: 2, bp: 'flower' }, desc: '草の嵐を6連射する。威力が高い代わりに与ダメージの15%を反動で受ける。20%で急所に当たり1.5倍' });
M({ id: 'gra_37', name: 'ソーラービーム', type: 'grass', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'beam', v: 'wide', sp: 1.1, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'dome' }, desc: '草の光線を一直線に撃ち抜く(幅1.6m)。相手の防御を40%無視する' });
M({ id: 'gra_38', name: 'ハードプラント', type: 'grass', cat: 'spec', rank: 'S', kind: 'beam', power: 180, range: 28, ct: 25, width: 1.7, windup: 0.4, kb: 5, fx: [{ k: 'slow', ch: 50, t: 4, v: 0.6 }], animStyle: { m: 'beam', v: 'laser', sp: 0.95, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '草木の力を一直線に撃ち抜く(幅1.7m)。50%で4秒鈍足にする' });
M({ id: 'gra_39', name: 'エメラルドノヴァ', type: 'grass', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, fx: [{ k: 'poison', ch: 40, t: 5, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sc: 1.05, n: 3, bp: 'dome' }, desc: '結晶を撃ち込み、着弾点で半径3.4mの爆発を起こす。40%でどく状態に(5秒・毎秒5ダメージ)' });
M({ id: 'gra_40', name: 'ユグドラシルレイ', type: 'grass', cat: 'spec', rank: 'SS', kind: 'beam', power: 370, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, fx: [{ k: 'drain', v: 50 }], animStyle: { m: 'beam', v: 'wide', sp: 1.1, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome', u: 1 }, desc: '幅2.6mの草の光線を放ち、一直線上の敵をまとめて貫く。与えたダメージの50%を吸収して回復' });
M({ id: 'gra_41', name: 'カモフラージュ', type: 'grass', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { def: 1.2 }, heal: 8, animStyle: { m: 'field', v: 'aura', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '7.3秒間、防御を高める。発動時に最大HPの8%を回復' });
M({ id: 'gra_42', name: 'パラサイトシード', type: 'grass', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, fx: [{ k: 'poison', ch: 30, t: 4, v: 5 }], animStyle: { m: 'field', v: 'thorn', sc: 1.05, n: 3, bp: 'ring' }, desc: '草の陣を半径3.6mに5秒展開し、中の敵に継続ダメージ。30%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gra_43', name: 'スリープミスト', type: 'grass', cat: 'support', rank: 'B', kind: 'freeze', power: 40, range: 14, ct: 7, dur: 3.8, maxTargets: 2, cone: 0.6, fx: [{ k: 'atkDown', t: 4, v: 0.85 }], animStyle: { m: 'bind', v: 'vine', sp: 1.05, n: 5, tn: 2, bp: 'shards' }, desc: '前方の敵を最大2体、ツタで縛って3.8秒動けなくする。命中すると相手の攻撃系能力を4秒下げる' });
M({ id: 'gra_44', name: 'ルートスラスト', type: 'grass', cat: 'atkMagic', rank: 'B', kind: 'skyfall', power: 87, range: 25, ct: 9, radius: 4.4, delay: 0.9, kb: 8, fx: [{ k: 'launch', v: 10 }], animStyle: { m: 'fall', v: 'spear', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '狙った地点の上空から草のエネルギー弾を落とし、半径4.4mを押しつぶす。相手を高く打ち上げる' });
M({ id: 'gra_45', name: 'ソーンエリア', type: 'grass', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, fx: [{ k: 'bleed', ch: 25, t: 3, v: 5 }], animStyle: { m: 'field', v: 'thorn', sp: 1.1, n: 3, bp: 'ring' }, desc: '草の陣を半径4.3mに6.4秒展開し、中の敵に継続ダメージ。25%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'gra_46', name: 'スポアボム', type: 'grass', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 116, range: 27, ct: 14, radius: 4.6, delay: 0.9, kb: 8, fx: [{ k: 'poison', ch: 60, t: 5, v: 5 }], animStyle: { m: 'fall', v: 'spear', sp: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '狙った地点の上空から草の砲弾を落とし、半径4.6mを押しつぶす。60%でどく状態に(5秒・毎秒5ダメージ)' });
M({ id: 'gra_47', name: 'フォトシンセシス', type: 'grass', cat: 'support', rank: 'A', kind: 'healZone', power: 159, range: 4.1, ct: 17, radius: 4.3, dur: 6.6, tick: 0.6, animStyle: { m: 'field', v: 'heal', sp: 1.1, n: 3, bp: 'ring' }, desc: '足元に草の癒やしの陣(半径4.3m・6.6秒)を広げ、中に居る間HPを回復する' });
M({ id: 'gra_48', name: 'ドレインフィールド', type: 'grass', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, fx: [{ k: 'drain', v: 60 }], animStyle: { m: 'field', v: 'thorn', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '草の陣を半径4.8mに7.1秒展開し、中の敵に継続ダメージ。与えたダメージの60%を吸収して回復' });
M({ id: 'gra_49', name: 'つるの檻', type: 'grass', cat: 'support', rank: 'S', kind: 'freeze', power: 60, range: 14, ct: 28, dur: 5.2, maxTargets: 3, cone: 0.6, fx: [{ k: 'pull', v: 6 }], animStyle: { m: 'bind', v: 'vine', sp: 1.05, n: 5, bp: 'shards' }, desc: '前方の敵を最大3体、ツタで縛って5.2秒動けなくする。相手を手元へ引き寄せる' });
M({ id: 'gra_50', name: 'トレントサモン', type: 'grass', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'summon', v: 'gate', n: 5, tn: 1, bp: 'flower', u: 1 }, desc: '使い魔を5体呼び出し、20秒間敵を追わせる。30%で3秒鈍足にする' });

// ======================== moves/05_electric.js ========================
/* =====================================================================
 * でんき (electric) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'ele_01', name: 'スパーク', type: 'electric', cat: 'phys', rank: 'C', kind: 'combo', power: 35, range: 3.4, ct: 3, hits: 4, gap: 0.18, kb: 6, fx: [{ k: 'para', ch: 30, t: 2 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.7, sc: 0.95, n: 4, tn: 1, bp: 'x' }, desc: '電撃で4連撃を浴びせる。30%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_02', name: 'かみなりのキバ', type: 'electric', cat: 'phys', rank: 'C', kind: 'combo', power: 43, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, fx: [{ k: 'para', ch: 20, t: 2 }, { k: 'flinch', ch: 20 }], animStyle: { m: 'slash', v: 'fang', n: 3, tn: 1, bp: 'column' }, desc: '雷の牙で3回噛みつく。20%でまひさせ、2秒動きを鈍らせる。20%でひるませる' });
M({ id: 'ele_03', name: 'かみなりパンチ', type: 'electric', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, fx: [{ k: 'para', ch: 30, t: 3 }], animStyle: { m: 'impact', v: 'punch', n: 3, tn: 1, bp: 'column' }, desc: '雷の拳で3連打を叩き込む。30%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_04', name: 'びりびりちくちく', type: 'electric', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 49, range: 6.1, ct: 5, dash: 14.6, kb: 6, quick: true, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, sc: 0.75, n: 3, bp: 'ring' }, desc: '雷の力をまとった体当たりで約8m突っ込む。予備動作なしで即座に出る。30%でひるませる' });
M({ id: 'ele_05', name: 'エレキスラッシュ', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 59, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'chain', n: 1, v: 50 }], animStyle: { m: 'impact', v: 'punch', sp: 0.9, sc: 0.95, n: 3, bp: 'star' }, desc: '雷の刃で3連続で斬りつける。最後の一撃に威力の40%を込める。近くの別の敵1体にも威力50%で連鎖する' });
M({ id: 'ele_06', name: 'ショックナックル', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'para', ch: 35, t: 2 }], animStyle: { m: 'impact', v: 'punch', sp: 1.05, sc: 0.95, n: 3, bp: 'star' }, desc: '雷の拳で3連打を叩き込む。最後の一撃に威力の40%を込める。35%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_07', name: 'チャージキック', type: 'electric', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, fx: [{ k: 'selfBuff', s: 'spa', v: 1.25, t: 6 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '雷の力をまとった蹴りで約7.8m突っ込む。命中すると自分の特攻が6秒上がる' });
M({ id: 'ele_08', name: 'ジグザグストライク', type: 'electric', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 8, ct: 8, dash: 17.8, windup: 0.18, kb: 7, back: true, animStyle: { m: 'rush', v: 'zigzag', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '雷の如き速さで約9.8m先まで一瞬で駆け抜け、すれ違いざまに弾き飛ばす。攻撃後すぐ後ろへ跳び退く' });
M({ id: 'ele_09', name: 'サンダークロー', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'crit', ch: 30, v: 1.5 }, { k: 'para', ch: 15, t: 2 }], animStyle: { m: 'slash', v: 'claw', sp: 0.95, n: 3, bp: 'column' }, desc: '雷の爪で3回引き裂く。最後の一撃に威力の40%を込める。30%で急所に当たり1.5倍。15%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_10', name: 'ボルトラッシュ', type: 'electric', cat: 'phys', rank: 'B', kind: 'combo', power: 76, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'speedy', v: 1.5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.6, sc: 1.05, n: 3, bp: 'star' }, desc: '雷の連打で3連撃を浴びせる。最後の一撃に威力の40%を込める。相手より素早いほど威力が上がる(最大1.5倍)' });
M({ id: 'ele_11', name: 'アークブレイド', type: 'electric', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 81, range: 6.5, ct: 9, dash: 15.6, kb: 7, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'rush', v: 'charge', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '雷の刃を構えて約8.6m踏み込み、鋭く斬り払う。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'ele_12', name: 'ワイルドボルト', type: 'electric', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 113, range: 6.1, ct: 12, dash: 14.4, kb: 8, fx: [{ k: 'recoil', v: 25 }, { k: 'para', ch: 20, t: 2 }], animStyle: { m: 'rush', v: 'zigzag', sp: 1.5, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '雷の力をまとった体当たりで約7.9m突っ込む。威力が高い代わりに与ダメージの25%を反動で受ける。20%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_13', name: 'プラズマフィスト', type: 'electric', cat: 'phys', rank: 'A', kind: 'combo', power: 108, range: 3.5, ct: 13, hits: 3, gap: 0.19, kb: 8, fin: 0.4, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'impact', v: 'punch', sp: 1.05, sc: 0.95, n: 3, tn: 1, bp: 'star' }, desc: '雷の拳で3連打を叩き込む。最後の一撃に威力の40%を込める。相手の防御を35%無視する' });
M({ id: 'ele_14', name: 'ライトニングスピア', type: 'electric', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 107, range: 8.4, ct: 14, dash: 18.6, windup: 0.18, kb: 8, fx: [{ k: 'speedy', v: 1.7 }], animStyle: { m: 'slash', v: 'thrust', sp: 1.65, n: 5, tn: 2, bp: 'x' }, desc: '雷の如き速さで約10.2m先まで一瞬で駆け抜け、すれ違いざまに貫く。相手より素早いほど威力が上がる(最大1.7倍)' });
M({ id: 'ele_15', name: 'サンダーダイブ', type: 'electric', cat: 'phys', rank: 'A', kind: 'slam', power: 124, range: 6, ct: 16, jump: 13.4, kb: 10, fx: [{ k: 'para', ch: 40, t: 3 }], animStyle: { m: 'impact', v: 'crater', sc: 0.95, n: 5, tn: 2, sh: 1, bp: 'column' }, desc: '高く跳び上がって雷の力を叩きつけ、半径6mに衝撃波を起こす。40%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_16', name: 'オーバーロード突進', type: 'electric', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 140, range: 7, ct: 17, dash: 16.6, kb: 8, fx: [{ k: 'recoil', v: 20 }, { k: 'selfBuff', s: 'spd', v: 1.3, t: 5 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '雷の力をまとった体当たりで約9.1m突っ込む。威力が高い代わりに与ダメージの20%を反動で受ける。命中すると自分の素早さが5秒上がる' });
M({ id: 'ele_17', name: 'らいげき', type: 'electric', cat: 'phys', rank: 'S', kind: 'combo', power: 130, range: 3.7, ct: 22, hits: 4, gap: 0.18, kb: 9, fx: [{ k: 'para', ch: 40, t: 3 }, { k: 'chain', n: 2, v: 40 }], animStyle: { m: 'slash', v: 'crescent', sc: 0.95, n: 4, tn: 2, bp: 'x' }, desc: '電撃で4連撃を浴びせる。40%でまひさせ、3秒動きを鈍らせる。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'ele_18', name: 'ボルテッカー', type: 'electric', cat: 'phys', rank: 'S', kind: 'combo', power: 186, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, fin: 0.4, fx: [{ k: 'recoil', v: 33 }, { k: 'para', ch: 30, t: 3 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, n: 4, bp: 'x' }, desc: '電撃で4連撃を浴びせる。最後の一撃に威力の40%を込める。威力が高い代わりに与ダメージの33%を反動で受ける。30%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_19', name: 'レールガンタックル', type: 'electric', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 191, range: 7.4, ct: 28, dash: 17.6, kb: 9, quick: true, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'rush', v: 'charge', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '雷の力をまとった体当たりで約9.7m突っ込む。予備動作なしで即座に出る。相手の防御を40%無視する' });
M({ id: 'ele_20', name: 'ライジン斬り', type: 'electric', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 370, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, spin: true, fx: [{ k: 'para', ch: 50, t: 3 }], animStyle: { m: 'slash', v: 'arc', sp: 0.95, n: 3, bp: 'x', u: 1 }, desc: '雷の力をまといながら約11.1m突進し、回転して周囲をまとめて薙ぎ払う。50%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_21', name: 'でんきショック', type: 'electric', cat: 'spec', rank: 'C', kind: 'homing', power: 31, range: 22, ct: 3, n: 3, speed: 13, turn: 3.5, fx: [{ k: 'para', ch: 15, t: 2 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.1, sc: 0.8, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける電撃を3発放つ。15%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_22', name: 'エレキネット', type: 'electric', cat: 'spec', rank: 'C', kind: 'homing', power: 35, range: 22, ct: 4, n: 3, speed: 13, turn: 3.5, fx: [{ k: 'slow', ch: 60, t: 3, v: 0.6 }], animStyle: { m: 'multi', v: 'spark', sc: 0.95, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける雷の網を3発放つ。60%で3秒鈍足にする' });
M({ id: 'ele_23', name: 'パラボラチャージ', type: 'electric', cat: 'spec', rank: 'C', kind: 'barrage', power: 42, range: 18, ct: 4, shots: 4, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'drain', v: 50 }], animStyle: { m: 'multi', v: 'spark', sp: 1.05, sc: 0.95, n: 4, bp: 'shards' }, desc: '雷のエネルギー弾を4連射する。与えたダメージの50%を吸収して回復' });
M({ id: 'ele_24', name: 'エレキボール', type: 'electric', cat: 'spec', rank: 'C', kind: 'homing', power: 41, range: 22, ct: 5, n: 3, speed: 13, turn: 3.5, fx: [{ k: 'speedy', v: 1.8 }], animStyle: { m: 'multi', v: 'spark', sc: 0.95, n: 3, bp: 'shards' }, desc: '敵を追いかける雷の球を3発放つ。相手より素早いほど威力が上がる(最大1.8倍)' });
M({ id: 'ele_25', name: 'ボルトチェンジ', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 60, range: 24, ct: 7, width: 1.4, windup: 0.3, kb: 5, back: true, animStyle: { m: 'beam', v: 'laser', sp: 1.6, sc: 1.05, n: 3, bp: 'dome' }, desc: '電撃を一直線に撃ち抜く(幅1.4m)。攻撃後すぐ後ろへ跳び退く' });
M({ id: 'ele_26', name: 'テスラコイル弾', type: 'electric', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'chain', n: 3, v: 35 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.9, n: 5, tn: 2, bp: 'shards' }, desc: '雷の弾を5連射する。近くの別の敵3体にも威力35%で連鎖する' });
M({ id: 'ele_27', name: 'ほうでん', type: 'electric', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, fx: [{ k: 'para', ch: 30, t: 3 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '電撃を撃ち込み、着弾点で半径2.5mの爆発を起こす。30%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_28', name: 'インパルスウェーブ', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 68, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'flinch', ch: 25 }], animStyle: { m: 'beam', v: 'wave', sp: 1.1, n: 3, bp: 'dome' }, desc: '幅2.3mの雷の波動を放ち、一直線上の敵をまとめて貫く。25%でひるませる' });
M({ id: 'ele_29', name: '10まんボルト', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 79, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'para', ch: 20, t: 3 }], animStyle: { m: 'beam', v: 'laser', sp: 1.55, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '電撃を一直線に撃ち抜く(幅1.5m)。20%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_30', name: 'ライトニングボルト', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'beam', v: 'laser', sp: 1.7, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '電撃を一直線に撃ち抜く(幅1.5m)。25%で急所に当たり1.5倍' });
M({ id: 'ele_31', name: 'アークレーザー', type: 'electric', cat: 'spec', rank: 'B', kind: 'beam', power: 81, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'chain', n: 2, v: 45 }], animStyle: { m: 'beam', v: 'laser', sp: 0.9, n: 5, tn: 2, bp: 'dome' }, desc: '雷の光線を一直線に撃ち抜く(幅1.6m)。近くの別の敵2体にも威力45%で連鎖する' });
M({ id: 'ele_32', name: 'プラズマビーム', type: 'electric', cat: 'spec', rank: 'A', kind: 'beam', power: 101, range: 26, ct: 12, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'beam', v: 'laser', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '雷の光線を一直線に撃ち抜く(幅1.5m)。30%で相手の防御を4秒下げる' });
M({ id: 'ele_33', name: 'ボルトノヴァ', type: 'electric', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'para', ch: 35, t: 3 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.65, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '雷のエネルギー弾を撃ち込み、着弾点で半径2.8mの爆発を起こす。35%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_34', name: 'サンダーストーム', type: 'electric', cat: 'spec', rank: 'A', kind: 'barrage', power: 93, range: 21, ct: 14, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'para', ch: 25, t: 2 }], animStyle: { m: 'multi', v: 'pellet', sp: 0.9, sc: 0.95, n: 5, bp: 'column' }, desc: '雷の嵐を5連射する。25%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_35', name: 'かみなり', type: 'electric', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'para', ch: 40, t: 3 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'column' }, desc: '電撃を一直線に撃ち抜く(幅1.6m)。40%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_36', name: 'らいめい', type: 'electric', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 23, kb: 5, fx: [{ k: 'flinch', ch: 30 }, { k: 'atkDown', ch: 20, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'ball', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '電撃を高速で撃ち出す。30%でひるませる。20%で相手の攻撃系能力を4秒下げる' });
M({ id: 'ele_37', name: 'でんじほう', type: 'electric', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, fx: [{ k: 'para', t: 3 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '雷の砲弾を撃ち込み、着弾点で半径3.1mの爆発を起こす。命中するとまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_38', name: 'レールガン', type: 'electric', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 24.5, kb: 5, fx: [{ k: 'pierceDef', v: 50 }], animStyle: { m: 'orb', v: 'ball', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '電撃を高速で撃ち出す。相手の防御を50%無視する' });
M({ id: 'ele_39', name: 'ゼウスキャノン', type: 'electric', cat: 'spec', rank: 'S', kind: 'bolt', power: 197, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, fx: [{ k: 'chain', n: 3, v: 50 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '雷の砲弾を撃ち込み、着弾点で半径3.4mの爆発を起こす。近くの別の敵3体にも威力50%で連鎖する' });
M({ id: 'ele_40', name: 'ギガボルトレイ', type: 'electric', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, fx: [{ k: 'para', ch: 60, t: 4 }], animStyle: { m: 'beam', v: 'wide', sp: 0.65, sc: 1.3, n: 3, sh: 1, bp: 'dome', u: 1 }, desc: '幅2.6mの雷の光線を放ち、一直線上の敵をまとめて貫く。60%でまひさせ、4秒動きを鈍らせる' });
M({ id: 'ele_41', name: 'ボルトチャージ', type: 'electric', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { atk: 1.2, spa: 1.2 }, heal: 5, animStyle: { m: 'field', v: 'aura', sp: 1.55, n: 3, bp: 'ring' }, desc: '7.3秒間、攻撃・特攻を高める。発動時に最大HPの5%を回復' });
M({ id: 'ele_42', name: 'マグネットジャマー', type: 'electric', cat: 'support', rank: 'C', kind: 'freeze', power: 30, range: 14, ct: 5, dur: 3, maxTargets: 2, cone: 0.6, fx: [{ k: 'slow', t: 4, v: 0.6 }], animStyle: { m: 'bind', v: 'web', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'shards' }, desc: '前方の敵を最大2体、磁力で縛って3秒動けなくする。命中すると4秒鈍足にする' });
M({ id: 'ele_43', name: 'エレキフィールド', type: 'electric', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, fx: [{ k: 'para', ch: 20, t: 2 }], animStyle: { m: 'field', v: 'static', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '雷の陣を半径3.8mに5.7秒展開し、中の敵に継続ダメージ。20%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_44', name: 'スパークトラップ', type: 'electric', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 61, range: 18, ct: 9, radius: 4.1, dur: 5.7, tick: 0.5, fx: [{ k: 'para', ch: 40, t: 2 }], animStyle: { m: 'field', v: 'static', sp: 1.5, sc: 0.95, n: 3, bp: 'ring' }, desc: '雷の陣を半径4.1mに5.7秒展開し、中の敵に継続ダメージ。40%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_45', name: 'サンダーステップ', type: 'electric', cat: 'support', rank: 'A', kind: 'warp', power: 60, range: 18, ct: 12, strike: 60, strikeRange: 3.5, fx: [{ k: 'para', ch: 50, t: 2 }], animStyle: { m: 'rush', v: 'blink', sc: 1.05, n: 3, bp: 'column' }, desc: '最大18m先へ瞬間移動し、到着と同時に雷の斬撃を放つ。50%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'ele_46', name: 'サンダーチェイン', type: 'electric', cat: 'atkMagic', rank: 'A', kind: 'homing', power: 90, range: 25, ct: 14, n: 4, speed: 15, turn: 3.5, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'multi', v: 'spark', sp: 1.05, n: 4, tn: 2, bp: 'column' }, desc: '敵を追いかける電撃を4発放つ。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'ele_47', name: 'レールパルス', type: 'electric', cat: 'atkMagic', rank: 'A', kind: 'beam', power: 131, range: 26, ct: 17, width: 1.7, windup: 0.3, kb: 5, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'beam', v: 'wave', sp: 1.1, n: 3, tn: 1, bp: 'dome' }, desc: '雷の波動を一直線に撃ち抜く(幅1.7m)。相手の防御を35%無視する' });
M({ id: 'ele_48', name: 'スタティックバースト', type: 'electric', cat: 'atkMagic', rank: 'S', kind: 'skyfall', power: 148, range: 28, ct: 22, radius: 4.9, delay: 0.9, kb: 8, fx: [{ k: 'para', ch: 60, t: 3 }], animStyle: { m: 'fall', v: 'thunder', sp: 0.9, sc: 1.05, n: 4, tn: 1, sh: 1, bp: 'dome' }, desc: '狙った地点の上空から雷のエネルギー弾を落とし、半径4.9mを押しつぶす。60%でまひさせ、3秒動きを鈍らせる' });
M({ id: 'ele_49', name: 'テスラタワー', type: 'electric', cat: 'support', rank: 'S', kind: 'summon', power: 261, range: 20, ct: 28, n: 4, dur: 18, fx: [{ k: 'chain', n: 1, v: 50 }], animStyle: { m: 'summon', v: 'gate', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'column' }, desc: '使い魔を4体呼び出し、18秒間敵を追わせる。近くの別の敵1体にも威力50%で連鎖する' });
M({ id: 'ele_50', name: 'オーバークロック', type: 'electric', cat: 'support', rank: 'SS', kind: 'buff', power: 216, range: 0, ct: 42, dur: 14, buffs: { all: 1.7 }, heal: 15, animStyle: { m: 'field', v: 'aura', sp: 0.65, n: 3, bp: 'shards', u: 1 }, desc: '14秒間、全能力を高める。発動時に最大HPの15%を回復' });

// ======================== moves/06_ice.js ========================
/* =====================================================================
 * こおり (ice) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'ice_01', name: 'こおりのつぶて', type: 'ice', cat: 'phys', rank: 'C', kind: 'combo', power: 32, range: 3.4, ct: 3, hits: 4, gap: 0.18, kb: 6, quick: true, animStyle: { m: 'slash', v: 'claw', sp: 0.95, sc: 0.7, n: 4, tn: 1, bp: 'x' }, desc: '冷気で4連撃を浴びせる。予備動作なしで即座に出る' });
M({ id: 'ice_02', name: 'こおりのキバ', type: 'ice', cat: 'phys', rank: 'C', kind: 'combo', power: 43, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, fin: 0.4, fx: [{ k: 'frost', ch: 15, t: 1 }, { k: 'flinch', ch: 20 }], animStyle: { m: 'slash', v: 'fang', sp: 0.95, n: 2, bp: 'x' }, desc: '氷の牙で2回噛みつく。最後の一撃に威力の40%を込める。15%で1秒凍りつかせる。20%でひるませる' });
M({ id: 'ice_03', name: 'つららばり', type: 'ice', cat: 'phys', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 4, shots: 4, gap: 0.12, speed: 22, spread: 0.06, animStyle: { m: 'multi', v: 'needle', sp: 1.05, sc: 0.95, n: 4, bp: 'shards' }, desc: 'つららを4連射する' });
M({ id: 'ice_04', name: 'フロストアロー', type: 'ice', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'rush', v: 'charge', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '氷の力をまとった体当たりで約8m突っ込む。30%で3秒鈍足にする' });
M({ id: 'ice_05', name: 'しもやけのて', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'slash', v: 'claw', sc: 1.05, n: 3, bp: 'x' }, desc: '冷気で3連撃を浴びせる。最後の一撃に威力の40%を込める。40%で3秒鈍足にする' });
M({ id: 'ice_06', name: 'れいとうパンチ', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'frost', ch: 20, t: 1.2 }], animStyle: { m: 'impact', v: 'punch', sp: 0.95, n: 3, bp: 'star' }, desc: '氷の拳で3連打を叩き込む。最後の一撃に威力の40%を込める。20%で1.2秒凍りつかせる' });
M({ id: 'ice_07', name: 'ゆきなだれ', type: 'ice', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 64, range: 5.9, ct: 8, dash: 14.2, kb: 7, fx: [{ k: 'revenge', v: 1.7 }], animStyle: { m: 'rush', v: 'charge', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '氷の力をまとった体当たりで約7.8m突っ込む。直前3秒以内に攻撃を受けていると威力1.7倍' });
M({ id: 'ice_08', name: 'アイススピナー', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, spin: true, fx: [{ k: 'strip' }], animStyle: { m: 'slash', v: 'spin', sp: 1.9, sc: 1.05, n: 3, tn: 1, bp: 'x' }, desc: '冷気で自分の周りを3回転し、全方向を攻撃する。相手のバフとバリアを剥がす' });
M({ id: 'ice_09', name: 'しもばしら', type: 'ice', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.2, ct: 8, dash: 14.8, kb: 7, fx: [{ k: 'launch', v: 9 }, { k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, n: 3, bp: 'ring' }, desc: '氷の力をまとった体当たりで約8.1m突っ込む。相手を高く打ち上げる。30%で3秒鈍足にする' });
M({ id: 'ice_10', name: 'ひょうがのツメ', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'slash', v: 'claw', sp: 1.05, n: 5, tn: 2, bp: 'x' }, desc: '氷の爪で5回引き裂く。30%で急所に当たり1.5倍' });
M({ id: 'ice_11', name: '氷剣スラッシュ', type: 'ice', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'frost', ch: 15, t: 1.2 }], animStyle: { m: 'impact', v: 'punch', sp: 1.05, sc: 0.95, n: 3, bp: 'star' }, desc: '氷の刃で3連続で斬りつける。最後の一撃に威力の40%を込める。15%で1.2秒凍りつかせる' });
M({ id: 'ice_12', name: 'つららおとし', type: 'ice', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'impact', v: 'pillar', sp: 0.95, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'shards' }, desc: '高く跳び上がってつららを叩きつけ、半径5.6mに衝撃波を起こす。30%でひるませる' });
M({ id: 'ice_13', name: 'トリプルアクセル', type: 'ice', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 103, range: 6.3, ct: 13, dash: 15, kb: 8, spin: true, animStyle: { m: 'rush', v: 'comet', sp: 1.5, sc: 0.95, n: 3, bp: 'ring' }, desc: '氷の力をまといながら約8.2m突進し、回転して周囲をまとめて薙ぎ払う' });
M({ id: 'ice_14', name: 'アイスランス', type: 'ice', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 8.4, ct: 14, dash: 18.6, windup: 0.18, kb: 8, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'slash', v: 'thrust', sp: 0.9, sc: 0.95, n: 3, bp: 'x' }, desc: '氷の如き速さで約10.2m先まで一瞬で駆け抜け、すれ違いざまに貫く。相手の防御を40%無視する' });
M({ id: 'ice_15', name: 'クリスタルブレイド', type: 'ice', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, fx: [{ k: 'crit', ch: 35, v: 1.5 }], animStyle: { m: 'rush', v: 'charge', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'shards' }, desc: '氷の刃を構えて約8.8m踏み込み、鋭く斬り払う。35%で急所に当たり1.5倍' });
M({ id: 'ice_16', name: 'アイスハンマー', type: 'ice', cat: 'phys', rank: 'A', kind: 'slam', power: 131, range: 6.2, ct: 17, jump: 13.4, kb: 10, fx: [{ k: 'slow', ch: 50, t: 3, v: 0.6 }], animStyle: { m: 'impact', v: 'hammer', sp: 0.75, sc: 1.05, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '高く跳び上がって氷の大槌を叩きつけ、半径6.2mに衝撃波を起こす。50%で3秒鈍足にする' });
M({ id: 'ice_17', name: 'ひょうざんおとし', type: 'ice', cat: 'phys', rank: 'S', kind: 'slam', power: 148, range: 6.1, ct: 22, jump: 14.1, kb: 11, fx: [{ k: 'flinch', ch: 40 }], animStyle: { m: 'impact', v: 'hammer', sp: 1.1, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'star' }, desc: '高く跳び上がって冷気を叩きつけ、半径6.1mに衝撃波を起こす。40%でひるませる' });
M({ id: 'ice_18', name: 'グレイシャースマッシュ', type: 'ice', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, fx: [{ k: 'frost', ch: 30, t: 1.5 }], animStyle: { m: 'impact', v: 'hammer', sc: 0.95, n: 5, tn: 2, sh: 1, bp: 'star' }, desc: '高く跳び上がって氷の力を叩きつけ、半径6.4mに衝撃波を起こす。30%で1.5秒凍りつかせる' });
M({ id: 'ice_19', name: 'こおりのとっしん', type: 'ice', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 230, range: 7.4, ct: 28, dash: 17.6, kb: 9, fx: [{ k: 'recoil', v: 20 }, { k: 'frost', ch: 20, t: 1.2 }], animStyle: { m: 'rush', v: 'charge', sc: 1.05, n: 3, bp: 'ring' }, desc: '氷の力をまとった体当たりで約9.7m突っ込む。威力が高い代わりに与ダメージの20%を反動で受ける。20%で1.2秒凍りつかせる' });
M({ id: 'ice_20', name: 'ゼロスラスト', type: 'ice', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 390, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, fx: [{ k: 'frost', ch: 50, t: 2 }, { k: 'pierceDef', v: 40 }], animStyle: { m: 'slash', v: 'thrust', sc: 0.95, n: 5, tn: 2, bp: 'x', u: 1 }, desc: '氷の如き速さで約11.1m先まで一瞬で駆け抜け、すれ違いざまに貫く。50%で2秒凍りつかせる。相手の防御を40%無視する' });
M({ id: 'ice_21', name: 'こなゆき', type: 'ice', cat: 'spec', rank: 'C', kind: 'barrage', power: 30, range: 18, ct: 3, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'frost', ch: 10, t: 1 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.9, sc: 0.7, n: 5, bp: 'shards' }, desc: '吹雪を5発、扇状に一斉発射する。10%で1秒凍りつかせる' });
M({ id: 'ice_22', name: 'こごえるかぜ', type: 'ice', cat: 'spec', rank: 'C', kind: 'beam', power: 39, range: 24, ct: 4, width: 2.1, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'slow', t: 3, v: 0.6 }], animStyle: { m: 'breath', v: 'blizzard', sp: 1.05, sc: 0.95, n: 3, bp: 'spiral' }, desc: '氷の風を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。命中すると3秒鈍足にする' });
M({ id: 'ice_23', name: 'こおりのいぶき', type: 'ice', cat: 'spec', rank: 'C', kind: 'beam', power: 44, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'crit', v: 1.3 }], animStyle: { m: 'breath', v: 'blizzard', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'spiral' }, desc: '氷の風を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。必ず急所に当たり1.3倍' });
M({ id: 'ice_24', name: 'オーロラビーム', type: 'ice', cat: 'spec', rank: 'C', kind: 'beam', power: 54, range: 22, ct: 5, width: 1.5, windup: 0.2, kb: 5, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'prism', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '氷の光線を一直線に撃ち抜く(幅1.5m)。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'ice_25', name: 'チルパルス', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'beam', v: 'wave', sp: 0.9, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.2mの氷の波動を放ち、一直線上の敵をまとめて貫く。30%で3秒鈍足にする' });
M({ id: 'ice_26', name: 'フリーズドライ', type: 'ice', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 21.5, kb: 5, fx: [{ k: 'frost', ch: 20, t: 1.2 }, { k: 'defDown', ch: 20, t: 4, v: 0.8 }], animStyle: { m: 'orb', v: 'ball', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '冷気を高速で撃ち出す。20%で1.2秒凍りつかせる。20%で相手の防御を4秒下げる' });
M({ id: 'ice_27', name: 'アイシクルレイ', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, fx: [{ k: 'pierceDef', v: 30 }], animStyle: { m: 'beam', v: 'laser', sc: 1.05, n: 3, bp: 'dome' }, desc: '氷の光線を一直線に撃ち抜く(幅1.4m)。相手の防御を30%無視する' });
M({ id: 'ice_28', name: 'クリスタルシャワー', type: 'ice', cat: 'spec', rank: 'B', kind: 'barrage', power: 60, range: 19, ct: 8, shots: 6, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.1, sc: 1.05, n: 6, tn: 2, bp: 'shards' }, desc: '結晶を6発、扇状に一斉発射する。20%で急所に当たり1.5倍' });
M({ id: 'ice_29', name: 'コールドウェーブ', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'beam', v: 'wave', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '幅2.3mの氷の波動を放ち、一直線上の敵をまとめて貫く。40%で3秒鈍足にする' });
M({ id: 'ice_30', name: 'ダイヤモンドダスト', type: 'ice', cat: 'spec', rank: 'B', kind: 'barrage', power: 75, range: 19, ct: 9, shots: 4, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'frost', ch: 15, t: 1 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.05, sc: 0.95, n: 4, bp: 'shards' }, desc: '星屑を4発、扇状に一斉発射する。15%で1秒凍りつかせる' });
M({ id: 'ice_31', name: 'れいとうビーム', type: 'ice', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'frost', ch: 20, t: 1.5 }], animStyle: { m: 'beam', v: 'laser', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '氷の光線を一直線に撃ち抜く(幅1.6m)。20%で1.5秒凍りつかせる' });
M({ id: 'ice_32', name: 'アイスボール', type: 'ice', cat: 'spec', rank: 'A', kind: 'homing', power: 90, range: 25, ct: 12, n: 3, speed: 15, turn: 3.5, fx: [{ k: 'stored', v: 1.8 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.05, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける氷の球を3発放つ。自分にかかっているバフ1つにつき威力+30%(最大1.8倍)' });
M({ id: 'ice_33', name: 'めいかいのふぶき', type: 'ice', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'curse', ch: 30, t: 4, v: 5 }, { k: 'slow', ch: 20, t: 3, v: 0.6 }], animStyle: { m: 'breath', v: 'blizzard', sp: 1.1, n: 3, bp: 'spiral' }, desc: '吹雪を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。30%でのろい状態に(4秒・毎秒5ダメージ)。20%で3秒鈍足にする' });
M({ id: 'ice_34', name: 'フロストノヴァ', type: 'ice', cat: 'spec', rank: 'A', kind: 'bolt', power: 116, range: 24, ct: 14, speed: 17, radius: 1.2, aoe: 2.9, size: 0.9, kb: 8, fx: [{ k: 'frost', ch: 30, t: 1.2 }], animStyle: { m: 'orb', v: 'bomb', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '氷のエネルギー弾を撃ち込み、着弾点で半径2.9mの爆発を起こす。30%で1.2秒凍りつかせる' });
M({ id: 'ice_35', name: 'グレイシャービーム', type: 'ice', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '氷の光線を一直線に撃ち抜く(幅1.6m)。30%で相手の防御を4秒下げる' });
M({ id: 'ice_36', name: 'ふぶき', type: 'ice', cat: 'spec', rank: 'A', kind: 'beam', power: 131, range: 26, ct: 17, width: 1.7, windup: 0.3, kb: 5, fx: [{ k: 'frost', ch: 20, t: 1.5 }, { k: 'slow', ch: 20, t: 3, v: 0.6 }], animStyle: { m: 'breath', v: 'blizzard', sc: 0.95, n: 5, tn: 2, bp: 'spiral' }, desc: '吹雪を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。20%で1.5秒凍りつかせる。20%で3秒鈍足にする' });
M({ id: 'ice_37', name: 'スノーストーム', type: 'ice', cat: 'spec', rank: 'S', kind: 'barrage', power: 130, range: 22, ct: 22, shots: 7, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'slow', ch: 50, t: 4, v: 0.6 }], animStyle: { m: 'multi', v: 'needle', sc: 0.95, n: 7, tn: 2, bp: 'shards' }, desc: '吹雪を7連射する。50%で4秒鈍足にする' });
M({ id: 'ice_38', name: 'ブリザードキャノン', type: 'ice', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, fx: [{ k: 'frost', ch: 35, t: 1.5 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '氷の砲弾を撃ち込み、着弾点で半径3.2mの爆発を起こす。35%で1.5秒凍りつかせる' });
M({ id: 'ice_39', name: 'アブソリュートゼロ', type: 'ice', cat: 'spec', rank: 'S', kind: 'barrage', power: 169, range: 22, ct: 28, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'frost', ch: 40, t: 2 }], animStyle: { m: 'multi', v: 'swarm', n: 5, tn: 1, bp: 'shards' }, desc: '冷気を5連射する。40%で2秒凍りつかせる' });
M({ id: 'ice_40', name: 'ぜったいれいど', type: 'ice', cat: 'spec', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, animStyle: { m: 'ultimate', v: 'zero', sp: 1.1, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome', u: 1 }, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺）' });
M({ id: 'ice_41', name: 'アイスブリッジ', type: 'ice', cat: 'support', rank: 'C', kind: 'warp', power: 0, range: 12, ct: 3, animStyle: { m: 'rush', v: 'blink', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '視線方向へ最大12m瞬間移動する(一瞬無敵)' });
M({ id: 'ice_42', name: 'クリアミスト', type: 'ice', cat: 'support', rank: 'C', kind: 'healZone', power: 62, range: 3.5, ct: 5, radius: 3.5, dur: 5, tick: 0.6, animStyle: { m: 'field', v: 'heal', sp: 1.1, n: 3, bp: 'ring' }, desc: '足元に氷の癒やしの陣(半径3.5m・5秒)を広げ、中に居る間HPを回復する' });
M({ id: 'ice_43', name: 'スノーフィールド', type: 'ice', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'field', v: 'frost', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '氷の陣を半径3.8mに5.7秒展開し、中の敵に継続ダメージ。40%で3秒鈍足にする' });
M({ id: 'ice_44', name: 'フローズンパス', type: 'ice', cat: 'support', rank: 'B', kind: 'freeze', power: 40, range: 14, ct: 9, dur: 3.8, maxTargets: 2, cone: 0.6, fx: [{ k: 'defDown', t: 4, v: 0.8 }], animStyle: { m: 'bind', v: 'ice', sp: 0.9, n: 5, tn: 2, bp: 'shards' }, desc: '前方の敵を最大2体、凍りつかせて3.8秒動けなくする。命中すると相手の防御を4秒下げる' });
M({ id: 'ice_45', name: 'フロストノヴァ', type: 'ice', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, fx: [{ k: 'frost', ch: 30, t: 1.2 }], animStyle: { m: 'fall', v: 'icicle', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '狙った地点の上空から氷のエネルギー弾を落とし、半径4.5mを押しつぶす。30%で1.2秒凍りつかせる' });
M({ id: 'ice_46', name: 'オーロラベール', type: 'ice', cat: 'support', rank: 'A', kind: 'barrier', power: 145, range: 0, ct: 14, dur: 8.4, heal: 10, animStyle: { m: 'field', v: 'shield', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '氷の障壁を8.4秒まとい、受けるダメージを吸収する。発動時に最大HPの10%を回復' });
M({ id: 'ice_47', name: 'アイシクルドロップ', type: 'ice', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, fx: [{ k: 'flinch', ch: 40 }], animStyle: { m: 'fall', v: 'icicle', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '狙った地点の上空からつららを落とし、半径4.8mを押しつぶす。40%でひるませる' });
M({ id: 'ice_48', name: 'ブリザードゾーン', type: 'ice', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, fx: [{ k: 'frost', ch: 15, t: 1 }, { k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'field', v: 'frost', n: 4, tn: 1, bp: 'ring' }, desc: '氷の陣を半径4.8mに7.1秒展開し、中の敵に継続ダメージ。15%で1秒凍りつかせる。30%で3秒鈍足にする' });
M({ id: 'ice_49', name: 'ゼログラシア', type: 'ice', cat: 'support', rank: 'S', kind: 'skyfall', power: 169, range: 28, ct: 28, radius: 5.1, delay: 0.9, rain: 5, kb: 8, fx: [{ k: 'frost', ch: 30, t: 1.2 }], animStyle: { m: 'fall', v: 'icicle', n: 5, tn: 1, sh: 1, bp: 'dome' }, desc: '狙った一帯に冷気を5発降り注がせる。30%で1.2秒凍りつかせる' });
M({ id: 'ice_50', name: '氷漬け', type: 'ice', cat: 'support', rank: 'SS', kind: 'freeze', power: 70, range: 14, ct: 42, dur: 6, maxTargets: 5, cone: 0.6, fx: [{ k: 'defDown', t: 5, v: 0.8 }], animStyle: { m: 'bind', v: 'ice', sp: 0.9, n: 5, bp: 'shards', u: 1 }, desc: '前方の敵を最大5体、凍りつかせて6秒動けなくする。命中すると相手の防御を5秒下げる（フリーズ）' });

// ======================== moves/07_rock.js ========================
/* =====================================================================
 * いわ (rock) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'roc_01', name: 'アクセルロック', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 34, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, quick: true, animStyle: { m: 'slash', v: 'x', sp: 0.7, n: 3, tn: 1, sh: 1, bp: 'shards' }, desc: '岩塊で3連撃を浴びせる。予備動作なしで即座に出る' });
M({ id: 'roc_02', name: 'いわおとし', type: 'rock', cat: 'phys', rank: 'C', kind: 'slam', power: 43, range: 4.8, ct: 4, jump: 12, kb: 8, fx: [{ k: 'flinch', ch: 25 }], animStyle: { m: 'impact', v: 'pillar', sp: 0.7, sc: 0.95, n: 5, tn: 2, sh: 1, bp: 'shards' }, desc: '高く跳び上がって岩塊を叩きつけ、半径4.8mに衝撃波を起こす。25%でひるませる' });
M({ id: 'roc_03', name: 'うちおとす', type: 'rock', cat: 'phys', rank: 'C', kind: 'bolt', power: 49, range: 20, ct: 4, speed: 20, kb: 5, fx: [{ k: 'launch', v: 8 }], animStyle: { m: 'orb', v: 'ball', sc: 1.05, n: 3, sh: 1, bp: 'ring' }, desc: '岩塊を高速で撃ち出す。相手を高く打ち上げる' });
M({ id: 'roc_04', name: 'ロックブラスト', type: 'rock', cat: 'phys', rank: 'C', kind: 'barrage', power: 49, range: 18, ct: 5, shots: 4, gap: 0.12, speed: 22, spread: 0.06, animStyle: { m: 'multi', v: 'pellet', sp: 0.7, n: 4, tn: 1, bp: 'shards' }, desc: '岩塊を4連射する' });
M({ id: 'roc_05', name: 'しおづけ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 63, range: 5.6, ct: 7, dash: 13.4, kb: 7, fx: [{ k: 'poison', t: 5, v: 4 }], animStyle: { m: 'rush', v: 'charge', n: 4, tn: 1, sh: 1, bp: 'ring' }, desc: '岩の力をまとった体当たりで約7.4m突っ込む。命中するとどく状態に(5秒・毎秒4ダメージ)' });
M({ id: 'roc_06', name: 'がんせきふうじ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, fx: [{ k: 'slow', t: 3, v: 0.6 }], animStyle: { m: 'rush', v: 'charge', sp: 0.65, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'ring' }, desc: '岩の力をまとった体当たりで約7.6m突っ込む。命中すると3秒鈍足にする' });
M({ id: 'roc_07', name: 'がんせきアックス', type: 'rock', cat: 'phys', rank: 'B', kind: 'slam', power: 71, range: 5.3, ct: 8, jump: 12.7, kb: 9, fx: [{ k: 'bleed', ch: 40, t: 4, v: 5 }], animStyle: { m: 'impact', v: 'pillar', sp: 0.8, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'star' }, desc: '高く跳び上がって岩の斧を叩きつけ、半径5.3mに衝撃波を起こす。40%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'roc_08', name: 'いわなだれ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 75, range: 6.1, ct: 8, dash: 14.5, kb: 7, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'rush', v: 'charge', sp: 0.65, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'shards' }, desc: '岩の力をまとった体当たりで約8m突っ込む。30%でひるませる' });
M({ id: 'roc_09', name: 'すいしょうのやり', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.2, ct: 8, dash: 14.8, kb: 7, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'rush', v: 'charge', sc: 0.95, n: 5, tn: 2, sh: 1, bp: 'ring' }, desc: '岩の槍を構えて約8.1m踏み込み、鋭く斬り払う。相手の防御を40%無視する' });
M({ id: 'roc_10', name: 'いわのツノ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 6.4, ct: 9, dash: 15.2, kb: 7, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'rush', v: 'horn', sp: 0.75, n: 5, tn: 2, sh: 1, bp: 'shards' }, desc: '岩の角を突き出して約8.4m突進する。25%で急所に当たり1.5倍' });
M({ id: 'roc_11', name: 'いわくだきパンチ', type: 'rock', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'defDown', ch: 50, t: 4, v: 0.8 }], animStyle: { m: 'impact', v: 'punch', sp: 0.7, sc: 1.05, n: 3, sh: 1, bp: 'shards' }, desc: '岩の拳で3連打を叩き込む。最後の一撃に威力の40%を込める。50%で相手の防御を4秒下げる' });
M({ id: 'roc_12', name: 'おおいわころがし', type: 'rock', cat: 'phys', rank: 'A', kind: 'slam', power: 91, range: 5.6, ct: 12, jump: 13.4, kb: 10, fx: [{ k: 'stored', v: 1.8 }], animStyle: { m: 'impact', v: 'pillar', sp: 0.6, sc: 1.05, n: 4, tn: 1, sh: 1, bp: 'shards' }, desc: '高く跳び上がって岩塊を叩きつけ、半径5.6mに衝撃波を起こす。自分にかかっているバフ1つにつき威力+30%(最大1.8倍)' });
M({ id: 'roc_13', name: 'らくせき', type: 'rock', cat: 'phys', rank: 'A', kind: 'slam', power: 108, range: 5.8, ct: 13, jump: 13.4, kb: 10, fx: [{ k: 'flinch', ch: 35 }], animStyle: { m: 'impact', v: 'pillar', sp: 0.95, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって岩塊を叩きつけ、半径5.8mに衝撃波を起こす。35%でひるませる' });
M({ id: 'roc_14', name: 'たたりいし', type: 'rock', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, fx: [{ k: 'curse', ch: 40, t: 4, v: 5 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'ring' }, desc: '岩の力をまとった体当たりで約8.5m突っ込む。40%でのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'roc_15', name: 'ストーンエッジ', type: 'rock', cat: 'phys', rank: 'A', kind: 'combo', power: 114, range: 3.6, ct: 16, hits: 4, gap: 0.18, kb: 8, fx: [{ k: 'crit', ch: 40, v: 1.5 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.9, sc: 1.05, n: 4, tn: 1, sh: 1, bp: 'shards' }, desc: '岩塊で4連撃を浴びせる。40%で急所に当たり1.5倍' });
M({ id: 'roc_16', name: 'ダイヤストーム', type: 'rock', cat: 'phys', rank: 'A', kind: 'combo', power: 124, range: 3.5, ct: 17, hits: 3, gap: 0.19, kb: 8, spin: true, fx: [{ k: 'selfBuff', s: 'def', v: 1.3, t: 6 }], animStyle: { m: 'slash', v: 'arc', sp: 1.05, sc: 0.95, n: 3, sh: 1, bp: 'shards' }, desc: '岩の嵐で自分の周りを3回転し、全方向を攻撃する。命中すると自分の防御が6秒上がる' });
M({ id: 'roc_17', name: 'クエイクスマッシュ', type: 'rock', cat: 'phys', rank: 'S', kind: 'slam', power: 148, range: 6.1, ct: 22, jump: 14.1, kb: 11, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'impact', v: 'quake', sp: 0.9, sc: 0.95, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって岩の力を叩きつけ、半径6.1mに衝撃波を起こす。40%で3秒鈍足にする' });
M({ id: 'roc_18', name: 'もろはのずつき', type: 'rock', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 202, range: 6.9, ct: 25, dash: 16.5, kb: 9, fx: [{ k: 'recoil', v: 40 }], animStyle: { m: 'rush', v: 'horn', sp: 1.05, n: 5, tn: 2, sh: 1, bp: 'ring' }, desc: '岩の頭突きを突き出して約9.1m突進する。威力が高い代わりに与ダメージの40%を反動で受ける' });
M({ id: 'roc_19', name: 'がんせきほう', type: 'rock', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 230, range: 7.4, ct: 28, dash: 17.6, kb: 9, fx: [{ k: 'recoil', v: 15 }, { k: 'flinch', ch: 40 }], animStyle: { m: 'rush', v: 'charge', sp: 0.8, n: 3, sh: 1, bp: 'ring' }, desc: '岩の力をまとった体当たりで約9.7m突っ込む。威力が高い代わりに与ダメージの15%を反動で受ける。40%でひるませる' });
M({ id: 'roc_20', name: 'タイタンハンマー', type: 'rock', cat: 'phys', rank: 'SS', kind: 'slam', power: 359, range: 9, ct: 42, jump: 16, kb: 12, fx: [{ k: 'gyro', v: 1.6 }, { k: 'launch', v: 12 }], animStyle: { m: 'impact', v: 'hammer', sp: 0.6, sc: 1.25, n: 3, sh: 1, bp: 'star', u: 1 }, desc: '高く跳び上がって岩の大槌を叩きつけ、半径9mに衝撃波を起こす。相手より遅いほど威力が上がる(最大1.6倍)。相手を高く打ち上げる' });
M({ id: 'roc_21', name: 'げんしのちから', type: 'rock', cat: 'spec', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'selfBuff', s: 'all', v: 1.15, t: 6 }], animStyle: { m: 'orb', v: 'ball', sp: 0.9, sc: 1.05, n: 2, tn: 1, bp: 'ring' }, desc: '敵を追いかける岩塊を2発放つ。命中すると自分の全能力が6秒上がる' });
M({ id: 'roc_22', name: 'サンドブラスト', type: 'rock', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 15, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, n: 5, tn: 2, sh: 1, bp: 'ring' }, desc: '砂礫を撃ち込み、着弾点で半径2.2mの爆発を起こす。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'roc_23', name: 'クォーツレーザー', type: 'rock', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, fx: [{ k: 'pierceDef', v: 30 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '岩の光線を一直線に撃ち抜く(幅1.4m)。相手の防御を30%無視する' });
M({ id: 'roc_24', name: 'ストーンシャワー', type: 'rock', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 5, shots: 6, gap: 0.12, speed: 22, spread: 0.06, fan: 0.16, fx: [{ k: 'flinch', ch: 15 }], animStyle: { m: 'multi', v: 'swarm', sc: 0.95, n: 6, tn: 2, bp: 'shards' }, desc: '岩塊を6発、扇状に一斉発射する。15%でひるませる' });
M({ id: 'roc_25', name: 'ジオパルス', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'beam', v: 'wave', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '幅2.2mの岩の波動を放ち、一直線上の敵をまとめて貫く。30%で3秒鈍足にする' });
M({ id: 'roc_26', name: 'パワージェム', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'orb', v: 'gem', sp: 0.95, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'shards' }, desc: '結晶を撃ち込み、着弾点で半径2.5mの爆発を起こす。25%で急所に当たり1.5倍' });
M({ id: 'roc_27', name: 'マグマストーン弾', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, fx: [{ k: 'burn', ch: 30, t: 3, v: 5 }], animStyle: { m: 'orb', v: 'shard', sp: 1.05, sc: 0.95, n: 3, sh: 1, bp: 'shards' }, desc: '岩の弾を撃ち込み、着弾点で半径2.5mの爆発を起こす。30%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'roc_28', name: 'クリスタルビーム', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 70, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'beam', v: 'prism', sc: 1.05, n: 3, bp: 'shards' }, desc: '岩の光線を一直線に撃ち抜く(幅1.5m)。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'roc_29', name: 'サファイアショット', type: 'rock', cat: 'spec', rank: 'B', kind: 'barrage', power: 71, range: 19, ct: 8, shots: 4, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'slow', ch: 25, t: 3, v: 0.6 }], animStyle: { m: 'multi', v: 'pellet', sp: 0.95, n: 4, bp: 'shards' }, desc: '岩の弾を4連射する。25%で3秒鈍足にする' });
M({ id: 'roc_30', name: 'ルビーレイ', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'burn', ch: 25, t: 3, v: 5 }], animStyle: { m: 'beam', v: 'laser', sc: 1.05, n: 3, bp: 'dome' }, desc: '岩の光線を一直線に撃ち抜く(幅1.5m)。25%でやけど状態に(3秒・毎秒5ダメージ)' });
M({ id: 'roc_31', name: 'エメラルドバースト', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, fx: [{ k: 'poison', ch: 25, t: 4, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '結晶を撃ち込み、着弾点で半径2.7mの爆発を起こす。25%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'roc_32', name: 'アースウェーブ', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'launch', v: 8 }], animStyle: { m: 'beam', v: 'wave', sp: 1.1, n: 3, bp: 'dome' }, desc: '幅2.3mの岩の波動を放ち、一直線上の敵をまとめて貫く。相手を高く打ち上げる' });
M({ id: 'roc_33', name: 'グラナイトノヴァ', type: 'rock', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'defDown', ch: 35, t: 4, v: 0.8 }], animStyle: { m: 'orb', v: 'skull', sp: 1.1, sc: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '岩のエネルギー弾を撃ち込み、着弾点で半径2.8mの爆発を起こす。35%で相手の防御を4秒下げる' });
M({ id: 'roc_34', name: 'オニキスビーム', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, n: 3, bp: 'dome' }, desc: '岩の光線を一直線に撃ち抜く(幅1.6m)。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'roc_35', name: 'メテオビーム', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'selfBuff', s: 'spa', v: 1.3, t: 6 }], animStyle: { m: 'beam', v: 'laser', n: 4, tn: 1, bp: 'dome' }, desc: '岩の光線を一直線に撃ち抜く(幅1.6m)。命中すると自分の特攻が6秒上がる' });
M({ id: 'roc_36', name: 'アステロイド', type: 'rock', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, n: 5, tn: 2, sh: 1, bp: 'ring' }, desc: '隕石を撃ち込み、着弾点で半径3mの爆発を起こす。30%でひるませる' });
M({ id: 'roc_37', name: 'テラキャノン', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, fx: [{ k: 'pierceDef', v: 45 }], animStyle: { m: 'orb', v: 'bomb', n: 4, tn: 1, sh: 1, bp: 'ring' }, desc: '岩の砲弾を撃ち込み、着弾点で半径3.1mの爆発を起こす。相手の防御を45%無視する' });
M({ id: 'roc_38', name: 'モノリスインパクト', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 166, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, fx: [{ k: 'gyro', v: 1.6 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.95, n: 3, sh: 1, bp: 'ring' }, desc: '岩のエネルギー弾を撃ち込み、着弾点で半径3.2mの爆発を起こす。相手より遅いほど威力が上がる(最大1.6倍)' });
M({ id: 'roc_39', name: 'スターフォール', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'orb', v: 'star', sp: 0.95, n: 3, sh: 1, bp: 'star' }, desc: '隕石を撃ち込み、着弾点で半径3.4mの爆発を起こす。25%で急所に当たり1.5倍' });
M({ id: 'roc_40', name: 'ギガメテオ', type: 'rock', cat: 'spec', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, animStyle: { m: 'ultimate', v: 'meteor', sp: 0.6, sc: 1.25, n: 3, sh: 1, bp: 'dome', u: 1 }, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺級）' });
M({ id: 'roc_41', name: 'メテオジャンプ', type: 'rock', cat: 'support', rank: 'C', kind: 'warp', power: 0, range: 12, ct: 3, animStyle: { m: 'rush', v: 'blink', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '視線方向へ最大12m瞬間移動する(一瞬無敵)' });
M({ id: 'roc_42', name: 'ロックウォール', type: 'rock', cat: 'support', rank: 'C', kind: 'barrier', power: 62, range: 0, ct: 5, dur: 6, heal: 5, animStyle: { m: 'field', v: 'shield', sp: 0.7, n: 4, tn: 1, bp: 'shards' }, desc: '岩の障壁を6秒まとい、受けるダメージを吸収する。発動時に最大HPの5%を回復' });
M({ id: 'roc_43', name: 'サンドストーム', type: 'rock', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, fx: [{ k: 'atkDown', ch: 20, t: 3, v: 0.85 }], animStyle: { m: 'field', v: 'storm', sp: 1.1, n: 3, bp: 'ring' }, desc: '岩の陣を半径3.8mに5.7秒展開し、中の敵に継続ダメージ。20%で相手の攻撃系能力を3秒下げる' });
M({ id: 'roc_44', name: 'スタンレジスト', type: 'rock', cat: 'support', rank: 'B', kind: 'barrier', power: 100, range: 0, ct: 9, dur: 7.2, reflect: 30, animStyle: { m: 'field', v: 'shield', sp: 1.1, n: 3, bp: 'ring' }, desc: '岩の障壁を7.2秒まとい、受けるダメージを吸収する。障壁が吸収したダメージの30%を相手に跳ね返す' });
M({ id: 'roc_45', name: 'サンドトラップ', type: 'rock', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, fx: [{ k: 'slow', ch: 40, t: 3, v: 0.6 }], animStyle: { m: 'field', v: 'vortex', sp: 1.1, n: 3, bp: 'ring' }, desc: '岩の陣を半径4.3mに6.4秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。40%で3秒鈍足にする' });
M({ id: 'roc_46', name: 'スパイクフィールド', type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 14, radius: 4.4, dur: 6.4, tick: 0.5, fx: [{ k: 'bleed', ch: 30, t: 4, v: 5 }], animStyle: { m: 'field', v: 'spike', sp: 0.95, n: 3, bp: 'ring' }, desc: '岩の陣を半径4.4mに6.4秒展開し、中の敵に継続ダメージ。30%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'roc_47', name: 'グラビティクラッシュ', type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, fx: [{ k: 'slow', ch: 60, t: 3, v: 0.6 }], animStyle: { m: 'fall', v: 'rock', sp: 0.6, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '狙った地点の上空から岩のエネルギー弾を落とし、半径4.8mを押しつぶす。60%で3秒鈍足にする' });
M({ id: 'roc_48', name: 'ボーダータックル', type: 'rock', cat: 'support', rank: 'S', kind: 'warp', power: 70, range: 20, ct: 22, strike: 89, strikeRange: 3.5, fx: [{ k: 'launch', v: 9 }], animStyle: { m: 'rush', v: 'blink', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '最大20m先へ瞬間移動し、到着と同時に岩の斬撃を放つ。相手を高く打ち上げる' });
M({ id: 'roc_49', name: 'アースクエイク陣', type: 'rock', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 148, range: 18, ct: 28, radius: 5.1, dur: 7.1, tick: 0.5, fx: [{ k: 'flinch', ch: 20 }], animStyle: { m: 'field', v: 'quake', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '岩の陣を半径5.1mに7.1秒展開し、中の敵に継続ダメージ。20%でひるませる' });
M({ id: 'roc_50', name: 'ケイブゴーレム召喚', type: 'rock', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, fx: [{ k: 'flinch', ch: 20 }], animStyle: { m: 'summon', v: 'golem', sp: 1.05, n: 5, tn: 2, bp: 'flower', u: 1 }, desc: '使い魔を5体呼び出し、20秒間敵を追わせる。20%でひるませる' });

// ======================== moves/08_steel.js ========================
/* =====================================================================
 * はがね (steel) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'ste_01', name: 'バレットパンチ', type: 'steel', cat: 'phys', rank: 'C', kind: 'combo', power: 34, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, quick: true, fin: 0.4, animStyle: { m: 'impact', v: 'punch', sp: 1.05, sc: 0.95, n: 3, bp: 'star' }, desc: '鋼の拳で3連打を叩き込む。予備動作なしで即座に出る。最後の一撃に威力の40%を込める' });
M({ id: 'ste_02', name: 'メタルクロー', type: 'steel', cat: 'phys', rank: 'C', kind: 'combo', power: 43, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, fx: [{ k: 'selfBuff', s: 'atk', v: 1.2, t: 6 }], animStyle: { m: 'slash', v: 'claw', sc: 0.95, n: 3, tn: 2, bp: 'x' }, desc: '鋼の爪で3回引き裂く。命中すると自分の攻撃が6秒上がる' });
M({ id: 'ste_03', name: 'やのあめ', type: 'steel', cat: 'phys', rank: 'C', kind: 'barrage', power: 39, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'multi', v: 'arrow', sp: 0.95, sc: 0.95, n: 5, tn: 1, bp: 'shards' }, desc: '鋼の矢を5連射する。20%で急所に当たり1.5倍' });
M({ id: 'ste_04', name: 'スマートホーン', type: 'steel', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, fx: [{ k: 'crit', v: 1.3 }], animStyle: { m: 'rush', v: 'horn', n: 4, tn: 1, bp: 'ring' }, desc: '鋼の角を突き出して約8m突進する。必ず急所に当たり1.3倍' });
M({ id: 'ste_05', name: 'はがねのキバ', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 55, range: 3.6, ct: 7, hits: 5, gap: 0.17, kb: 7, fx: [{ k: 'flinch', ch: 25 }, { k: 'defDown', ch: 20, t: 4, v: 0.8 }], animStyle: { m: 'slash', v: 'fang', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'x' }, desc: '鋼の牙で5回噛みつく。25%でひるませる。20%で相手の防御を4秒下げる' });
M({ id: 'ste_06', name: 'くさりがま', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fx: [{ k: 'pull', v: 7 }, { k: 'bleed', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'whip', n: 3, tn: 1, bp: 'x' }, desc: '鋼の大鎌で3回刈り取る。相手を手元へ引き寄せる。20%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'ste_07', name: 'アイアンヘッド', type: 'steel', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'rush', v: 'horn', sp: 0.8, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '鋼の頭突きを突き出して約7.8m突進する。30%でひるませる' });
M({ id: 'ste_08', name: 'アンカーショット', type: 'steel', cat: 'phys', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 21.5, kb: 5, fx: [{ k: 'pull', v: 9 }], animStyle: { m: 'orb', v: 'ball', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '鋼の錨を高速で撃ち出す。相手を手元へ引き寄せる' });
M({ id: 'ste_09', name: 'ボディプレス', type: 'steel', cat: 'phys', rank: 'B', kind: 'slam', power: 73, range: 5.5, ct: 8, jump: 12.7, kb: 9, fx: [{ k: 'gyro', v: 1.7 }], animStyle: { m: 'impact', v: 'body', sp: 0.6, sc: 0.95, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって鋼の力を叩きつけ、半径5.5mに衝撃波を起こす。相手より遅いほど威力が上がる(最大1.7倍)' });
M({ id: 'ste_10', name: 'ジャンプぎり', type: 'steel', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 6.4, ct: 9, dash: 15.2, kb: 7, fx: [{ k: 'launch', v: 8 }], animStyle: { m: 'slash', v: 'x', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'x' }, desc: '鋼の刃を構えて約8.4m踏み込み、鋭く斬り払う。相手を高く打ち上げる' });
M({ id: 'ste_11', name: 'クロスソード', type: 'steel', cat: 'phys', rank: 'B', kind: 'combo', power: 80, range: 3.5, ct: 9, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'crit', ch: 30, v: 1.5 }, { k: 'bleed', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'cross', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'cross' }, desc: '鋼の刃で4連続で斬りつける。30%で急所に当たり1.5倍。20%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'ste_12', name: 'コメットパンチ', type: 'steel', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 101, range: 8.1, ct: 12, dash: 17.9, windup: 0.18, kb: 8, fx: [{ k: 'selfBuff', s: 'atk', v: 1.2, t: 6 }], animStyle: { m: 'rush', v: 'comet', sc: 1.05, n: 3, bp: 'ring' }, desc: '鋼の如き速さで約9.8m先まで一瞬で駆け抜け、すれ違いざまに拳を叩き込む。命中すると自分の攻撃が6秒上がる' });
M({ id: 'ste_13', name: 'ぼうれいのけん', type: 'steel', cat: 'phys', rank: 'A', kind: 'combo', power: 108, range: 3.5, ct: 13, hits: 3, gap: 0.19, kb: 8, fin: 0.4, fx: [{ k: 'curse', ch: 30, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'x', sp: 0.9, sc: 0.95, n: 3, bp: 'x' }, desc: '鋼の刃で3連続で斬りつける。最後の一撃に威力の40%を込める。30%でのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'ste_14', name: 'こがねのつの', type: 'steel', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'rush', v: 'horn', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '鋼の角を突き出して約8.5m突進する。相手の防御を40%無視する' });
M({ id: 'ste_15', name: 'アイアンテール', type: 'steel', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'rush', v: 'charge', sp: 0.8, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '鋼の力をまとった尾で約8.8m突っ込む。30%で相手の防御を4秒下げる' });
M({ id: 'ste_16', name: 'ヘビーボンバー', type: 'steel', cat: 'phys', rank: 'A', kind: 'slam', power: 121, range: 6.2, ct: 17, jump: 13.4, kb: 10, fx: [{ k: 'gyro', v: 1.8 }], animStyle: { m: 'impact', v: 'hammer', sp: 0.6, sc: 1.25, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって鋼の力を叩きつけ、半径6.2mに衝撃波を起こす。相手より遅いほど威力が上がる(最大1.8倍)' });
M({ id: 'ste_17', name: 'ダブルパンツァー', type: 'steel', cat: 'phys', rank: 'S', kind: 'combo', power: 130, range: 3.9, ct: 22, hits: 6, gap: 0.16, kb: 9, fin: 0.5, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.05, sc: 0.95, n: 6, bp: 'x' }, desc: '鋼の連打で6連撃を浴びせる。最後の一撃に威力の50%を込める。30%でひるませる' });
M({ id: 'ste_18', name: 'ジャイロボール', type: 'steel', cat: 'phys', rank: 'S', kind: 'combo', power: 145, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, spin: true, fx: [{ k: 'gyro', v: 1.8 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, sc: 1.05, n: 4, tn: 2, bp: 'x' }, desc: '鋼の球で自分の周りを4回転し、全方向を攻撃する。相手より遅いほど威力が上がる(最大1.8倍)' });
M({ id: 'ste_19', name: 'ギガブレード', type: 'steel', cat: 'phys', rank: 'S', kind: 'combo', power: 180, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, fx: [{ k: 'crit', ch: 35, v: 1.5 }, { k: 'pierceDef', v: 30 }], animStyle: { m: 'slash', v: 'cross', sp: 0.75, sc: 1.35, n: 5, tn: 1, sh: 1, bp: 'cross' }, desc: '鋼の刃で5連続で斬りつける。35%で急所に当たり1.5倍。相手の防御を30%無視する' });
M({ id: 'ste_20', name: 'エクスカリバー', type: 'steel', cat: 'phys', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, animStyle: { m: 'ultimate', v: 'sword', sp: 1.05, n: 5, tn: 2, sh: 1, bp: 'dome', u: 1 }, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺級）' });
M({ id: 'ste_21', name: 'マグネットボム', type: 'steel', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, fx: [{ k: 'pull', v: 6 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '鋼の網を撃ち込み、着弾点で半径2.1mの爆発を起こす。相手を手元へ引き寄せる' });
M({ id: 'ste_22', name: 'ミラーショット', type: 'steel', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'multi', v: 'spark', sp: 0.95, sc: 0.95, n: 5, tn: 1, bp: 'shards' }, desc: '鋼の鏡を5連射する。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'ste_23', name: 'ギアショット', type: 'steel', cat: 'spec', rank: 'C', kind: 'bolt', power: 47, range: 20, ct: 4, speed: 20, kb: 5, boom: true, animStyle: { m: 'orb', v: 'spinner', sp: 2.1, n: 3, bp: 'ring' }, desc: '鋼の歯車を投げ放つ。弧を描いて手元に戻り、往路と復路で2回当たる' });
M({ id: 'ste_24', name: 'クロムパルス', type: 'steel', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 24, ct: 5, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'defDown', ch: 25, t: 4, v: 0.8 }], animStyle: { m: 'beam', v: 'wave', sp: 0.9, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.3mの鋼の波動を放ち、一直線上の敵をまとめて貫く。25%で相手の防御を4秒下げる' });
M({ id: 'ste_25', name: 'シルバーウェーブ', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'selfBuff', s: 'def', v: 1.2, t: 6 }], animStyle: { m: 'beam', v: 'wave', sp: 0.95, n: 3, bp: 'dome' }, desc: '幅2.2mの鋼の波動を放ち、一直線上の敵をまとめて貫く。命中すると自分の防御が6秒上がる' });
M({ id: 'ste_26', name: 'ラスターカノン', type: 'steel', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'orb', v: 'star', sp: 0.9, sc: 0.95, n: 3, bp: 'star' }, desc: '鋼の砲弾を撃ち込み、着弾点で半径2.5mの爆発を起こす。30%で相手の防御を4秒下げる' });
M({ id: 'ste_27', name: 'スチールレーザー', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'beam', v: 'laser', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '鋼の光線を一直線に撃ち抜く(幅1.4m)。相手の防御を35%無視する' });
M({ id: 'ste_28', name: 'アロイブラスト', type: 'steel', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, fx: [{ k: 'flinch', ch: 25 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '鋼の力を撃ち込み、着弾点で半径2.6mの爆発を起こす。25%でひるませる' });
M({ id: 'ste_29', name: 'メカニックビーム', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 73, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'speedy', v: 1.5 }], animStyle: { m: 'beam', v: 'laser', sp: 0.95, n: 3, bp: 'dome' }, desc: '鋼の光線を一直線に撃ち抜く(幅1.5m)。相手より素早いほど威力が上がる(最大1.5倍)' });
M({ id: 'ste_30', name: 'サイバーレイ', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 77, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '鋼の光線を一直線に撃ち抜く(幅1.5m)。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'ste_31', name: 'プラズマソード波', type: 'steel', cat: 'spec', rank: 'B', kind: 'beam', power: 78, range: 26, ct: 9, width: 2.4, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'bleed', ch: 25, t: 3, v: 5 }], animStyle: { m: 'beam', v: 'wave', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.4mの鋼の刃を放ち、一直線上の敵をまとめて貫く。25%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'ste_32', name: 'こがねのほうじょう', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 93, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'execute', v: 1.5 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 2, bp: 'ring' }, desc: '鋼の力を撃ち込み、着弾点で半径2.8mの爆発を起こす。HPが半分以下の相手には威力1.5倍' });
M({ id: 'ste_33', name: 'ゴールドノヴァ', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, fx: [{ k: 'strip' }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '鋼のエネルギー弾を撃ち込み、着弾点で半径2.8mの爆発を起こす。相手のバフとバリアを剥がす' });
M({ id: 'ste_34', name: 'リフレクトレーザー', type: 'steel', cat: 'spec', rank: 'A', kind: 'beam', power: 104, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'revenge', v: 1.8 }], animStyle: { m: 'beam', v: 'laser', sc: 1.05, n: 3, bp: 'dome' }, desc: '鋼の鏡を一直線に撃ち抜く(幅1.6m)。直前3秒以内に攻撃を受けていると威力1.8倍' });
M({ id: 'ste_35', name: 'チタンキャノン', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 114, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'gyro', v: 1.5 }], animStyle: { m: 'orb', v: 'bomb', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '鋼の砲弾を撃ち込み、着弾点で半径3mの爆発を起こす。相手より遅いほど威力が上がる(最大1.5倍)' });
M({ id: 'ste_36', name: 'メタルバースト', type: 'steel', cat: 'spec', rank: 'A', kind: 'bolt', power: 118, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'revenge', v: 2 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '鋼のエネルギー弾を撃ち込み、着弾点で半径3mの爆発を起こす。直前3秒以内に攻撃を受けていると威力2倍' });
M({ id: 'ste_37', name: 'レールスピア', type: 'steel', cat: 'spec', rank: 'S', kind: 'beam', power: 148, range: 28, ct: 22, width: 1.6, windup: 0.4, kb: 5, fx: [{ k: 'pierceDef', v: 50 }], animStyle: { m: 'beam', v: 'laser', sp: 0.9, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '鋼の槍を一直線に撃ち抜く(幅1.6m)。相手の防御を50%無視する' });
M({ id: 'ste_38', name: 'アイアンストーム', type: 'steel', cat: 'spec', rank: 'S', kind: 'barrage', power: 130, range: 22, ct: 25, shots: 7, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'bleed', ch: 30, t: 4, v: 5 }], animStyle: { m: 'multi', v: 'needle', sp: 0.7, sc: 1.05, n: 7, bp: 'shards' }, desc: '鋼の嵐を7連射する。30%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'ste_39', name: 'てっていこうせん', type: 'steel', cat: 'spec', rank: 'S', kind: 'beam', power: 230, range: 28, ct: 28, width: 1.8, windup: 0.4, kb: 5, fx: [{ k: 'recoil', v: 30 }, { k: 'pierceDef', v: 40 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'dome' }, desc: '鋼の光線を一直線に撃ち抜く(幅1.8m)。威力が高い代わりに与ダメージの30%を反動で受ける。相手の防御を40%無視する' });
M({ id: 'ste_40', name: 'オメガカノン', type: 'steel', cat: 'spec', rank: 'SS', kind: 'bolt', power: 390, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, fx: [{ k: 'pierceDef', v: 50 }, { k: 'flinch', ch: 30 }], animStyle: { m: 'orb', v: 'bomb', sp: 0.65, sc: 1.3, n: 3, sh: 1, bp: 'ring', u: 1 }, desc: '鋼の砲弾を撃ち込み、着弾点で半径6.5mの爆発を起こす。相手の防御を50%無視する。30%でひるませる' });
M({ id: 'ste_41', name: 'メタルノイズ', type: 'steel', cat: 'support', rank: 'C', kind: 'freeze', power: 30, range: 14, ct: 3, dur: 3, maxTargets: 2, cone: 0.6, fx: [{ k: 'defDown', t: 5, v: 0.8 }], animStyle: { m: 'bind', v: 'magnet', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'shards' }, desc: '前方の敵を最大2体、磁力で縛って3秒動けなくする。命中すると相手の防御を5秒下げる' });
M({ id: 'ste_42', name: 'リペルスラスト', type: 'steel', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 47, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, back: true, animStyle: { m: 'orb', v: 'seek', sp: 1.1, n: 2, bp: 'ring' }, desc: '敵を追いかける鋼のエネルギー弾を2発放つ。攻撃後すぐ後ろへ跳び退く' });
M({ id: 'ste_43', name: 'イージスシールド', type: 'steel', cat: 'support', rank: 'B', kind: 'barrier', power: 80, range: 0, ct: 7, dur: 7.2, reflect: 40, animStyle: { m: 'field', v: 'shield', sp: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '鋼の障壁を7.2秒まとい、受けるダメージを吸収する。障壁が吸収したダメージの40%を相手に跳ね返す' });
M({ id: 'ste_44', name: 'オーバーギア', type: 'steel', cat: 'support', rank: 'B', kind: 'buff', power: 60, range: 0, ct: 9, dur: 10.2, buffs: { atk: 1.3, spd: 1.24 }, heal: 5, animStyle: { m: 'field', v: 'aura', sp: 1.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '10.2秒間、攻撃・素早さを高める。発動時に最大HPの5%を回復' });
M({ id: 'ste_45', name: 'マグネットプル', type: 'steel', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, fx: [{ k: 'defDown', ch: 20, t: 3, v: 0.8 }], animStyle: { m: 'field', v: 'vortex', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '鋼の陣を半径4.3mに6.4秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。20%で相手の防御を3秒下げる' });
M({ id: 'ste_46', name: 'リペアマジック', type: 'steel', cat: 'support', rank: 'A', kind: 'healZone', power: 145, range: 4.1, ct: 14, radius: 4.3, dur: 6.6, tick: 0.6, animStyle: { m: 'field', v: 'heal', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '足元に鋼の癒やしの陣(半径4.3m・6.6秒)を広げ、中に居る間HPを回復する' });
M({ id: 'ste_47', name: 'ギアカッター', type: 'steel', cat: 'atkMagic', rank: 'A', kind: 'homing', power: 99, range: 25, ct: 17, n: 4, speed: 15, turn: 3.5, fx: [{ k: 'bleed', ch: 25, t: 3, v: 5 }], animStyle: { m: 'multi', v: 'swarm', sp: 1.95, sc: 0.95, n: 4, tn: 1, bp: 'shards' }, desc: '敵を追いかける鋼の刃を4発放つ。25%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'ste_48', name: 'ブレードフィールド', type: 'steel', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, fx: [{ k: 'bleed', ch: 35, t: 4, v: 5 }], animStyle: { m: 'field', v: 'spike', n: 4, tn: 1, bp: 'ring' }, desc: '鋼の陣を半径4.8mに7.1秒展開し、中の敵に継続ダメージ。35%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'ste_49', name: 'アイアンフォートレス', type: 'steel', cat: 'support', rank: 'S', kind: 'barrier', power: 261, range: 0, ct: 28, dur: 9.6, reflect: 35, heal: 10, animStyle: { m: 'field', v: 'shield', sp: 0.6, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '鋼の障壁を9.6秒まとい、受けるダメージを吸収する。障壁が吸収したダメージの35%を相手に跳ね返す。発動時に最大HPの10%を回復' });
M({ id: 'ste_50', name: 'ソードダンス', type: 'steel', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, fx: [{ k: 'bleed', ch: 25, t: 3, v: 5 }], animStyle: { m: 'summon', v: 'gate', sc: 1.05, n: 5, bp: 'flower', u: 1 }, desc: '使い魔を5体呼び出し、20秒間敵を追わせる。25%で出血状態に(3秒・毎秒5ダメージ)（浮遊剣）' });

// ======================== moves/09_dark.js ========================
/* =====================================================================
 * あく (dark) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'dar_01', name: 'かみつく', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, fin: 0.4, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'slash', v: 'fang', sp: 0.9, sc: 0.95, n: 3, bp: 'x' }, desc: '闇の力で3連撃を浴びせる。最後の一撃に威力の40%を込める。30%でひるませる' });
M({ id: 'dar_02', name: 'どろぼう', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 40, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, fx: [{ k: 'steal' }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'x' }, desc: '闇の力で4連撃を浴びせる。相手の強化を剥がして奪い、自分の全能力を高める' });
M({ id: 'dar_03', name: 'むれでおそう', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, fin: 0.3, animStyle: { m: 'slash', v: 'cross', sp: 0.95, sc: 1.05, n: 2, tn: 2, bp: 'cross' }, desc: '闇の連打で2連撃を浴びせる。最後の一撃に威力の30%を込める' });
M({ id: 'dar_04', name: 'はたきおとす', type: 'dark', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, fx: [{ k: 'strip' }], animStyle: { m: 'rush', v: 'charge', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '闇の力をまとった体当たりで約8m突っ込む。相手のバフとバリアを剥がす' });
M({ id: 'dar_05', name: 'しっぺがえし', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 57, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fx: [{ k: 'revenge', v: 2 }], animStyle: { m: 'slash', v: 'x', sp: 0.9, sc: 1.05, n: 3, tn: 1, bp: 'x' }, desc: '闇の力で3連撃を浴びせる。直前3秒以内に攻撃を受けていると威力2倍' });
M({ id: 'dar_06', name: 'つじぎり', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'crit', ch: 40, v: 1.5 }], animStyle: { m: 'slash', v: 'cross', sc: 1.05, n: 3, bp: 'cross' }, desc: '闇の刃で3連続で斬りつける。最後の一撃に威力の40%を込める。40%で急所に当たり1.5倍' });
M({ id: 'dar_07', name: 'ふいうち', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, quick: true, fx: [{ k: 'crit', ch: 20, v: 1.5 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.95, sc: 1.05, n: 4, tn: 2, bp: 'x' }, desc: '闇の力で4連撃を浴びせる。予備動作なしで即座に出る。20%で急所に当たり1.5倍' });
M({ id: 'dar_08', name: 'くさったツメ', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'poison', ch: 35, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'claw', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'x' }, desc: '闇の爪で4回引き裂く。35%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'dar_09', name: 'かじりつく', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 64, range: 3.6, ct: 8, hits: 5, gap: 0.17, kb: 7, fx: [{ k: 'drain', v: 30 }, { k: 'slow', ch: 30, t: 3, v: 0.6 }], animStyle: { m: 'slash', v: 'fang', sp: 0.9, n: 5, tn: 2, bp: 'x' }, desc: '闇の力で5連撃を浴びせる。与えたダメージの30%を吸収して回復。30%で3秒鈍足にする' });
M({ id: 'dar_10', name: 'むれがり', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 76, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'execute', v: 1.5 }], animStyle: { m: 'slash', v: 'arc', sp: 1.05, sc: 0.95, n: 3, bp: 'x' }, desc: '闇の連打で3連撃を浴びせる。最後の一撃に威力の40%を込める。HPが半分以下の相手には威力1.5倍' });
M({ id: 'dar_11', name: 'ダブルクロー', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'bleed', ch: 30, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'claw', sp: 0.9, sc: 0.95, n: 3, bp: 'x' }, desc: '闇の爪で3回引き裂く。最後の一撃に威力の40%を込める。30%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'dar_12', name: 'かみくだく', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 93, range: 3.6, ct: 12, hits: 4, gap: 0.18, kb: 8, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }, { k: 'flinch', ch: 20 }], animStyle: { m: 'slash', v: 'fang', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'x' }, desc: '闇の力で4連撃を浴びせる。30%で相手の防御を4秒下げる。20%でひるませる' });
M({ id: 'dar_13', name: 'ドゲザン', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, fx: [{ k: 'crit', v: 1.3 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.9, n: 4, tn: 2, bp: 'x' }, desc: '闇の力で4連撃を浴びせる。必ず急所に当たり1.3倍' });
M({ id: 'dar_14', name: 'DDラリアット', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 94, range: 3.7, ct: 14, hits: 5, gap: 0.17, kb: 8, spin: true, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'impact', v: 'punch', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'star' }, desc: '闇の拳で自分の周りを5回転し、全方向を攻撃する。相手の防御を40%無視する' });
M({ id: 'dar_15', name: 'くらやみのキバ', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 105, range: 3.7, ct: 16, hits: 5, gap: 0.17, kb: 8, fx: [{ k: 'flinch', ch: 30 }, { k: 'bleed', ch: 20, t: 3, v: 5 }], animStyle: { m: 'slash', v: 'fang', sp: 0.9, n: 5, bp: 'x' }, desc: '闇の牙で5回噛みつく。30%でひるませる。20%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'dar_16', name: 'たましいがり', type: 'dark', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 121, range: 7, ct: 17, dash: 16.6, kb: 8, fx: [{ k: 'execute', v: 1.6 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, n: 3, bp: 'ring' }, desc: '闇の力をまとった体当たりで約9.1m突っ込む。HPが半分以下の相手には威力1.6倍' });
M({ id: 'dar_17', name: 'イカサマ', type: 'dark', cat: 'phys', rank: 'S', kind: 'combo', power: 148, range: 3.6, ct: 22, hits: 3, gap: 0.19, kb: 9, fx: [{ k: 'foul' }], animStyle: { m: 'slash', v: 'x', sc: 0.95, n: 3, tn: 2, bp: 'x' }, desc: '闇の力で3連撃を浴びせる。相手自身の攻撃力でダメージを計算する' });
M({ id: 'dar_18', name: 'つけあがる', type: 'dark', cat: 'phys', rank: 'S', kind: 'combo', power: 149, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, fx: [{ k: 'stored', v: 2.2 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, sc: 0.95, n: 4, tn: 2, bp: 'x' }, desc: '闇の力で4連撃を浴びせる。自分にかかっているバフ1つにつき威力+30%(最大2.2倍)' });
M({ id: 'dar_19', name: 'ダークアサルト', type: 'dark', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 201, range: 9, ct: 28, dash: 20.1, windup: 0.18, kb: 9, back: true, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'rush', v: 'charge', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '闇の如き速さで約11.1m先まで一瞬で駆け抜け、すれ違いざまに弾き飛ばす。攻撃後すぐ後ろへ跳び退く。30%で急所に当たり1.5倍' });
M({ id: 'dar_20', name: 'ナイトメアスラッシュ', type: 'dark', cat: 'phys', rank: 'SS', kind: 'combo', power: 300, range: 4, ct: 42, hits: 6, gap: 0.16, kb: 10, fx: [{ k: 'execute', v: 1.6 }, { k: 'bleed', ch: 40, t: 4, v: 5 }], animStyle: { m: 'impact', v: 'punch', sp: 1.05, n: 6, tn: 2, sh: 1, bp: 'star', u: 1 }, desc: '闇の刃で6連続で斬りつける。HPが半分以下の相手には威力1.6倍。40%で出血状態に(4秒・毎秒5ダメージ)' });
M({ id: 'dar_21', name: 'バークアウト', type: 'dark', cat: 'spec', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'atkDown', t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'seek', sp: 1.05, sc: 0.95, n: 2, bp: 'ring' }, desc: '敵を追いかける闇の力を2発放つ。命中すると相手の攻撃系能力を4秒下げる' });
M({ id: 'dar_22', name: 'ダーティブラスト', type: 'dark', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 15, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8, fx: [{ k: 'poison', ch: 30, t: 4, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '闇の力を撃ち込み、着弾点で半径2.2mの爆発を起こす。30%でどく状態に(4秒・毎秒5ダメージ)' });
M({ id: 'dar_23', name: 'デビルショット', type: 'dark', cat: 'spec', rank: 'C', kind: 'barrage', power: 39, range: 18, ct: 4, shots: 6, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'crit', ch: 25, v: 1.5 }], animStyle: { m: 'multi', v: 'swarm', sc: 0.95, n: 6, tn: 2, bp: 'shards' }, desc: '闇の弾を6連射する。25%で急所に当たり1.5倍' });
M({ id: 'dar_24', name: 'ねらいうち', type: 'dark', cat: 'spec', rank: 'C', kind: 'bolt', power: 54, range: 20, ct: 5, speed: 20, kb: 5, fx: [{ k: 'crit', ch: 50, v: 1.5 }], animStyle: { m: 'orb', v: 'ball', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '闇の力を高速で撃ち出す。50%で急所に当たり1.5倍' });
M({ id: 'dar_25', name: 'あくのはどう', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'flinch', ch: 25 }], animStyle: { m: 'beam', v: 'wave', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.2mの闇の波動を放ち、一直線上の敵をまとめて貫く。25%でひるませる' });
M({ id: 'dar_26', name: 'ナイトバースト', type: 'dark', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'skull', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '闇のエネルギー弾を撃ち込み、着弾点で半径2.5mの爆発を起こす。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'dar_27', name: 'シャドウレイ', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, fx: [{ k: 'bleed', ch: 25, t: 3, v: 5 }], animStyle: { m: 'beam', v: 'laser', sp: 0.95, n: 3, bp: 'dome' }, desc: '闇の光線を一直線に撃ち抜く(幅1.4m)。25%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'dar_28', name: 'よるのさけび', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 68, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'atkDown', ch: 40, t: 4, v: 0.85 }], animStyle: { m: 'breath', v: 'sonic', n: 4, tn: 1, bp: 'spiral' }, desc: '闇の音波を前方へ扇状に放ち、直線上の敵をまとめて捉える。40%で相手の攻撃系能力を4秒下げる' });
M({ id: 'dar_29', name: 'アビスパルス', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 64, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'hex', v: 1.7 }], animStyle: { m: 'beam', v: 'wave', sp: 1.05, sc: 0.95, n: 3, bp: 'dome' }, desc: '幅2.3mの闇の波動を放ち、一直線上の敵をまとめて貫く。状態異常の相手には威力1.7倍' });
M({ id: 'dar_30', name: 'マリスレーザー', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 76, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'execute', v: 1.5 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '闇の光線を一直線に撃ち抜く(幅1.5m)。HPが半分以下の相手には威力1.5倍' });
M({ id: 'dar_31', name: 'グラビティパルス', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 78, range: 26, ct: 9, width: 2.4, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'pull', v: 7 }, { k: 'slow', ch: 20, t: 3, v: 0.6 }], animStyle: { m: 'beam', v: 'wave', sp: 0.8, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '幅2.4mの闇の波動を放ち、一直線上の敵をまとめて貫く。相手を手元へ引き寄せる。20%で3秒鈍足にする' });
M({ id: 'dar_32', name: 'ナイトメアレイ', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 101, range: 26, ct: 12, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'atkDown', ch: 30, t: 4, v: 0.85 }, { k: 'curse', ch: 20, t: 3, v: 5 }], animStyle: { m: 'beam', v: 'laser', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '闇の光線を一直線に撃ち抜く(幅1.5m)。30%で相手の攻撃系能力を4秒下げる。20%でのろい状態に(3秒・毎秒5ダメージ)' });
M({ id: 'dar_33', name: 'ダークホール弾', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'pull', v: 8 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'dome' }, desc: '闇の弾を一直線に撃ち抜く(幅1.5m)。相手を手元へ引き寄せる' });
M({ id: 'dar_34', name: 'ブラッドムーン波', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 99, range: 28, ct: 14, width: 2.4, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'drain', v: 40 }], animStyle: { m: 'beam', v: 'wave', sp: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '幅2.4mの闇の波動を放ち、一直線上の敵をまとめて貫く。与えたダメージの40%を吸収して回復' });
M({ id: 'dar_35', name: 'ブラックノヴァ', type: 'dark', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'strip' }], animStyle: { m: 'orb', v: 'bomb', sp: 0.9, sc: 0.95, n: 3, bp: 'dome' }, desc: '闇のエネルギー弾を撃ち込み、着弾点で半径3mの爆発を起こす。相手のバフとバリアを剥がす' });
M({ id: 'dar_36', name: 'ヴォイドキャノン', type: 'dark', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, fx: [{ k: 'pierceDef', v: 40 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, n: 3, bp: 'ring' }, desc: '闇の砲弾を撃ち込み、着弾点で半径3mの爆発を起こす。相手の防御を40%無視する' });
M({ id: 'dar_37', name: 'カオスウェーブ', type: 'dark', cat: 'spec', rank: 'S', kind: 'beam', power: 134, range: 30, ct: 22, width: 2.5, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'bleed', ch: 30, t: 4, v: 5 }, { k: 'atkDown', ch: 20, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'wave', sp: 1.1, sc: 0.95, n: 4, tn: 1, sh: 1, bp: 'dome' }, desc: '幅2.5mの闇の波動を放ち、一直線上の敵をまとめて貫く。30%で出血状態に(4秒・毎秒5ダメージ)。20%で相手の攻撃系能力を4秒下げる' });
M({ id: 'dar_38', name: 'エクリプスビーム', type: 'dark', cat: 'spec', rank: 'S', kind: 'beam', power: 166, range: 28, ct: 25, width: 1.7, windup: 0.4, kb: 5, fx: [{ k: 'execute', v: 1.6 }], animStyle: { m: 'beam', v: 'laser', sp: 0.9, sc: 0.95, n: 3, sh: 1, bp: 'dome' }, desc: '闇の光線を一直線に撃ち抜く(幅1.7m)。HPが半分以下の相手には威力1.6倍' });
M({ id: 'dar_39', name: 'ドレッドストーム', type: 'dark', cat: 'spec', rank: 'S', kind: 'barrage', power: 144, range: 22, ct: 28, shots: 7, gap: 0.12, speed: 22, spread: 0.06, fx: [{ k: 'flinch', ch: 35 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.95, n: 7, bp: 'shards' }, desc: '闇の嵐を7連射する。35%でひるませる' });
M({ id: 'dar_40', name: 'エンドオブナイト', type: 'dark', cat: 'spec', rank: 'SS', kind: 'beam', power: 351, range: 32, ct: 42, width: 2.8, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'steal' }, { k: 'atkDown', ch: 50, t: 4, v: 0.85 }], animStyle: { m: 'beam', v: 'wave', sp: 0.9, sc: 1.35, n: 4, tn: 1, sh: 1, bp: 'dome', u: 1 }, desc: '幅2.8mの闇の力を放ち、一直線上の敵をまとめて貫く。相手の強化を剥がして奪い、自分の全能力を高める。50%で相手の攻撃系能力を4秒下げる' });
M({ id: 'dar_41', name: 'ダークミスト', type: 'dark', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 30, range: 18, ct: 3, radius: 3.3, dur: 5, tick: 0.5, fx: [{ k: 'atkDown', ch: 20, t: 3, v: 0.85 }], animStyle: { m: 'field', v: 'mist', sp: 0.95, sc: 1.05, n: 5, tn: 2, bp: 'ring' }, desc: '闇の陣を半径3.3mに5秒展開し、中の敵に継続ダメージ。20%で相手の攻撃系能力を3秒下げる' });
M({ id: 'dar_42', name: 'スティールバフ', type: 'dark', cat: 'support', rank: 'C', kind: 'buff', power: 37, range: 0, ct: 5, dur: 8.7, buffs: { atk: 1.2 }, heal: 5, animStyle: { m: 'field', v: 'aura', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '8.7秒間、攻撃を高める。発動時に最大HPの5%を回復' });
M({ id: 'dar_43', name: 'シャドウステップ', type: 'dark', cat: 'support', rank: 'B', kind: 'warp', power: 50, range: 16, ct: 7, strike: 38, strikeRange: 3.5, fx: [{ k: 'bleed', ch: 50, t: 3, v: 5 }], animStyle: { m: 'rush', v: 'phase', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '最大16m先へ瞬間移動し、到着と同時に闇の斬撃を放つ。50%で出血状態に(3秒・毎秒5ダメージ)' });
M({ id: 'dar_44', name: 'シャドウクローン', type: 'dark', cat: 'support', rank: 'B', kind: 'summon', power: 100, range: 20, ct: 9, n: 2, dur: 14, fx: [{ k: 'crit', ch: 30, v: 1.5 }], animStyle: { m: 'summon', v: 'swarm', n: 2, tn: 1, bp: 'flower' }, desc: '使い魔を2体呼び出し、14秒間敵を追わせる。30%で急所に当たり1.5倍' });
M({ id: 'dar_45', name: 'カースボム', type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, fx: [{ k: 'curse', ch: 60, t: 5, v: 5 }], animStyle: { m: 'fall', v: 'curse', sp: 0.9, n: 5, tn: 2, bp: 'dome' }, desc: '狙った地点の上空から闇の砲弾を落とし、半径4.5mを押しつぶす。60%でのろい状態に(5秒・毎秒5ダメージ)' });
M({ id: 'dar_46', name: 'サイレンス', type: 'dark', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 14, dur: 4.5, maxTargets: 3, cone: 0.6, fx: [{ k: 'strip' }], animStyle: { m: 'bind', v: 'shadow', sp: 1.1, n: 3, bp: 'shards' }, desc: '前方の敵を最大3体、影で縛って4.5秒動けなくする。相手のバフとバリアを剥がす' });
M({ id: 'dar_47', name: 'ウィークネスフレア', type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 92, range: 18, ct: 17, radius: 4.6, dur: 6.4, tick: 0.5, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }, { k: 'atkDown', ch: 30, t: 4, v: 0.85 }], animStyle: { m: 'field', v: 'mist', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '闇の陣を半径4.6mに6.4秒展開し、中の敵に継続ダメージ。30%で相手の防御を4秒下げる。30%で相手の攻撃系能力を4秒下げる' });
M({ id: 'dar_48', name: 'ライフドレイン', type: 'dark', cat: 'support', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, pull: 3.9, fx: [{ k: 'drain', v: 50 }], animStyle: { m: 'field', v: 'vortex', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '闇の陣を半径4.8mに7.1秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。与えたダメージの50%を吸収して回復' });
M({ id: 'dar_49', name: 'ナイトメアバインド', type: 'dark', cat: 'support', rank: 'S', kind: 'freeze', power: 60, range: 14, ct: 28, dur: 5.2, maxTargets: 3, cone: 0.6, fx: [{ k: 'curse', t: 4, v: 5 }], animStyle: { m: 'bind', v: 'chain', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'shards' }, desc: '前方の敵を最大3体、影で縛って5.2秒動けなくする。命中するとのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'dar_50', name: 'ナイトサモン', type: 'dark', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, fx: [{ k: 'bleed', ch: 30, t: 3, v: 5 }], animStyle: { m: 'summon', v: 'spirit', sp: 0.9, n: 5, tn: 2, bp: 'flower', u: 1 }, desc: '使い魔を5体呼び出し、20秒間敵を追わせる。30%で出血状態に(3秒・毎秒5ダメージ)（闇騎士召喚）' });

// ======================== moves/10_ghost.js ========================
/* =====================================================================
 * ゴースト (ghost) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'gho_01', name: 'したでなめる', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, fx: [{ k: 'para', ch: 30, t: 2 }], animStyle: { m: 'slash', v: 'x', sc: 0.7, n: 3, tn: 2, bp: 'x' }, desc: '霊気で3連撃を浴びせる。30%でまひさせ、2秒動きを鈍らせる' });
M({ id: 'gho_02', name: 'おどろかす', type: 'ghost', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 39, range: 5.5, ct: 4, dash: 13.2, kb: 6, quick: true, fx: [{ k: 'flinch', ch: 40 }], animStyle: { m: 'rush', v: 'charge', sc: 1.05, n: 3, bp: 'ring' }, desc: '霊の力をまとった体当たりで約7.3m突っ込む。予備動作なしで即座に出る。40%でひるませる' });
M({ id: 'gho_03', name: 'かげうち', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 44, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, quick: true, fin: 0.4, animStyle: { m: 'slash', v: 'x', sc: 1.05, n: 3, bp: 'x' }, desc: '影で3連撃を浴びせる。予備動作なしで即座に出る。最後の一撃に威力の40%を込める' });
M({ id: 'gho_04', name: 'シャドーパンチ', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.2, ct: 5, hits: 2, gap: 0.2, kb: 6, fin: 0.4, fx: [{ k: 'crit', v: 1.2 }], animStyle: { m: 'impact', v: 'punch', sp: 0.95, n: 2, bp: 'star' }, desc: '霊の拳で2連打を叩き込む。最後の一撃に威力の40%を込める。必ず急所に当たり1.2倍' });
M({ id: 'gho_05', name: 'ホネブーメラン', type: 'ghost', cat: 'phys', rank: 'B', kind: 'bolt', power: 60, range: 22, ct: 7, speed: 21.5, kb: 5, boom: true, animStyle: { m: 'orb', v: 'spinner', sc: 0.95, n: 5, tn: 2, bp: 'ring' }, desc: '霊の骨を投げ放つ。弧を描いて手元に戻り、往路と復路で2回当たる' });
M({ id: 'gho_06', name: 'シャドークロー', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'crit', ch: 35, v: 1.5 }], animStyle: { m: 'slash', v: 'claw', sp: 1.05, sc: 0.95, n: 3, bp: 'x' }, desc: '霊の爪で3回引き裂く。最後の一撃に威力の40%を込める。35%で急所に当たり1.5倍' });
M({ id: 'gho_07', name: 'ゆうれいのて', type: 'ghost', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, fx: [{ k: 'pull', v: 7 }], animStyle: { m: 'rush', v: 'charge', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '霊の力をまとった体当たりで約7.8m突っ込む。相手を手元へ引き寄せる' });
M({ id: 'gho_08', name: 'かげぬい', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, fx: [{ k: 'slow', t: 2, v: 0.6 }], animStyle: { m: 'slash', v: 'crescent', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'x' }, desc: '影で4連撃を浴びせる。命中すると2秒鈍足にする' });
M({ id: 'gho_09', name: 'ゆうれいぎり', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'curse', ch: 25, t: 4, v: 5 }], animStyle: { m: 'slash', v: 'arc', sc: 1.05, n: 3, bp: 'x' }, desc: '霊の刃で3連続で斬りつける。最後の一撃に威力の40%を込める。25%でのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gho_10', name: 'シャドーボーン', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 83, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, fin: 0.4, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'slash', v: 'x', sp: 0.9, sc: 0.95, n: 3, bp: 'x' }, desc: '霊の骨で3連撃を浴びせる。最後の一撃に威力の40%を込める。30%で相手の防御を4秒下げる' });
M({ id: 'gho_11', name: 'ソウルリープ', type: 'ghost', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.5, ct: 9, dash: 15.6, kb: 7, back: true, fx: [{ k: 'drain', v: 25 }], animStyle: { m: 'rush', v: 'charge', sp: 0.9, n: 5, tn: 2, bp: 'ring' }, desc: '霊の力をまとった体当たりで約8.6m突っ込む。攻撃後すぐ後ろへ跳び退く。与えたダメージの25%を吸収して回復' });
M({ id: 'gho_12', name: 'ゴーストダイブ', type: 'ghost', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, fx: [{ k: 'strip' }], animStyle: { m: 'impact', v: 'crater', sp: 0.9, sc: 0.95, n: 3, sh: 1, bp: 'star' }, desc: '高く跳び上がって霊の力を叩きつけ、半径5.6mに衝撃波を起こす。相手のバフとバリアを剥がす' });
M({ id: 'gho_13', name: 'ファントムスラッシュ', type: 'ghost', cat: 'phys', rank: 'A', kind: 'combo', power: 95, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, spin: true, fx: [{ k: 'curse', ch: 20, t: 3, v: 5 }], animStyle: { m: 'impact', v: 'punch', n: 4, tn: 1, bp: 'star' }, desc: '霊の刃で自分の周りを4回転し、全方向を攻撃する。20%でのろい状態に(3秒・毎秒5ダメージ)' });
M({ id: 'gho_14', name: 'スピリットファング', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 110, range: 6.5, ct: 14, dash: 15.5, kb: 8, fx: [{ k: 'drain', v: 35 }], animStyle: { m: 'rush', v: 'charge', sp: 1.1, n: 3, bp: 'ring' }, desc: '霊の牙を剥いて約8.5m飛びかかる。与えたダメージの35%を吸収して回復' });
M({ id: 'gho_15', name: 'れいじゅうのいちげき', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 114, range: 6.7, ct: 16, dash: 16, kb: 8, fx: [{ k: 'execute', v: 1.5 }], animStyle: { m: 'rush', v: 'charge', sc: 1.05, n: 3, tn: 1, bp: 'ring' }, desc: '霊の力をまとった体当たりで約8.8m突っ込む。HPが半分以下の相手には威力1.5倍' });
M({ id: 'gho_16', name: 'ゴーストブースト', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 118, range: 7, ct: 17, dash: 16.6, kb: 8, quick: true, fx: [{ k: 'selfBuff', s: 'spd', v: 1.3, t: 5 }], animStyle: { m: 'rush', v: 'comet', sp: 1.7, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '霊の力をまとった体当たりで約9.1m突っ込む。予備動作なしで即座に出る。命中すると自分の素早さが5秒上がる' });
M({ id: 'gho_17', name: 'ポルターガイスト', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 130, range: 3.7, ct: 22, hits: 4, gap: 0.18, kb: 9, fin: 0.4, fx: [{ k: 'hex', v: 1.8 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.1, n: 4, bp: 'x' }, desc: '霊気で4連撃を浴びせる。最後の一撃に威力の40%を込める。状態異常の相手には威力1.8倍' });
M({ id: 'gho_18', name: '呪いのツメ', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 140, range: 3.9, ct: 25, hits: 6, gap: 0.16, kb: 9, fin: 0.4, fx: [{ k: 'curse', ch: 40, t: 5, v: 5 }], animStyle: { m: 'slash', v: 'claw', sc: 1.05, n: 6, bp: 'x' }, desc: '霊の爪で6回引き裂く。最後の一撃に威力の40%を込める。40%でのろい状態に(5秒・毎秒5ダメージ)' });
M({ id: 'gho_19', name: 'リーパーサイズ', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 157, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, spin: true, fx: [{ k: 'execute', v: 1.6 }], animStyle: { m: 'slash', v: 'crescent', sp: 1.05, n: 5, tn: 2, bp: 'x' }, desc: '霊の大鎌で自分の周りを5回転し、全方向を攻撃する。HPが半分以下の相手には威力1.6倍' });
M({ id: 'gho_20', name: 'デスストライク', type: 'ghost', cat: 'phys', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, animStyle: { m: 'ultimate', v: 'scythe', sc: 1.05, n: 3, sh: 1, bp: 'dome', u: 1 }, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺）' });
M({ id: 'gho_21', name: 'あやしいかぜ', type: 'ghost', cat: 'spec', rank: 'C', kind: 'beam', power: 34, range: 24, ct: 3, width: 2, windup: 0.4, pierce: true, kb: 7, fx: [{ k: 'selfBuff', s: 'all', v: 1.1, t: 6 }], animStyle: { m: 'breath', v: 'wind', sp: 1.05, n: 5, tn: 2, bp: 'spiral' }, desc: '霊の風を前方へ扇状に吹き付け、直線上の敵をまとめて捉える。命中すると自分の全能力が6秒上がる' });
M({ id: 'gho_22', name: 'ぶきみなうめき', type: 'ghost', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 20, kb: 5, fx: [{ k: 'slow', t: 3, v: 0.6 }], animStyle: { m: 'orb', v: 'ball', sp: 1.1, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '霊の声を高速で撃ち出す。命中すると3秒鈍足にする' });
M({ id: 'gho_23', name: 'エクトプラズム弾', type: 'ghost', cat: 'spec', rank: 'C', kind: 'homing', power: 44, range: 22, ct: 4, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'curse', ch: 25, t: 4, v: 5 }], animStyle: { m: 'orb', v: 'seek', sc: 1.05, n: 2, bp: 'ring' }, desc: '敵を追いかける霊の弾を2発放つ。25%でのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gho_24', name: 'ナイトヘッド', type: 'ghost', cat: 'spec', rank: 'C', kind: 'homing', power: 49, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'pierceDef', v: 50 }], animStyle: { m: 'orb', v: 'wisp', sp: 1.05, n: 2, tn: 2, bp: 'ring' }, desc: '敵を追いかける霊のエネルギー弾を2発放つ。相手の防御を50%無視する' });
M({ id: 'gho_25', name: 'ひとだま', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 57, range: 23, ct: 7, n: 2, speed: 14, turn: 3.5, fx: [{ k: 'curse', ch: 20, t: 3, v: 5 }], animStyle: { m: 'orb', v: 'wisp', sp: 1.1, sc: 0.7, n: 2, tn: 1, bp: 'ring' }, desc: '敵を追いかける鬼火を2発放つ。20%でのろい状態に(3秒・毎秒5ダメージ)' });
M({ id: 'gho_26', name: 'たたりめ', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 60, range: 23, ct: 7, n: 1, speed: 14, turn: 3.5, fx: [{ k: 'hex', v: 2 }], animStyle: { m: 'orb', v: 'seek', sp: 0.9, sc: 0.95, n: 1, bp: 'ring' }, desc: '敵を追いかける霊気を1発放つ。状態異常の相手には威力2倍' });
M({ id: 'gho_27', name: 'ひゃっきやこう', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 58, range: 23, ct: 8, n: 2, speed: 14, turn: 3.5, fx: [{ k: 'curse', ch: 20, t: 3, v: 5 }, { k: 'hex', v: 1.4 }], animStyle: { m: 'orb', v: 'ball', sp: 1.05, sc: 1.05, n: 2, tn: 1, bp: 'ring' }, desc: '敵を追いかける霊気を2発放つ。20%でのろい状態に(3秒・毎秒5ダメージ)。状態異常の相手には威力1.4倍' });
M({ id: 'gho_28', name: 'ボーンアロー', type: 'ghost', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, fx: [{ k: 'defDown', ch: 30, t: 4, v: 0.8 }], animStyle: { m: 'orb', v: 'shard', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '霊の骨を撃ち込み、着弾点で半径2.6mの爆発を起こす。30%で相手の防御を4秒下げる' });
M({ id: 'gho_29', name: 'シャドーボール', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 71, range: 23, ct: 8, n: 2, speed: 14, turn: 3.5, fx: [{ k: 'atkDown', ch: 25, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'ball', sp: 1.1, sc: 0.95, n: 2, tn: 1, bp: 'ring' }, desc: '敵を追いかける霊の球を2発放つ。25%で相手の攻撃系能力を4秒下げる' });
M({ id: 'gho_30', name: 'たましいすい', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 65, range: 23, ct: 9, n: 3, speed: 14, turn: 3.5, fx: [{ k: 'drain', v: 60 }], animStyle: { m: 'multi', v: 'swarm', sp: 0.95, sc: 1.05, n: 3, tn: 2, bp: 'shards' }, desc: '敵を追いかける魂を3発放つ。与えたダメージの60%を吸収して回復' });
M({ id: 'gho_31', name: 'スピリットレイ', type: 'ghost', cat: 'spec', rank: 'B', kind: 'beam', power: 81, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'chain', n: 2, v: 40 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, n: 3, bp: 'dome' }, desc: '霊の光線を一直線に撃ち抜く(幅1.6m)。近くの別の敵2体にも威力40%で連鎖する' });
M({ id: 'gho_32', name: 'れいこんのうた', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'atkDown', ch: 40, t: 4, v: 0.85 }], animStyle: { m: 'breath', v: 'sonic', sc: 1.05, n: 3, bp: 'spiral' }, desc: '霊の音波を前方へ扇状に放ち、直線上の敵をまとめて捉える。40%で相手の攻撃系能力を4秒下げる' });
M({ id: 'gho_33', name: 'ゴーストレーザー', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, fx: [{ k: 'pierceDef', v: 35 }], animStyle: { m: 'beam', v: 'laser', sp: 1.1, sc: 1.05, n: 5, tn: 2, bp: 'dome' }, desc: '霊の光線を一直線に撃ち抜く(幅1.5m)。相手の防御を35%無視する' });
M({ id: 'gho_34', name: 'れいきのうず', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, fx: [{ k: 'pull', v: 7 }], animStyle: { m: 'beam', v: 'spiral', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'spiral' }, desc: '霊気を一直線に撃ち抜く(幅1.6m)。相手を手元へ引き寄せる' });
M({ id: 'gho_35', name: 'バンシーシャウト', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 111, range: 28, ct: 16, width: 2.5, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'flinch', ch: 30 }], animStyle: { m: 'breath', v: 'sonic', sp: 1.05, sc: 0.95, n: 3, bp: 'spiral' }, desc: '霊の音波を前方へ扇状に放ち、直線上の敵をまとめて捉える。30%でひるませる' });
M({ id: 'gho_36', name: 'ネクロパルス', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 118, range: 28, ct: 17, width: 2.6, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'curse', ch: 30, t: 4, v: 5 }], animStyle: { m: 'beam', v: 'wave', sp: 0.9, sc: 1.05, n: 4, tn: 1, bp: 'dome' }, desc: '幅2.6mの霊の波動を放ち、一直線上の敵をまとめて貫く。30%でのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gho_37', name: 'ファントムノヴァ', type: 'ghost', cat: 'spec', rank: 'S', kind: 'bolt', power: 133, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, fx: [{ k: 'hex', v: 1.8 }], animStyle: { m: 'orb', v: 'bomb', sp: 1.1, n: 3, bp: 'dome' }, desc: '霊のエネルギー弾を撃ち込み、着弾点で半径3.1mの爆発を起こす。状態異常の相手には威力1.8倍' });
M({ id: 'gho_38', name: 'アンダーワールド波', type: 'ghost', cat: 'spec', rank: 'S', kind: 'beam', power: 154, range: 30, ct: 25, width: 2.6, windup: 0.5, pierce: true, kb: 7, fx: [{ k: 'drain', v: 35 }], animStyle: { m: 'beam', v: 'wave', sp: 0.95, sc: 1.35, n: 5, tn: 2, sh: 1, bp: 'dome' }, desc: '幅2.6mの霊の波動を放ち、一直線上の敵をまとめて貫く。与えたダメージの35%を吸収して回復' });
M({ id: 'gho_39', name: 'ソウルバースト', type: 'ghost', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, fx: [{ k: 'curse', ch: 40, t: 5, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sc: 0.95, n: 5, tn: 2, bp: 'dome' }, desc: '魂を撃ち込み、着弾点で半径3.4mの爆発を起こす。40%でのろい状態に(5秒・毎秒5ダメージ)' });
M({ id: 'gho_40', name: 'レクイエムキャノン', type: 'ghost', cat: 'spec', rank: 'SS', kind: 'bolt', power: 351, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, fx: [{ k: 'hex', v: 2 }, { k: 'curse', ch: 40, t: 5, v: 5 }], animStyle: { m: 'orb', v: 'bomb', sc: 0.95, n: 5, tn: 2, bp: 'ring', u: 1 }, desc: '霊の砲弾を撃ち込み、着弾点で半径6.5mの爆発を起こす。状態異常の相手には威力2倍。40%でのろい状態に(5秒・毎秒5ダメージ)' });
M({ id: 'gho_41', name: 'コンフューズライト', type: 'ghost', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, fx: [{ k: 'atkDown', ch: 40, t: 4, v: 0.85 }], animStyle: { m: 'orb', v: 'wisp', sp: 1.1, n: 2, bp: 'ring' }, desc: '敵を追いかける霊気を2発放つ。40%で相手の攻撃系能力を4秒下げる' });
M({ id: 'gho_42', name: 'ファントムハンド', type: 'ghost', cat: 'support', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, pull: 3, fx: [{ k: 'curse', ch: 20, t: 3, v: 5 }], animStyle: { m: 'field', v: 'vortex', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '霊の陣を半径3.6mに5秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。20%でのろい状態に(3秒・毎秒5ダメージ)' });
M({ id: 'gho_43', name: 'ファントムベール', type: 'ghost', cat: 'support', rank: 'B', kind: 'barrier', power: 80, range: 0, ct: 7, dur: 7.2, reflect: 40, animStyle: { m: 'field', v: 'shield', sp: 1.05, sc: 0.95, n: 3, bp: 'ring' }, desc: '霊の障壁を7.2秒まとい、受けるダメージを吸収する。障壁が吸収したダメージの40%を相手に跳ね返す' });
M({ id: 'gho_44', name: 'ディメンションワープ', type: 'ghost', cat: 'support', rank: 'B', kind: 'warp', power: 0, range: 14, ct: 9, rear: true, animStyle: { m: 'rush', v: 'phase', sp: 1.1, n: 3, bp: 'ring' }, desc: '視線と逆方向へ最大14m瞬間移動する(一瞬無敵)' });
M({ id: 'gho_45', name: 'グラッジチェーン', type: 'ghost', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 12, dur: 4.5, maxTargets: 3, cone: 0.6, fx: [{ k: 'curse', t: 5, v: 5 }], animStyle: { m: 'bind', v: 'chain', sp: 0.95, n: 3, bp: 'shards' }, desc: '前方の敵を最大3体、鎖で縛って4.5秒動けなくする。命中するとのろい状態に(5秒・毎秒5ダメージ)' });
M({ id: 'gho_46', name: 'ポルターガイスト陣', type: 'ghost', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 14, radius: 4.4, dur: 6.4, tick: 0.5, fx: [{ k: 'flinch', ch: 15 }], animStyle: { m: 'field', v: 'curse', sp: 0.9, sc: 0.95, n: 3, bp: 'ring' }, desc: '霊の陣を半径4.4mに6.4秒展開し、中の敵に継続ダメージ。15%でひるませる' });
M({ id: 'gho_47', name: 'ソウルイーター', type: 'ghost', cat: 'support', rank: 'A', kind: 'zone', power: 92, range: 18, ct: 17, radius: 4.6, dur: 6.4, tick: 0.5, pull: 3.6, fx: [{ k: 'drain', v: 60 }], animStyle: { m: 'field', v: 'vortex', sp: 0.95, sc: 0.95, n: 4, tn: 1, bp: 'ring' }, desc: '霊の陣を半径4.6mに6.4秒展開し、中の敵に継続ダメージ。中心へ引きずり込む。与えたダメージの60%を吸収して回復' });
M({ id: 'gho_48', name: 'デスリンク', type: 'ghost', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, fx: [{ k: 'curse', ch: 30, t: 4, v: 5 }], animStyle: { m: 'field', v: 'curse', sp: 1.05, sc: 1.05, n: 4, tn: 1, bp: 'ring' }, desc: '霊の陣を半径4.8mに7.1秒展開し、中の敵に継続ダメージ。30%でのろい状態に(4秒・毎秒5ダメージ)' });
M({ id: 'gho_49', name: 'スピリットサモン', type: 'ghost', cat: 'support', rank: 'S', kind: 'summon', power: 261, range: 20, ct: 28, n: 4, dur: 18, fx: [{ k: 'curse', ch: 20, t: 3, v: 5 }], animStyle: { m: 'summon', v: 'spirit', sp: 0.95, sc: 1.05, n: 4, tn: 2, bp: 'flower' }, desc: '使い魔を4体呼び出し、18秒間敵を追わせる。20%でのろい状態に(3秒・毎秒5ダメージ)' });
M({ id: 'gho_50', name: 'レクイエムカウント', type: 'ghost', cat: 'support', rank: 'SS', kind: 'skyfall', power: 390, range: 34, ct: 42, radius: 6, rain: 9, delay: 1.4, height: 22, stagger: 0.18, kb: 8, fx: [{ k: 'curse', ch: 40, t: 5, v: 5 }], animStyle: { m: 'fall', v: 'curse', sc: 1.05, n: 9, sh: 1, bp: 'dome', u: 1 }, desc: '狙った一帯に霊気を9発降り注がせる。40%でのろい状態に(5秒・毎秒5ダメージ)' });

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

var UI_FILTERS = ['all'].concat(TYPE_IDS).concat(['phys', 'spec', 'atkMagic', 'support', 'r:SS', 'r:S', 'r:A', 'r:B', 'r:C']);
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
  if (f.indexOf('r:') === 0) return 'ランク' + f.slice(2);
  return f;
};

/* ---------------------------------------------------------------------
 * 技の検索・絞り込み (ショップ/チャット/ホットバー共通)
 *   f = { type:'all'|タイプID, cat:'all'|cat, rank:'all'|ランク, fx:効果グループ番号, sort:並び順番号, q:'検索語 (空白区切りでAND)' }
 * ------------------------------------------------------------------- */
var MoveFind = {};
MoveFind.CAT_OPTS = [['all', '全分類'], ['phys', '物理'], ['spec', '特殊'], ['atkMagic', '攻撃魔法'], ['support', '補助魔法']];
MoveFind.RANK_OPTS = ['all', 'SS', 'S', 'A', 'B', 'C'];
MoveFind.FX_GROUPS = [
  { name: '全ての効果' },
  { name: '状態異常(やけど/どく/のろい/出血/まひ/こおり/鈍足/ひるみ)', ks: ['burn', 'poison', 'curse', 'bleed', 'para', 'frost', 'slow', 'flinch'] },
  { name: '能力ダウン・強化解除', ks: ['defDown', 'atkDown', 'strip', 'steal'] },
  { name: '吸収・回復', ks: ['drain', 'heal'], kinds: ['healZone'] },
  { name: '威力アップ条件(急所/とどめ/たたり/倍返し/防御貫通…)', ks: ['crit', 'execute', 'hex', 'revenge', 'desperate', 'pierceDef', 'foul', 'speedy', 'gyro', 'stored', 'recoil'] },
  { name: '位置操作(引き寄せ/打ち上げ/連鎖/全周囲/ブーメラン)', ks: ['pull', 'launch', 'chain', 'spin', 'boom', 'fan'] },
  { name: '機動(先制/ヒット&アウェイ/ワープ)', ks: ['quick', 'back', 'rear'], kinds: ['warp'] },
  { name: '防御・妨害(バリア/反射/拘束/能力アップ)', ks: ['reflect', 'selfBuff'], kinds: ['barrier', 'freeze', 'buff'] },
  { name: '範囲・設置(陣/落下/召喚/貫通ビーム)', kinds: ['zone', 'skyfall', 'summon'], pierce: true }
];
MoveFind.SORTS = ['ランクが高い順', '威力が高い順', 'CTが短い順', '名前順', '図鑑番号順'];

MoveFind.fxMatch = function (mv, gi) {
  var g = MoveFind.FX_GROUPS[gi || 0];
  if (!g || (!g.ks && !g.kinds && !g.pierce)) return true;
  var i;
  if (g.ks) {
    for (i = 0; i < g.ks.length; i++) if (mv[g.ks[i]] || HitFx.has(mv, g.ks[i])) return true;
  }
  if (g.kinds && g.kinds.indexOf(mv.kind) >= 0) return true;
  if (g.pierce && mv.kind === 'beam' && mv.pierce) return true;
  return false;
};

/* 検索語1つ: タイプ名/ID・分類名・ランク・効果名 なら構造で、それ以外は 名前/説明/効果 の部分一致 */
MoveFind.token = function (mv, tok) {
  if (!tok) return true;
  var T = TYPE_BY_ID[mv.type], up = tok.toUpperCase();
  if (TYPE_BY_ID[tok] || TYPES.some(function (t) { return t.name === tok; })) return mv.type === tok || T.name === tok;
  if (CATS[tok]) return mv.cat === tok;
  if (tok === '魔法') return CATS[mv.cat].magic;
  for (var c in CATS) if (CATS[c].name === tok) return mv.cat === c;
  if (tok === '補助' || tok === 'サポート') return mv.cat === 'support';
  if (RANKS[up] && /^(SS|S|A|B|C)$/.test(up)) return mv.rank === up;
  if (tok === '所持' || tok === '未所持') return true;    // 呼び出し側で処理
  return mv.name.indexOf(tok) >= 0 || mv.desc.indexOf(tok) >= 0 || HitFx.text(mv).indexOf(tok) >= 0 || mv.id === tok;
};

MoveFind.sort = function (list, si) {
  var R = function (m) { return RANK_ORDER.indexOf(m.rank); }, pw = function (m) { return m.kind === 'ohko' ? 9999 : m.power; };
  var idx = function (m) { return Moves.list.indexOf(m); };
  var fns = [
    function (a, b) { return R(b) - R(a) || pw(b) - pw(a) || idx(a) - idx(b); },
    function (a, b) { return pw(b) - pw(a) || idx(a) - idx(b); },
    function (a, b) { return a.ct - b.ct || R(b) - R(a) || idx(a) - idx(b); },
    function (a, b) { return a.name < b.name ? -1 : (a.name > b.name ? 1 : idx(a) - idx(b)); },
    function (a, b) { return idx(a) - idx(b); }
  ];
  return list.sort(fns[si || 0] || fns[0]);
};

/* pool: 技定義の配列 */
MoveFind.run = function (pool, f) {
  f = f || {};
  var toks = String(f.q || '').replace(/　/g, ' ').trim().split(/\s+/).filter(function (x) { return !!x; });
  var out = pool.filter(function (mv) {
    if (!mv) return false;
    if (f.type && f.type !== 'all' && mv.type !== f.type) return false;
    if (f.cat && f.cat !== 'all' && mv.cat !== f.cat) return false;
    if (f.rank && f.rank !== 'all' && mv.rank !== f.rank) return false;
    if (!MoveFind.fxMatch(mv, f.fx)) return false;
    for (var i = 0; i < toks.length; i++) if (!MoveFind.token(mv, toks[i])) return false;
    return true;
  });
  return MoveFind.sort(out, f.sort);
};

/* プレイヤーのショップ絞り込み状態 */
MoveFind.of = function (P) {
  var u = P.ui;
  return { type: u.mvType || P.type, cat: u.mvCat || 'all', rank: u.mvRank || 'all', fx: u.mvFx || 0, sort: u.mvSort || 0, q: u.mvQuery || '' };
};
MoveFind.describe = function (f) {
  var out = [];
  out.push(f.type === 'all' ? '全タイプ' : TYPE_BY_ID[f.type].name);
  if (f.cat !== 'all') out.push(CATS[f.cat].name);
  if (f.rank !== 'all') out.push('ランク' + f.rank);
  if (f.fx) out.push(MoveFind.FX_GROUPS[f.fx].name.split('(')[0]);
  if (f.q) out.push('「' + f.q + '」');
  return out.join(' / ');
};

/* 技名・ID・部分一致から技を1つ特定(所持技を優先) */
MoveFind.resolve = function (P, s) {
  if (!s) return null;
  if (Moves.byId[s]) return Moves.byId[s];
  var own = function (m) { return P && P.moves.indexOf(m.id) >= 0; };
  var ex = Moves.list.filter(function (m) { return m.name === s; });
  if (ex.length) return ex.filter(own)[0] || ex[0];
  var part = Moves.list.filter(function (m) { return m.name.indexOf(s) >= 0; });
  var po = part.filter(own);
  if (po.length === 1) return po[0];
  if (part.length === 1) return part[0];
  return null;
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
  var tg = HitFx.text(mv);
  var desc = moveLine(mv) + (tg ? ' | 効果: ' + tg : '') + ' | ' + mv.desc + ' | 右クリックで発動';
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
  var q = { type: TYPE_BY_ID[f] ? f : 'all', cat: CATS[f] ? f : 'all', rank: f.indexOf('r:') === 0 ? f.slice(2) : 'all', sort: 0 };
  return MoveFind.run(P.moves.map(function (id) { return Moves.byId[id]; }), q);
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
      mv.desc + (HitFx.text(mv) ? ' | 効果: ' + HitFx.text(mv) : '') + ' | 右クリックで 枠' + (P.ui.target + 1) + ' に装備');
  }
  var cur = P.slots[P.ui.target] ? Moves.byId[P.slots[P.ui.target]].name : '(空)';
  UI.put(P, 5, CFG.ITEM.ui, 1, 'ページ ' + (P.ui.page + 1) + '/' + pages + ' ← 右クリックで次へ', UI.filterName(UI_FILTERS[P.ui.filter]) + ' ' + list.length + '技');
  UI.put(P, 6, CFG.ITEM.ui, 1, '装備先: 枠' + (P.ui.target + 1) + ' [' + cur + '] ← 右クリックで切替', '装備すると次の枠へ自動で進む');
  UI.put(P, 7, CFG.ITEM.ui, 1, '絞り込み: ' + UI.filterName(UI_FILTERS[P.ui.filter]) + ' ← 右クリックで切替', 'タイプ別 / 分類別 / ランク別(高い順に並ぶ)。細かい検索は !search <語>');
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
    '!type <タイプ名>  !moves [語]=所持技  !search <語…>=全技を検索(タイプ/物理・特殊・魔法/ランク/効果名/技名)  !info <技名>  !equip <枠1-5> <技名|ID>  !lobby  !arena',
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

/* 技1つの詳細(チャット) */
UI.printMoveDetail = function (id, mv) {
  var P = Players[id];
  var own = P && P.moves.indexOf(mv.id) >= 0, lv = own ? Lv.get(P, mv.id) : 0;
  var col = TYPE_BY_ID[mv.type].color, tg = HitFx.text(mv);
  A.msg(id, '【' + mv.name + '】 ' + mv.id + ' / ' + TYPE_BY_ID[mv.type].name + '・' + CATS[mv.cat].name + ' / ランク' + mv.rank + (own ? ' / 所持 Lv' + lv : ' / 未所持(ガチャで入手)'), col);
  A.msg(id, (mv.kind === 'ohko' ? '一撃必殺' : ((mv.cat === 'support' && mv.kind !== 'freeze' ? '効果量' : '威力') + mv.power)) + ' / 範囲' + mv.range + ' / CT' + mv.ct + '秒' + (tg ? ' / 効果: ' + tg : ''), '#ffffff');
  A.msg(id, mv.desc, '#cfe8ff');
};

/* 技の一覧/検索結果をチャットに出す。ownedOnly=true で所持技のみ */
UI.printSearch = function (id, query, ownedOnly) {
  var P = Players[id];
  if (!P) return;
  var q = String(query || '').trim(), own = function (m) { return P.moves.indexOf(m.id) >= 0; };
  if (q === 'all') q = '';
  if (/(^|\s)所持(\s|$)/.test(q)) ownedOnly = true;
  var notOwned = /(^|\s)未所持(\s|$)/.test(q);
  var pool = Moves.list.filter(function (m) { return ownedOnly ? own(m) : (notOwned ? !own(m) : true); });
  var list = MoveFind.run(pool, { q: q });
  var head = (ownedOnly ? '所持技' : '全技') + (q ? '「' + q + '」' : '') + ' : ' + list.length + '件';
  if (!list.length) { A.msg(id, head + '  該当なし。例: !search やけど / !search fire A / !search 回復 / !search 先制', '#ff9a9a'); return; }
  A.msg(id, head + (list.length > 10 ? ' (上位10件。語を足して絞り込み: タイプ名・物理/特殊/魔法・ランク・効果名・技名の一部)' : ''), '#ffe070');
  if (!q && list.length > 10) {
    var per = {};
    list.forEach(function (mv) { per[mv.type] = (per[mv.type] || 0) + 1; });
    A.msg(id, TYPE_IDS.map(function (t) { return TYPE_BY_ID[t].name + ':' + (per[t] || 0); }).join('  '), '#cfe8ff');
  }
  list.slice(0, 10).forEach(function (mv) {
    var tg = HitFx.text(mv);
    A.msg(id, (own(mv) ? '✔' : '・') + mv.id + ' ' + moveLine(mv) + (tg ? ' 〔' + tg + '〕' : ''), TYPE_BY_ID[mv.type].color);
  });
  A.msg(id, '詳細: !info <技名>   装備: !equip <枠1-5> <技名 or ID>', '#aaaaaa');
};

UI.printMoves = function (id, filter) { UI.printSearch(id, filter, true); };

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
  else if (cmd === 'moves') UI.printMoves(id, args.join(' ') || 'all');
  else if (cmd === 'search' || cmd === 'find' || cmd === 'dex') {
    if (!args.length) A.msg(id, '使い方: !search <語…>  例: !search やけど / !search ice 物理 / !search A 先制 / !search 所持 回復', '#ff9a9a');
    else UI.printSearch(id, args.join(' '), false);
  }
  else if (cmd === 'info') {
    var im = MoveFind.resolve(P, args.join(' '));
    if (!im) A.msg(id, '技が特定できない: ' + args.join(' ') + '  (!search で探せます)', '#ff9a9a'); else UI.printMoveDetail(id, im);
  }
  else if (cmd === 'equip') {
    var sl = parseInt(args[0], 10) - 1, em = MoveFind.resolve(P, args.slice(1).join(' '));
    if (!(sl >= 0 && sl < CFG.SKILL_SLOTS) || !args[1]) A.msg(id, '使い方: !equip <枠1-5> <技名 or 技ID>  (例: !equip 2 かえんほうしゃ)', '#ff9a9a');
    else if (!UI.editOk(id, '技の編成')) { /* ロビー限定 */ }
    else if (!em) A.msg(id, '技が特定できない: ' + args.slice(1).join(' ') + '  (!search で探せます)', '#ff9a9a');
    else if (!Loadout.equip(P, sl, em.id)) A.msg(id, em.name + ' は未所持です(ガチャで入手)', '#ff9a9a');
    else { A.msg(id, '枠' + (sl + 1) + ' に ' + em.name, '#ffffff'); UI.render(P); UI.shopBuild(P, CFG.SHOP.CAT.moves); }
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
  var tg = HitFx.tags(mv)[0];
  return '[' + mv.rank + ']' + mv.name + (UI._dup[mv.name] > 1 ? '・' + TYPE_BY_ID[mv.type].name + CATS[mv.cat].name : '') +
    ' ' + (mv.kind === 'ohko' ? '必殺' : (mv.cat === 'support' && mv.kind !== 'freeze' ? '効' : '威') + mv.power) + ' CT' + mv.ct + (tg ? ' ' + tg : '');
};
UI.MAX_OPTS = 45;     // ドロップダウン1つの選択肢の上限(送信サイズ対策)
/* 分類・ランクを1つのドロップダウンで */
UI.catRankOpts = function () {
  return MoveFind.CAT_OPTS.map(function (c) { return '分類: ' + c[1]; }).concat(MoveFind.RANK_OPTS.map(function (r) { return 'ランク: ' + (r === 'all' ? '全ランク' : r); }));
};
UI.parseCatRank = function (text) {
  var i;
  for (i = 0; i < MoveFind.CAT_OPTS.length; i++) if (text === '分類: ' + MoveFind.CAT_OPTS[i][1]) return { cat: MoveFind.CAT_OPTS[i][0] };
  for (i = 0; i < MoveFind.RANK_OPTS.length; i++) if (text === 'ランク: ' + (MoveFind.RANK_OPTS[i] === 'all' ? '全ランク' : MoveFind.RANK_OPTS[i])) return { rank: MoveFind.RANK_OPTS[i] };
  return null;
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
    /* 所持技を 検索語/タイプ/分類/ランク/効果 で絞り込み、並べ替えたリスト(最大 UI.MAX_OPTS)から各枠に装備する */
    var mf = MoveFind.of(P);
    var owned = P.moves.map(function (mid) { return Moves.byId[mid]; });
    var fl = MoveFind.run(owned, mf), shown = fl.slice(0, UI.MAX_OPTS);
    var opts = shown.map(UI.moveLabel);
    var fdesc = MoveFind.describe(mf);
    var hitLine = '該当 ' + fl.length + '技' + (fl.length > shown.length ? '(先頭' + shown.length + '件を表示。もっと絞り込んでください)' : '');
    put(C.moves, 'slot_search', {
      image: img, customTitle: '① 検索 : ' + (mf.q ? '「' + mf.q + '」' : '(なし)') + '  → ' + hitLine.split('(')[0], sortPriority: 120, canBuy: true, buyButtonText: '検索',
      description: '技名・説明・効果名で検索(空白区切りでAND)。空欄で「検索」すると解除。\n例: やけど / 回復 / 先制 / 連鎖 / かみなり / 槍 / 全周囲\n現在の絞り込み: ' + fdesc,
      userInput: { type: 'text', placeholderText: '例: やけど 先制' }
    });
    put(C.moves, 'slot_filter', {
      image: img, customTitle: '② タイプ : ' + (mf.type === 'all' ? '全タイプ' : TYPE_BY_ID[mf.type].name), sortPriority: 115, canBuy: true, buyButtonText: '切替',
      description: '表示する技のタイプ。別タイプの技も装備できる(タイプ一致の技は威力1.5倍)',
      userInput: { type: 'dropdown', dropdownOptions: ['全タイプ'].concat(TYPES.map(function (t) { return t.name; })) }
    });
    put(C.moves, 'slot_cat', {
      image: img, customTitle: '③ 分類 : ' + (mf.cat === 'all' ? '全分類' : CATS[mf.cat].name) + ' / ランク : ' + (mf.rank === 'all' ? '全ランク' : mf.rank), sortPriority: 114, canBuy: true, buyButtonText: '切替',
      description: '物理=攻撃 / 特殊=特攻 / 攻撃魔法・補助魔法=魔法 のステータスで威力が決まる。ランクも同時に選べる',
      userInput: { type: 'dropdown', dropdownOptions: UI.catRankOpts() }
    });
    put(C.moves, 'slot_fx', {
      image: img, customTitle: '④ 効果 : ' + MoveFind.FX_GROUPS[mf.fx].name.split('(')[0] + ' / 並び : ' + MoveFind.SORTS[mf.sort], sortPriority: 113, canBuy: true, buyButtonText: '切替',
      description: '追加効果・特徴で絞り込む / 並び順を変える(どちらか一方を選んで「切替」)',
      userInput: { type: 'dropdown', dropdownOptions: MoveFind.FX_GROUPS.map(function (g) { return '効果: ' + g.name; }).concat(MoveFind.SORTS.map(function (x) { return '並び: ' + x; })) }
    });
    put(C.moves, 'slot_reset', {
      image: img, customTitle: '絞り込みを全て解除 (自分のタイプ・ランク順に戻す)', sortPriority: 111, canBuy: true, buyButtonText: '解除',
      description: '現在: ' + fdesc + '\n' + hitLine
    });
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var mv = P.slots[i] ? Moves.byId[P.slots[i]] : null;
      put(C.moves, 'slot_' + i, {
        image: img, customTitle: '枠' + (i + 1) + ' : ' + (mv ? mv.name + ' [' + mv.rank + '] Lv' + Lv.get(P, mv.id) + (HitFx.tags(mv).length ? ' ' + HitFx.tags(mv)[0] : '') : '(空)'), sortPriority: 100 - i, canBuy: opts.length > 0,
        buyButtonText: '装備',
        description: (mv ? moveLine(mv) + (HitFx.text(mv) ? '\n効果: ' + HitFx.text(mv) : '') + '\n' + mv.desc : '技が未設定') +
          '\n↓ [' + fdesc + '] ' + hitLine + ' から選んで「装備」(同じ技が他の枠にあれば入れ替え)' + gate,
        userInput: { type: 'dropdown', dropdownOptions: opts.length ? opts : ['(条件に合う所持技なし: 絞り込みを解除してください)'] }
      });
    }
    var dex = MoveFind.run(Moves.list, mf).slice(0, UI.MAX_OPTS);
    put(C.moves, 'slot_info', {
      image: img, customTitle: '技図鑑 : 詳しく見る (未所持の技も表示)', sortPriority: 50, canBuy: dex.length > 0, buyButtonText: '詳細',
      description: '同じ絞り込み条件で全500技から探す。✔=所持。選ぶと説明・威力・効果をチャットとこの画面に表示\n' + fdesc,
      userInput: { type: 'dropdown', dropdownOptions: dex.length ? dex.map(function (m) { return (P.moves.indexOf(m.id) >= 0 ? '✔' : '・') + UI.moveLabel(m); }) : ['(該当なし)'] }
    });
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
    var u = P.ui;
    if (key === 'slot_search') { u.mvQuery = text.slice(0, 40); res = text ? '「' + u.mvQuery + '」で検索 → ' + MoveFind.run(P.moves.map(function (m) { return Moves.byId[m]; }), MoveFind.of(P)).length + '技' : '検索を解除'; }
    else if (key === 'slot_filter') {
      var ftid = text === '全タイプ' ? 'all' : null;
      TYPES.forEach(function (T) { if (T.name === text) ftid = T.id; });
      if (ftid) { u.mvType = ftid; res = (ftid === 'all' ? '全タイプ' : TYPE_BY_ID[ftid].name + 'タイプ') + 'の技を表示'; } else res = 'タイプを選んでください';
    }
    else if (key === 'slot_cat') {
      var cr = UI.parseCatRank(text);
      if (!cr) res = '分類/ランクを選んでください';
      else { if (cr.cat) u.mvCat = cr.cat; if (cr.rank) u.mvRank = cr.rank; res = '絞り込み: ' + MoveFind.describe(MoveFind.of(P)); }
    }
    else if (key === 'slot_fx') {
      var fi = -1, si = -1;
      MoveFind.FX_GROUPS.forEach(function (g, gi) { if ('効果: ' + g.name === text) fi = gi; });
      MoveFind.SORTS.forEach(function (x, xi) { if ('並び: ' + x === text) si = xi; });
      if (fi >= 0) { u.mvFx = fi; res = '効果で絞り込み: ' + MoveFind.FX_GROUPS[fi].name; }
      else if (si >= 0) { u.mvSort = si; res = '並び順: ' + MoveFind.SORTS[si]; }
      else res = '効果か並び順を選んでください';
    }
    else if (key === 'slot_reset') { u.mvType = null; u.mvCat = 'all'; u.mvRank = 'all'; u.mvFx = 0; u.mvSort = 0; u.mvQuery = ''; res = '絞り込みを解除した'; }
    else if (key === 'slot_info') {
      var dm = null, lab = text.replace(/^[✔・]/, '');
      for (i = 0; i < Moves.list.length; i++) if (UI.moveLabel(Moves.list[i]) === lab) dm = Moves.list[i];
      if (!dm) res = '技をリストから選んでください';
      else { UI.printMoveDetail(id, dm); res = dm.name + ' : ' + dm.desc + (HitFx.text(dm) ? ' 〔' + HitFx.text(dm) + '〕' : ''); }
    }
    else if (!UI.editOk(id, '技の編成')) res = 'ロビーで変更してください';
    else if (key === 'slot_default') { Loadout.setDefault(P); res = '標準編成に戻した'; }
    else if (key.indexOf('slot_') === 0) {
      var slot = parseInt(key.slice(5), 10), found = null;
      for (i = 0; i < P.moves.length; i++) if (Moves.byId[P.moves[i]] && UI.moveLabel(Moves.byId[P.moves[i]]) === text) found = P.moves[i];
      if (!(slot >= 0 && slot < CFG.SKILL_SLOTS)) res = '不明な枠';
      else if (!found) res = '技をリストから選んでください';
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
