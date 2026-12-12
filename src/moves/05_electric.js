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
