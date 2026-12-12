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
