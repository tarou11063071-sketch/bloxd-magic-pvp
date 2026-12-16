# CLAUDE.md - Bloxd Party (Bloxd.io World Code)

Bloxd Party is a 4-player party board game (dice, stars, items, minigames). It runs as one
Bloxd.io **World Code** script. Step 1 = base system. Step 2 = every tile kind, 6 voted boards with
their own gimmicks, 16 items, bonus stars. Step 3 = B key menu (shop UI), tilted party camera,
3D command menu (mesh panels), detailed scenery on all 6 boards. Step 4 = minigame engine + 40 action minigames
(`src/minigames/`: 20 free-for-all, 10 2vs2, 10 1vs3).

## Build / test

```
node build.js            # src/*.js -> dist_world_code.js (light minify) + syntax check + emoji check
node build.js --pretty   # same, keeps formatting (debugging)
node build.js --terser   # strong minify (run `npm install` once first)
node test/sim.js [turns] # all 40 minigames forced once, real block names, layout + camera rules, a full game on every board (all PASS)
npm test                 # build + sim
```

Paste the whole `dist_world_code.js` into the World Code editor. Never edit the dist file by hand.

## Source layout (concatenated in this order, one global `BP`)

| file | role |
|---|---|
| `src/01_config.js` | `BP.CFG` constants, `BP.BLOCKS` (logical block -> candidate names), `BP.CHARS`, `BP.TILES`, `BP.KIND_QUOTA` |
| `src/02_i18n.js` | `BP.I18N.ja/en`, `BP.t(pid,key,args)`, `BP.tl(lang,key,args)` (records gaps in `BP.missingKeys` as `lang:key`), name helpers |
| `src/03_mesh_mgr.js` | `BP.call` (safe API), `BP.Sched` (timers), `BP.World` (validated setBlock, build queue, static layers), `BP.Mesh` (**the only owner of entities and block meshes**) |
| `src/04_chars_ui.js` | `BP.UI` (HUD/chat, styled text + icons + progress bar), `BP.Menu` (left = move, right = confirm), `BP.Lobby` (plaza, host NPC, previews, picks / votes / turns state) |
| `src/05_board_core.js` | `BP.Board` (graph, geometry, doors, mesh stars, traps), `BP.G` state, `BP.Game`, `BP.Dice` (turn menu dice / item / map, mesh dice), `BP.Move`, `BP.Roulette`, `BP.MG`, `BP.BONUS`, `BP.Results`, `BP.Flow` |
| `src/06_cpu_ai.js` | `BP.AI`: character pick, items (+ targets), branch, star, shop, ghost, minigame behaviour |
| `src/07_main.js` | Bloxd callbacks, `BP.Input` routing, `!` chat commands, boot |
| `src/08_stages.js` | `BP.Layout` (board DSL), `BP.Deco`, `BP.gim` / `BP.GS`, the 6 boards in `BP.STAGES` + `BP.STAGE_ORDER` |
| `src/09_items.js` | `BP.ITEMS` (16 items) and `BP.Items` (give, menus, effects) |
| `src/10_events.js` | `BP.Events`: pass events (star, shop, ghost) and every landing kind (lucky, bad, demon, chance, vs...) |
| `src/11_view_ui.js` | `BP.Cam` (tilted `gameCamera` fixed mode, map overview, glass box fallback), `BP.MeshUI` (3D menu panels), `BP.BMenu` (B key -> shop UI lobby menu) |
| `src/12_deco_kit.js` | `BP.Deco` prototype: seeded rng, shapes (disc, ring, dome, cone, arch...), occupancy (`free`, `claim`, `maxH`), prefabs (trees, fountain, gazebo, ship, train, roulette, slot tower, rocket, frame, scatter) |
| `src/13_stage_art.js` | `BP.Art` helpers and the `decor` + shop `icon` of each of the 6 boards |
| `src/minigames/00_mg_core.js` | `BP.Arena` (minigame stage: builder, runtime `set` / `fill` / `group`, full delete), `BP.MG` (format decision, 7-pick roulette, warp, countdown, actors + CPU physics, input, results, teardown), `BP.addText` |
| `src/minigames/01_ffa_20.js` | the 20 free-for-all minigames and their text |
| `src/minigames/02_2v2_10.js` | the 10 tag (2vs2) minigames (`st.team`: 0 = blue, 1 = red) |
| `src/minigames/03_1v3_10.js` | the 10 asymmetric (1vs3) minigames (`st.team`: 0 = solo, 1 = the three) |

Game loop: `lobby -> Flow.openVote (12 s) -> tallyVote -> prepare (generate + build board) -> Flow.start
-> round (roundStart hook) -> turnOf (Dice) -> Move (branch / door / pass events) -> Events.land -> endTurn
... after 4 players -> MG.run -> endRound (roundEnd hook) -> ... -> Results (bonus stars) -> Flow.toLobby`.

## Bloxd.io API rules used by this project

- Callbacks are **assigned** as globals (`tick = function (ms) {}`, `onPlayerJoin = ...`), not declared.
  Every callback body is wrapped in `BP.safeRun` so no exception ever reaches the engine.
- Callbacks used: `tick`, `onPlayerJoin`, `onPlayerLeave`, `onPlayerClick(pid, wasAlt, x, y, z, block)`,
  `onPlayerAltAction`, `onPlayerChat` (return `false` = hide the `!command`), `onPlayerChangeBlock`
  (`"preventChange"`), `onPlayerDamagingOtherPlayer` / `onPlayerDamagingMob` / `onMobDamagingPlayer` (`"preventDamage"`),
  `onPlayerPressedButton` (B key custom button), `onPlayerBoughtShopItem` / `onPlayerToggledShopMenu` (B menu),
  `onWorldAttemptChangeBlock` (returns `"preventChange"` for `FluidFlow`, so decorative water / lava never spreads).
- Reference: the official API docs (github.com/Bloxdy/code-api). `test/bloxd_block_names.txt` and
  `test/bloxd_item_names.txt` are copied from its block / item name lists; the simulator rejects any other name.
- Only call an API through `BP.call("name", ...)` or after `BP.has("name")`. Optional or uncertain
  functions (`setCameraDirection`, `sendFlyingMiddleMessage`, `setMobSetting`, `isBlockInLoadedChunk`,
  `blockNameToBlockId`, `attemptSpawnMob`, `deleteEntity`, `despawnMob`) are always guarded and
  silently skipped when missing.
- Blocks: never write a raw block name in game code. Use a logical key from `BP.BLOCKS`
  (`BP.World.set(x,y,z,"BLUE")`). `BP.World` validates names (`blockNameToBlockId` when available,
  else try/catch on `setBlock`), falls back through the candidate list, and remembers which name works.
  Every candidate name must be in `test/bloxd_block_names.txt` (checked by the simulator).
- Mobs: bodies use real Bloxd mob types (`Wolf`, `Bear`, `Stag`, `Cave Golem`, `Frost Golem`,
  `Draugr Knight/Zombie/Skeleton`, `Pig`, `Cow`, `Sheep`, `Deer`). Bloxd has no slime/wizard/ninja mob,
  so those characters use a stand-in body (see `BP.CHARS`). If no mob can spawn, `BP.Mesh` draws a
  2-block statue in the character colour, so the game always works.
- Large builds go through `BP.World.enqueue` (`CFG.BUILD_BUDGET` setBlocks per tick), so one tick never does too much work.
  Unloaded chunks are retried later.
- HUD uses `setClientOption(pid, "RightInfoText" | "middleTextUpper" | "middleTextLower", ...)` with styled text,
  Font Awesome icons and a `ProgressBar` (build progress), cached per player. Important events also go to chat.
- Lobby input = B key only: `customButtons` (`keycode: "KeyB"`) -> `onPlayerPressedButton` -> `BP.BMenu.open` builds
  per-player shop categories (`bp_start`, `bp_char`, `bp_stage`, `bp_set`) with `createShopItemForPlayer` and opens them
  with `openShop`; "buying" an entry (cost 0) is the selection. Chat commands stay as a fallback.
- Camera: `setClientOption(pid, "gameCamera", { mode: "fixed", position, lookAt, fov, blendInMs })`, looking towards +z
  from behind and above (`CFG.CAM_ELEV`, `CAM_DIST`). Bodies wait in a sealed booth under the board. If the option
  throws, `BP.Cam` falls back to the glass camera box + `setCameraDirection`. `mode: "default"` gives the camera back.

## Mesh / entity limit (400)

- Only `BP.Mesh` spawns or deletes anything. `BP.Mesh.piece()` = character body (Person mesh, else mob, else statue).
  `BP.Mesh.ent(key, type, opts, pos, owner, tag)` = mesh entity (`attemptCreateMeshEntity`: Box / BloxdBlock / Person),
  used for dice, stars, menu panels and the lobby host; `Mesh.entSetting` sets `nameTagInfo` per viewer.
  `BP.Mesh.draw(key, cells)` = block-built mesh (dice, star beacons, doors, trap markers, sky, camera box, podium) with diffing.
  When a mesh cell goes away, `Mesh.under()` restores what was below it (another mesh, else the static
  `World.base` cell, else Air), so meshes never punch holes in the board.
- Static scenery (lobby, board) is built with `World.buildLayer(name, cells)`, which diffs against the
  previous layer of that name; `World.setBase` repaints one cell (tide, tile repaint).
- `CFG.MESH_LIMIT` (400) is a hard cap; when it is reached, pieces fall back to block statues.
- Cleanup: `Flow.toLobby()` -> gimmick `cleanup`, `Board.clearStars`, traps, then `Mesh.removeAll()` (deletes every
  entity with `deleteEntity`, falling back to `deleteMeshEntity` / `despawnMob`, and clears every block mesh).
  After the players are back in the lobby, `World.clearLayer("board")` deletes the finished board (every cell -> air through the build queue; checked by the simulator). `onPlayerLeave` -> `Mesh.removeByOwner(pid)`. Server shutdown -> `removeAll()`. `!status` shows live counts.

## Boards (`src/08_stages.js` layout + gimmick, `src/13_stage_art.js` scenery)

- A stage = `{ key, color, theme, podium, doubleStar?, icon, layout(L), decor(D), gimmick }` plus `stage_<key>` and `gimmick_<key>` text.
  `icon` is a real item name (B menu image).
- Grid: one tile every `CFG.TILE_SPACING` (5) blocks; a tile is a 3x3 floor, joined by 2-block paths. Area 80x80 (grid 15x15).
- `L.add(gx, gz, h, tags)`, `L.walk(from, "E3 S2+1 N1-2 W2=4")` (dir, steps, `+d`/`-d` height change per step, `=h` absolute),
  `L.link(a, b, {lock, tide})`, `L.tag` / `L.tagAt`. Tags: `start shop boo station stN.. cannon slot starc sea lava nightboo`.
  Untagged tiles get random kinds from `BP.KIND_QUOTA` every game.
- Rules (checked by `test/sim.js`): 50-100 tiles (current boards 78-84, about 82 on average, each with its own route shape), links only between grid neighbours, height 0-10 with steps <= 3,
  4-12 free branches, no dead end and a way back to start from every tile without key or tide, exactly 1 locked link (key door), 2 shops, 1 ghost, 5-9 star spots reachable without a key,
  a landmark taller than 12, and the camera check: rays from the turn camera and the map overview to the 9 cells
  of every tile must not be blocked by opaque scenery (glass, water, lanterns, flowers, carpets count as see-through).
- Scenery (`decor(D)`, local coordinates, floor y = -1, tile top y = h): use the deco kit. `Board.cells()` drops every
  decor cell above a tile or path column and clips to the area, so props never cover the route. Put tall things on
  the far side (+z) or the flanks; `D.free` / `D.claim` / `D.maxH` / `D.scatter` keep props off the route and low in
  front of tiles. Call `D.seed(n)` first so a board is identical every build (layer diffing). Build cost is about
  14-24k cells per board (`CFG.BUILD_BUDGET` per tick, progress shown in the HUD).
- Gimmick hooks (all optional, called by `BP.gim(name, ...)`): `setup`, `roundStart(done)`, `roundEnd(turn, done)`,
  `turnStart(slot, done)`, `pass(slot, tile, cont) -> bool`, `land(slot, kind, done) -> bool`, `anyLand`, `happen(slot, done)`,
  `starPrice`, `demonMult`, `linkOpen(link)`, `kindOverride(tile)`, `extraBoo(tile)`, `hopArc(tile)`, `hud(lang)`, `cleanup`.
  Per-game state goes in `BP.GS()`. Call `Board.computeDist()` after opening or closing links.

## Minigames (`src/minigames/`)

- After the 4 turns of a round, each slot's landing space gives a colour (`MG.colorOf`: blue-ish / red-ish, others random):
  all the same = FFA, 2+2 = 2vs2, 1+3 = 1vs3 (the odd colour out plays solo). VS spaces always use FFA.
- `MG.pickList`: up to 7 games of the format not played yet in this match (`MG.played`, reset by `Flow.start` / `toLobby`;
  a format's list resets only when it is used up). The roulette (about 2.5 s, `uiClick` ticks, `levelup`) lands on the pick,
  rules show 2 s, then everybody warps. Stage = `Arena.origin()` (east of the board area, never on the board).
- The stage is built while the roulette spins (`World.buildLayer("mg")`); players are pinned to their spawn until it stands.
  Teardown (after the results): inventories cleared, client options reset, `Cam.place` back to the board camera,
  `Mesh.removeByTag("mg")` (CPU bodies, mobs), `mg:` block meshes cleared, then `Arena.clear()` sets every cell the stage ever
  touched to Air and re-checks with `getBlock` until nothing is left. The simulator checks the stage area is empty after every game.
- Game definition: see the header of `00_mg_core.js`. Local coordinates (players stand on y = 0). Change blocks during a game
  only with `Arena.set` / `fill` / `group`. CPUs: `cpu(st, a, dt)` sets `a.mx` / `a.mz` / `a.jump` (core physics) or moves the
  actor itself with `a.free = true`. Humans are read from `getPosition`; clicks use the engine block coords, else a ray from
  `getPlayerFacingInfo`. Knockback uses `applyImpulse` (fallbacks `setVelocity`, `setPosition`).
- Payout FFA: 10 / 6 / 3 / 0 by rank (ties share). Teams: winners 10, draw 3. Team games return `M.winTeam(st, t)` /
  `M.teamByTotal` / `M.teamSurvive`. Shared helpers: `M.foe`, `M.mates`, `M.members`, `M.solo`, `M.mobAdd` / `mobStep`
  (chaser mobs), `M.strike` / `tickStrikes` (warning ring + meteor), `M.los`, `M.rayNear`. Items `[name, n, team]` go to one
  team only; `"TWOOL"` = team wool. A CPU hit by `M.push` is staggered for 0.3 s.
- Extra callbacks: `onPlayerDamagingOtherPlayer` / `onPlayerDamagingMeshEntity` (melee), `onPlayerUsedThrowable` (snowballs
  followed every tick), `onPlayerChangeBlock` (allowed only when the running game says so, tracked for deletion),
  `onPlayerReceivingKnockback` (0 during minigames: games apply their own).

## Conventions

- **No emoji anywhere** (code, strings, docs). `build.js` fails if it finds one.
- All player-facing text goes through i18n keys in both `ja` and `en`. The simulator fails on missing keys.
  Pass localised names as `function (lang) {...}` arguments.
- All delays use `BP.Sched.after(ms, fn)` (cleared on reset). Never use real timers.
- Long-running flows call `BP.Game.mark()`. A watchdog (`CFG.WATCHDOG_MS`) forces the next turn if a flow stalls.
- ES2015 only, no modules. Each `src` file must parse on its own.

## Extension points (later steps)

- Stages: see "Boards" above; add the key to `BP.STAGE_ORDER` (the B menu lists one vote entry per stage).
- Items: add to `BP.ITEMS` (`src/09_items.js`) + effect in `BP.Items.apply` + AI in `BP.AI.useItem/shop` + `it_<key>` text.
- Minigames: `BP.MG.register({ key, mode: "ffa" | "2v2" | "1v3", ... })` in a `src/minigames/` file (add it to `build.js`),
  text `mg_<key>` + `mg_rules_<key>` in ja / en via `BP.addText`. Team games read `st.team[i]` (1vs3: team 0 = the solo player).
- Tile kinds: `BP.TILES` + `BP.Events.landKind` (or a pass handler) + `tile_/td_` text + `BP.KIND_QUOTA` if random.
