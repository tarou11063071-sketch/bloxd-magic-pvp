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
