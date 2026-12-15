# CLAUDE.md - Bloxd Party (Bloxd.io World Code)

Bloxd Party is a 4-player party board game (dice, stars, items, minigames). It runs as one
Bloxd.io **World Code** script. This is step 1: the base system. Later steps add 6 stages,
16 items and 20 minigames on top of it.

## Build / test

```
node build.js            # src/*.js -> dist_world_code.js (light minify) + syntax check + emoji check
node build.js --pretty   # same, keeps formatting (debugging)
node build.js --terser   # strong minify (run `npm install` once first)
node test/sim.js [turns] # plays full games against a mock `api` (must print 3x PASS)
npm test                 # build + sim
```

Paste the whole `dist_world_code.js` into the World Code editor. Never edit the dist file by hand.

## Source layout (concatenated in this order, one global `BP`)

| file | role |
|---|---|
| `src/01_config.js` | `BP.CFG` constants, `BP.BLOCKS` (logical block -> candidate names), `BP.CHARS`, `BP.TILES`, `BP.ITEMS`, `BP.STAGES` |
| `src/02_i18n.js` | `BP.I18N.ja/en`, `BP.t(pid,key,args)`, `BP.tl(lang,key,args)`, name helpers |
| `src/03_mesh_mgr.js` | `BP.call` (safe API), `BP.Sched` (timers), `BP.World` (validated setBlock + build queue), `BP.Mesh` (**the only owner of entities and block meshes**) |
| `src/04_chars_ui.js` | `BP.UI` (HUD/chat), `BP.Menu` (left = move, right = confirm), `BP.Lobby` (pedestals, character select, turn count, language) |
| `src/05_board_core.js` | `BP.Board`, `BP.G` state, `BP.Game`, `BP.Cam` (top-down camera box), `BP.Dice`, `BP.Items`, `BP.Move`, `BP.Events`, `BP.MG` (minigame registry), `BP.Results`, `BP.Flow` |
| `src/06_cpu_ai.js` | `BP.AI`: character pick, item use, branch choice, star, shop, minigame behaviour |
| `src/07_main.js` | Bloxd callbacks, `BP.Input` routing, `!` chat commands, boot |

Game loop: `lobby -> Flow.start -> round -> turnOf (Dice) -> Move (branch/star/shop) -> Events.land
-> endTurn ... after 4 players -> MG.run -> endRound -> ... -> Results -> Flow.toLobby`.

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
  `BP.Mesh.draw(key, cells)` = block-built mesh (dice, star beacon, camera box, podium) with diffing.
- `CFG.MESH_LIMIT` (400) is a hard cap; when it is reached, pieces fall back to block statues.
- Cleanup: `Flow.toLobby()` -> `Mesh.removeAll()` (deletes every entity with `deleteEntity`,
  falling back to `despawnMob`, and clears every block mesh). `onPlayerLeave` -> `Mesh.removeByOwner(pid)`.
  Server shutdown -> `removeAll()`. `!status` shows live entity / mesh counts.

## Conventions

- **No emoji anywhere** (code, strings, docs). `build.js` fails if it finds one.
- All player-facing text goes through i18n keys in both `ja` and `en`. The simulator fails on missing keys.
  Pass localised names as `function (lang) {...}` arguments.
- All delays use `BP.Sched.after(ms, fn)` (cleared on reset). Never use real timers.
- Long-running flows call `BP.Game.mark()`. A watchdog (`CFG.WATCHDOG_MS`) forces the next turn if a flow stalls.
- ES2015 only, no modules. Each `src` file must parse on its own.

## Extension points (later steps)

- Stages: add to `BP.STAGES` (+ `STAGE_ORDER`): tiles `[gx, gz, kind]`, `loop`, `links` (branches), `starCandidates`, decoration.
- Items: add to `BP.ITEMS` + effect in `BP.Items.use` + AI in `BP.AI.useItem/shop` + `it_<key>` text.
- Minigames: `BP.MG.register({ key, start(st), tick(st), input(st, slot, alt), lower(st, lang) }, true)`,
  finish with `BP.MG.finish(gainsPerSlot)`. Add `mg_<key>` and `mg_rules_<key>` text.
- Tile kinds: `BP.TILES` + `BP.Events.land` + `tile_/td_` text.
