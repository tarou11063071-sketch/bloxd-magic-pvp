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
 *  - 描画方式: entity(メッシュ) → particle(playParticleEffect の光の粒。ブロックを置かない) → block(一時ブロック) の順に使える物
 *  - エンティティAPIが使えない/不正な場合は自動でパーティクル、それも無ければブロック代替描画へ切替
 *
 *  prio: 0=装飾(軽量化時は作らない) 1=通常 2=重要(弾・陣・バリア)
 *  layer: 'core'(芯・発光) / 'shell'(外殻) / 'debris'(破片・残像) … 04b_vfx.js の演出パーツの層。
 *         SOFT 超過時は debris から間引き、core は絶対に消さない(寿命切れのみ)。
 *  変形: pos / rot[rx,ry,rz] / scl[w,h,d]。Mesh.xform() で毎tick補間更新(Anim が呼ぶ)。
 *        ブロック代替描画では細長いパーツ(scl の最大辺 >= FX.SEG_MIN)を長軸に沿って最大 FX.SEG_MAX セルで描く。
 * ===================================================================== */

var Mesh = {
  mode: 'none',
  h: [],            // 生存ハンドル
  cells: {},        // ブロック代替時の占有セル "x,y,z" -> handle
  cellN: 0,         // 使用中のセル数
  budget: 0,        // 今tickの装飾生成予算
  near: 0,          // プレイヤー近傍(hideDist内)にあるメッシュ数
  _nearTick: 0,
  entFail: 0,
  retry: [],        // deleteEntity に失敗したエンティティID(再試行キュー)
  _verified: false,
  stat: { spawned: 0, removed: 0, evicted: 0, skipped: 0, entErr: 0, ttlKill: 0, thinned: 0, peak: 0 }
};

Mesh.init = function () {
  var m = CFG.MESH.MODE;
  if (m === 'auto') m = A.has('createEntity') ? 'entity' : (A.has('playParticleEffect') ? 'particle' : 'block');
  if (m === 'entity' && !A.has('createEntity')) m = 'block';
  if (m === 'particle' && !A.has('playParticleEffect')) m = 'block';
  Mesh.mode = m;
};

Mesh.total = function () { return Mesh.h.length; };
Mesh.cap = function () { return Mesh.mode === 'block' ? Math.min(CFG.MESH.BLOCK_MAX, CFG.MESH.HARD) : CFG.MESH.HARD; };

/* 軽量化モードか(300個超 / 近傍100個超 / ブロック代替で上限の75%超) */
Mesh.isLight = function () {
  return Mesh.h.length >= CFG.MESH.SOFT || Mesh.near >= CFG.MESH.MAX_RENDER ||
    (Mesh.mode === 'block' && (Mesh.h.length >= CFG.MESH.BLOCK_MAX * 0.75 || Mesh.cellN >= CFG.FX.BLOCK_CELLS));
};

Mesh._key = function (c) { return c[0] + ',' + c[1] + ',' + c[2]; };

/* エンジンのブロック衝突判定用: そのセルが演出ブロックか */
Mesh.isFxCell = function (x, y, z) { return !!Mesh.cells[x + ',' + y + ',' + z]; };

/* ブロック代替: このハンドルが占めるべきセル一覧 */
Mesh._cellsFor = function (h) {
  var p = h.pos, s = h.scl, F = CFG.FX, L = Math.max(s[0], s[1], s[2]);
  if (L < F.SEG_MIN || Mesh.cellN >= F.BLOCK_CELLS) return [V.floor(p)];
  var ax = s[0] === L ? [1, 0, 0] : (s[1] === L ? [0, 1, 0] : [0, 0, 1]);
  var d = V.rot(ax, h.rot), k = Math.min(F.SEG_MAX, Math.ceil(L)), out = [], seen = {};
  for (var i = 0; i < k; i++) {
    var c = V.floor(V.add(p, V.mul(d, L * (i / (k - 1) - 0.5) * 0.9))), kk = Mesh._key(c);
    if (!seen[kk]) { seen[kk] = 1; out.push(c); }
  }
  return out;
};

/* ブロック代替: 差分だけ setBlock する(動かないセルは触らない) */
Mesh._raster = function (h) {
  var want = Mesh._cellsFor(h), keep = {}, i, k, c;
  for (i = 0; i < want.length; i++) keep[Mesh._key(want[i])] = want[i];
  var mine = h.cells || [];
  var next = [];
  for (i = 0; i < mine.length; i++) {
    k = Mesh._key(mine[i]);
    if (keep[k]) { next.push(mine[i]); delete keep[k]; }
    else Mesh._clearCell(h, mine[i]);
  }
  for (k in keep) {
    c = keep[k];
    if (Mesh.cells[k] && Mesh.cells[k] !== h) continue;
    if (A.block(c[0], c[1], c[2]) !== 'Air') continue;
    if (!A.setBlock(c[0], c[1], c[2], h.block)) continue;
    Mesh.cells[k] = h; Mesh.cellN++;
    next.push(c);
  }
  h.cells = next;
  h.cell = next.length ? next[0] : null;
  return next.length > 0;
};

Mesh._clearCell = function (h, c) {
  var k = Mesh._key(c);
  if (Mesh.cells[k] !== h) return;
  delete Mesh.cells[k]; Mesh.cellN--;
  if (A.block(c[0], c[1], c[2]) === h.block) A.setBlock(c[0], c[1], c[2], 'Air');
};

/* 互換: 1点にブロックを置く */
Mesh._placeBlock = function (h, pos) { h.pos = pos; return Mesh._raster(h); };

Mesh._clearBlock = function (h) {
  var cs = h.cells || [];
  for (var i = 0; i < cs.length; i++) Mesh._clearCell(h, cs[i]);
  h.cells = [];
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

/* ---- パーティクル描画: ハンドルは仮想(ワールドに物を置かない)。生成時に光の粒をはじけさせ、
 *      動くたび(層ごとの間隔で)軌跡に粒を残す。細長いパーツは長軸に沿った箱の中から粒を出す ---- */
Mesh.partBudget = 0;
Mesh._emit = function (h, burst) {
  if (Mesh.partBudget <= 0) return;
  var F = CFG.FX, ly = h.layer || 'shell', s = h.scl, L = Math.max(s[0], s[1], s[2]);
  var n = Math.max(1, Math.round((F.PARTICLE_N[ly] || 4) * (burst ? 1.4 : 1) * (Mesh.isLight() ? F.LIGHT_QUALITY : 1)));
  var o = { pos: h.pos, color: h.e || h.d || '#ffffff', color2: h.d || h.e || '#ffffff', n: n,
            size: F.PARTICLE_SIZE * U.clamp(Math.min(s[0], s[1], s[2]) * 2 + 0.4, 0.5, 2.2), power: burst ? 1.6 : 0.5 };
  if (L >= F.SEG_MIN) {
    var ax = s[0] === L ? [1, 0, 0] : (s[1] === L ? [0, 1, 0] : [0, 0, 1]), d = V.mul(V.rot(ax, h.rot), L * 0.5);
    o.pos = V.sub(h.pos, d); o.pos2 = V.add(h.pos, d); o.n = Math.min(14, n + Math.round(L * 2));
  } else o.spread = U.clamp(L * 0.5, 0.1, 1.5);
  Mesh.partBudget--;
  if (!A.particle(o) && A.partFail >= 5 && Mesh.mode === 'particle') {
    Mesh.mode = 'block';
    Dbg.log('[Mesh] パーティクルに失敗が続いたためブロック代替描画に切替');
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
 * spec: { pos:[x,y,z], block:'Ice', size:0.5 | scl:[w,h,d], rot:[rx,ry,rz], e:'#芯色', d:'#外殻色',
 *         layer:'core'|'shell'|'debris', ttl:ms, prio:0|1|2, owner:id, follow:id, offset:[x,y,z],
 *         moving:true(直後に Anim で動かす: ブロック代替で初期セルが塞がっていても生成する) }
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

  if (Mesh.h.length >= Mesh.cap()) {
    if (!Mesh._evict(prio)) { Mesh.stat.skipped++; return null; }
  }

  var ttl = U.clamp(spec.ttl || M.DEFAULT_TTL, 80, M.MAX_TTL);
  if (Mesh.isLight() && prio < 2) ttl = Math.max(80, ttl * 0.5);
  var t = U.now(), sz = spec.size || 0.5;
  var h = {
    id: null, cell: null, cells: [], pos: spec.pos.slice(), block: spec.block || 'Stone',
    size: sz, scl: spec.scl ? spec.scl.slice() : [sz, sz, sz], rot: spec.rot ? spec.rot.slice() : [0, 0, 0],
    e: spec.e || null, d: spec.d || null, layer: spec.layer || null,
    born: t, expire: t + ttl, prio: prio,
    owner: spec.owner || null, follow: spec.follow || null, offset: spec.offset || [0, 0, 0]
  };

  if (Mesh.mode === 'entity') {
    h.id = Mesh._entSpawn({ pos: h.pos, block: h.block, size: sz, scl: h.scl, rot: h.rot, e: h.e, d: h.d, ttl: ttl });
    if (h.id === null) {
      if (Mesh.mode !== 'block') return null;     // まだ entity モード: この1個は諦める
    }
  }
  if (Mesh.mode === 'particle') { h.part = 0; Mesh._emit(h, true); }
  if (Mesh.mode === 'block' && h.id === null) {
    /* 置けなかった(他の演出と同じセル等): 動く予定のパーツ(moving)は生かしておき、動いた先で描く */
    if (!Mesh._raster(h) && !h.follow && !spec.moving && prio < 2) { Mesh.stat.skipped++; return null; }
  }
  Mesh.h.push(h);
  Mesh.stat.spawned++;
  if (Mesh.h.length > Mesh.stat.peak) Mesh.stat.peak = Mesh.h.length;
  return h;
};

/* 位置・回転・拡縮をまとめて更新(null の項目は据え置き) */
Mesh.xform = function (h, pos, rot, scl) {
  if (!h || h.dead) return;
  var moved = false, turned = false;
  if (pos) {
    var dp = Math.abs(pos[0] - h.pos[0]) + Math.abs(pos[1] - h.pos[1]) + Math.abs(pos[2] - h.pos[2]);
    if (dp > 0.004) { h.pos = pos; moved = true; }
  }
  if (rot) {
    var dr = Math.abs(rot[0] - h.rot[0]) + Math.abs(rot[1] - h.rot[1]) + Math.abs(rot[2] - h.rot[2]);
    if (dr > 0.01) { h.rot = rot; turned = true; }
  }
  if (scl) {
    var ds = Math.abs(scl[0] - h.scl[0]) + Math.abs(scl[1] - h.scl[1]) + Math.abs(scl[2] - h.scl[2]);
    if (ds > 0.01) { h.scl = scl; turned = true; }
  }
  if (!moved && !turned) return;
  if (h.id !== null) {
    if (moved) { var P = h.pos, id = h.id; A.call('setPosition', null, function () { api.setPosition(id, P[0], P[1], P[2]); }); }
    if (turned) A.meshXform(h.id, h.rot, h.scl);
  } else if (Mesh.mode === 'particle') {
    if (moved && ((h.part = (h.part || 0) + 1) % (CFG.FX.PARTICLE_EVERY[h.layer || 'shell'] || 2) === 0)) Mesh._emit(h, false);
  } else if (Mesh.mode === 'block') {
    Mesh._raster(h);
  }
};

Mesh.move = function (h, pos) { Mesh.xform(h, pos, null, null); };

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
  Mesh.cellN = 0;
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

/* SOFT 超過時: 破片(prio0)を古い順に THIN_TO まで間引く。足りなければ外殻(prio1)。コア(prio2)は触らない */
Mesh.thin = function () {
  var M = CFG.MESH, lim = Mesh.mode === 'block' ? Math.floor(M.BLOCK_MAX * 0.7) : M.THIN_TO;
  if (Mesh.h.length <= (Mesh.mode === 'block' ? Math.floor(M.BLOCK_MAX * 0.85) : M.SOFT)) return;
  for (var pr = 0; pr <= 1 && Mesh.h.length > lim; pr++) {
    var list = [];
    for (var i = 0; i < Mesh.h.length; i++) if (Mesh.h[i].prio === pr) list.push(Mesh.h[i]);
    list.sort(function (a, b) { return a.born - b.born; });
    for (var k = 0; k < list.length && Mesh.h.length > lim; k++) { Mesh.remove(list[k]); Mesh.stat.thinned++; }
  }
};

/* 毎tick: 予算リセット / follow 追従 / TTL 切れ削除 / 間引き / 描画圧の計測 */
Mesh.update = function () {
  var t = U.now();
  Mesh.budget = CFG.MESH.SPAWN_PER_TICK;
  Mesh.partBudget = CFG.FX.PARTICLE_PER_TICK;
  if (Mesh.retry.length) Mesh._flushRetry(10);
  var i, h;
  for (i = Mesh.h.length - 1; i >= 0; i--) {
    h = Mesh.h[i];
    if (t >= h.expire) { Mesh.stat.ttlKill++; Mesh._kill(i); continue; }
    if (h.follow && !h.anim) {
      var p = A.pos(h.follow);
      if (!p) { Mesh._kill(i); continue; }
      Mesh.move(h, [p[0] + h.offset[0], p[1] + h.offset[1], p[2] + h.offset[2]]);
    }
  }
  Mesh.thin();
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
  return 'mesh mode=' + Mesh.mode + ' alive=' + Mesh.h.length + ' cells=' + Mesh.cellN + ' near=' + Mesh.near +
    ' light=' + (Mesh.isLight() ? 'ON' : 'off') + ' peak=' + s.peak +
    ' spawned=' + s.spawned + ' removed=' + s.removed + ' ttl=' + s.ttlKill +
    ' evicted=' + s.evicted + ' thinned=' + s.thinned + ' skipped=' + s.skipped + ' entErr=' + s.entErr +
    ' tracks=' + (typeof Anim !== 'undefined' ? Anim.list.length : 0);
};

/* ---------------------------------------------------------------------
 * Fx: 汎用の簡易演出(すべて Mesh.spawn 経由 = 上限管理の対象)。
 *   技ごとの本格演出は 04b_vfx.js の Vfx(12モチーフ) が担当。ここは CPU攻撃・やけど等の共通部品。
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

Fx.sound = function (kind, pos, vol, rate) { A.sound(kind, pos, vol, rate); };

/* 火花(ヒットスパーク): タイプの質感の粒が飛び散る */
Fx.spark = function (pos, type, n) { Vfx.motes(Vfx.style0(type), pos, n || 3, 3.5); };

/* 剣閃 */
Fx.slash = function (pos, dir, type, reach, big) {
  var S = Vfx.style0(type, big ? 1.2 : 0.9);
  Vfx.blade(S, [pos[0], pos[1] + 1.1, pos[2]], dir, (reach || 2.2) * 0.9, -1.0, 1.0, big ? 160 : 130, 0.5, 0);
};

/* 地面の衝撃波リング */
Fx.ring = function (pos, r, type, ttl, n, prio) {
  Vfx.ring(Vfx.style0(type), pos, r * 0.3, r, Math.min(ttl || 400, 900), n || 10, 0.15, prio === undefined ? 'debris' : (prio >= 1 ? 'shell' : 'debris'));
};

/* 直線(簡易ビーム) */
Fx.line = function (a, b, type, step, ttl) { Vfx.bar(Vfx.style0(type), a, b, 0.22, 'core', ttl || 260, 4); };

/* 着弾 */
Fx.impact = function (pos, r, type) { Vfx.impact(Vfx.style0(type), pos, r, {}); };
