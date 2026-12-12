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

/* ------------------- S ランク(ガチャ専用・計7技) ------------------- */
M({ id: 'n_judge',  name: 'ジャッジメントエッジ', type: 'normal',   cat: 'phys',     rank: 'S', kind: 'combo',     power: 165, range: 4,  ct: 22, hits: 6, gap: 0.15, lunge: 4, kb: 9,
    desc: '裁きの刃で6連斬り' });
M({ id: 'e_rail',   name: 'レールカノン',         type: 'electric', cat: 'spec',     rank: 'S', kind: 'beam',      power: 210, range: 30, ct: 25, width: 1.6, windup: 0.4, kb: 10,
    desc: '超高電圧の閃光で一直線に貫く' });
M({ id: 'w_tide',   name: 'タイダル・ドミニオン', type: 'water',    cat: 'atkMagic', rank: 'S', kind: 'zone',      power: 170, range: 20, ct: 24, radius: 5.5, dur: 7, tick: 0.5,
    desc: '大海の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'd_abyss',  name: 'アビス・コラプス',     type: 'dark',     cat: 'atkMagic', rank: 'S', kind: 'zone',      power: 190, range: 20, ct: 27, radius: 5, dur: 6, tick: 0.5, pull: 4,
    desc: '深淵を開き、敵を引き込んで継続ダメージ' });
M({ id: 's_dome',   name: 'フォートレス・ドーム', type: 'steel',    cat: 'support',  rank: 'S', kind: 'barrier',   power: 260, range: 0,  ct: 22, dur: 10,
    desc: '要塞の障壁で超大ダメージを吸収' });
M({ id: 'g_yggdra', name: 'ユグドラシルの恵み',   type: 'grass',    cat: 'support',  rank: 'S', kind: 'healZone',  power: 200, range: 5,  ct: 24, radius: 5, dur: 10, tick: 0.6,
    desc: '世界樹の癒やしで広範囲を長時間回復' });
M({ id: 'gh_requiem', name: 'レクイエム・サモン', type: 'ghost',    cat: 'support',  rank: 'S', kind: 'summon',    power: 150, range: 22, ct: 26, n: 5, dur: 16,
    desc: '亡霊の軍勢を5体召喚して敵を追わせる' });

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

/* 初回参加時の所持技(スターター): ランクCの全技 + 各タイプの先頭1技 */
Moves.initialOwned = function () {
  var out = [], seen = {};
  Moves.list.forEach(function (m) { if (m.rank === 'C' && !seen[m.id]) { seen[m.id] = 1; out.push(m.id); } });
  TYPE_IDS.forEach(function (t) {
    var l = Moves.ofType(t).filter(function (m) { return m.rank !== 'SS' && m.rank !== 'S'; });
    if (l.length && !seen[l[0].id]) { seen[l[0].id] = 1; out.push(l[0].id); }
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
