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
