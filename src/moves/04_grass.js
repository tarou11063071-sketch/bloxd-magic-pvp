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
