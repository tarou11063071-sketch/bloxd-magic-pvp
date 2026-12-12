/* =====================================================================
 * みず (water) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'wat_01', name: 'アクアジェット', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 38, range: 7.3, ct: 3, dash: 16.3, windup: 0.18, kb: 6, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_02', name: 'クイックターン', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 43, range: 5.5, ct: 4, dash: 13.2, kb: 6, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_03', name: 'ジェットパンチ', type: 'water', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 49, range: 7.8, ct: 4, dash: 17.2, windup: 0.18, kb: 6, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_04', name: 'スプラッシュラッシュ', type: 'water', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.3, ct: 5, hits: 3, gap: 0.19, kb: 6, desc: '水をまとって3連撃' });
M({ id: 'wat_05', name: 'シェルブレード', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '水をまとって3連撃' });
M({ id: 'wat_06', name: 'アクアテール', type: 'water', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_07', name: 'たきのぼり', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 71, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '水をまとって3連撃' });
M({ id: 'wat_08', name: 'ストリームキック', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 75, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '水をまとって3連撃' });
M({ id: 'wat_09', name: 'サーフダイブ', type: 'water', cat: 'phys', rank: 'B', kind: 'slam', power: 79, range: 5.5, ct: 8, jump: 12.7, kb: 9, desc: '跳び上がって水の衝撃波を叩きつける' });
M({ id: 'wat_10', name: 'レインスラッシュ', type: 'water', cat: 'phys', rank: 'B', kind: 'combo', power: 70, range: 3.6, ct: 9, hits: 5, gap: 0.17, kb: 7, desc: '水をまとって5連撃' });
M({ id: 'wat_11', name: 'コーラルスピア', type: 'water', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 87, range: 8.3, ct: 9, dash: 18.5, windup: 0.18, kb: 7, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_12', name: 'アクアブレイク', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 93, range: 3.6, ct: 12, hits: 4, gap: 0.18, kb: 8, desc: '水をまとって4連撃' });
M({ id: 'wat_13', name: 'クラブハンマー', type: 'water', cat: 'phys', rank: 'A', kind: 'slam', power: 108, range: 5.8, ct: 13, jump: 13.4, kb: 10, desc: '跳び上がって水の衝撃波を叩きつける' });
M({ id: 'wat_14', name: 'タイダルスラッシュ', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 99, range: 3.7, ct: 14, hits: 5, gap: 0.17, kb: 8, desc: '水をまとって5連撃' });
M({ id: 'wat_15', name: 'シャークバイト', type: 'water', cat: 'phys', rank: 'A', kind: 'combo', power: 124, range: 3.5, ct: 16, hits: 3, gap: 0.19, kb: 8, desc: '水をまとって3連撃' });
M({ id: 'wat_16', name: 'アンカーストライク', type: 'water', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_17', name: 'ウェーブタックル', type: 'water', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 148, range: 6.5, ct: 22, dash: 15.4, kb: 9, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_18', name: 'ハイドロクラッシュ', type: 'water', cat: 'phys', rank: 'S', kind: 'slam', power: 180, range: 6.4, ct: 25, jump: 14.1, kb: 11, desc: '跳び上がって水の衝撃波を叩きつける' });
M({ id: 'wat_19', name: 'アビスチャージ', type: 'water', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '水をまとって一気に踏み込み斬りつける' });
M({ id: 'wat_20', name: 'リヴァイアサンファング', type: 'water', cat: 'phys', rank: 'SS', kind: 'dashSlash', power: 390, range: 9.1, ct: 42, dash: 20.2, windup: 0.18, kb: 10, desc: '水の速さで長距離を突き抜ける' });
M({ id: 'wat_21', name: 'みずでっぽう', type: 'water', cat: 'spec', rank: 'C', kind: 'bolt', power: 38, range: 20, ct: 3, speed: 15, radius: 1.2, aoe: 2.1, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_22', name: 'あわシャワー', type: 'water', cat: 'spec', rank: 'C', kind: 'barrage', power: 35, range: 18, ct: 4, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '水の弾を5連射' });
M({ id: 'wat_23', name: 'みずのはどう', type: 'water', cat: 'spec', rank: 'C', kind: 'beam', power: 44, range: 24, ct: 4, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_24', name: 'バブルこうせん', type: 'water', cat: 'spec', rank: 'C', kind: 'beam', power: 54, range: 22, ct: 5, width: 1.5, windup: 0.2, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_25', name: 'レインキャノン', type: 'water', cat: 'spec', rank: 'B', kind: 'bolt', power: 63, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.4, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_26', name: 'ねっとう', type: 'water', cat: 'spec', rank: 'B', kind: 'barrage', power: 55, range: 19, ct: 7, shots: 5, gap: 0.12, speed: 22, spread: 0.06, desc: '水の弾を5連射' });
M({ id: 'wat_27', name: 'ミストレーザー', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_28', name: 'アクアビーム', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_29', name: 'なみのり', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_30', name: 'スチームブラスト', type: 'water', cat: 'spec', rank: 'B', kind: 'bolt', power: 83, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_31', name: 'マーメイドソング', type: 'water', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, desc: '水の光線を一直線に発射' });
M({ id: 'wat_32', name: 'だくりゅう', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 101, range: 24, ct: 12, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_33', name: 'トレントウェーブ', type: 'water', cat: 'spec', rank: 'A', kind: 'beam', power: 97, range: 28, ct: 13, width: 2.4, windup: 0.5, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_34', name: 'ディープパルス', type: 'water', cat: 'spec', rank: 'A', kind: 'beam', power: 104, range: 28, ct: 14, width: 2.4, windup: 0.5, pierce: true, kb: 7, desc: '水の波動で一直線の敵をまとめて貫く' });
M({ id: 'wat_35', name: 'ハイドロポンプ', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_36', name: 'メイルシュトローム', type: 'water', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_37', name: 'しおふき', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_38', name: 'ハイドロカノン', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_39', name: 'ブルーノヴァ', type: 'water', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '水の弾を飛ばし、着弾点で爆発' });
M({ id: 'wat_40', name: 'ポセイドンレイ', type: 'water', cat: 'spec', rank: 'SS', kind: 'beam', power: 390, range: 34, ct: 42, width: 2.6, windup: 0.8, kb: 5, pierce: true, desc: '水の光線を一直線に発射' });
M({ id: 'wat_41', name: 'サーフブースト', type: 'water', cat: 'support', rank: 'C', kind: 'buff', power: 29, range: 0, ct: 3, dur: 7.3, buffs: { spd: 1.16 }, desc: '水の加護で素早さが一時的に上がる' });
M({ id: 'wat_42', name: 'クレンジング', type: 'water', cat: 'support', rank: 'C', kind: 'healZone', power: 62, range: 3.5, ct: 5, radius: 3.5, dur: 5, tick: 0.6, desc: '水の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'wat_43', name: 'レインフィールド', type: 'water', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '水の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'wat_44', name: 'うずしおトラップ', type: 'water', cat: 'support', rank: 'B', kind: 'zone', power: 61, range: 18, ct: 9, radius: 4.1, dur: 5.7, tick: 0.5, pull: 3.3, desc: '水の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'wat_45', name: 'ゲイザー', type: 'water', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, desc: '狙った地点に水を降らせる' });
M({ id: 'wat_46', name: 'いやしの泉', type: 'water', cat: 'support', rank: 'A', kind: 'healZone', power: 145, range: 4.1, ct: 14, radius: 4.3, dur: 6.6, tick: 0.6, desc: '水の癒やしのエリアを作り、中に居る間HP回復' });
M({ id: 'wat_47', name: 'ウォーターミラー', type: 'water', cat: 'support', rank: 'A', kind: 'barrier', power: 159, range: 0, ct: 17, dur: 8.4, desc: '水の障壁がダメージを吸収' });
M({ id: 'wat_48', name: 'アシッドレイン陣', type: 'water', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '水の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'wat_49', name: 'タイダルウェーブ', type: 'water', cat: 'support', rank: 'S', kind: 'skyfall', power: 169, range: 28, ct: 28, radius: 5.1, delay: 0.9, rain: 5, kb: 8, desc: '水の雨を降り注がせる' });
M({ id: 'wat_50', name: 'バブルプリズン', type: 'water', cat: 'support', rank: 'SS', kind: 'freeze', power: 70, range: 14, ct: 42, dur: 6, maxTargets: 5, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
