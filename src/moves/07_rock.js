/* =====================================================================
 * いわ (rock) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'roc_01', name: 'アクセルロック', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '岩をまとって3連撃' });
M({ id: 'roc_02', name: 'いわおとし', type: 'rock', cat: 'phys', rank: 'C', kind: 'slam', power: 43, range: 4.8, ct: 4, jump: 12, kb: 8, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_03', name: 'うちおとす', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 45, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '岩をまとって4連撃' });
M({ id: 'roc_04', name: 'ロックブラスト', type: 'rock', cat: 'phys', rank: 'C', kind: 'combo', power: 50, range: 3.4, ct: 5, hits: 4, gap: 0.18, kb: 6, desc: '岩をまとって4連撃' });
M({ id: 'roc_05', name: 'しおづけ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 63, range: 5.6, ct: 7, dash: 13.4, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_06', name: 'がんせきふうじ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 67, range: 5.8, ct: 7, dash: 13.8, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_07', name: 'がんせきアックス', type: 'rock', cat: 'phys', rank: 'B', kind: 'slam', power: 71, range: 5.3, ct: 8, jump: 12.7, kb: 9, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_08', name: 'いわなだれ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 75, range: 6.1, ct: 8, dash: 14.5, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_09', name: 'すいしょうのやり', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 79, range: 6.2, ct: 8, dash: 14.8, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_10', name: 'いわのツノ', type: 'rock', cat: 'phys', rank: 'B', kind: 'dashSlash', power: 83, range: 6.4, ct: 9, dash: 15.2, kb: 7, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_11', name: 'いわくだきパンチ', type: 'rock', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '岩をまとって3連撃' });
M({ id: 'roc_12', name: 'おおいわころがし', type: 'rock', cat: 'phys', rank: 'A', kind: 'slam', power: 101, range: 5.6, ct: 12, jump: 13.4, kb: 10, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_13', name: 'らくせき', type: 'rock', cat: 'phys', rank: 'A', kind: 'slam', power: 108, range: 5.8, ct: 13, jump: 13.4, kb: 10, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_14', name: 'たたりいし', type: 'rock', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 116, range: 6.5, ct: 14, dash: 15.5, kb: 8, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_15', name: 'ストーンエッジ', type: 'rock', cat: 'phys', rank: 'A', kind: 'combo', power: 114, range: 3.6, ct: 16, hits: 4, gap: 0.18, kb: 8, desc: '岩をまとって4連撃' });
M({ id: 'roc_16', name: 'ダイヤストーム', type: 'rock', cat: 'phys', rank: 'A', kind: 'combo', power: 131, range: 3.5, ct: 17, hits: 3, gap: 0.19, kb: 8, desc: '岩をまとって3連撃' });
M({ id: 'roc_17', name: 'クエイクスマッシュ', type: 'rock', cat: 'phys', rank: 'S', kind: 'slam', power: 148, range: 6.1, ct: 22, jump: 14.1, kb: 11, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_18', name: 'もろはのずつき', type: 'rock', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 180, range: 6.9, ct: 25, dash: 16.5, kb: 9, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_19', name: 'がんせきほう', type: 'rock', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 7.4, ct: 28, dash: 17.6, kb: 9, desc: '岩をまとって一気に踏み込み斬りつける' });
M({ id: 'roc_20', name: 'タイタンハンマー', type: 'rock', cat: 'phys', rank: 'SS', kind: 'slam', power: 390, range: 9, ct: 42, jump: 16, kb: 12, desc: '跳び上がって岩の衝撃波を叩きつける' });
M({ id: 'roc_21', name: 'げんしのちから', type: 'rock', cat: 'spec', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う岩の魔力球を2発' });
M({ id: 'roc_22', name: 'サンドブラスト', type: 'rock', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 15, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_23', name: 'クォーツレーザー', type: 'rock', cat: 'spec', rank: 'C', kind: 'beam', power: 49, range: 22, ct: 4, width: 1.4, windup: 0.2, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_24', name: 'ストーンシャワー', type: 'rock', cat: 'spec', rank: 'C', kind: 'barrage', power: 44, range: 18, ct: 5, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '岩の弾を6連射' });
M({ id: 'roc_25', name: 'ジオパルス', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '岩の波動で一直線の敵をまとめて貫く' });
M({ id: 'roc_26', name: 'パワージェム', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_27', name: 'マグマストーン弾', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 71, range: 22, ct: 8, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_28', name: 'クリスタルビーム', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 75, range: 24, ct: 8, width: 1.5, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_29', name: 'サファイアショット', type: 'rock', cat: 'spec', rank: 'B', kind: 'barrage', power: 71, range: 19, ct: 8, shots: 4, gap: 0.12, speed: 22, spread: 0.06, desc: '岩の弾を4連射' });
M({ id: 'roc_30', name: 'ルビーレイ', type: 'rock', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_31', name: 'エメラルドバースト', type: 'rock', cat: 'spec', rank: 'B', kind: 'bolt', power: 87, range: 22, ct: 9, speed: 16, radius: 1.2, aoe: 2.7, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_32', name: 'アースウェーブ', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 91, range: 28, ct: 12, width: 2.3, windup: 0.5, pierce: true, kb: 7, desc: '岩の波動で一直線の敵をまとめて貫く' });
M({ id: 'roc_33', name: 'グラナイトノヴァ', type: 'rock', cat: 'spec', rank: 'A', kind: 'bolt', power: 108, range: 24, ct: 13, speed: 17, radius: 1.2, aoe: 2.8, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_34', name: 'オニキスビーム', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 116, range: 26, ct: 14, width: 1.6, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_35', name: 'メテオビーム', type: 'rock', cat: 'spec', rank: 'A', kind: 'beam', power: 124, range: 26, ct: 16, width: 1.6, windup: 0.3, kb: 5, desc: '岩の光線を一直線に発射' });
M({ id: 'roc_36', name: 'アステロイド', type: 'rock', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_37', name: 'テラキャノン', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 148, range: 26, ct: 22, speed: 18, radius: 1.2, aoe: 3.1, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_38', name: 'モノリスインパクト', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 180, range: 26, ct: 25, speed: 18, radius: 1.2, aoe: 3.2, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_39', name: 'スターフォール', type: 'rock', cat: 'spec', rank: 'S', kind: 'bolt', power: 212, range: 26, ct: 28, speed: 18, radius: 1.2, aoe: 3.4, size: 0.9, kb: 8, desc: '岩の弾を飛ばし、着弾点で爆発' });
M({ id: 'roc_40', name: 'ギガメテオ', type: 'rock', cat: 'spec', rank: 'SS', kind: 'ohko', power: 9999, range: 18, ct: 42, windup: 0.9, cone: 0.93, desc: '【一撃必殺】詠唱後、正面の敵を一撃で倒す。バリアで防げる（一撃必殺級）' });
M({ id: 'roc_41', name: 'メテオジャンプ', type: 'rock', cat: 'support', rank: 'C', kind: 'warp', power: 0, range: 12, ct: 3, desc: '視線方向へ瞬間移動(一瞬無敵)' });
M({ id: 'roc_42', name: 'ロックウォール', type: 'rock', cat: 'support', rank: 'C', kind: 'barrier', power: 62, range: 0, ct: 5, dur: 6, desc: '岩の障壁がダメージを吸収' });
M({ id: 'roc_43', name: 'サンドストーム', type: 'rock', cat: 'atkMagic', rank: 'B', kind: 'zone', power: 55, range: 18, ct: 7, radius: 3.8, dur: 5.7, tick: 0.5, desc: '岩の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'roc_44', name: 'スタンレジスト', type: 'rock', cat: 'support', rank: 'B', kind: 'barrier', power: 100, range: 0, ct: 9, dur: 7.2, desc: '岩の障壁がダメージを吸収' });
M({ id: 'roc_45', name: 'サンドトラップ', type: 'rock', cat: 'support', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 12, radius: 4.3, dur: 6.4, tick: 0.5, pull: 3.6, desc: '岩の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'roc_46', name: 'スパイクフィールド', type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 90, range: 18, ct: 14, radius: 4.4, dur: 6.4, tick: 0.5, desc: '岩の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'roc_47', name: 'グラビティクラッシュ', type: 'rock', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 131, range: 27, ct: 17, radius: 4.8, delay: 0.9, kb: 8, desc: '狙った地点に岩を降らせる' });
M({ id: 'roc_48', name: 'ボーダータックル', type: 'rock', cat: 'support', rank: 'S', kind: 'warp', power: 70, range: 20, ct: 22, strike: 89, strikeRange: 3.5, desc: '長距離ワープし、到着と同時に斬撃' });
M({ id: 'roc_49', name: 'アースクエイク陣', type: 'rock', cat: 'atkMagic', rank: 'S', kind: 'zone', power: 148, range: 18, ct: 28, radius: 5.1, dur: 7.1, tick: 0.5, desc: '岩の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'roc_50', name: 'ケイブゴーレム召喚', type: 'rock', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, desc: '使い魔を5体召喚して敵を追わせる' });
