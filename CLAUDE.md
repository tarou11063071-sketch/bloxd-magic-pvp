# CLAUDE.md — 特殊・魔法PvP (Bloxd.io World Code)

Bloxd.io の **World Code** で動くアクションPvP。10タイプ × 50技 = **全500技**を登録済み。
データ(技定義)と挙動(Kinds)とメッシュ管理を分離している。

## コマンド

```bash
node build.js              # src/ を結合 → dist_world_code.js を出力 + 構文/静的チェック + スモークテスト
node build.js --no-smoke   # スモークテストを省略
node build.js --no-min     # 圧縮しない(デバッグ用)
node tools/smoke_test.js   # 既存の dist_world_code.js に対してテストだけ実行
```

`dist_world_code.js` を **丸ごと** Bloxd の World Code に貼る。`dist_world_code.js` は生成物なので直接編集しない（`src/` を編集して再ビルド）。

## ファイル構成（結合順 = 依存順。`build.js` の `FILES` に登録が必要）

| ファイル | 役割 |
|---|---|
| `src/01_config.js` | `CFG`(全定数) / `Dbg` / `U`,`V`(数学) / **`A`(Bloxd APIアダプタ)** |
| `src/02_types.js` | 10タイプ・相性表・固有パッシブ・ランク・ステータス式(`Calc`)・`moveLine()` |
| `src/03_mesh_mgr.js` | **`Mesh`(メッシュ一元管理)** と `Fx`(演出ヘルパー) |
| `src/04_move_engine.js` | `Status`/`Ent`/`Eng`/`Combat`/**`HitFx`(追加効果・挙動フラグ)**/`Sched`/**`Anim`(毎tick補間アニメ)**/`Proj`/`Zone`/`Fam`/`Mobs` と 16種の挙動型 `Kinds.*`、`defineMove()` |
| `src/04b_vfx.js` | **`Vfx`(演出ライブラリ)**: 12モチーフ×バリエーション、3段階フェーズ、ヒット手応え。`VFX_MOTIFS` / `VFX_BURST` |
| `src/05_moves_init.js` | `M`=`defineMove` と `Moves.ids/ofType/initialOwned/defaultLoadout`(技データ本体は下) |
| `src/moves/01_normal.js … 10_ghost.js` | **全500技**(タイプごと物理20・特殊20・魔法10)。ID は `nor_01…nor_50`(`nor/fir/wat/gra/ele/ice/roc/ste/dar/gho`、1-20物理・21-40特殊・41-50魔法) |
| `src/06_progress.js` | `Eco`(コイン) / `Gacha`(3種) / `Lv`(技Lv1〜5) / `Rank`(木〜ムーンオーブ) / `Store`(永続保存) |
| `src/07_modes.js` | `Mode`: ランクマッチ(1vs1) / 大乱闘 / コロシアム(`Colo`: ウェーブ連戦+ボス)・会場自動検知(`Mode.venueWatch`)。PvP可否 `Mode.pvpOk` もここ |
| `src/08_ui.js` | `MoveFind`(技の検索・絞り込み・並び替え) / Bキーのショップ画面(バトル/ガチャ/技強化/編成/ステータス/タイプ/情報) / ホットバー / チャットコマンド |
| `src/09_main.js` | `Game`(ロビー・3アリーナ生成・ダミー) と Bloxd コールバック(`tick`, `onPlayerJoin`, `doPeriodicSave` …) |

全ファイルは**単一スコープに結合**される（モジュール無し）。トップレベル名は一意にすること(`build.js`が重複を検出)。

## Bloxd.io World Code の制約（守ること）

- **構文は ES2015 まで**。`?.` `??` `import/export` `require` `async/await` `setTimeout/setInterval` `process` `eval` は禁止（`build.js` が検出して失敗させる）。遅延実行は `Sched.at(ms, fn)` を使う。
- コールバックは**トップレベルへの代入**で定義する(`tick = function (ms) {...}` の形式。公式ドキュメントの書式)。使用中: `tick`(1秒20回) `onPlayerJoin` `onPlayerLeave` `onPlayerClick` `onPlayerBoughtShopItem` `onRespawnRequest`(復活地点の座標配列を返す) `onPlayerChat`(false で非表示) `onPlayerDamagingOtherPlayer`/`onPlayerDamagingMob`(`'preventDamage'`) `onPlayerChangeBlock`(`'preventChange'`) `onPlayerDropItem`(`'preventDrop'`) `onPlayerMove*`/`onPlayerSwapInvenSlots`(`'preventChange'`でホットバー固定) `onClose`。
- **Bloxd API は `A.*` 経由でのみ呼ぶ**（`api.xxx` の直書きは `A` の中と、`A.has()` で存在確認した場所だけ）。`A.*` は try/catch + 存在確認済みで、未対応APIがあってもワールドは止まらない。
- **ブロック名・アイテム名・モブ名・エフェクト名・サウンド名は `CFG`(`ITEM`/`MOB`/`EFFECT`/`SOUND`)と `TYPES[].block` に集約**。候補リスト(先頭が第一候補)で、使えなければ次候補へ自動フォールバックする。実在しない名前を直書きしない。
- 位置・向きは配列 `[x,y,z]`。時間は `Date.now()`(ms)ベース(`U.now()`)。tick数に依存しない。
- 1tickの負荷を抑える: 地形生成は `CFG.BUILD_PER_TICK` ジョブずつ、弾は `CFG.ENG.MAX_PROJ` 等で上限。

## メッシュ上限対策（最重要。演出は必ず `Mesh.spawn` を通す）

Bloxd のメッシュは **物理なし400個 / 描画100個** が上限。`src/03_mesh_mgr.js` が全メッシュを管理する。

- `Mesh.spawn({pos, block, size|scl, rot, e, d, layer, ttl, prio, owner, follow, moving})` 以外で演出エンティティを作らない。`Fx.*`/`Vfx.*` も内部で `Mesh.spawn` を使う(`Vfx.part` が唯一の入口)。
- 変形は `Mesh.xform(h, pos, rot, scl)`(`Anim` が毎tick呼ぶ)。回転/拡縮APIは未確認なので `CFG.FX.ENT_ROT/ENT_SCALE` の候補が有れば使い、無ければ位置だけ動く。
- **ブロック代替描画**では細長いパーツ(最大辺 ≥ `FX.SEG_MIN`)を長軸に沿って最大 `FX.SEG_MAX` セルで描き、差分だけ `setBlock` する。粒子数は `FX.BLOCK_QUALITY` 倍、アニメは `FX.BLOCK_ANIM_EVERY` tickおき。
- **`hideDist: 40`**: プレイヤーから40ブロック以内にしか生成しない(+エンジンにも `hideDist` を渡す)。
- **TTL**: 全メッシュに強制寿命。`CFG.MESH.MAX_TTL`(9s)を超える寿命は存在しない。
- **300個超(`SOFT`)または近傍100個超で自動軽量化**: `prio:0`(装飾)を作らない / 寿命を半分に / 粒子数 `FX.LIGHT_QUALITY` 倍。さらに `Mesh.thin()` が既存の破片(prio0→prio1)を古い順に `THIN_TO` まで間引く。**コア(prio2)は絶対に間引かない**(寿命切れでのみ消える)。
- **380個(`HARD`)で打ち止め**: 低優先度・古い順に強制削除してから生成。
- **確実な `deleteEntity`**: `Mesh._kill` が必ず `A.remove()` を呼び、失敗したIDは再試行キューへ(最大5回)。`onClose`/`!clear` で `Mesh.clearAll()`。
- `prio`: 0=装飾(軽量化時は作られない) / 1=通常 / 2=重要(弾・バリア・拘束の氷)。`Vfx` の層 `layer` は core→2 / shell→1 / debris→0。
- 1tickに動かすパーツは `FX.XFORM_PER_TICK` が目安。超えたら prio<2 を交互に更新(位置は経過時間の閉形式なので遅れない)。

## 演出エンジン（`Anim` + `Vfx`）

- **全技は3段階**: ①予備動作 `Vfx.charge`(長さ `CFG.FX.PRECAST`: C 90ms〜S 200ms、**SSは1秒**で8方向から光が吸い込まれる+低音チャージSE。補助魔法はSS以外即時) → ②展開・飛翔(`Kinds` が `Vfx.strike/dash/leap/projNew/beam/breath/fallWarn/field/bind/summon/aura/shield/blink/ult` を呼ぶ) → ③命中・炸裂 `Vfx.impact`(閃光+衝撃波リング+炸裂パターン `bp` の破片+音+揺れ)。**判定は②の開始時**で、①の間に向きを変えれば照準も追従。①の後に不発(拘束された等)ならCTは返す。
- `Anim.add(h, {dur, p0/p1 | vel+grav | orb | fn, ease, spin, r1, s1, kill, then})`: 経過時間から位置・回転・スケールを計算して毎tick `Mesh.xform`。`fn` は `{p, r}` を返してもよい。
- 12モチーフ: `slash`(3枚重ねの剣閃) `rush`(2重オーラリング追従) `impact`(跳躍→8方向破片+2段衝撃波) `beam`(白コア+属性アウター+螺旋リング+球状爆発) `orb`(逆回転2重キューブ+2tickおきの残像) `multi`(発射口を上下左右にずらす連射) `fall`(赤い予告リング→上空から落下) `breath`(扇状シートがうねって前進) `field`(45度ずらした正方形2枚の魔法陣+光柱) `bind`(足元の陣→氷柱/ツタ/鎖がせり上がる) `summon`(大魔法陣→天への光柱→出現衝撃波) `ultimate`(SS一撃必殺4種の専用演出)。
- タイプの質感は `TYPE_FX`(`02_types.js`): 芯色 `core`(emissiveColor) / 外殻色 `shell`(diffuseColor) / 差し色 `acc` / 粒子 `mote` / SEピッチ `pitch` / ブロック代替用の `cb/sb/db`。
- ヒット手応え(`Vfx.onHit`/`Vfx.hitSnd`): ダメージ数値+「ばつぐん！/いまひとつ…」+「[タイプ一致]」、閃光+火花4〜6、低音+高音の2層SE、同じ相手への連続ヒットは高音のピッチが 1.0→1.15→1.3。
- 効果音は確認済みの `hitHurt`/`rpgMetalClick` だけを使い、音色差はピッチと音量で付ける。カメラ揺れは `CFG.FX.SHAKE_API` の候補APIが有る環境だけ(無ければ何もしない)。
- **描画方式は entity → particle → block の順**(`Mesh.init`)。`createEntity` は未確認なので、`api.playParticleEffect` が有れば **パーティクル描画**(ブロックを置かず光の粒。パーツ生成時にはじけ、動くたび層ごとの間隔で軌跡に粒。細長いパーツは長軸の箱から粒。1tick `FX.PARTICLE_PER_TICK` 回まで。テクスチャ `FX.PARTICLE_TEX` は実機要確認)。失敗が5回続くとブロック代替へ切替。`hideDist`・TTL・上限管理はブロック代替でも同じく効く。メッシュエンティティの作成APIが判明したら `A.createMesh` だけ差し替える。
- エンティティAPIが使えない/不正な場合は自動で**ブロック代替描画**(演出を一時ブロックで表現し、TTLで Air に戻す)に切り替わる。
- プレイヤー離脱時は `Eng.purge(id)` が `Mesh.clearOwner` / `Sched.clearOwner` 等を呼ぶ。

## 技を追加する

全500技は `src/moves/` にある。追加・修正は該当タイプのファイルに1行足すだけ(**保存形式が `Moves.list` の並びに依存するので、既存の順番は崩さず末尾に足す**):

```js
M({ id:'x_foo', name:'ブレイドオーラ', type:'normal', cat:'phys', rank:'B', kind:'combo',
    power:70, range:3.5, ct:8, hits:4, fin:0.4, fx:[{ k:'bleed', ch:30, t:4, v:5 }],
    animStyle: { m:'slash', v:'x', sp:1.2, n:4, bp:'x' }, desc:'説明(同じタイプ内で他の技と重複させない)' });
```

- **追加効果 `fx`**(最大3つ。`HitFx.DEF`): `k`=種類 `ch`=発動率%(省略で必ず) `t`=秒 `v`=強さ。連撃の途中段・陣・連射は発動率が自動で下がる。
  - 命中後: `burn`やけど/`poison`どく/`curse`のろい/`bleed`出血(継続ダメージ、`v`=毎秒pt) `slow`鈍足 `para`まひ `frost`こおり(拘束) `flinch`ひるみ `defDown` `atkDown` `drain`吸収% `recoil`反動% `launch`打ち上げ `pull`引き寄せ `chain`連鎖(`n`体・威力`v`%) `selfBuff`(`s`=能力) `strip`強化解除 `steal`強化奪取
  - ダメージ補正: `crit`急所 `execute`HP半分以下 `hex`状態異常の相手 `revenge`直前に被弾 `desperate`自HP4割以下 `pierceDef`防御無視% `foul`相手の攻撃力で計算 `speedy`/`gyro`素早さ差 `stored`バフ数
- **挙動フラグ**(`HitFx.FLAGS`): `quick`(予備動作なし) `spin`(combo/dashSlash: 全周囲) `fin`(combo: 締めの一撃に威力の割合) `back`(攻撃後に跳び退く) `boom`(bolt: ブーメラン) `fan`(barrage: 扇状に同時発射・角度) `reflect`(barrier: 吸収分の%を反射) `heal`(buff/barrier: 最大HP%回復) `rear`(warp: 後退)。`HitFx.check` が kind との組み合わせを検証。
- 技データは生成スクリプトで作っているが、手で1行足す/直す形式で問題ない。**技の総数(500)と既存の並び・ID・名前は変えない**(保存互換)。

- **`animStyle` は必須**(`Vfx.check` が検証)。`m`=モチーフ(`VFX_MOTIFS` のキー。kind ごとに使えるものが決まっている) `v`=バリエーション `sp`=回転速度倍率(0.3-3) `sc`=サイズ倍率(0.5-2.5) `n`=枚数/本数(1-12) `tn`=色味(0/1/2) `sh`=カメラ揺れ `bp`=炸裂パターン(`VFX_BURST`) `u`=SSだけ1。**同じタイプ内で animStyle が完全一致する技を作らない**(スモークテストが検出)。
  - field の `heal`/`shield`/`aura` はそれぞれ `healZone`/`barrier`/`buff` 専用。

- `cat`: `phys`(物理=攻撃) / `spec`(特殊=特攻) / `atkMagic`(攻撃魔法=魔法) / `support`(補助魔法=魔法)
- `rank` と `ct`/`power` は範囲検証される(C 3-5s・B 6-10s・A 11-18s・S 20-30s・SS 35-50s)。外れると `Dbg.errors` に出てスモークテストが落ちる。
- 魔法名は効果がポケモン技と同じでも**魔法らしい名前**にする。
- 挙動パラメータ(`kind` ごと):
  - `dashSlash`: `dash` `windup` `cone` `kb` / `combo`: `hits` `gap` `lunge` `kb` / `slam`: `jump` `dive` `fwd` `kb`(rangeが衝撃波半径)
  - `bolt`: `speed` `radius` `aoe` `size` / `barrage`: `shots` `gap` `speed` `spread` / `homing`: `n` `speed` `turn` / `beam`: `width` `windup` `pierce`
  - `skyfall`: `radius` `rain` `delay` `height` `stagger` `rainBoost` / `zone`: `radius` `dur` `tick` `pull` `self` / `healZone`: `radius` `dur` `tick`
  - `barrier`: `dur` / `buff`: `dur` `buffs:{atk,spa,mag,def,spd,all}` / `warp`: `strike` `strikeRange` / `freeze`: `dur` `maxTargets` `cone` / `summon`: `n` `dur` / `ohko`: `windup` `cone`
- 新しい挙動型が必要なら `Kinds.<name> = function(c){...}` を `04_move_engine.js` に足す（`c = {src,P,mv,slot,pos,eye,dir}`、`false` を返すと不発でCT消費なし）。
- 威力計算: `power × 0.6 × 攻撃係数 / 防御係数 × 相性(2.0/1.0/0.5) × タイプ一致1.5 × パッシブ`。無効(0倍)は存在しない。

## ゲーム仕様の要点

- **入室時**: 保存データを読む → `clearInventory`で全アイテム削除 → サバイバル+アドベンチャー化(`A.survivalAdventure`: `setGameMode`が有れば使い、無ければ `setClientOptions({canChange:false})`) → ロビーへ。
- **ガチャ**(`CFG.ECON`): 技(物理/特殊)・魔法(攻撃/補助)・ミックス。排出率 C52/B30/A13/S4.5/SS0.5%、10連はB以上1つ保証、重複は技Lv+1(Lv5ならコイン還元)。該当ランクが空なら一段下から出す。
- **技Lv**: Lv1〜5。威力+8%/CT-5%/魔法の効果時間+10% per Lv。実体は `Moves.at(mv, lv)`(コピー)で、`Eng.cast` が差し替える。技定義の原本は書き換えない。費用=ランク基本額×現在Lv。
- **モード**(`P.mode` = lobby/ranked/brawl/colosseum): PvPが通るのは「大乱闘の参加者同士」と「ランクの対戦相手(カウントダウン後)」だけ。ロビーでは攻撃技不可。CPU戦のCPUは `Mobs.spawn({once:true, owner, tier})` の使い捨て(撃破/離脱/ロビー帰還で `Mobs.drop`)。
- **ランク**: 100ptごとに1段階(木Ⅰ=0pt … ムーンオーブⅢ=1700pt〜)。勝 +30(格上ほど多め) / 負 -18 / 引分 0、コインも付与。
- **保存**(`Store`): コイン/所持技/技Lv/タイプ/配分/編成/ランク/戦績を JSON 化(技はインデックスで保存 → **新しい技は `Moves.list` の末尾側に足し、既存の並びを崩さない**)。書き込み先は ①Bloxdの永続API(候補名 `CFG.SAVE.NATIVE_*`) ②インベントリ30番の非表示セーブアイテム ③サーバーメモリ。`!save`でコード表示。`!load`と`!give`は `TEST_MODE` のみ(公開時はチート防止のため無効)。

- 10タイプ(単タイプ固定・ロビーで変更可)、固有パッシブは `TYPES[].passive`(`02_types.js`)。
- ステータス6種(HP/攻撃/特攻/魔法/防御/素早さ)を合計500ptで自由配分(`StatUtil`)。いつでもメニューか `!stat`/`!preset` で振り直し。
- **ロビーでは手持ちは空**(`CFG.LOBBY_NO_ITEMS`。インベントリ30番のセーブアイテムだけ残る)。ロビーの操作は Bキーのショップ画面(開かなければ `!menu`)。バトル参加(大乱闘/ランク/コロシアム/練習場)で `A.survivalAdventure`(サバイバル+アドベンチャー)、ロビーは `A.lobbyMode`。
- 能力は1つ最大 `CFG.STAT_MAX`=200。
- 命中時は攻撃側に必ず「-数値 ダメージ」+相手の残り(コロシアムの敵=実数値 / プレイヤー=%)。頭上表示 `Head`(07_modes.js): コロシアムは自分の敵の `❤ 現在/最大`、大乱闘・ランクは相手の `HP xx%`(`A.headTag` = `setOtherEntitySetting(viewer, target, 'nameTagInfo')`、無ければ `setMobSetting(name)`。実機要確認)。
- 敵(ゾンビ)の素の近接攻撃は `onMobDamagingPlayer` で無効。敵のダメージは技だけ。
- バトル中のホットバー: 1〜5=技(右クリックで発動, アイテム個数=残りCT秒) / 6=状態 / ロビーでは 7=コロシアム(コロシアム中は同じ7番が退出) 8=大乱闘 9=メニュー(Bキー画面) 0=ランクマッチ、バトル中は 7=ロビーへ(ランク中は2回押しで降参) 8=テスト用CTリセット。技アイテムはインベントリ操作で動かせない。
- 素手のダメージは `onPlayerDamagingOtherPlayer` で無効化。ダメージは全て技エンジン経由。ロビー(安全地帯)ではPvPダメージ無し。
- クールタイムは**技IDごと**に保持（枠入れ替えでの回避を防ぐ）。
- ダミー/CPUモブの HP は仮想HP(`Mobs`)。プレイヤーの HP は Bloxd の実HPを `Calc.effHP` で換算して増減する。
- **Bキー = ショップ画面をメニューとして使う**（World Code に「キー押下」イベントは無い。Bloxd は標準で B がショップ画面。`createShopItemForPlayer` で項目を作り、`onPlayerBoughtShopItem` の「決定」で反映）。
  - カテゴリ `Stats`(6ステータス: +1〜+50 / -1〜-50 を選んで実際に増減、プリセット) / `Moves`(5枠×全所持技のドロップダウン) / `Type`(10タイプ) / `Info`(状態・移動・ヘルプ)。
  - `CFG.MENU_LOBBY_ONLY`(既定 true)で、配分・編成・タイプ変更はロビー(安全地帯)内のみ。アリーナでは拒否メッセージ。
  - 予備: 9番スロット右クリック / チャット `!menu` で同じショップ画面を開く。ショップAPIが無い環境では `!hotbar` のホットバー型メニューに自動フォールバック。

## API の根拠と、実機で要確認の点

API 仕様は GitHub のコミュニティ版ドキュメント(非公式・古い可能性あり)を読んで合わせた:
`BlxCode/Bloxd.io-API` の `API Code.md` / `Callbacks.md`、`owcer/Bloxd-Shop-API-Docs` の `SHOP_API.md`。
ドキュメントで確認できたもの: 各コールバックの形式と戻り値、`applyHealthChange`(**整数のみ**) / `setHealth` / `applyEffect` / `setItemSlot`(`customDisplayName`/`customDescription`) /
`getSelectedInventorySlotI` / `attemptSpawnMob`(opts.name) / `despawnMob` / `broadcastSound`(位置は `{playerIdOrPos}`) / `sendFlyingMiddleMessage(id, [{str,style}], distance)` /
`getPlayerFacingInfo` / `getBlockSolidity` / `setBlockRect` / Shop API 一式。

ドキュメントに無い/不確かで、`A` に局所化してある(失敗しても落ちない。`!debug` で失敗API名と回数が見える):

| 項目 | 状況 |
|---|---|
| メッシュエンティティ作成 | `createEntity` はドキュメントに無い → ブロック代替描画で動作 |
| B キーでショップが開く | 公式ドキュメントでは未確認(ファンWiki情報)。開かない場合は 9番スロット/`!menu` で同じ画面を開ける |
| ショップ項目 | `image` は `'info-circle'`(ドキュメントの例)を全項目に使用。`canBuy:true`・コスト無しで購入できるかは実機確認 |
| `applyEffect` の `{inbuiltLevel}` | 効果名 `Speed`/`Slowness`/`Jump Boost` は確認済み。レベル指定のキー名は未確認 |
| `getMaxHealth` | ドキュメントに無い。無ければ最大HP=100として扱う |
| **プレイヤー永続データAPI** | 入手できたドキュメントに**存在しない**(`doPeriodicSave` のコメントに「custom db values」とあるのみ)。そのため上記②(インベントリのセーブアイテム。`getItemSlot`/`setItemSlot`はドキュメントにある)が実質の保存先。**ワールドがプレイヤーのインベントリを永続化する設定であることが前提** → 実機で「退出→再入室でコインが戻るか」要確認。戻らない場合は `A`/`Store` に正しいAPI名を足す |
| ゲームモード(サバイバル/アドベンチャー) | `setGameMode` 系APIはドキュメントに無い。`setClientOptions({canChange:false})` で近い状態にしている(HPはBloxd標準のまま) |
| モブ名 | `Pig`/`Cow`/`Zombie`/`Draugr Zombie`(候補順に試す。ドキュメントに一覧なし) |
| サウンド名 | `CFG.SOUND`(`hitHurt`)。失敗した名前は以後スキップ |
| `CFG.IMPULSE` | `applyImpulse` の体感の強さ。突進/ノックバックが弱い/強いならこの倍率を調整 |

## 座標とテスト環境

- ロビー `CFG.LOBBY`(0,150,0) / 練習場・コロシアム `CFG.ARENA`(64,150,0) / 大乱闘 `CFG.MODE.BRAWL`(140,150,0) / ランクマッチ `CFG.MODE.RANKED`(220,150,0) を空中に自動生成（地形と干渉しないよう y=150）。最初の参加者が入ると生成開始。
- 練習場(ARENA): 10タイプのダミー(報酬なし・倒しても数秒で復活)。コロシアムはここに専用CPUを出す。
- チャット: `!battle !ranked !cancel !brawl !col !exit !gacha <move|magic|mix> [10] !up <枠> !coin !rank !save`
- 技の検索: `!search <語…>`(全技。タイプ名/ID・物理/特殊/魔法/攻撃魔法/補助魔法・ランク・効果名・技名や説明の一部をAND。`所持`/`未所持`も可) / `!moves [語]`(所持技のみ) / `!info <技名|ID>` / `!equip <枠1-5> <技名|ID>`
- ショップ「技の編成」: ①検索欄(text) ②タイプ ③分類/ランク ④効果グループ/並び順 →絞り込んだ所持技(最大 `UI.MAX_OPTS`=45)から各枠に装備。「技図鑑」は同条件で全500技から詳細表示。状態は `P.ui.mv*`(保存しない)
- テスト用コマンド(`CFG.TEST_MODE`): `!cd` `!dummies` `!mesh` `!debug` `!clear` `!give <コイン>` `!load <コード>`。公開時は `TEST_MODE:false`。

## スモークテスト(`tools/smoke_test.js`)が見ているもの

相性表100通りを仕様と突き合わせ / **説明文のタイプ内重複なし・追加効果の無い攻撃技10%未満・効果の種類30以上** / 追加効果(急所/とどめ/たたり/防御貫通の倍率、やけど・のろいの継続ダメージ、鈍足/こおり/強化解除/能力ダウン/自己強化/連鎖/吸収/反動/反射バリア)と挙動フラグ(先制/全周囲/ブーメラン/扇状/ヒット&アウェイ) / 技検索UI(検索欄・ランク/分類/効果の絞り込み・CT順の並び替え・絞り込み後の装備・図鑑・`!search`複合条件・`!equip 技名`・`!info`) / 500技の内訳(各タイプ 物理20・特殊20・魔法10、ランク内訳、指定名) / ランクCT範囲 /
**演出**: 全500技の animStyle 整合・タイプ内の完全な使い回し無し・12モチーフ全使用・指定技(ひのこ/かえんほうしゃ/だいもんじ/ふんか/一撃必殺4種)の見た目 / SSは1秒チャージ中に判定が出ない / 弾が逆回転2重キューブで毎tick補間+残像 / 12モチーフ代表技のパーツ数・補間トラック数・①②③フェーズ / ヒット表示(数値・ばつぐん・タイプ一致)と2層SE・ピッチ1.0→1.15→1.3 / S・SS大量同時発動でも上限内・コアを間引かない・最後は全消滅 /
全500技の実発動(block モードは抜き取り)(メッシュ entity・block の両モード) / ホットバーUI遷移・ステータス合計≤500 / **ショップ(Bキー)経由の配分・編成・タイプ変更とロビー限定ゲート** / メッシュ上限・TTL・hideDist・deleteEntity漏れ /
ガチャ(3種のカテゴリ/ランク確率/10連保証/重複) / 技Lv(威力・CT・効果時間・費用) / 保存(再入室で復元・改ざんコード耐性・入室時の全アイテム削除) / ランクマッチ(マッチング・カウントダウン・勝敗pt/coin・離脱) / 大乱闘(キルコイン) / コロシアム(ウェーブ・ボス・退出・会場自動検知) / API全例外・欠落時にクラッシュしないこと。`Dbg.errors` が1件でもあれば失敗。

## コロシアム(連戦＆ボス戦)

- **専用の円形闘技場** `CFG.COLOSSEUM.POS`(300,150,0 / 半径20): 砂の床・中央の紋章(10タイプ色+金)・外壁・3段の観客席・東西南北の門(柱+金のまぐさ+かがり火)。`Game.coloJobs` で生成、ブロック名は `COLOSSEUM.BLOCKS` の候補順。練習場 `ARENA` は別物(ダミーのみ)。
- 流れ: prep(3-2-1カウントダウン) → intro(出現地点に魔法陣。ボスは赤い警告円+光の収束+揺れ) → 光柱と衝撃波で出現 → fight(ボスはHPバー表示) → 撃破で爆発(ボスは連鎖爆発) → クリアで花火+回復オーラ。
- 敵の攻撃の半分(ボスは全部)は**予告攻撃** `Colo.telegraph`: 赤い円 → `TELE_MS` 後に円内なら命中、外へ逃げれば「回避！」。ボスは 狙い撃ち/周囲ノヴァ/3連の雨。

- 開始: ロビーのホットバー7 / ショップ `b_col` / `!col` / **会場の座標へテレポート**。退出: 同7番 / `b_lobby` / `!exit`。いつでも退出可能で、稼いだコインと最高ウェーブ(`P.bestWave`)はそのまま持ち帰る。死亡でも同様(連戦は終了)。
- `Colo.compose(w)`: 通常ウェーブは2〜6体(swarm/duo/mixed/elite)、`CFG.COLOSSEUM.BOSS_EVERY`(=3)ウェーブごとにボス+取り巻き。敵は各タイプ(技を使う)。
- `Colo.spec`: ウェーブごとに HP / 攻撃 / 防御 / 報酬コインが増加、敵の技ランク上限 `Colo.rankMax` も段階的に上昇(C→B→A→S→SS)。ウェーブクリアでボーナスと35%回復。

## 会場とコードブロック

ロビーのコードブロックから下記座標へ**テレポートさせるだけ**で、`Mode.venueWatch`(0.25秒ごと、水平半径 `CFG.VENUE.R`=4)が検知して即開始する。座標はコメントとして `src/01_config.js` の `VENUE` にも記載。

| 会場 | 座標 | 動作 |
|---|---|---|
| コロシアム | (300, 151, 0) | 専用の円形闘技場。連戦を即開始(旧 (64,151,0) は練習場になり自動開始しない) |
| 大乱闘 | (140, 151, 0) | 参加 |
| ランクマッチ | (220, 151, 0) | 対戦待ち行列へ(その場で待機。`!cancel` でロビーへ戻る) |

## 注意(実機未確認)

- 出力は約287KB(圧縮前 約499KB)。`build.js` が ①技表を `MP()` 形式に詰め直し(展開結果が元と一致するか検証) ②terser(devDependency。`npm i`)で圧縮する。トップレベル名・プロパティ名は変えない。読める形で出すなら `node build.js --no-min`。貼り付け上限が不明なため、サイズ警告を出す。
- 永続保存はインベントリ30番のセーブアイテム前提(ワールドがインベントリを保存する設定が必要)。保存形式は `v:2`(所持技ビットマップ+Lv表+最高ウェーブ)。
