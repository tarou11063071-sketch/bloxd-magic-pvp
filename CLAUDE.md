# CLAUDE.md — 特殊・魔法PvP (Bloxd.io World Code)

Bloxd.io の **World Code** で動くアクションPvP。10タイプ × 将来50技 = 500技まで拡張できるよう、
データ(技定義)と挙動(Kinds)とメッシュ管理を分離している。

## コマンド

```bash
node build.js              # src/ を結合 → dist_world_code.js を出力 + 構文/静的チェック + スモークテスト
node build.js --no-smoke   # スモークテストを省略
node tools/smoke_test.js   # 既存の dist_world_code.js に対してテストだけ実行
```

`dist_world_code.js` を **丸ごと** Bloxd の World Code に貼る。`dist_world_code.js` は生成物なので直接編集しない（`src/` を編集して再ビルド）。

## ファイル構成（結合順 = 依存順。`build.js` の `FILES` に登録が必要）

| ファイル | 役割 |
|---|---|
| `src/01_config.js` | `CFG`(全定数) / `Dbg` / `U`,`V`(数学) / **`A`(Bloxd APIアダプタ)** |
| `src/02_types.js` | 10タイプ・相性表・固有パッシブ・ランク・ステータス式(`Calc`)・`moveLine()` |
| `src/03_mesh_mgr.js` | **`Mesh`(メッシュ一元管理)** と `Fx`(演出ヘルパー) |
| `src/04_move_engine.js` | `Status`/`Ent`/`Eng`/`Combat`/`Sched`/`Proj`/`Zone`/`Fam`/`Mobs` と 16種の挙動型 `Kinds.*`、`defineMove()` |
| `src/05_moves_init.js` | 初期50技 + SS2技のデータ(`M({...})`) |
| `src/06_ui.js` | ホットバー型メニュー / ステータス振り / 編成 / タイプ選択 / チャットコマンド |
| `src/07_main.js` | `Game`(ロビー/アリーナ生成・ダミー/CPU) と Bloxd コールバック(`tick`, `onPlayerJoin` …) |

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

- `Mesh.spawn({pos, block, size, ttl, prio, owner, follow})` 以外で演出エンティティを作らない。`Fx.*` も内部で `Mesh.spawn` を使う。
- **`hideDist: 40`**: プレイヤーから40ブロック以内にしか生成しない(+エンジンにも `hideDist` を渡す)。
- **TTL**: 全メッシュに強制寿命。`CFG.MESH.MAX_TTL`(9s)を超える寿命は存在しない。
- **300個超(`SOFT`)または近傍100個超で自動軽量化**: `prio:0`(装飾)を作らない / 寿命を半分に。
- **380個(`HARD`)で打ち止め**: 低優先度・古い順に強制削除してから生成。
- **確実な `deleteEntity`**: `Mesh._kill` が必ず `A.remove()` を呼び、失敗したIDは再試行キューへ(最大5回)。`onClose`/`!clear` で `Mesh.clearAll()`。
- `prio`: 0=装飾(軽量化時は作られない) / 1=通常 / 2=重要(弾・バリア・拘束の氷)。
- **入手できたAPIドキュメントに `createEntity` / `deleteEntity` は載っていない**。そのため現状は実質 **ブロック代替描画**（`api.setBlock`/`getBlock` は実在）で動く。`hideDist`・TTL・上限管理はブロック代替でも同じく効く。メッシュエンティティの作成APIが判明したら `A.createMesh` だけ差し替える。
- エンティティAPIが使えない/不正な場合は自動で**ブロック代替描画**(演出を一時ブロックで表現し、TTLで Air に戻す)に切り替わる。
- プレイヤー離脱時は `Eng.purge(id)` が `Mesh.clearOwner` / `Sched.clearOwner` 等を呼ぶ。

## 技を追加する（500技へ）

`src/05_moves_init.js` に1行足すだけ:

```js
M({ id:'x_foo', name:'ブレイドオーラ', type:'normal', cat:'phys', rank:'B', kind:'combo',
    power:70, range:3.5, ct:8, hits:4, desc:'説明' });
```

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

- 10タイプ(単タイプ固定・ロビーで変更可)、固有パッシブは `TYPES[].passive`(`02_types.js`)。
- ステータス6種(HP/攻撃/特攻/魔法/防御/素早さ)を合計500ptで自由配分(`StatUtil`)。いつでもメニューか `!stat`/`!preset` で振り直し。
- ホットバー: 1〜5=技(右クリックで発動, アイテム個数=残りCT秒) / 6=状態 / 7=ロビー⇄アリーナ / 8=テスト用CTリセット / 9=メニュー(=Bキー画面を開く)。技アイテムはインベントリ操作で動かせない。
- 素手のダメージは `onPlayerDamagingOtherPlayer` で無効化。ダメージは全て技エンジン経由。ロビー(安全地帯)ではPvPダメージ無し。
- クールタイムは**技IDごと**に保持（枠入れ替えでの回避を防ぐ）。
- ダミー/CPUモブの HP は仮想HP(`Mobs`)。プレイヤーの HP は Bloxd の実HPを `Calc.effHP` で換算して増減する。
- **Bキー = ショップ画面をメニューとして使う**（World Code に「キー押下」イベントは無い。Bloxd は標準で B がショップ画面。`createShopItemForPlayer` で項目を作り、`onPlayerBoughtShopItem` の「決定」で反映）。
  - カテゴリ `Stats`(6ステータス: 数値入力「120」=設定 /「+10」「-5」=増減、プリセット) / `Moves`(5枠×全所持技のドロップダウン) / `Type`(10タイプ) / `Info`(状態・移動・ヘルプ)。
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
| モブ名 | `Pig`/`Cow`/`Zombie`/`Draugr Zombie`(候補順に試す。ドキュメントに一覧なし) |
| サウンド名 | `CFG.SOUND`(`hitHurt`)。失敗した名前は以後スキップ |
| `CFG.IMPULSE` | `applyImpulse` の体感の強さ。突進/ノックバックが弱い/強いならこの倍率を調整 |

## 座標とテスト環境

- ロビー `CFG.LOBBY`(0,150,0) と アリーナ `CFG.ARENA`(64,150,0) を空中に自動生成（地形と干渉しないよう y=150）。最初の参加者が入ると生成開始。
- アリーナ: 10タイプのダミー(各タイプ色のタイル上)とCPUゾンビ3体。倒しても数秒で復活。
- テスト用コマンド(`CFG.TEST_MODE`): `!cd` `!dummies` `!mesh` `!debug` `!clear`。公開時は `TEST_MODE:false`。

## スモークテスト(`tools/smoke_test.js`)が見ているもの

相性表100通りを仕様と突き合わせ / 50技の内訳(物理2・特殊1・攻撃魔法1・補助魔法1 ×10タイプ) / ランクCT範囲 /
全52技の実発動(メッシュ entity・block の両モード) / ホットバーUI遷移・ステータス合計≤500 / **ショップ(Bキー)経由の配分・編成・タイプ変更とロビー限定ゲート** / メッシュ上限・TTL・hideDist・deleteEntity漏れ /
API全例外・欠落時にクラッシュしないこと。`Dbg.errors` が1件でもあれば失敗。
