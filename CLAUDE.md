# CLAUDE.md - Bloxd Party (Bloxd.io World Code)

Bloxd Party is a 4-player party board game (dice, stars, items, minigames). It runs as one
Bloxd.io **World Code** script. Step 1 = base system. Step 2 = every tile kind, 6 voted boards with
their own gimmicks, 16 items, bonus stars. Later steps add the 20 minigames.

## Build / test

```
node build.js            # src/*.js -> dist_world_code.js (light minify) + syntax check + emoji check
node build.js --pretty   # same, keeps formatting (debugging)
node build.js --terser   # strong minify (run `npm install` once first)
node test/sim.js [turns] # layout rules + a full game on every board against a mock `api` (all PASS)
npm test                 # build + sim
```

Paste the whole `dist_world_code.js` into the World Code editor. Never edit the dist file by hand.

## Source layout (concatenated in this order, one global `BP`)

| file | role |
|---|---|
| `src/01_config.js` | `BP.CFG` constants, `BP.BLOCKS` (logical block -> candidate names), `BP.CHARS`, `BP.TILES`, `BP.KIND_QUOTA` |
| `src/02_i18n.js` | `BP.I18N.ja/en`, `BP.t(pid,key,args)`, `BP.tl(lang,key,args)` (records gaps in `BP.missingKeys` as `lang:key`), name helpers |
| `src/03_mesh_mgr.js` | `BP.call` (safe API), `BP.Sched` (timers), `BP.World` (validated setBlock, build queue, static layers), `BP.Mesh` (**the only owner of entities and block meshes**) |
| `src/04_chars_ui.js` | `BP.UI` (HUD/chat), `BP.Menu` (left = move, right = confirm), `BP.Lobby` (pedestals: character, turns, language, start, stage vote) |
| `src/05_board_core.js` | `BP.Board` (graph, geometry, doors, stars, traps), `BP.G` state, `BP.Game`, `BP.Cam`, `BP.Dice`, `BP.Move`, `BP.Roulette`, `BP.MG`, `BP.BONUS`, `BP.Results`, `BP.Flow` |
| `src/06_cpu_ai.js` | `BP.AI`: character pick, items (+ targets), branch, star, shop, ghost, minigame behaviour |
| `src/07_main.js` | Bloxd callbacks, `BP.Input` routing, `!` chat commands, boot |
| `src/08_stages.js` | `BP.Layout` (board DSL), `BP.Deco`, `BP.gim` / `BP.GS`, the 6 boards in `BP.STAGES` + `BP.STAGE_ORDER` |
| `src/09_items.js` | `BP.ITEMS` (16 items) and `BP.Items` (give, menus, effects) |
| `src/10_events.js` | `BP.Events`: pass events (star, shop, ghost) and every landing kind (lucky, bad, demon, chance, vs...) |

Game loop: `lobby -> Flow.openVote (12 s) -> tallyVote -> prepare (generate + build board) -> Flow.start
-> round (roundStart hook) -> turnOf (Dice) -> Move (branch / door / pass events) -> Events.land -> endTurn
... after 4 players -> MG.run -> endRound (roundEnd hook) -> ... -> Results (bonus stars) -> Flow.toLobby`.

## Bloxd.io API rules used by this project

- Callbacks are **assigned** as globals (`tick = function (ms) {}`, `onPlayerJoin = ...`), not declared.
  Every callback body is wrapped in `BP.safeRun` so no exception ever reaches the engine.
- Callbacks used: `tick`, `onPlayerJoin`, `onPlayerLeave`, `onPlayerClick(pid, wasAlt, x, y, z, block)`,
  `onPlayerAltAction`, `onPlayerChat` (return `false` = hide the `!command`), `onPlayerChangeBlock`
  (`"preventChange"`), `onPlayerDamagingOtherPlayer` / `onPlayerDamagingMob` / `onMobDamagingPlayer` (`"preventDamage"`).
- Only call an API through `BP.call("name", ...)` or after `BP.has("name")`. Optional or uncertain
  functions (`setCameraDirection`, `sendFlyingMiddleMessage`, `setMobSetting`, `isBlockInLoadedChunk`,
  `blockNameToBlockId`, `attemptSpawnMob`, `deleteEntity`, `despawnMob`) are always guarded and
  silently skipped when missing.
- Blocks: never write a raw block name in game code. Use a logical key from `BP.BLOCKS`
  (`BP.World.set(x,y,z,"BLUE")`). `BP.World` validates names (`blockNameToBlockId` when available,
  else try/catch on `setBlock`), falls back through the candidate list, and remembers which name works.
  Candidate names are real Bloxd blocks (wool colours, Glass, Stone, Dirt, Grass, Maple Log/Leaves, Ice, Gold Block...).
- Mobs: bodies use real Bloxd mob types (`Wolf`, `Bear`, `Stag`, `Cave Golem`, `Frost Golem`,
  `Draugr Knight/Zombie/Skeleton`, `Pig`, `Cow`, `Sheep`, `Deer`). Bloxd has no slime/wizard/ninja mob,
  so those characters use a stand-in body (see `BP.CHARS`). If no mob can spawn, `BP.Mesh` draws a
  2-block statue in the character colour, so the game always works.
- Large builds go through `BP.World.enqueue` (`CFG.BUILD_BUDGET` setBlocks per tick), so one tick never does too much work.
  Unloaded chunks are retried later.
- HUD uses `setClientOption(pid, "RightInfoText" | "middleTextUpper" | "middleTextLower", ...)`,
  cached per player (only changed values are sent). Important events also go to chat.

## Mesh / entity limit (400)

- Only `BP.Mesh` spawns or deletes anything. `BP.Mesh.piece()` = character body (mob or statue).
  `BP.Mesh.draw(key, cells)` = block-built mesh (dice, star beacons, doors, trap markers, sky, camera box, podium) with diffing.
  When a mesh cell goes away, `Mesh.under()` restores what was below it (another mesh, else the static
  `World.base` cell, else Air), so meshes never punch holes in the board.
- Static scenery (lobby, board) is built with `World.buildLayer(name, cells)`, which diffs against the
  previous layer of that name; `World.setBase` repaints one cell (tide, tile repaint).
- `CFG.MESH_LIMIT` (400) is a hard cap; when it is reached, pieces fall back to block statues.
- Cleanup: `Flow.toLobby()` -> gimmick `cleanup`, `Board.clearStars`, traps, then `Mesh.removeAll()` (deletes every
  entity with `deleteEntity`, falling back to `despawnMob`, and clears every block mesh).
  `onPlayerLeave` -> `Mesh.removeByOwner(pid)`. Server shutdown -> `removeAll()`. `!status` shows live counts.

## Boards (`src/08_stages.js`)

- A stage = `{ key, color, theme, podium, doubleStar?, layout(L), decor(D), gimmick }` plus `stage_<key>` and `gimmick_<key>` text.
- Grid: one tile every `CFG.TILE_SPACING` (5) blocks; a tile is a 3x3 floor, joined by 2-block paths. Area 60x60.
- `L.add(gx, gz, h, tags)`, `L.walk(from, "E3 S2+1 N1-2 W2=4")` (dir, steps, `+d`/`-d` height change per step, `=h` absolute),
  `L.link(a, b, {lock, tide})`, `L.tag` / `L.tagAt`. Tags: `start shop boo station stN.. cannon slot starc sea lava nightboo`.
  Untagged tiles get random kinds from `BP.KIND_QUOTA` every game.
- Rules (checked by `test/sim.js`): 40-50 tiles, links only between grid neighbours, height 0-8 with steps <= 2,
  3-4 free branches, exactly 1 locked link (key door), 2 shops, 1 ghost, 5-6 star spots reachable without a key.
- Gimmick hooks (all optional, called by `BP.gim(name, ...)`): `setup`, `roundStart(done)`, `roundEnd(turn, done)`,
  `turnStart(slot, done)`, `pass(slot, tile, cont) -> bool`, `land(slot, kind, done) -> bool`, `anyLand`, `happen(slot, done)`,
  `starPrice`, `demonMult`, `linkOpen(link)`, `kindOverride(tile)`, `extraBoo(tile)`, `hopArc(tile)`, `hud(lang)`, `cleanup`.
  Per-game state goes in `BP.GS()`. Call `Board.computeDist()` after opening or closing links.

## Conventions

- **No emoji anywhere** (code, strings, docs). `build.js` fails if it finds one.
- All player-facing text goes through i18n keys in both `ja` and `en`. The simulator fails on missing keys.
  Pass localised names as `function (lang) {...}` arguments.
- All delays use `BP.Sched.after(ms, fn)` (cleared on reset). Never use real timers.
- Long-running flows call `BP.Game.mark()`. A watchdog (`CFG.WATCHDOG_MS`) forces the next turn if a flow stalls.
- ES2015 only, no modules. Each `src` file must parse on its own.

## Extension points (later steps)

- Stages: see "Boards" above; add the key to `BP.STAGE_ORDER` (the lobby makes one vote pedestal per stage).
- Items: add to `BP.ITEMS` (`src/09_items.js`) + effect in `BP.Items.apply` + AI in `BP.AI.useItem/shop` + `it_<key>` text.
- Minigames: `BP.MG.register({ key, start(st), tick(st), input(st, slot, alt), lower(st, lang) }, inPool)`,
  finish with `BP.MG.finish(gainsPerSlot)`. Add `mg_<key>` and `mg_rules_<key>` text. VS tiles reuse the pool.
- Tile kinds: `BP.TILES` + `BP.Events.landKind` (or a pass handler) + `tile_/td_` text + `BP.KIND_QUOTA` if random.
