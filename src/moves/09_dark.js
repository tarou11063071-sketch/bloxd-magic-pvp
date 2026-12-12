/* =====================================================================
 * あく (dark) 50技: 物理20 / 特殊20 / 魔法10
 * 形式は 05_moves_init.js の説明を参照。id は タイプ略称_通し番号(1〜50)。
 * ※保存データは Moves.list の並びで技を識別するため、既存の技の順番は変えず、追加は末尾に。
 * ===================================================================== */

M({ id: 'dar_01', name: 'かみつく', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 38, range: 3.3, ct: 3, hits: 3, gap: 0.19, kb: 6, desc: '闇をまとって3連撃' });
M({ id: 'dar_02', name: 'どろぼう', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 40, range: 3.4, ct: 4, hits: 4, gap: 0.18, kb: 6, desc: '闇をまとって4連撃' });
M({ id: 'dar_03', name: 'むれでおそう', type: 'dark', cat: 'phys', rank: 'C', kind: 'combo', power: 49, range: 3.2, ct: 4, hits: 2, gap: 0.2, kb: 6, desc: '闇をまとって2連撃' });
M({ id: 'dar_04', name: 'はたきおとす', type: 'dark', cat: 'phys', rank: 'C', kind: 'dashSlash', power: 54, range: 6.1, ct: 5, dash: 14.6, kb: 6, desc: '闇をまとって一気に踏み込み斬りつける' });
M({ id: 'dar_05', name: 'しっぺがえし', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 63, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_06', name: 'つじぎり', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.4, ct: 7, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_07', name: 'ふいうち', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 65, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '闇をまとって4連撃' });
M({ id: 'dar_08', name: 'くさったツメ', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 69, range: 3.5, ct: 8, hits: 4, gap: 0.18, kb: 7, desc: '闇をまとって4連撃' });
M({ id: 'dar_09', name: 'かじりつく', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 67, range: 3.6, ct: 8, hits: 5, gap: 0.17, kb: 7, desc: '闇をまとって5連撃' });
M({ id: 'dar_10', name: 'むれがり', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 83, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_11', name: 'ダブルクロー', type: 'dark', cat: 'phys', rank: 'B', kind: 'combo', power: 87, range: 3.4, ct: 9, hits: 3, gap: 0.19, kb: 7, desc: '闇をまとって3連撃' });
M({ id: 'dar_12', name: 'かみくだく', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 93, range: 3.6, ct: 12, hits: 4, gap: 0.18, kb: 8, desc: '闇をまとって4連撃' });
M({ id: 'dar_13', name: 'ドゲザン', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 100, range: 3.6, ct: 13, hits: 4, gap: 0.18, kb: 8, desc: '闇をまとって4連撃' });
M({ id: 'dar_14', name: 'DDラリアット', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 99, range: 3.7, ct: 14, hits: 5, gap: 0.17, kb: 8, desc: '闇をまとって5連撃' });
M({ id: 'dar_15', name: 'くらやみのキバ', type: 'dark', cat: 'phys', rank: 'A', kind: 'combo', power: 105, range: 3.7, ct: 16, hits: 5, gap: 0.17, kb: 8, desc: '闇をまとって5連撃' });
M({ id: 'dar_16', name: 'たましいがり', type: 'dark', cat: 'phys', rank: 'A', kind: 'dashSlash', power: 131, range: 7, ct: 17, dash: 16.6, kb: 8, desc: '闇をまとって一気に踏み込み斬りつける' });
M({ id: 'dar_17', name: 'イカサマ', type: 'dark', cat: 'phys', rank: 'S', kind: 'combo', power: 148, range: 3.6, ct: 22, hits: 3, gap: 0.19, kb: 9, desc: '闇をまとって3連撃' });
M({ id: 'dar_18', name: 'つけあがる', type: 'dark', cat: 'phys', rank: 'S', kind: 'combo', power: 166, range: 3.7, ct: 25, hits: 4, gap: 0.18, kb: 9, desc: '闇をまとって4連撃' });
M({ id: 'dar_19', name: 'ダークアサルト', type: 'dark', cat: 'phys', rank: 'S', kind: 'dashSlash', power: 212, range: 9, ct: 28, dash: 20.1, windup: 0.18, kb: 9, desc: '闇の速さで長距離を突き抜ける' });
M({ id: 'dar_20', name: 'ナイトメアスラッシュ', type: 'dark', cat: 'phys', rank: 'SS', kind: 'combo', power: 304, range: 4, ct: 42, hits: 6, gap: 0.16, kb: 10, desc: '闇をまとって6連撃' });
M({ id: 'dar_21', name: 'バークアウト', type: 'dark', cat: 'spec', rank: 'C', kind: 'homing', power: 34, range: 22, ct: 3, n: 2, speed: 13, turn: 3.5, desc: '敵を追う闇の魔力球を2発' });
M({ id: 'dar_22', name: 'ダーティブラスト', type: 'dark', cat: 'spec', rank: 'C', kind: 'bolt', power: 43, range: 20, ct: 4, speed: 15, radius: 1.2, aoe: 2.2, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_23', name: 'デビルショット', type: 'dark', cat: 'spec', rank: 'C', kind: 'barrage', power: 39, range: 18, ct: 4, shots: 6, gap: 0.12, speed: 22, spread: 0.06, desc: '闇の弾を6連射' });
M({ id: 'dar_24', name: 'ねらいうち', type: 'dark', cat: 'spec', rank: 'C', kind: 'bolt', power: 54, range: 20, ct: 5, speed: 20, kb: 5, desc: '闇の弾を高速で飛ばす' });
M({ id: 'dar_25', name: 'あくのはどう', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 57, range: 26, ct: 7, width: 2.2, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_26', name: 'ナイトバースト', type: 'dark', cat: 'spec', rank: 'B', kind: 'bolt', power: 67, range: 22, ct: 7, speed: 16, radius: 1.2, aoe: 2.5, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_27', name: 'シャドウレイ', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 24, ct: 8, width: 1.4, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_28', name: 'よるのさけび', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 68, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_29', name: 'アビスパルス', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 71, range: 26, ct: 8, width: 2.3, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_30', name: 'マリスレーザー', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 83, range: 24, ct: 9, width: 1.5, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_31', name: 'グラビティパルス', type: 'dark', cat: 'spec', rank: 'B', kind: 'beam', power: 78, range: 26, ct: 9, width: 2.4, windup: 0.4, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_32', name: 'ナイトメアレイ', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 101, range: 26, ct: 12, width: 1.5, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_33', name: 'ダークホール弾', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 108, range: 26, ct: 13, width: 1.5, windup: 0.3, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_34', name: 'ブラッドムーン波', type: 'dark', cat: 'spec', rank: 'A', kind: 'beam', power: 104, range: 28, ct: 14, width: 2.4, windup: 0.5, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_35', name: 'ブラックノヴァ', type: 'dark', cat: 'spec', rank: 'A', kind: 'bolt', power: 124, range: 24, ct: 16, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_36', name: 'ヴォイドキャノン', type: 'dark', cat: 'spec', rank: 'A', kind: 'bolt', power: 131, range: 24, ct: 17, speed: 17, radius: 1.2, aoe: 3, size: 0.9, kb: 8, desc: '闇の弾を飛ばし、着弾点で爆発' });
M({ id: 'dar_37', name: 'カオスウェーブ', type: 'dark', cat: 'spec', rank: 'S', kind: 'beam', power: 134, range: 30, ct: 22, width: 2.5, windup: 0.5, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_38', name: 'エクリプスビーム', type: 'dark', cat: 'spec', rank: 'S', kind: 'beam', power: 180, range: 28, ct: 25, width: 1.7, windup: 0.4, kb: 5, desc: '闇の光線を一直線に発射' });
M({ id: 'dar_39', name: 'ドレッドストーム', type: 'dark', cat: 'spec', rank: 'S', kind: 'barrage', power: 144, range: 22, ct: 28, shots: 7, gap: 0.12, speed: 22, spread: 0.06, desc: '闇の弾を7連射' });
M({ id: 'dar_40', name: 'エンドオブナイト', type: 'dark', cat: 'spec', rank: 'SS', kind: 'beam', power: 351, range: 32, ct: 42, width: 2.8, windup: 0.5, pierce: true, kb: 7, desc: '闇の波動で一直線の敵をまとめて貫く' });
M({ id: 'dar_41', name: 'ダークミスト', type: 'dark', cat: 'atkMagic', rank: 'C', kind: 'zone', power: 30, range: 18, ct: 3, radius: 3.3, dur: 5, tick: 0.5, desc: '闇の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'dar_42', name: 'スティールバフ', type: 'dark', cat: 'support', rank: 'C', kind: 'buff', power: 37, range: 0, ct: 5, dur: 8.7, buffs: { atk: 1.2 }, desc: '闇の加護で攻撃が一時的に上がる' });
M({ id: 'dar_43', name: 'シャドウステップ', type: 'dark', cat: 'support', rank: 'B', kind: 'warp', power: 50, range: 16, ct: 7, strike: 38, strikeRange: 3.5, desc: '長距離ワープし、到着と同時に斬撃' });
M({ id: 'dar_44', name: 'シャドウクローン', type: 'dark', cat: 'support', rank: 'B', kind: 'summon', power: 100, range: 20, ct: 9, n: 2, dur: 14, desc: '使い魔を2体召喚して敵を追わせる' });
M({ id: 'dar_45', name: 'カースボム', type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'skyfall', power: 101, range: 27, ct: 12, radius: 4.5, delay: 0.9, kb: 8, desc: '狙った地点に闇を降らせる' });
M({ id: 'dar_46', name: 'サイレンス', type: 'dark', cat: 'support', rank: 'A', kind: 'freeze', power: 50, range: 14, ct: 14, dur: 4.5, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'dar_47', name: 'ウィークネスフレア', type: 'dark', cat: 'atkMagic', rank: 'A', kind: 'zone', power: 92, range: 18, ct: 17, radius: 4.6, dur: 6.4, tick: 0.5, desc: '闇の領域を展開し、中の敵を継続ダメージ' });
M({ id: 'dar_48', name: 'ライフドレイン', type: 'dark', cat: 'support', rank: 'S', kind: 'zone', power: 130, range: 18, ct: 22, radius: 4.8, dur: 7.1, tick: 0.5, pull: 3.9, desc: '闇の領域を展開し、中の敵を継続ダメージ(引き寄せ)' });
M({ id: 'dar_49', name: 'ナイトメアバインド', type: 'dark', cat: 'support', rank: 'S', kind: 'freeze', power: 60, range: 14, ct: 28, dur: 5.2, maxTargets: 3, cone: 0.6, desc: '前方の敵を拘束して動きを封じる' });
M({ id: 'dar_50', name: 'ナイトサモン', type: 'dark', cat: 'support', rank: 'SS', kind: 'summon', power: 360, range: 20, ct: 42, n: 5, dur: 20, desc: '使い魔を5体召喚して敵を追わせる（闇騎士召喚）' });
