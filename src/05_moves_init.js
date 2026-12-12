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
