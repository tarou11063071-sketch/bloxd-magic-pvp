/* =====================================================================
 * ゴースト (ghost) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'gho_01', name: 'したでなめる', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '霊をまとって3連撃' });
M({ id: 'gho_02', name: 'おどろかす', type: 'ghost', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 43, range: 5.5, ct: 4, dash: 13.2, kb: 6, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_03', name: 'かげうち', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.3, ct: 4, hits: 3, gap: 0.19, kb: 6, desc: '霊をまとって3連撃' });
M({ id: 'gho_04', name: 'シャドーパンチ', type: 'ghost', cat: 'phys', rank: 'C', kind: 'combo', power: 54, range: 3.2, ct: 5, hits: 2, gap: 0.2, kb: 6, desc: '霊をまとって2連撃' });
M({ id: 'gho_05', name: 'ホネブーメラン', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 58, range: 3.5, ct: 7, hits: 4, gap: 0.18, kb: 7, desc: '霊をまとって4連撃' });
M({ id: 'gho_06', name: 'シャドークロー', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '霊をまとって3連撃' });
M({ id: 'gho_07', name: 'ゆうれいのて', type: 'ghost', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 71, range: 5.9, ct: 8, dash: 14.2, kb: 7, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_08', name: 'かげぬい', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '霊をまとって4連撃' });
M({ id: 'gho_09', name: 'ゆうれいぎり', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 79, range: 3.4, ct: 8, hits: 3, gap: 0.19, kb: 7, desc: '霊をまとって3連撃' });
M({ id: 'gho_10', name: 'シャドーボーン', type: 'ghost', cat: 'phys', rank: 'B', kind: 'combo', power: 83, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '霊をまとって3連撃' });
M({ id: 'gho_11', name: 'ソウルリープ', type: 'ghost', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 87, range: 6.5, ct: 9, dash: 15.6, kb: 7, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_12', name: 'ゴーストダイブ', type: 'ghost', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, desc: '跳び上がって霊の衝撃波を叩きつける' });
M({ id: 'gho_13', name: 'ファントムスラッシュ', type: 'ghost', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, desc: '霊をまとって4連撃' });
M({ id: 'gho_14', name: 'スピリットファング', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_15', name: 'れいじゅうのいちげき', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 124, range: 6.7, ct: 16, dash: 16, kb: 8, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_16', name: 'ゴーストブースト', type: 'ghost', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '霊をまとって一気に踏み込み斬りつける' });
M({ id: 'gho_17', name: 'ポルターガイスト', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 137, range: 3.7, ct: 22, hits: 4, gap: 0.18, kb: 9, desc: '霊をまとって4連撃' });
M({ id: 'gho_18', name: '呪いのツメ', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 140, range: 3.9, ct: 25, hits: 6, gap: 0.16, kb: 9, desc: '霊をまとって6連撃' });
M({ id: 'gho_19', name: 'リーパーサイズ', type: 'ghost', cat: 'phys', rank: 'S', kind: 'combo', power: 180, range: 3.8, ct: 28, hits: 5, gap: 0.17, kb: 9, desc: '霊をまとって5連撃' });
M({ id: 'gho_20', name: 'デスストライク', type: 'ghost', cat: 'phys', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺）' });
M({ id: 'gho_21', name: 'あやしいかぜ', type: 'ghost', cat: 'spec', rank: 'C', kind: 'beam', power: 34, range: 24, ct: 3, width: 2, windup: 0.4, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_22', name: 'ぶきみなうめき', type: 'ghost', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 20, kb: 5, desc: '霊の弾を高速で飛ばす' });
M({ id: 'gho_23', name: 'エクトプラズム弾', type: 'ghost', cat: 'spec', rank: 'C', kind: 'homing', power: 44, range: 22, ct: 4, n: 2, speed: 13, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_24', name: 'ナイトヘッド', type: 'ghost', cat: 'spec', rank: 'C', kind: 'homing', power: 49, range: 22, ct: 5, n: 2, speed: 13, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_25', name: 'ひとだま', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 57, range: 23, ct: 7, n: 2, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_26', name: 'たたりめ', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 67, range: 23, ct: 7, n: 1, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を1発' });
M({ id: 'gho_27', name: 'ひゃっきやこう', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 64, range: 23, ct: 8, n: 2, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_28', name: 'ボーンアロー', type: 'ghost', cat: 'spec', rank: 'B', kind: 'bolt', power: 75, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.6, size: 0.9, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_29', name: 'シャドーボール', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 71, range: 23, ct: 8, n: 2, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_30', name: 'たましいすい', type: 'ghost', cat: 'spec', rank: 'B', kind: 'homing', power: 68, range: 23, ct: 9, n: 3, speed: 14, turn: 3.5, desc: '敵を追う霊の魔力球を3発' });
M({ id: 'gho_31', name: 'スピリットレイ', type: 'ghost', cat: 'spec', rank: 'B', kind: 'beam', power: 87, range: 24, ct: 9, width: 1.6, windup: 0.3, kb: 5, desc: '霊の光線を一直線に発射' });
M({ id: 'gho_32', name: 'れいこんのうた', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_33', name: 'ゴーストレーザー', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, desc: '霊の光線を一直線に発射' });
M({ id: 'gho_34', name: 'れいきのうず', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '霊の光線を一直線に発射' });
M({ id: 'gho_35', name: 'バンシーシャウト', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 111, range: 28, ct: 16, width: 2.5, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_36', name: 'ネクロパルス', type: 'ghost', cat: 'spec', rank: 'A', kind: 'beam', power: 118, range: 28, ct: 17, width: 2.6, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_37', name: 'ファントムノヴァ', type: 'ghost', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_38', name: 'アンダーワールド波', type: 'ghost', cat: 'spec', rank: 'S', kind: 'beam', power: 162, range: 30, ct: 25, width: 2.6, windup: 0.5, pierce: true, kb: 7, desc: '霊の波動で一直線の敵をまとめて貫く' });
M({ id: 'gho_39', name: 'ソウルバースト', type: 'ghost', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_40', name: 'レクイエムキャノン', type: 'ghost', cat: 'spec', rank: 'SS', kind: 'bolt', power: 390, range: 28, ct: 42, speed: 19, radius: 1.2, aoe: 6.5, size: 1.4, kb: 8, desc: '霊の弾を飛ばし、着弾点で爆発' });
M({ id: 'gho_41', name: 'コンフューズライト', type: 'ghost', cat: 'atkMagic', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う霊の魔力球を2発' });
M({ id: 'gho_42', name: 'ファントムハンド', type: 'ghost', cat: 'support', rank: 'C', kind: 'zone', power: 38, range: 18, ct: 5, radius: 3.6, dur: 5, tick: 0.5, pull: 3, desc: '霊の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'gho_43', name: 'ファントムベール', type: 'ghost', cat: 'support', rank: 'B', kind: 'barrier', power: 80, range: 0, ct: 7, dur: 7.2, desc: '霊の障壁がダメージを吸収' });
M({ id: 'gho_44', name: 'ディメンションワープ', type: 'ghost', cat: 'support', rank: 'B', kind: 'warp', power: 0, range: 14, ct: 9, desc: '視線方向へ瞬間移動(一瞬無敵)' });
M({ id: 'gho_45', name: 'グラッジチェーン', type: 'ghost', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 12, dur: 4.5, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'gho_46', name: 'ポルターガイスト陣', type: 'ghost', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 14, radius: 4.4, dur: 6.4, tick: 0.5, desc: '霊の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gho_47', name: 'ソウルイーター', type: 'ghost', cat: 'support', rank: 'A', kind: 'zone', power: 92, range: 18, ct: 17, radius: 4.6, dur: 6.4, tick: 0.5, pull: 3.6, desc: '霊の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'gho_48', name: 'デスリンク', type: 'ghost', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, desc: '霊の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'gho_49', name: 'スピリットサモン', type: 'ghost', cat: 'support', rank: 'S', kind: 'summon', power: 261, range: 20, ct: 28, n: 4, dur: 18, desc: '使い魔を4体召喚して敵を追わせる' });
M({ id: 'gho_50', name: 'レクイエムカウント', type: 'ghost', cat: 'support', rank: 'SS', kind: 'skyfall', power: 390, range: 34, ct: 42, radius: 6, rain: 9, delay: 1.4, height: 22, stagger: 0.18, kb: 8, desc: '霊の雨を降り注がせる' });
