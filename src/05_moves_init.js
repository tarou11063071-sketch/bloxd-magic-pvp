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

/* build.js が出力時に技表を圧縮した場合の展開関数(src/ のままなら使われない)。
 *   T = 共通の名前表 { c:分類, k:挙動型, m:モチーフ, b:炸裂パターン, f:追加効果 }
 *   1行 = [名前, 分類#, ランク, 挙動型#, 威力, 射程, CT, {その他パラメータ}, 追加効果[[種類#,ch,t,v,n,s]] | 0, 演出[m#,v,sp,sc,n,tn,sh,bp#,u], 説明]
 *   id は 略称_通し番号(01〜) に戻す。展開結果はビルド時に元の定義と完全一致することを検証している */
function MP(type, pre, T, rows) {
  var FXK = ['ch', 't', 'v', 'n', 's'], AK = ['v', 'sp', 'sc', 'n', 'tn', 'sh', 'bp', 'u'];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], q;
    var d = { id: pre + '_' + (i < 9 ? '0' : '') + (i + 1), name: r[0], type: type, cat: T.c[r[1]], rank: r[2], kind: T.k[r[3]],
              power: r[4], range: r[5], ct: r[6] };
    for (q in r[7]) d[q] = r[7][q];
    if (r[8]) {
      d.fx = r[8].map(function (f) {
        var o = { k: T.f[f[0]] };
        for (var j = 0; j < FXK.length; j++) if (f[j + 1] !== undefined && f[j + 1] !== null) o[FXK[j]] = f[j + 1];
        return o;
      });
    }
    var a = r[9], st = { m: T.m[a[0]] };
    for (var j2 = 0; j2 < AK.length; j2++) {
      var v = a[j2 + 1];
      if (v === undefined || v === null) continue;
      st[AK[j2]] = AK[j2] === 'bp' ? T.b[v] : v;
    }
    d.animStyle = st;
    d.desc = r[10];
    M(d);
  }
}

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
