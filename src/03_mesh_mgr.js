/* =====================================================================
 * 特殊・魔法PvP  03_mesh_mgr.js
 *   全メッシュの一元管理（物理なし400上限 / 描画100上限 対策）
 *
 *  - 演出用メッシュは必ず Mesh.spawn() を通す（直接 createEntity しない）
 *  - hideDist: 近くにプレイヤーが居ない位置には生成しない + エンジンにも hideDist を渡す
 *  - TTL: すべてのメッシュに強制寿命。MAX_TTL を超える寿命は存在しない
 *  - 300個超(SOFT)で自動軽量化: 装飾(prio0)を作らない / 寿命を半分に
 *  - 380個超(HARD)は低優先度・古い順に強制削除
 *  - 削除は A.remove()（deleteEntity）。ブロック代替描画時は Air に戻す
 *  - エンティティAPIが使えない/不正な場合は自動でブロック代替描画へ切替
 *
 *  prio: 0=装飾(軽量化時は作らない) 1=通常 2=重要(弾・陣・バリア)
 * ===================================================================== */

var Mesh = {
  mode: 'none',
  h: [],            // 生存ハンドル
  cells: {},        // ブロック代替時の占有セル "x,y,z" -> handle
  budget: 0,        // 今tickの装飾生成予算
  near: 0,          // プレイヤー近傍(hideDist内)にあるメッシュ数
  _nearTick: 0,
  entFail: 0,
  retry: [],        // deleteEntity に失敗したエンティティID(再試行キュー)
  _verified: false,
  stat: { spawned: 0, removed: 0, evicted: 0, skipped: 0, entErr: 0, ttlKill: 0 }
};

Mesh.init = function () {
  var m = CFG.MESH.MODE;
  if (m === 'auto') m = A.has('createEntity') ? 'entity' : 'block';
  if (m === 'entity' && !A.has('createEntity')) m = 'block';
  Mesh.mode = m;
};

Mesh.total = function () { return Mesh.h.length; };

/* 軽量化モードか */
Mesh.isLight = function () {
  return Mesh.h.length >= CFG.MESH.SOFT || Mesh.near >= CFG.MESH.MAX_RENDER;
};

Mesh._key = function (c) { return c[0] + ',' + c[1] + ',' + c[2]; };

/* エンジンのブロック衝突判定用: そのセルが演出ブロックか */
Mesh.isFxCell = function (x, y, z) { return !!Mesh.cells[x + ',' + y + ',' + z]; };

Mesh._placeBlock = function (h, pos) {
  var c = V.floor(pos), k = Mesh._key(c);
  if (Mesh.cells[k] && Mesh.cells[k] !== h) return false;
  if (A.block(c[0], c[1], c[2]) !== 'Air') return false;
  if (!A.setBlock(c[0], c[1], c[2], h.block)) return false;
  Mesh.cells[k] = h;
  h.cell = c;
  return true;
};

Mesh._clearBlock = function (h) {
  if (!h.cell) return;
  var k = Mesh._key(h.cell);
  if (Mesh.cells[k] === h) {
    delete Mesh.cells[k];
    if (A.block(h.cell[0], h.cell[1], h.cell[2]) === h.block) A.setBlock(h.cell[0], h.cell[1], h.cell[2], 'Air');
  }
  h.cell = null;
};

/* エンティティ生成。戻り値 id か null。最初の成功時に位置取得で実在検証する */
Mesh._entSpawn = function (s) {
  var id = null;
  try { id = A.createMesh(s); } catch (e) { Dbg.err(e, 'createMesh'); }
  if (id === null || id === undefined || id === false) { Mesh._entFailed(); return null; }
  if (!Mesh._verified) {
    var p = A.pos(id);
    if (!p) { A.remove(id); Mesh._entFailed(true); return null; }
    Mesh._verified = true;
  }
  return id;
};

Mesh._entFailed = function (hard) {
  Mesh.stat.entErr++;
  Mesh.entFail += hard ? 3 : 1;
  if (Mesh.entFail >= 3 && Mesh.mode === 'entity') {
    Mesh.mode = 'block';
    Dbg.log('[Mesh] エンティティ生成に失敗したためブロック代替描画に切替');
  }
};

/* 満杯時の追い出し。自分以下の優先度で最も低く古いものを1つ消す */
Mesh._evict = function (prio) {
  var best = -1, bestP = 99, bestAge = 1e18;
  for (var i = 0; i < Mesh.h.length; i++) {
    var x = Mesh.h[i];
    if (x.prio > prio) continue;
    if (x.prio < bestP || (x.prio === bestP && x.born < bestAge)) { best = i; bestP = x.prio; bestAge = x.born; }
  }
  if (best < 0) return false;
  Mesh.stat.evicted++;
  Mesh._kill(best);
  return true;
};

/* 位置 pos の近く(hideDist)にプレイヤーが居るか */
Mesh._visible = function (pos) {
  return Eng.nearPlayer(pos, CFG.MESH.HIDE_DIST);
};

/*
 * spec: { pos:[x,y,z], block:'Ice', size:0.5, ttl:ms, prio:0|1|2,
 *         owner:id, follow:id, offset:[x,y,z] }
 * 戻り値: ハンドル or null(生成しなかった)
 */
Mesh.spawn = function (spec) {
  if (Mesh.mode === 'none' || !spec || !spec.pos) return null;
  var prio = spec.prio | 0;
  var M = CFG.MESH;

  if (!Mesh._visible(spec.pos)) { Mesh.stat.skipped++; return null; }      // hideDist
  if (prio === 0 && (Mesh.isLight() || Mesh.budget <= 0)) { Mesh.stat.skipped++; return null; }
  if (prio === 1 && Mesh.budget < -M.SPAWN_PER_TICK) { Mesh.stat.skipped++; return null; }
  Mesh.budget--;

  var cap = (Mesh.mode === 'block') ? M.BLOCK_MAX : M.HARD;
  if (cap > M.HARD) cap = M.HARD;
  if (Mesh.h.length >= cap) {
    if (!Mesh._evict(prio)) { Mesh.stat.skipped++; return null; }
  }

  var ttl = U.clamp(spec.ttl || M.DEFAULT_TTL, 80, M.MAX_TTL);
  if (Mesh.isLight() && prio < 2) ttl = Math.max(80, ttl * 0.5);
  var t = U.now();
  var h = {
    id: null, cell: null, pos: spec.pos.slice(), block: spec.block || 'Stone',
    size: spec.size || 0.5, born: t, expire: t + ttl, prio: prio,
    owner: spec.owner || null, follow: spec.follow || null, offset: spec.offset || [0, 0, 0]
  };

  if (Mesh.mode === 'entity') {
    h.id = Mesh._entSpawn({ pos: h.pos, block: h.block, size: h.size, ttl: ttl });
    if (h.id === null) {
      if (Mesh.mode !== 'block') return null;     // まだ entity モード: この1個は諦める
    }
  }
  if (Mesh.mode === 'block' && h.id === null) {
    if (!Mesh._placeBlock(h, h.pos) && !h.follow && prio < 2) { Mesh.stat.skipped++; return null; }
  }
  Mesh.h.push(h);
  Mesh.stat.spawned++;
  return h;
};

Mesh.move = function (h, pos) {
  if (!h || h.dead) return;
  h.pos = pos;
  if (h.id !== null) {
    A.call('setPosition', null, function () { api.setPosition(h.id, pos[0], pos[1], pos[2]); });
  } else if (Mesh.mode === 'block') {
    var c = V.floor(pos);
    if (h.cell && h.cell[0] === c[0] && h.cell[1] === c[1] && h.cell[2] === c[2]) return;
    Mesh._clearBlock(h);
    Mesh._placeBlock(h, pos);
  }
};

/* index i のハンドルを確実に削除 */
Mesh._kill = function (i) {
  var h = Mesh.h[i];
  if (!h) return;
  h.dead = true;
  if (h.id !== null) {
    if (!A.remove(h.id)) { Dbg.fail('mesh-remove'); Mesh.retry.push({ id: h.id, n: 1 }); }
    h.id = null;
  }
  Mesh._clearBlock(h);
  var last = Mesh.h.pop();
  if (last !== h) Mesh.h[i] = last;
  Mesh.stat.removed++;
};

Mesh.remove = function (h) {
  if (!h || h.dead) return;
  var i = Mesh.h.indexOf(h);
  if (i >= 0) Mesh._kill(i);
};

Mesh.clearOwner = function (owner) {
  for (var i = Mesh.h.length - 1; i >= 0; i--) if (Mesh.h[i].owner === owner) Mesh._kill(i);
};

Mesh.clearAll = function () {
  for (var i = Mesh.h.length - 1; i >= 0; i--) Mesh._kill(i);
  Mesh.cells = {};
  Mesh._flushRetry(100);
};

/* 削除に失敗したエンティティを再試行(最大5回)。リークさせない */
Mesh._flushRetry = function (max) {
  var n = Math.min(max, Mesh.retry.length);
  for (var i = 0; i < n; i++) {
    var r = Mesh.retry.shift();
    if (!A.remove(r.id) && ++r.n < 5) Mesh.retry.push(r);
  }
};

/* 毎tick: 予算リセット / follow 追従 / TTL 切れ削除 / 描画圧の計測 */
Mesh.update = function () {
  var t = U.now();
  Mesh.budget = CFG.MESH.SPAWN_PER_TICK;
  if (Mesh.retry.length) Mesh._flushRetry(10);
  var i, h;
  for (i = Mesh.h.length - 1; i >= 0; i--) {
    h = Mesh.h[i];
    if (t >= h.expire) { Mesh.stat.ttlKill++; Mesh._kill(i); continue; }
    if (h.follow) {
      var p = A.pos(h.follow);
      if (!p) { Mesh._kill(i); continue; }
      Mesh.move(h, [p[0] + h.offset[0], p[1] + h.offset[1], p[2] + h.offset[2]]);
    }
  }
  /* 描画圧(近傍数)は10tickに1回だけ計測 */
  Mesh._nearTick++;
  if (Mesh._nearTick >= 10) {
    Mesh._nearTick = 0;
    var n = 0;
    for (i = 0; i < Mesh.h.length; i++) if (Eng.nearPlayer(Mesh.h[i].pos, CFG.MESH.HIDE_DIST)) n++;
    Mesh.near = n;
  }
};

Mesh.report = function () {
  var s = Mesh.stat;
  return 'mesh mode=' + Mesh.mode + ' alive=' + Mesh.h.length + ' near=' + Mesh.near +
    ' light=' + (Mesh.isLight() ? 'ON' : 'off') +
    ' spawned=' + s.spawned + ' removed=' + s.removed + ' ttl=' + s.ttlKill +
    ' evicted=' + s.evicted + ' skipped=' + s.skipped + ' entErr=' + s.entErr;
};

/* ---------------------------------------------------------------------
 * Fx: 演出ヘルパー（すべて Mesh.spawn 経由 = 上限管理の対象）
 * ------------------------------------------------------------------- */
var Fx = { _blk: {} };

/* タイプ色のブロック名(実在確認済みの最初の候補) */
Fx.blk = function (type) {
  if (Fx._blk[type]) return Fx._blk[type];
  var t = TYPE_BY_ID[type], name = 'Stone';
  if (t) {
    for (var i = 0; i < t.block.length; i++) { if (A.blockOk(t.block[i])) { name = t.block[i]; break; } }
  }
  Fx._blk[type] = name;
  return name;
};

Fx.sound = function (kind, pos) { A.sound(kind, pos); };

/* 火花（ヒットスパーク） */
Fx.spark = function (pos, type, n) {
  n = n || 3;
  for (var i = 0; i < n; i++) {
    Mesh.spawn({
      pos: [pos[0] + U.rand(-0.6, 0.6), pos[1] + U.rand(-0.3, 0.7), pos[2] + U.rand(-0.6, 0.6)],
      block: Fx.blk(type), size: 0.3, ttl: U.rand(180, 360), prio: 0
    });
  }
};

/* 剣閃: 前方に弧を描く */
Fx.slash = function (pos, dir, type, reach, big) {
  var hd = V.hdir(dir), n = big ? 7 : 5, base = [pos[0], pos[1] + 1.1, pos[2]];
  for (var i = 0; i < n; i++) {
    var a = (i / (n - 1) - 0.5) * 2.0;                 // -1.0 .. 1.0 rad
    var d = V.rotY(hd, a);
    Mesh.spawn({
      pos: V.add(base, V.mul(d, reach || 2.2)),
      block: Fx.blk(type), size: big ? 0.55 : 0.4, ttl: big ? 320 : 240, prio: 0
    });
  }
};

/* 地面の輪（衝撃波・陣の縁） */
Fx.ring = function (pos, r, type, ttl, n, prio) {
  n = n || 10;
  for (var i = 0; i < n; i++) {
    var a = (i / n) * Math.PI * 2;
    Mesh.spawn({
      pos: [pos[0] + Math.cos(a) * r, pos[1] + 0.2, pos[2] + Math.sin(a) * r],
      block: Fx.blk(type), size: 0.35, ttl: ttl || 400, prio: prio === undefined ? 0 : prio
    });
  }
};

/* 直線（ビーム） */
Fx.line = function (a, b, type, step, ttl) {
  var d = V.sub(b, a), l = V.len(d);
  if (l < 0.5) return;
  var u = V.mul(d, 1 / l), s = step || 1.6;
  for (var t = 0; t <= l; t += s) {
    Mesh.spawn({ pos: V.add(a, V.mul(u, t)), block: Fx.blk(type), size: 0.4, ttl: ttl || 260, prio: 0 });
  }
};

/* 着弾 */
Fx.impact = function (pos, r, type) {
  Fx.ring(pos, Math.min(r, 6), type, 420, Math.max(6, Math.min(14, Math.round(r * 3))), 0);
  Fx.spark(pos, type, 4);
  Fx.sound('heavy', pos);
};
