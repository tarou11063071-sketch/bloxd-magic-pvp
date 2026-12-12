/* =====================================================================
 * 特殊・魔法PvP  04_move_engine.js
 *   技エンジン: 状態異常 / 戦闘計算 / スケジューラ / 弾 / 陣 / 召喚 / 挙動型(Kinds)
 *
 * 技は「データ(05_moves_init.js)」+「挙動型(Kinds.*)」で出来ている。
 * 新しい技は defineMove({kind:'...', ...}) を1行足すだけ。500技でもエンジンは同じ。
 *
 * 挙動型: dashSlash combo slam bolt barrage beam skyfall homing
 *         summon freeze zone healZone barrier warp buff ohko
 * ===================================================================== */

var Players = {};                  // id -> プレイヤー状態
var Mobs = { byId: {}, list: [] }; // ダミー/CPUモブ
var St = {};                       // id -> 状態異常
var Moves = { byId: {}, list: [] };
var Kinds = {};

A.name = function (id) {
  var n = A.has('getEntityName') ? safe(function () { return api.getEntityName(id); }, null) : null;
  return n ? String(n) : String(id);
};

/* ---------------------------------------------------------------------
 * Status: やけど / 拘束 / バリア / バフ / 無敵
 * ------------------------------------------------------------------- */
var Status = {};

Status.get = function (id) {
  var s = St[id];
  if (!s) s = St[id] = { burn: null, dots: {}, bindUntil: 0, bindPos: null, barrier: null, buffs: [], invuln: 0, hurtAt: 0, reflect: null };
  return s;
};
Status.clear = function (id) { delete St[id]; };

/* バフ(mult>1)とデバフ(mult<1)は別枠で重ねがけ。同じ枠・同じ能力は上書き */
Status.addBuff = function (id, key, mult, ms) {
  var s = Status.get(id), t = U.now(), i, de = mult < 1;
  for (i = s.buffs.length - 1; i >= 0; i--) if (s.buffs[i].until <= t || (s.buffs[i].k === key && (s.buffs[i].m < 1) === de)) s.buffs.splice(i, 1);
  s.buffs.push({ k: key, m: mult, until: t + ms });
};

/* 有効なバフ(>1)の数 / デバフ(<1)の有無 */
Status.buffCount = function (id) {
  var s = St[id], t = U.now(), n = 0;
  if (!s) return 0;
  for (var i = 0; i < s.buffs.length; i++) if (s.buffs[i].until > t && s.buffs[i].m > 1) n++;
  return n;
};
/* 状態異常(継続ダメージ/拘束/能力ダウン)を受けているか */
Status.ailing = function (id) {
  var s = St[id], t = U.now();
  if (!s) return false;
  if (s.bindUntil > t) return true;
  for (var k in s.dots) if (s.dots[k] && s.dots[k].until > t) return true;
  for (var i = 0; i < s.buffs.length; i++) if (s.buffs[i].until > t && s.buffs[i].m < 1) return true;
  return false;
};
/* 強化(バフ・バリア)を剥がす。剥がした数を返す */
Status.strip = function (id) {
  var s = St[id], t = U.now(), n = 0;
  if (!s) return 0;
  for (var i = s.buffs.length - 1; i >= 0; i--) if (s.buffs[i].m > 1 && s.buffs[i].until > t) { s.buffs.splice(i, 1); n++; }
  if (s.barrier) { s.barrier = null; n++; }
  if (s.reflect) s.reflect = null;
  return n;
};

Status.mult = function (id, key) {
  var s = St[id];
  if (!s || !s.buffs.length) return 1;
  var t = U.now(), m = 1;
  for (var i = 0; i < s.buffs.length; i++) {
    var b = s.buffs[i];
    if (b.until <= t) continue;
    if (b.k === key || (b.k === 'all' && (key === 'atk' || key === 'spa' || key === 'mag'))) m *= b.m;
  }
  return m;
};

Status.isBound = function (id) { var s = St[id]; return !!(s && s.bindUntil > U.now()); };

Status.bind = function (id, ms, pos) {
  var s = Status.get(id);
  s.bindUntil = Math.max(s.bindUntil, U.now() + ms);
  s.bindPos = pos;
};

/* 継続ダメージ(やけど/どく/のろい/出血)。kind ごとに1つ、上書き */
Status.dot = function (id, src, ms, kind, pts) {
  var s = Status.get(id), t = U.now(), k = kind || 'burn';
  s.dots[k] = { until: t + ms, next: t + 1000, src: src, pts: pts || 5 };
  if (k === 'burn') s.burn = s.dots[k];
};
Status.burn = function (id, src, ms) { Status.dot(id, src, ms, 'burn', 5); };

Status.addBarrier = function (id, pts, ms) {
  var s = Status.get(id);
  s.barrier = { pts: pts, until: U.now() + ms };
};

Status.hasBarrier = function (id) {
  var s = St[id];
  return !!(s && s.barrier && s.barrier.until > U.now() && s.barrier.pts > 0);
};

/* バリアで吸収し、残りのダメージ(pt)を返す */
Status.absorb = function (id, pts) {
  var s = St[id];
  if (!s || !s.barrier) return pts;
  if (s.barrier.until <= U.now()) { s.barrier = null; return pts; }
  var a = Math.min(pts, s.barrier.pts);
  s.barrier.pts -= a;
  if (s.barrier.pts <= 0.01) s.barrier = null;
  return pts - a;
};

/* ---------------------------------------------------------------------
 * Ent: プレイヤー/モブ共通アクセサ
 * ------------------------------------------------------------------- */
var Ent = {};
var MOB_STATS = { hp: 100, atk: 100, spa: 100, mag: 100, def: 100, spd: 100 };

Ent.isPlayer = function (id) { return !!Players[id]; };
Ent.isMob = function (id) { var m = Mobs.byId[id]; return !!(m && !m.dead); };
Ent.exists = function (id) { return Ent.isPlayer(id) || Ent.isMob(id); };
Ent.pos = function (id) { return A.pos(id); };
Ent.type = function (id) {
  if (Players[id]) return Players[id].type;
  if (Mobs.byId[id]) return Mobs.byId[id].type;
  return 'normal';
};
Ent.alive = function (id) {
  if (Players[id]) { var h = A.health(id); return h === null ? true : h > 0; }
  var m = Mobs.byId[id];
  return !!(m && !m.dead && m.hp > 0);
};
Ent.label = function (id) {
  if (Players[id]) return A.name(id);
  var m = Mobs.byId[id];
  return m ? m.label : '?';
};

Ent.stat = function (id, key) {
  var P = Players[id], v;
  if (P) {
    v = P.stats[key];
    var pa = TYPE_BY_ID[P.type].passive;
    if (key === 'def' && pa.defMult) v *= pa.defMult;
  } else {
    var mm = Mobs.byId[id];
    v = (mm && mm.stats && mm.stats[key]) || MOB_STATS[key] || 100;
  }
  return v * Status.mult(id, key);
};

/* 残り体力の表示: コロシアムの敵(とダミー)は実数値、プレイヤーは% */
Ent.hpText = function (id) {
  var m = Mobs.byId[id];
  if (m) return '残り ' + Math.max(0, Math.ceil(m.hp)) + '/' + Math.ceil(m.max);
  return '残り ' + U.r0(Ent.hpRatio(id) * 100) + '%';
};

Ent.hpRatio = function (id) {
  if (Players[id]) {
    var h = A.health(id);
    return h === null ? 1 : U.clamp(h / A.maxHealth(id), 0, 1);
  }
  var m = Mobs.byId[id];
  return m ? U.clamp(m.hp / m.max, 0, 1) : 1;
};

Ent.knock = function (id, dir, strength, up) {
  if (Status.isBound(id)) return;
  var k = strength;
  if (Players[id]) {
    var pa = TYPE_BY_ID[Players[id].type].passive;
    if (pa.kbTaken) k *= pa.kbTaken;
  }
  var d = V.hdir(dir);
  A.impulse(id, [d[0] * k, up || 0, d[2] * k]);
};

/* ---------------------------------------------------------------------
 * Msg: 画面メッセージ（連打で埋まらないようスロットル）
 * ------------------------------------------------------------------- */
var Msg = { _last: {} };
Msg.toast = function (id, text, color, key, gapMs) {
  if (!Players[id]) return;
  var t = U.now(), k = id + ':' + (key || 'x');
  if (Msg._last[k] && t - Msg._last[k] < (gapMs || 300)) return;
  Msg._last[k] = t;
  A.fly(id, text, color, 900);
};
Msg.forget = function (id) {
  for (var k in Msg._last) if (k.indexOf(id + ':') === 0) delete Msg._last[k];
};

/* ---------------------------------------------------------------------
 * Eng: 空間クエリ / スナップショット
 * ------------------------------------------------------------------- */
var Eng = {
  last: 0, stamp: 0, tickN: 0, slowAt: 0, effAt: 0,
  players: [], snap: [], snapById: {}
};

Eng.inSafe = function (pos) {
  var L = CFG.LOBBY;
  return V.dist2(pos, [L.x, L.y, L.z]) < L.safeR && Math.abs(pos[1] - L.y) < 40;
};

Eng.refresh = function () {
  var t = U.now(), ids = A.ids(), i, id, p, st;
  Eng.stamp = t;
  Eng.players = [];
  Eng.snap = [];
  Eng.snapById = {};
  for (i = 0; i < ids.length; i++) {
    id = ids[i];
    p = A.pos(id);
    if (!p) continue;
    Eng.players.push({ id: id, pos: p });
    if (!Players[id] || !Ent.alive(id)) continue;
    st = St[id];
    var e = { id: id, isP: true, pos: p, center: [p[0], p[1] + 0.9, p[2]], safe: Eng.inSafe(p) };
    e.ok = !e.safe && !(st && st.invuln > t);
    Eng.snap.push(e);
    Eng.snapById[id] = e;
  }
  for (i = 0; i < Mobs.list.length; i++) {
    var m = Mobs.list[i];
    if (m.dead || m.id === null) continue;
    p = A.pos(m.id);
    if (!p) continue;
    st = St[m.id];
    var e2 = { id: m.id, isP: false, pos: p, center: [p[0], p[1] + 0.9, p[2]], safe: false };
    e2.ok = !(st && st.invuln > t);
    Eng.snap.push(e2);
    Eng.snapById[m.id] = e2;
  }
};

Eng.nearPlayer = function (pos, r) {
  var r2 = r * r;
  for (var i = 0; i < Eng.players.length; i++) {
    var q = Eng.players[i].pos, x = q[0] - pos[0], y = q[1] - pos[1], z = q[2] - pos[2];
    if (x * x + y * y + z * z <= r2) return true;
  }
  return false;
};

/* 水平扇形(近接用)。cosMin: 水平方向の角度の余弦 */
Eng.cone = function (src, pos, dir, range, cosMin) {
  var out = [], hd = V.hdir(dir), i, t;
  for (i = 0; i < Eng.snap.length; i++) {
    t = Eng.snap[i];
    if (t.id === src || !t.ok || !Mode.targetOk(src, t)) continue;
    var vx = t.center[0] - pos[0], vz = t.center[2] - pos[2], dy = t.center[1] - (pos[1] + 0.9);
    var d = Math.sqrt(vx * vx + vz * vz);
    if (d > range + 0.5 || Math.abs(dy) > 3.2) continue;
    if (d > 1.2) {
      var cos = (vx * hd[0] + vz * hd[2]) / d;
      if (cos < cosMin) continue;
    }
    out.push({ t: t, d: d });
  }
  out.sort(function (a, b) { return a.d - b.d; });
  return out.map(function (o) { return o.t; });
};

/* 3D円錐(照準系) */
Eng.cone3 = function (src, origin, dir, range, cosMin) {
  var out = [], i, t;
  for (i = 0; i < Eng.snap.length; i++) {
    t = Eng.snap[i];
    if (t.id === src || !t.ok || !Mode.targetOk(src, t)) continue;
    var v = V.sub(t.center, origin), d = V.len(v);
    if (d > range) continue;
    if (d > 1.5 && V.dot(v, dir) / d < cosMin) continue;
    out.push({ t: t, d: d });
  }
  out.sort(function (a, b) { return a.d - b.d; });
  return out.map(function (o) { return o.t; });
};

/* 円範囲(水平距離r) */
Eng.radius = function (src, pos, r) {
  var out = [], i, t;
  for (i = 0; i < Eng.snap.length; i++) {
    t = Eng.snap[i];
    if (t.id === src || !t.ok || !Mode.targetOk(src, t)) continue;
    var dx = t.center[0] - pos[0], dz = t.center[2] - pos[2];
    if (Math.sqrt(dx * dx + dz * dz) <= r + 0.4 && Math.abs(t.center[1] - pos[1]) <= r + 2.5) out.push(t);
  }
  return out;
};

/* 近接の踏み込み方向補正: 前方の近い敵に向ける */
Eng.assist = function (src, pos, dir, range) {
  var hd = V.hdir(dir);
  var list = Eng.cone(src, pos, hd, range, 0.8);
  if (!list.length) return hd;
  var t = list[0];
  return V.hdir([t.center[0] - pos[0], 0, t.center[2] - pos[2]]);
};

/* 照準補正: 狭い円錐内の敵に弾道を向ける */
Eng.aimAssist = function (src, origin, dir, range, cosMin) {
  var list = Eng.cone3(src, origin, dir, range, cosMin || 0.94);
  if (!list.length) return dir;
  return V.norm(V.sub(list[0].center, origin));
};

Eng.solid = function (x, y, z) {
  var fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  if (Mesh.isFxCell(fx, fy, fz)) return false;
  return A.solidAt(fx, fy, fz);
};

/* 上から下へ走査して足場の上面Yを返す */
Eng.groundY = function (x, y, z, maxDown) {
  for (var d = 0; d <= (maxDown || 40); d++) {
    if (Eng.solid(x, y - d, z)) return Math.floor(y - d) + 1;
  }
  return y - (maxDown || 40);
};

/* レイ進行。固体に当たる手前で止まる */
Eng.rayEnd = function (origin, dir, range) {
  var step = 0.7, d, p = origin;
  for (d = step; d <= range; d += step) {
    var q = V.add(origin, V.mul(dir, d));
    if (Eng.solid(q[0], q[1], q[2])) return { pos: p, dist: d - step, hit: true };
    p = q;
  }
  return { pos: p, dist: range, hit: false };
};

/* ---------------------------------------------------------------------
 * Sched: setTimeout 代わりの遅延実行
 * ------------------------------------------------------------------- */
var Sched = { q: [] };

Sched.at = function (ms, fn, owner) {
  if (Sched.q.length >= CFG.ENG.MAX_SCHED) return false;
  Sched.q.push({ t: U.now() + ms, fn: fn, owner: owner || null });
  return true;
};

Sched.clearOwner = function (owner) {
  Sched.q = Sched.q.filter(function (e) { return e.owner !== owner; });
};

Sched.run = function () {
  var t = U.now(), keep = [], due = [], i;
  for (i = 0; i < Sched.q.length; i++) (Sched.q[i].t <= t ? due : keep).push(Sched.q[i]);
  Sched.q = keep;
  due.sort(function (a, b) { return a.t - b.t; });
  for (i = 0; i < due.length; i++) safe(due[i].fn, null, 'sched');
};

/* ---------------------------------------------------------------------
 * Combat: ダメージ・回復・一撃必殺
 * ------------------------------------------------------------------- */
var Combat = {};

Combat.canHit = function (src, tgt) {
  if (src === tgt) return false;
  if (!Ent.alive(tgt)) return false;
  var s = St[tgt];
  if (s && s.invuln > U.now()) return false;
  if (Players[tgt]) {
    if (Players[src] && !Mode.pvpOk(src, tgt)) return false;     // PvPはランク対戦相手/大乱闘の参加者同士のみ
    var tp = A.pos(tgt);
    if (tp && Eng.inSafe(tp)) return false;
    var sp = A.pos(src);
    if (sp && Eng.inSafe(sp)) return false;
  } else if (Players[src] && Players[src].mode === 'lobby') {
    return false;                                                 // ロビーからは何も攻撃できない
  }
  return true;
};

/* pt(Calc.effHP基準) → 実HPの増減量 */
Combat.toReal = function (id, pts) {
  var P = Players[id];
  return pts / Calc.effHP(P.stats.hp) * A.maxHealth(id);
};

Combat.applyDamage = function (id, pts, src, mvName) {
  if (Ent.exists(id)) Status.get(id).hurtAt = U.now();
  if (Players[id]) {
    var killed = A.hpChange(id, -Combat.toReal(id, pts), src);
    var h = A.health(id);
    if (killed || (h !== null && h <= 0)) Combat.announceKill(src, id, mvName);
  } else {
    Mobs.hurt(id, pts, src, mvName);
  }
};

Combat.announceKill = function (src, id, mvName) {
  safe(function () { Mode.onKill(src, id); }, null, 'onKill');
  A.broadcast('★ ' + Ent.label(src) + ' が ' + Ent.label(id) + ' を倒した！' + (mvName ? '（' + mvName + '）' : ''), '#ffd070');
};

/*
 * 1ヒット分のダメージ処理。戻り値: 与えたpt(0なら不発)
 * opt: dir(ノックバック方向) kb(強さ) up(打ち上げ) quiet(通知しない) procScale mult noBarrier
 */
Combat.hit = function (src, tgt, mv, power, opt) {
  opt = opt || {};
  if (!Combat.canHit(src, tgt)) return 0;

  var S = Players[src];
  var tm = Chart.mult(mv.type, Ent.type(tgt));
  var stab = (S && S.type === mv.type) ? Chart.STAB : 1;
  var cat = CATS[mv.cat];
  var A_ = Ent.stat(src, cat.stat);
  var D_ = Ent.stat(tgt, 'def');
  var fxm = HitFx.mods(src, tgt, mv, A_, D_);
  var pts = power * CFG.BAL.DMG_K * Calc.atkF(fxm.a) / Calc.defF(fxm.d) * tm * stab * fxm.m;

  var sp = S ? TYPE_BY_ID[S.type].passive : null;
  if (sp) {
    if (sp.lowHpBonus && Ent.hpRatio(tgt) <= 0.5) pts *= sp.lowHpBonus;
    if (sp.magicMult && cat.magic) pts *= sp.magicMult;
  }
  if (Players[tgt]) {
    var tp = TYPE_BY_ID[Players[tgt].type].passive;
    if (tp.dmgTaken) pts *= tp.dmgTaken;
  }
  pts *= U.rand(0.95, 1.05) * (opt.mult || 1);

  var before = pts;
  pts = Status.absorb(tgt, pts);
  var blocked = pts < before - 0.01;
  if (blocked) HitFx.reflect(tgt, src, before - pts);

  var tc = null, tpos = A.pos(tgt);
  if (tpos) tc = [tpos[0], tpos[1] + 0.9, tpos[2]];

  if (pts > 0.01) Combat.applyDamage(tgt, pts, src, mv.name);

  /* ノックバック */
  var kb = (opt.kb === undefined) ? (mv.kb || 4) : opt.kb;
  if (kb > 0) {
    var kd = opt.dir;
    if (!kd && tpos) { var sp2 = A.pos(src); kd = sp2 ? V.sub(tpos, sp2) : [0, 0, 1]; }
    Ent.knock(tgt, kd || [0, 0, 1], kb, opt.up || 0);
  }

  /* 状態異常(やけど) */
  if (sp && sp.burnChance && Math.random() < sp.burnChance * (opt.procScale === undefined ? 1 : opt.procScale)) {
    Status.burn(tgt, src, 3000);
  }

  /* 追加効果(やけど/まひ/吸収/連鎖…) */
  var tags = fxm.tags;
  if ((pts > 0.01 || blocked) && mv.fx) tags = tags.concat(HitFx.after(src, tgt, mv, power, pts, opt, tpos) || []);

  /* 演出: 閃光+火花+2層ヒット音(連続ヒットでピッチ上昇) */
  if (tc) safe(function () { Vfx.onHit(mv, src, tc, tm, stab > 1); }, null, 'vfx.hit');

  /* 通知: ダメージ数値 + ばつぐん/いまひとつ + タイプ一致 を即座に返す */
  /* 実際に当たったら必ず数値を出す(連撃は間引き)。残りはコロシアムの敵=実数値 / それ以外=% */
  if (Players[src] && (pts > 0.01 || blocked)) {
    var lab = Chart.label(tm);
    var txt = '-' + U.r0(pts) + ' ダメージ  ' + (lab ? lab + ' ' : '') + (stab > 1 ? '[タイプ一致] ' : '') + (blocked ? 'バリア吸収 ' : '') +
              (tags.length ? tags.join(' ') + ' ' : '') + '[' + Ent.label(tgt) + ' ' + Ent.hpText(tgt) + ']';
    Msg.toast(src, txt, tm > 1 ? '#ffe070' : (tm < 1 ? '#aab4c0' : (stab > 1 ? '#ffd0a0' : '#ffffff')), 'hit', tm !== 1 ? 120 : 220);
  }
  if (Players[tgt]) Msg.toast(tgt, '被弾 -' + U.r0(pts) + ' (' + mv.name + ')', '#ff8080', 'hurt', 600);
  return pts;
};

/* 範囲ダメージ */
Combat.aoe = function (src, mv, pos, r, power, opt) {
  var list = Eng.radius(src, pos, r), n = 0;
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var o = {};
    for (var k in opt) o[k] = opt[k];
    o.dir = V.sub(t.center, pos);
    if (Combat.hit(src, t.id, mv, power, o) > 0) n++;
  }
  return n;
};

/* 継続ダメージ(やけど): 防御/相性なしの固定pt */
Combat.dot = function (id, pts, src, label) {
  if (!Ent.alive(id)) return;
  var tp = A.pos(id);
  if (Players[id] && tp && Eng.inSafe(tp)) return;
  Combat.applyDamage(id, pts, src, label || 'やけど');
};

/* 一撃必殺。バリア/無敵には防がれる */
Combat.ohko = function (src, tgt, mv) {
  if (!Combat.canHit(src, tgt)) return false;
  var tp = A.pos(tgt);
  if (Status.hasBarrier(tgt)) {
    St[tgt].barrier = null;
    A.fly(src, 'バリアに防がれた！', '#9ff0ff');
    if (Players[tgt]) A.fly(tgt, 'バリアが一撃必殺を防いだ！', '#9ff0ff');
    if (tp) Fx.impact(tp, 2, mv.type);
    return false;
  }
  if (tp) { Fx.impact(tp, 3, mv.type); Fx.spark(tp, mv.type, 6); }
  if (Players[tgt]) {
    A.hpChange(tgt, -(A.maxHealth(tgt) * 10), src);
    Combat.announceKill(src, tgt, mv.name);
  } else {
    Mobs.hurt(tgt, 99999, src, mv.name);
  }
  A.fly(src, '一撃必殺！', '#ff5a8a', 1200);
  return true;
};

Combat.heal = function (id, pts) {
  if (!Players[id]) return;
  A.hpChange(id, Combat.toReal(id, pts), id);
};

/* ---------------------------------------------------------------------
 * HitFx: 技ごとの追加効果(mv.fx)と挙動フラグ
 *   mv.fx = [{ k, ch(発動率%・省略で100), v(強さ), t(秒), n(連鎖数), s(自己強化する能力) }, ...]
 *   mod:true の効果はダメージ計算時の補正、それ以外は命中後に発動。
 *   連撃の途中段・陣の継続ダメージ・連射は opt.procScale で発動率が下がる。
 * ------------------------------------------------------------------- */
var HitFx = {};
HitFx.DEF = {
  burn:      { name: 'やけど',   dot: true, fxType: 'fire' },
  poison:    { name: 'どく',     dot: true, fxType: 'grass' },
  curse:     { name: 'のろい',   dot: true, fxType: 'ghost' },
  bleed:     { name: '出血',     dot: true, fxType: 'dark' },
  slow:      { name: '鈍足' },
  para:      { name: 'まひ' },
  frost:     { name: 'こおり' },
  flinch:    { name: 'ひるみ' },
  defDown:   { name: '防御ダウン' },
  atkDown:   { name: '攻撃ダウン' },
  drain:     { name: '吸収' },
  recoil:    { name: '反動' },
  launch:    { name: '打ち上げ' },
  pull:      { name: '引き寄せ' },
  chain:     { name: '連鎖' },
  selfBuff:  { name: '自己強化' },
  strip:     { name: '強化解除' },
  steal:     { name: '強化奪取' },
  crit:      { name: '急所',     mod: true },
  execute:   { name: 'とどめ',   mod: true },
  hex:       { name: 'たたり',   mod: true },
  revenge:   { name: '倍返し',   mod: true },
  desperate: { name: '背水',     mod: true },
  pierceDef: { name: '防御貫通', mod: true },
  foul:      { name: 'イカサマ', mod: true },
  speedy:    { name: '速さ比例', mod: true },
  gyro:      { name: '遅さ比例', mod: true },
  stored:    { name: '強化比例', mod: true }
};
/* 挙動フラグ: キー → 使える kind ('*' は全て) と表示名 */
HitFx.FLAGS = {
  quick:   { kinds: '*', name: '先制(予備動作なし)' },
  spin:    { kinds: ['combo', 'dashSlash'], name: '全周囲' },
  fin:     { kinds: ['combo'], name: '渾身の締め' },
  back:    { kinds: ['dashSlash', 'combo', 'bolt', 'barrage', 'beam', 'homing'], name: 'ヒット&アウェイ' },
  boom:    { kinds: ['bolt'], name: 'ブーメラン' },
  fan:     { kinds: ['barrage'], name: '扇状一斉射' },
  reflect: { kinds: ['barrier'], name: '反射' },
  heal:    { kinds: ['buff', 'barrier'], name: '即時回復' },
  rear:    { kinds: ['warp'], name: '後退' }
};
HitFx.STAT_OK = { atk: 1, spa: 1, mag: 1, def: 1, spd: 1, all: 1 };

/* 技定義の検証 */
HitFx.check = function (d) {
  var errs = [], k;
  if (d.fx !== undefined) {
    if (!Array.isArray(d.fx) || d.fx.length > 3) errs.push('fx は3つまでの配列');
    else d.fx.forEach(function (f) {
      if (!f || !HitFx.DEF[f.k]) errs.push('fx不明:' + (f && f.k));
      else {
        if (f.ch !== undefined && !(f.ch > 0 && f.ch <= 100)) errs.push('fx.ch範囲外:' + f.k);
        if (f.k === 'selfBuff' && !HitFx.STAT_OK[f.s || 'atk']) errs.push('fx.s不正');
      }
    });
  }
  for (k in HitFx.FLAGS) {
    if (d[k] === undefined) continue;
    var ks = HitFx.FLAGS[k].kinds;
    if (ks !== '*' && ks.indexOf(d.kind) < 0) errs.push(k + ' は ' + d.kind + ' に使えない');
  }
  if (d.fin !== undefined && !(d.fin > 0 && d.fin < 1)) errs.push('fin は 0〜1');
  return errs;
};

HitFx.has = function (mv, k) {
  if (!mv.fx) return null;
  for (var i = 0; i < mv.fx.length; i++) if (mv.fx[i].k === k) return mv.fx[i];
  return null;
};

/* 短い効果表示(UIのラベル用): "やけど30% / 先制" */
HitFx.tags = function (mv) {
  var out = [], i, k;
  if (mv.fx) for (i = 0; i < mv.fx.length; i++) {
    var f = mv.fx[i], D = HitFx.DEF[f.k];
    out.push(D.name + (f.ch !== undefined && f.ch < 100 ? f.ch + '%' : ''));
  }
  for (k in HitFx.FLAGS) if (mv[k]) out.push(HitFx.FLAGS[k].name);
  return out;
};
HitFx.text = function (mv) { var t = HitFx.tags(mv); return t.length ? t.join(' / ') : ''; };

/* ダメージ補正: { a:攻撃側の能力値, d:防御値, m:倍率, tags:[表示] } */
HitFx.mods = function (src, tgt, mv, A_, D_) {
  var r = { a: A_, d: D_, m: 1, tags: [] };
  if (!mv.fx) return r;
  for (var i = 0; i < mv.fx.length; i++) {
    var f = mv.fx[i], v = f.v;
    if (!HitFx.DEF[f.k].mod) continue;
    if (f.ch !== undefined && Math.random() * 100 >= f.ch) continue;
    if (f.k === 'crit') { r.m *= v || 1.5; r.tags.push('急所！'); }
    else if (f.k === 'execute') { if (Ent.hpRatio(tgt) <= 0.5) { r.m *= v || 1.5; r.tags.push('とどめ！'); } }
    else if (f.k === 'hex') { if (Status.ailing(tgt)) { r.m *= v || 1.8; r.tags.push('たたり！'); } }
    else if (f.k === 'revenge') { var ss = St[src]; if (ss && ss.hurtAt > U.now() - 3000) { r.m *= v || 1.6; r.tags.push('倍返し！'); } }
    else if (f.k === 'desperate') { if (Ent.hpRatio(src) <= 0.4) { r.m *= v || 1.6; r.tags.push('背水！'); } }
    else if (f.k === 'pierceDef') r.d = D_ * (1 - (v || 40) / 100);
    else if (f.k === 'foul') { r.a = Ent.stat(tgt, CATS[mv.cat].stat); r.tags.push('イカサマ'); }
    else if (f.k === 'speedy') r.m *= U.clamp(Ent.stat(src, 'spd') / Math.max(30, Ent.stat(tgt, 'spd')), 0.8, v || 1.6);
    else if (f.k === 'gyro') r.m *= U.clamp(Ent.stat(tgt, 'spd') / Math.max(30, Ent.stat(src, 'spd')), 0.8, v || 1.6);
    else if (f.k === 'stored') { var bc = Status.buffCount(src); if (bc) { r.m *= Math.min(v || 2, 1 + 0.3 * bc); r.tags.push('強化×' + bc); } }
  }
  return r;
};

/* 命中後の追加効果。表示用タグの配列を返す */
HitFx.after = function (src, tgt, mv, power, pts, opt, tpos) {
  var tags = [], ps = opt.procScale === undefined ? 1 : opt.procScale, now = U.now();
  for (var i = 0; i < mv.fx.length; i++) {
    var f = mv.fx[i], D = HitFx.DEF[f.k], v = f.v, ms = (f.t || 3) * 1000;
    if (D.mod) continue;
    if (Math.random() * 100 >= (f.ch === undefined ? 100 : f.ch) * ps) continue;
    if (!Ent.exists(tgt) && f.k !== 'drain' && f.k !== 'recoil' && f.k !== 'selfBuff') continue;
    var tp = tpos || A.pos(tgt);
    if (D.dot) { Status.dot(tgt, src, ms, f.k, v || 5); tags.push(D.name); }
    else if (f.k === 'slow') { Status.addBuff(tgt, 'spd', v || 0.6, ms); Eng.applyEffects(tgt); tags.push('鈍足'); }
    else if (f.k === 'para') { Status.addBuff(tgt, 'spd', 0.75, ms); Eng.applyEffects(tgt); if (tp) Status.bind(tgt, 300, tp); tags.push('まひ'); }
    else if (f.k === 'frost') {
      if (tp) {
        Status.bind(tgt, ms, tp);
        if (ms >= 800) safe(function () { Vfx.bind(Vfx.ctx(mv, src), tp, ms); }, null, 'vfx.frost');
      }
      tags.push('こおり！');
    }
    else if (f.k === 'flinch') { if (tp) Status.bind(tgt, f.t ? ms : 450, tp); tags.push('ひるみ'); }
    else if (f.k === 'defDown') { Status.addBuff(tgt, 'def', v || 0.8, ms); tags.push('防御↓'); }
    else if (f.k === 'atkDown') { Status.addBuff(tgt, 'all', v || 0.85, ms); tags.push('攻撃↓'); }
    else if (f.k === 'drain') { if (Players[src]) { Combat.heal(src, pts * (v || 50) / 100); tags.push('吸収'); } }
    else if (f.k === 'recoil') {
      if (Players[src] && Ent.alive(src)) {
        var real = Combat.toReal(src, pts * (v || 25) / 100), h = A.health(src);
        if (h !== null) real = Math.min(real, h - 1);
        if (real >= 1) { A.hpChange(src, -real, src); Msg.toast(src, '反動ダメージ', '#ff9a9a', 'recoil', 600); }
      }
    }
    else if (f.k === 'launch') { var sp0 = A.pos(src); Ent.knock(tgt, sp0 && tp ? V.sub(tp, sp0) : [0, 0, 1], 1, v || 9); tags.push('打ち上げ'); }
    else if (f.k === 'pull') { var sp1 = A.pos(src); if (sp1 && tp) Ent.knock(tgt, V.sub(sp1, tp), v || 8, 1); tags.push('引き寄せ'); }
    else if (f.k === 'chain') {
      if (!opt.chained && tp) {
        var near = Eng.radius(src, tp, f.r || 6), cnt = 0, F = Vfx.ctx(mv, src), c0 = [tp[0], tp[1] + 0.9, tp[2]];
        for (var j = 0; j < near.length && cnt < (f.n || 2); j++) {
          if (near[j].id === tgt) continue;
          cnt++;
          Vfx.bar(F, c0, near[j].center, 0.14, 'core', 200, 3);
          Combat.hit(src, near[j].id, mv, power * (v || 50) / 100, { quiet: true, chained: true, kb: 1, procScale: 0.5 });
        }
        if (cnt) tags.push('連鎖×' + cnt);
      }
    }
    else if (f.k === 'selfBuff') {
      var st = f.s || 'atk';
      Status.addBuff(src, st, v || 1.2, (f.t || 5) * 1000);
      if (st === 'spd') Eng.applyEffects(src);
      tags.push((STAT_LABEL[st] || '全能力') + '↑');
    }
    else if (f.k === 'strip') { if (Status.strip(tgt)) tags.push('強化解除'); }
    else if (f.k === 'steal') { if (Status.strip(tgt)) { Status.addBuff(src, 'all', 1.2, 6000); tags.push('強化奪取'); } }
  }
  return tags;
};

/* 反射バリア: 吸収した分の一部を攻撃者に返す */
HitFx.reflect = function (tgt, src, absorbed) {
  var s = St[tgt];
  if (!s || !s.reflect || s.reflect.until <= U.now() || src === tgt || !Ent.alive(src)) return;
  if (!Combat.canHit(tgt, src)) return;
  Combat.applyDamage(src, absorbed * s.reflect.v / 100, tgt, '反射');
  Msg.toast(tgt, '反射！ ' + U.r0(absorbed * s.reflect.v / 100), '#9ff0ff', 'reflect', 300);
};

/* 最大HPの pct% を回復(プレイヤーのみ) */
HitFx.selfHeal = function (id, pct) {
  if (!Players[id] || !Ent.alive(id)) return;
  A.hpChange(id, A.maxHealth(id) * pct / 100, id);
};

/* ヒット&アウェイ: 技の後に後ろへ跳び退く */
HitFx.retreat = function (id, dir, delay) {
  Sched.at(delay || 160, function () {
    if (!Ent.alive(id) || Status.isBound(id)) return;
    var d = V.hdir(dir || A.facing(id));
    A.impulse(id, [-d[0] * 11, 3.2, -d[2] * 11]);
  }, id);
};

/* ---------------------------------------------------------------------
 * Mobs: タイプ持ちダミー / CPUモブ（HPは仮想）
 * ------------------------------------------------------------------- */
Mobs.spawn = function (o) {
  /* o: { kind:'dummy'|'cpu'|'boss', type, pos, label, hp, stats, reward, owner, ai, run, once }
   *   ai = コロシアムCPUの攻撃設定 { rankMax, powMult, gapMs, range, boss } (無ければ攻撃しない) */
  var label = o.label || ((o.kind === 'cpu' ? 'CPU' : 'ダミー') + '[' + TYPE_BY_ID[o.type].name + ']');
  var hp = o.hp || CFG.BAL.MOB_HP;
  var id = A.spawnMob(o.kind, o.pos, label);
  var m = { id: id, kind: o.kind, type: o.type, hp: hp, max: hp, home: o.pos, stats: o.stats || null,
            reward: o.reward || 0, owner: o.owner || null, ai: o.ai || null, run: o.run || null, once: !!o.once, role: o.role || null,
            atkAt: U.now() + (o.ai ? U.irand(800, o.ai.gapMs) : 0),
            dead: !id, label: label, respawnAt: id ? 0 : U.now() + 3000, miss: 0, spec: o };
  if (id) Mobs.byId[id] = m;
  Mobs.list.push(m);
  return m;
};

/* 使い捨てモブ(コロシアムの敵)の完全撤去 */
Mobs.drop = function (m) {
  if (m.id !== null && m.id !== undefined) { A.remove(m.id); delete Mobs.byId[m.id]; Status.clear(m.id); }
  m.id = null; m.dead = true; m.gone = true;
  var k = Mobs.list.indexOf(m);
  if (k >= 0) Mobs.list.splice(k, 1);
};

Mobs.hurt = function (id, pts, src, mvName) {
  var m = Mobs.byId[id];
  if (!m || m.dead) return;
  m.hp -= pts;
  if (m.hp <= 0) Mobs.die(m, src, mvName);
};

Mobs.die = function (m, src, mvName) {
  m.dead = true;
  var id = m.id;
  var dp = id !== null ? A.pos(id) : null;
  if (dp && m.run) safe(function () { Colo.deathFx(m, dp); }, null, 'deathFx');
  if (id !== null) { A.remove(id); delete Mobs.byId[id]; Status.clear(id); }
  m.id = null;
  m.respawnAt = U.now() + CFG.BAL.RESPAWN_MOB_MS;
  if (src && Players[src]) A.fly(src, m.label + ' 撃破！', '#ffd070', 1000);
  safe(function () { Mode.onMobDie(m, src); }, null, 'onMobDie');
  if (m.once) Mobs.drop(m);
};

/* コロシアムCPUの攻撃: 自分のタイプの技(ウェーブが進むほど高ランク)を一定間隔で持ち主へ撃つ。ボスは2連発 */
Mobs.attack = function (m, p) {
  var t = U.now(), ai = m.ai;
  if (!ai || t < m.atkAt || Status.isBound(m.id)) return;
  var best = null, bd = ai.range;
  for (var i = 0; i < Eng.snap.length; i++) {
    var e = Eng.snap[i];
    if (!e.isP || !e.ok || !Players[e.id] || Players[e.id].mode !== 'colosseum') continue;
    if (m.owner && e.id !== m.owner) continue;
    var d = V.dist(e.center, p);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  m.atkAt = t + ai.gapMs * U.rand(0.85, 1.15);
  var lo = Math.max(0, ai.rankMax - 1);
  var list = Moves.ofType(m.type).filter(function (x) {
    var ri = RANK_ORDER.indexOf(x.rank);
    return ri >= lo && ri <= ai.rankMax && x.cat !== 'support' && x.kind !== 'ohko';
  });
  if (!list.length) list = Moves.ofType(m.type).filter(function (x) { return x.cat !== 'support' && x.kind !== 'ohko' && x.rank !== 'SS'; });
  /* コロシアム: 半分は予告(赤い円)つきの攻撃。円の外へ逃げれば回避できる。ボスは専用パターン */
  if (m.run && (ai.boss || Math.random() < 0.5)) { Colo.telegraph(m, p, best, U.pick(list)); return; }
  var shots = ai.boss ? 2 : 1;
  for (var k = 0; k < shots; k++) {
    var mv = U.pick(list);
    var F = Vfx.ctx(mv, null), mz = [p[0], p[1] + 1.4, p[2]];
    Vfx.flash(F, mz, 0.8, 140);
    Vfx.bar(F, mz, best.center, 0.16 * (ai.boss ? 1.6 : 1), 'core', 260, 4);
    Vfx.bar(F, mz, best.center, 0.4 * (ai.boss ? 1.6 : 1), 'debris', 200, 4);
    Combat.hit(m.id, best.id, mv, mv.power * ai.powMult, { dir: V.sub(best.center, p), kb: 4, up: 1, quiet: true });
  }
};

Mobs.update = function () {
  var t = U.now();
  for (var i = 0; i < Mobs.list.length; i++) {
    var m = Mobs.list[i];
    if (m.dead) {
      if (!m.once && t >= m.respawnAt && Eng.nearPlayer(m.home, 90)) {
        var id = A.spawnMob(m.kind, m.home, m.label);
        if (id) { m.id = id; m.dead = false; m.hp = m.max; Mobs.byId[id] = m; }
        else m.respawnAt = t + 3000;
      }
      continue;
    }
    var p = A.pos(m.id);
    if (p && m.ai && Eng.tickN % 5 === i % 5) Mobs.attack(m, p);
    if (Eng.tickN % 15 !== i % 15) continue;      // 1体あたり約0.5秒に1回
    if (!p) {
      m.miss++;
      if (m.miss >= 3) {
        if (m.once) { Mobs.drop(m); i--; continue; }
        delete Mobs.byId[m.id]; m.id = null; m.dead = true; m.respawnAt = t + 1500; m.miss = 0;
      }
      continue;
    }
    m.miss = 0;
    if (m.kind === 'dummy' && V.dist2(p, m.home) > 1.2) { A.setPos(m.id, m.home); A.stop(m.id); }
  }
};

/* ---------------------------------------------------------------------
 * Anim: 毎tick(20fps)の補間アニメーション = エフェクト・タイムライン機構
 *
 *   静的な箱を置いて消すのではなく、メッシュハンドル(Mesh.spawn の戻り値)ごとに「トラック」を張り、
 *   毎tick 位置・回転・スケールを経過時間から閉形式で計算して Mesh.xform() に流す(dt 誤差が積もらない)。
 *
 *   Anim.add(h, o)  o の主な項目:
 *     dur   トラックの長さ(ms)           at    開始遅延(ms)          ease  'lin'|'out'|'in'|'io'|'back'|'snap'
 *     位置(どれか1つ):
 *       p0,p1          直線補間
 *       vel,grav       放物線(破片)。grav<0 で上昇(火の粉)
 *       orb:{c|follow,off,r0,r1,a0,w,y0,y1,axis}   周回・螺旋(半径 r0→r1, 角速度 w rad/s, 高さ y0→y1)
 *       fn(e,el,u)     任意(e=イージング後の進捗, el=経過秒, u=線形進捗) → [x,y,z] または {p:[x,y,z], r:[rx,ry,rz]}
 *     回転: r0[3] + spin[3](rad/s)×経過秒、または r0→r1 補間 / face: 進行方向へ向ける
 *     拡縮: s0[3]→s1[3](sEase で別イージング)
 *     kill  終了時にメッシュも消す     then(h)  終了時コールバック
 *
 *   Anim.seq(owner, [[ms, fn], ...])  3段階フェーズ(予備動作→展開→炸裂)をタイムラインとして予約する。
 * ------------------------------------------------------------------- */
var Anim = { list: [], stat: { added: 0, dropped: 0, peak: 0 } };

Anim.E = {
  lin: function (u) { return u; },
  out: function (u) { var v = 1 - u; return 1 - v * v * v; },
  'in': function (u) { return u * u * u; },
  io: function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
  back: function (u) { var c = 1.70158, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; },
  snap: function (u) { return u < 0.25 ? u * 3.2 : 0.8 + (u - 0.25) * 0.2667; }
};

Anim.add = function (h, o) {
  if (!h || h.dead) return null;
  if (Anim.list.length >= CFG.FX.MAX_TRACKS) {
    if (h.prio < 2) { Anim.stat.dropped++; return null; }
    Anim.list.shift();
  }
  var t = U.now();
  var tr = { h: h, t0: t + (o.at || 0), dur: Math.max(1, o.dur || 300), o: o, p0: o.p0 || h.pos.slice(),
             r0: o.r0 || h.rot.slice(), s0: o.s0 || h.scl.slice(), last: null };
  h.anim = true;
  Anim.list.push(tr);
  Anim.stat.added++;
  if (Anim.list.length > Anim.stat.peak) Anim.stat.peak = Anim.list.length;
  return tr;
};

Anim._pos = function (tr, e, el, u) {
  var o = tr.o, p0 = tr.p0;
  if (o.fn) return o.fn(e, el, u);
  if (o.vel) {
    var g = o.grav === undefined ? 14 : o.grav;
    return [p0[0] + o.vel[0] * el, p0[1] + o.vel[1] * el - 0.5 * g * el * el, p0[2] + o.vel[2] * el];
  }
  if (o.orb) {
    var b = o.orb, c = b.c;
    if (b.follow) { var fp = A.pos(b.follow); if (!fp) return null; c = V.add(fp, b.off || [0, 1, 0]); }
    var r = b.r0 + ((b.r1 === undefined ? b.r0 : b.r1) - b.r0) * e, a = (b.a0 || 0) + (b.w || 6) * el;
    var y = (b.y0 || 0) + ((b.y1 === undefined ? (b.y0 || 0) : b.y1) - (b.y0 || 0)) * e;
    if (b.axis) {   // 任意平面(axis = {r,u} 基底)での周回
      var ax = b.axis;
      return V.add(c, V.add(V.add(V.mul(ax.r, Math.cos(a) * r), V.mul(ax.u, Math.sin(a) * r)), V.mul(ax.f, y)));
    }
    return [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
  }
  if (o.p1) return V.lerp(p0, o.p1, e);
  return null;
};

Anim.update = function () {
  if (!Anim.list.length) return;
  if (Mesh.mode === 'block' && (Eng.tickN % CFG.FX.BLOCK_ANIM_EVERY) !== 0) return;
  var t = U.now();
  /* 負荷上限: 多すぎる時は prio<2 のトラックを stride 本に1本ずつ交互に更新(位置は経過時間から求めるので遅れは出ない) */
  var stride = Math.max(1, Math.ceil(Anim.list.length / CFG.FX.XFORM_PER_TICK));
  Anim._rr = (Anim._rr || 0) + 1;
  for (var i = Anim.list.length - 1; i >= 0; i--) {
    var tr = Anim.list[i], h = tr.h, o = tr.o;
    if (h.dead) { Anim.list.splice(i, 1); continue; }
    if (t < tr.t0) continue;
    var u = Math.min(1, (t - tr.t0) / tr.dur), el = (t - tr.t0) / 1000;
    if (stride > 1 && h.prio < 2 && u < 1 && (i + Anim._rr) % stride !== 0) continue;
    var e = (Anim.E[o.ease || 'out'] || Anim.E.out)(u);
    var pos = Anim._pos(tr, e, el, u);
    var rot = null, scl = null;
    if (pos && pos.p) { rot = pos.r; pos = pos.p; }      // fn が {p:位置, r:回転} を返す形
    else if (o.spin) rot = [tr.r0[0] + o.spin[0] * el, tr.r0[1] + o.spin[1] * el, tr.r0[2] + o.spin[2] * el];
    else if (o.r1) rot = V.lerp(tr.r0, o.r1, e);
    else if (o.face && pos && tr.last) {
      var mv = V.sub(pos, tr.last);
      if (V.len(mv) > 0.02) rot = V.euler(mv, [0, 1, 0]);
    }
    if (o.s1) scl = V.lerp(tr.s0, o.s1, (Anim.E[o.sEase || 'lin'] || Anim.E.lin)(u));
    tr.last = pos;
    Mesh.xform(h, pos, rot, scl);
    if (u >= 1) {
      Anim.list.splice(i, 1);
      h.anim = false;
      if (o.kill) Mesh.remove(h);
      if (o.then) safe(function () { o.then(h); }, null, 'anim.then');
    }
  }
};

/* 3段階フェーズのタイムライン予約 */
Anim.seq = function (owner, steps) {
  for (var i = 0; i < steps.length; i++) {
    if (steps[i][0] <= 0) safe(steps[i][1], null, 'anim.seq');
    else Sched.at(steps[i][0], steps[i][1], owner);
  }
};

Anim.clearOwner = function (owner) {
  for (var i = Anim.list.length - 1; i >= 0; i--) if (Anim.list[i].h.owner === owner) Anim.list.splice(i, 1);
};

/* ---------------------------------------------------------------------
 * Proj: 弾（直線/連射/追尾/頭上落下）
 * ------------------------------------------------------------------- */
var Proj = { list: [] };

/* o: owner mv pos dir speed life radius power aoe pierce homing turn kb size fall groundY */
Proj.spawn = function (o) {
  if (Proj.list.length >= CFG.ENG.MAX_PROJ) return null;
  var p = {
    owner: o.owner, mv: o.mv, pos: o.pos.slice(), dir: V.norm(o.dir), speed: o.speed || 20,
    life: o.life || 1.5, radius: o.radius || 0.9, power: o.power, aoe: o.aoe || 0,
    pierce: !!o.pierce, homing: !!o.homing, turn: o.turn || 3, kb: o.kb, fall: !!o.fall, boom: !!o.boom, back: false, life0: o.life || 1.5,
    groundY: o.groundY, procScale: o.procScale, hit: {}, tgt: null, reacq: 0, mesh: null, vis: null, size: o.size || 0.5
  };
  var F = o.F || Vfx.ctx(o.mv, o.owner);
  p.vis = safe(function () { return Vfx.projNew(F, p); }, null, 'vfx.proj');
  if (p.fall) safe(function () { Vfx.fallStart(F, p); }, null, 'vfx.fall');
  Proj.list.push(p);
  return p;
};

Proj._end = function (i, explode) {
  var p = Proj.list[i];
  if (explode && p.aoe > 0) Proj._explode(p);
  if (p.mesh) Mesh.remove(p.mesh);
  if (p.vis) safe(function () { Vfx.projEnd(p, explode); }, null, 'vfx.projEnd');
  Proj.list.splice(i, 1);
};

Proj._explode = function (p) {
  var c = p.fall && p.groundY !== undefined ? [p.pos[0], Math.max(p.groundY, p.pos[1] - 0.5), p.pos[2]] : p.pos;
  if (!p.vis) Fx.impact(c, p.aoe, p.mv.type);
  Combat.aoe(p.owner, p.mv, c, p.aoe, p.power, { kb: p.kb === undefined ? (p.mv.kb || 6) : p.kb, up: 4, quiet: false, procScale: p.procScale });
};

Proj.update = function (dt) {
  for (var i = Proj.list.length - 1; i >= 0; i--) {
    var p = Proj.list[i];
    if (!Ent.exists(p.owner)) { Proj._end(i, false); continue; }
    p.life -= dt;
    if (p.life <= 0) { Proj._end(i, p.fall); continue; }

    /* ブーメラン: 往路の半分を過ぎたら持ち主へ戻る(復路でもう一度当たる) */
    if (p.boom) {
      var op0 = A.pos(p.owner);
      if (!p.back && (p.life <= p.life0 * 0.55 || Eng.solid(p.pos[0], p.pos[1], p.pos[2]))) { p.back = true; p.hit = {}; }
      if (p.back && op0) {
        var home = [op0[0], op0[1] + 1.2, op0[2]];
        if (V.dist(home, p.pos) < 1.4) { Proj._end(i, false); continue; }
        p.dir = V.norm(V.sub(home, p.pos));
      }
    }
    /* 追尾 */
    if (p.homing) {
      p.reacq -= dt;
      if (p.tgt && !(Eng.snapById[p.tgt] && Eng.snapById[p.tgt].ok)) p.tgt = null;
      if (!p.tgt && p.reacq <= 0) {
        p.reacq = 0.25;
        var best = null, bd = 32;
        for (var k = 0; k < Eng.snap.length; k++) {
          var t0 = Eng.snap[k];
          if (t0.id === p.owner || !t0.ok) continue;
          var v0 = V.sub(t0.center, p.pos), d0 = V.len(v0);
          if (d0 < bd && V.dot(V.norm(v0), p.dir) > 0.1) { bd = d0; best = t0.id; }
        }
        p.tgt = best;
      }
      if (p.tgt && Eng.snapById[p.tgt]) {
        var want = V.norm(V.sub(Eng.snapById[p.tgt].center, p.pos));
        var f = Math.min(1, p.turn * dt);
        p.dir = V.norm([p.dir[0] + (want[0] - p.dir[0]) * f, p.dir[1] + (want[1] - p.dir[1]) * f, p.dir[2] + (want[2] - p.dir[2]) * f]);
      }
    }

    /* 移動(サブステップで貫通を防ぐ) */
    var dist = p.speed * dt, n = Math.max(1, Math.ceil(dist / 0.9)), sd = dist / n, done = false;
    for (var s = 0; s < n && !done; s++) {
      p.pos = V.add(p.pos, V.mul(p.dir, sd));
      if (p.fall && p.groundY !== undefined && p.pos[1] <= p.groundY + 0.3) { Proj._end(i, true); done = true; break; }
      if (!p.fall && !p.boom && Eng.solid(p.pos[0], p.pos[1], p.pos[2])) { Proj._end(i, true); done = true; break; }
      for (var j = 0; j < Eng.snap.length; j++) {
        var t = Eng.snap[j];
        if (t.id === p.owner || !t.ok || p.hit[t.id]) continue;
        if (V.dist(p.pos, t.center) < p.radius + 0.55) {
          if (p.aoe > 0) { Proj._end(i, true); done = true; break; }
          p.hit[t.id] = true;
          Combat.hit(p.owner, t.id, p.mv, p.power, { dir: p.dir, kb: p.kb, up: 1.5, procScale: p.procScale });
          if (!p.pierce) { if (p.vis) p.vis.hitAt = t.center; Proj._end(i, true); done = true; break; }
        }
      }
    }
    if (!done && p.mesh) Mesh.move(p.mesh, p.pos);
    if (!done && p.vis) Vfx.projStep(p);
  }
};

/* ---------------------------------------------------------------------
 * Zone: 設置ダメージ陣 / 回復エリア
 * ------------------------------------------------------------------- */
var Zone = { list: [] };

/* o: owner mv pos r dur tick per kind('dmg'|'heal') pull */
Zone.spawn = function (o) {
  if (Zone.list.length >= CFG.ENG.MAX_ZONES) Zone.list.shift();
  var t = U.now();
  var z = { owner: o.owner, mv: o.mv, pos: o.pos, r: o.r, until: t + o.dur * 1000, tickMs: o.tick * 1000,
            next: t + o.tick * 1000, per: o.per, kind: o.kind, pull: o.pull || 0, F: o.F || Vfx.ctx(o.mv, o.owner), n: 0 };
  Zone.list.push(z);
  safe(function () { Vfx.field(z.F, z); }, null, 'vfx.field');
  return z;
};

Zone.update = function () {
  var t = U.now();
  for (var i = Zone.list.length - 1; i >= 0; i--) {
    var z = Zone.list[i];
    if (t >= z.until || !Ent.exists(z.owner)) { Zone.list.splice(i, 1); continue; }
    if (t < z.next) continue;
    z.next += z.tickMs;
    z.n++;
    Vfx.fieldTick(z.F, z, 2);
    /* 陣は寿命(最大9秒)が長いので、効果が続く間は魔法陣を張り直す */
    if (z.n % Math.max(1, Math.round(CFG.MESH.MAX_TTL * 0.8 / z.tickMs)) === 0 && z.until - t > 600) Vfx.field(z.F, z);
    if (z.kind === 'dmg') {
      var list = Eng.radius(z.owner, z.pos, z.r);
      for (var k = 0; k < list.length; k++) {
        var tg = list[k];
        Combat.hit(z.owner, tg.id, z.mv, z.per, { kb: 0, quiet: true, procScale: 0.5 });
        if (z.pull > 0) Ent.knock(tg.id, V.sub(z.pos, tg.pos), z.pull, 0.4);
      }
    } else {
      var op = A.pos(z.owner);
      if (op && V.dist2(op, z.pos) <= z.r + 0.5 && Math.abs(op[1] - z.pos[1]) < 3) {
        Combat.heal(z.owner, z.per);
      }
    }
  }
};

/* ---------------------------------------------------------------------
 * Fam: 召喚した使い魔（エンジン内で簡易シミュレーション。HP無し・時間制）
 * ------------------------------------------------------------------- */
var Fam = { list: [] };

Fam.spawn = function (owner, mv, idx, total, F) {
  var mine = Fam.list.filter(function (f) { return f.owner === owner; });
  while (mine.length >= CFG.ENG.MAX_FAM_PER_OWNER) {
    var old = mine.shift();
    Vfx.famEnd(old);
    Fam.list.splice(Fam.list.indexOf(old), 1);
  }
  var op = A.pos(owner);
  if (!op) return null;
  var a = (idx / Math.max(1, total)) * Math.PI * 2;
  var pos = [op[0] + Math.cos(a) * 2, op[1] + 1.8, op[2] + Math.sin(a) * 2];
  var dur = (mv.dur || 14) * 1000, t = U.now();
  var f = { owner: owner, mv: mv, pos: pos, until: t + dur, next: t + 800, per: mv.power * 0.18, body: null, F: F || Vfx.ctx(mv, owner) };
  /* 召喚陣の光が収束した瞬間(0.38秒後)に姿を現す */
  Sched.at(380, function () { if (Fam.list.indexOf(f) >= 0) f.body = Vfx.famBody(f.F, f.pos, Math.max(200, f.until - U.now())); }, owner);
  Fam.list.push(f);
  return f;
};

Fam.update = function (dt) {
  var t = U.now();
  for (var i = Fam.list.length - 1; i >= 0; i--) {
    var f = Fam.list[i];
    if (t >= f.until || !Ent.exists(f.owner)) {
      Vfx.famEnd(f);
      Fam.list.splice(i, 1);
      continue;
    }
    var goal = null, near = null, bd = 30, k;
    for (k = 0; k < Eng.snap.length; k++) {
      var e = Eng.snap[k];
      if (e.id === f.owner || !e.ok) continue;
      var d = V.dist(e.center, f.pos);
      if (d < bd) { bd = d; near = e; }
    }
    if (near) goal = [near.center[0], near.center[1] + 0.6, near.center[2]];
    else { var op = A.pos(f.owner); if (op) goal = [op[0], op[1] + 2, op[2]]; }
    if (goal) {
      var v = V.sub(goal, f.pos), l = V.len(v);
      if (l > (near ? 1.6 : 3)) f.pos = V.add(f.pos, V.mul(V.norm(v), Math.min(l, 7 * dt)));
    }
    Vfx.famStep(f);
    if (near && bd < 2.8 && t >= f.next) {
      f.next = t + 1200;
      Combat.hit(f.owner, near.id, f.mv, f.per, { dir: V.sub(near.center, f.pos), kb: 3, up: 1, quiet: true });
      Vfx.blade(f.F, f.pos, V.sub(near.center, f.pos), 1.4, -1, 1, 140, 0.9, 0, 0.8);
    }
  }
};

/* ---------------------------------------------------------------------
 * 技の登録
 * ------------------------------------------------------------------- */
function defineMove(d) {
  var errs = [];
  if (!d.id || Moves.byId[d.id]) errs.push('id重複/未設定');
  if (!TYPE_BY_ID[d.type]) errs.push('type不正');
  if (!CATS[d.cat]) errs.push('cat不正');
  var R = RANKS[d.rank];
  if (!R) errs.push('rank不正');
  if (!Kinds[d.kind]) errs.push('kind未実装:' + d.kind);
  if (typeof d.range !== 'number') errs.push('range必須');
  if (R) {
    if (d.ct < R.ct[0] || d.ct > R.ct[1]) errs.push('CT範囲外 ' + d.ct + ' (' + d.rank + ' は ' + R.ct[0] + '-' + R.ct[1] + 's)');
    if (d.cat !== 'support' && d.kind !== 'ohko' && (d.power < R.power[0] || d.power > R.power[1])) {
      errs.push('威力範囲外 ' + d.power + ' (' + d.rank + ' は ' + R.power[0] + '-' + R.power[1] + ')');
    }
  }
  if (typeof d.power !== 'number') errs.push('power必須');
  errs = errs.concat(Vfx.check(d)).concat(HitFx.check(d));
  if (errs.length) { Dbg.err(new Error('defineMove(' + d.id + '): ' + errs.join(', ')), 'defineMove'); return null; }
  Moves.byId[d.id] = d;
  Moves.list.push(d);
  return d;
}

/* 技レベル(Lv1〜5)を反映した技定義(コピー)。威力UP / CT短縮 / 魔法の効果時間UP */
Moves._lv = {};
Moves.at = function (mv, lv) {
  lv = U.clamp(Math.round(lv || 1), 1, CFG.ECON.MAX_LV);
  if (lv === 1) return mv;
  var key = mv.id + '@' + lv, c = Moves._lv[key];
  if (c) return c;
  var E = CFG.ECON, n = lv - 1;
  c = {};
  for (var k in mv) c[k] = mv[k];
  c.lv = lv;
  if (mv.kind !== 'ohko') {
    c.power = Math.round(mv.power * (1 + E.LV_POWER * n));
    if (mv.strike) c.strike = Math.round(mv.strike * (1 + E.LV_POWER * n));
  }
  c.ct = U.r1(mv.ct * (1 - E.LV_CT * n));
  if (mv.dur && CATS[mv.cat].magic) c.dur = U.r1(mv.dur * (1 + E.LV_DUR * n));
  Moves._lv[key] = c;
  return c;
};
Moves.lvOf = function (P, mid) { return (P.lv && P.lv[mid]) || 1; };

/* ---------------------------------------------------------------------
 * 発動
 * ------------------------------------------------------------------- */
Eng.ctMs = function (P, mv) {
  var pa = TYPE_BY_ID[P.type].passive;
  var spd = P.stats.spd * Status.mult(P.id, 'spd');
  var m = Calc.ctMult(spd);
  if (pa.ctAll) m *= pa.ctAll;
  if (pa.ctMagic && CATS[mv.cat].magic) m *= pa.ctMagic;
  return Math.max(1500, mv.ct * 1000 * m);
};

Eng.cast = function (id, slot) {
  var P = Players[id];
  if (!P) return false;
  var mid = P.slots[slot];
  if (!mid) { A.fly(id, 'この枠に技が無い（メニューで編成）', '#aaaaaa'); return false; }
  var mv = Moves.byId[mid];
  if (!mv) return false;
  mv = Moves.at(mv, Moves.lvOf(P, mid));
  var t = U.now();
  if (!Ent.alive(id)) return false;
  if (P.mode === 'lobby' && mv.cat !== 'support') { A.fly(id, 'ロビーでは攻撃技は使えない（バトルへ！）', '#aaaaaa', 800); return false; }
  if ((P.lockUntil || 0) > t) { A.fly(id, '開始までお待ちください…', '#aaaaaa', 500); return false; }
  if (Status.isBound(id)) { A.fly(id, '拘束中で技が出せない！', '#9ff0ff', 700); return false; }
  if ((P.cd[mid] || 0) > t) {
    A.fly(id, mv.name + ' …あと' + U.r1((P.cd[mid] - t) / 1000) + '秒', '#aaaaaa', 500);
    return false;
  }
  if (t - Eng.stamp > 120) Eng.refresh();

  var pos = A.pos(id);
  if (!pos) return false;
  var F = Vfx.ctx(mv, id);
  var ctx = { src: id, P: P, mv: mv, slot: slot, pos: pos, eye: A.eye(id) || [pos[0], pos[1] + 1.6, pos[2]], dir: A.facing(id), F: F, pre: 0 };
  var pre = Eng.precastMs(mv);

  /* ① 予備動作 → ② 展開(Kinds) → ③ 炸裂(各 Kinds/Vfx が命中時に) */
  if (pre <= 0) {
    var ok = safe(function () { return Kinds[mv.kind](ctx); }, false, 'cast:' + mv.id);
    if (ok === false) return false;
    if (mv.back && mv.kind !== 'dashSlash' && mv.kind !== 'combo') HitFx.retreat(id, ctx.dir, 200);
    safe(function () { Vfx.charge(F, ctx, 160); }, null, 'vfx.charge');
  } else {
    ctx.pre = pre;
    safe(function () { Vfx.charge(F, ctx, pre); }, null, 'vfx.charge');
    Sched.at(pre, function () {
      var refund = function (why) { if (P.cd[mid] === cdAt) delete P.cd[mid]; if (why) A.fly(id, why, '#aaaaaa', 700); };
      if (!Ent.alive(id)) return refund();
      if (Status.isBound(id)) return refund(mv.name + ' の詠唱が中断された');
      var p2 = A.pos(id);
      if (!p2) return refund();
      ctx.pos = p2; ctx.eye = A.eye(id) || [p2[0], p2[1] + 1.6, p2[2]]; ctx.dir = A.facing(id);   // 予備動作中の向き変更に追従
      if (t - Eng.stamp > 120) Eng.refresh();
      var r = safe(function () { return Kinds[mv.kind](ctx); }, false, 'cast:' + mv.id);
      if (r === false) refund();
      else if (mv.back && mv.kind !== 'dashSlash' && mv.kind !== 'combo') HitFx.retreat(id, ctx.dir, 200);
    }, id);
  }

  var cdAt = t + Eng.ctMs(P, mv);
  P.cd[mid] = cdAt;     // CTは技IDごと(枠入れ替えでの回避を防ぐ)
  A.fly(id, mv.name + '！', TYPE_BY_ID[mv.type].color, 700);
  return true;
};

/* 予備動作の長さ。補助魔法は即時(SSは全て1秒チャージ) */
Eng.precastMs = function (mv) {
  if (mv.quick && mv.rank !== 'SS') return 0;
  if (mv.rank !== 'SS' && mv.cat === 'support') return CFG.FX.PRECAST_SUPPORT;
  return CFG.FX.PRECAST[mv.rank] || 0;
};

/* ---------------------------------------------------------------------
 * 挙動型 (Kinds)
 *   ctx: { src, P, mv, slot, pos, eye, dir }   戻り値 false = 不発(CT消費なし)
 * ------------------------------------------------------------------- */

/* 弾の発射位置 */
function muzzle(c, dir) { return V.add(c.eye, V.mul(dir, 1.8)); }

/* 照準点: 前方の敵 → なければレイ先の地面 */
function aimPoint(c) {
  var list = Eng.cone3(c.src, c.eye, c.dir, c.mv.range, 0.9);
  if (list.length) return [list[0].pos[0], list[0].pos[1], list[0].pos[2]];
  var e = Eng.rayEnd(c.eye, c.dir, c.mv.range);
  var gy = Eng.groundY(e.pos[0], e.pos[1] + 1, e.pos[2], 30);
  return [e.pos[0], gy, e.pos[2]];
}

/* 1. 突進斬り: 踏み込み→剣閃→ヒット */
Kinds.dashSlash = function (c) {
  var mv = c.mv, F = c.F, d = Eng.assist(c.src, c.pos, c.dir, mv.range + 3), f = mv.dash || 13, wu = (mv.windup || 0.22) * 1000;
  A.impulse(c.src, [d[0] * f, 2.0, d[2] * f]);
  Vfx.dash(F, c, d, wu + 150);
  Sched.at(wu, function () {
    if (!Ent.alive(c.src)) return;
    var p = A.pos(c.src);
    if (!p) return;
    var hits = Eng.cone(c.src, p, d, mv.range, mv.spin ? -1 : (mv.cone === undefined ? 0.0 : mv.cone)), n = 0;
    Vfx.strike(F, p, d, mv.range, 0, 1, true);
    if (mv.spin) Vfx.strike(F, p, V.mul(d, -1), mv.range, 1, 2, false);   // 回転斬りは背後にも剣閃
    for (var i = 0; i < hits.length; i++) {
      if (Combat.hit(c.src, hits[i].id, mv, mv.power, { dir: mv.spin ? undefined : d, kb: mv.kb || 7, up: 3 }) > 0) n++;
    }
    if (n) Vfx.shake(p, 0.35); else Vfx.snd(F, 'dash', p, 0.7, 1.2);
    if (mv.back) HitFx.retreat(c.src, d, 120);
  }, c.src);
  return true;
};

/* 2. 連撃: 踏み込みながらN連続斬り */
Kinds.combo = function (c) {
  var mv = c.mv, n = mv.hits || 3, gap = (mv.gap || 0.22) * 1000, per = mv.power / n;
  /* fin: 最後の一撃に威力を集中(例 0.5 = 総威力の半分を締めの一撃に) */
  var perLast = per;
  if (mv.fin && n > 1) { perLast = mv.power * mv.fin; per = mv.power * (1 - mv.fin) / (n - 1); }
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * gap, function () {
        if (!Ent.alive(c.src) || Status.isBound(c.src)) return;
        var p = A.pos(c.src);
        if (!p) return;
        var d = Eng.assist(c.src, p, A.facing(c.src), mv.range + 2), last = (i === n - 1);
        if (!mv.spin) A.impulse(c.src, [d[0] * (mv.lunge || 5), 0.7, d[2] * (mv.lunge || 5)]);
        var hits = Eng.cone(c.src, p, d, mv.range, mv.spin ? -1 : 0.15);
        /* spin: 剣閃が自分の周りを一周する / 通常: 左右交互 */
        var sd = mv.spin ? V.rotY(d, (i / n) * Math.PI * 2) : V.rotY(d, (i % 2 ? 0.2 : -0.2));
        Vfx.strike(c.F, p, sd, mv.range, i, n, last);
        for (var k = 0; k < hits.length; k++) {
          Combat.hit(c.src, hits[k].id, mv, last ? perLast : per, { dir: mv.spin ? undefined : d, kb: last ? (mv.kb || 8) * (mv.fin ? 1.8 : 1.4) : 1.5, up: last ? 4 : 0.5, quiet: !last, procScale: last ? 1 : 0.5 });
        }
        if (!hits.length) Vfx.snd(c.F, 'hit', p, 0.45, 1 + i * 0.1);
        if (last && mv.back) HitFx.retreat(c.src, d, 120);
      }, c.src);
    })(i);
  }
  return true;
};

/* 3. ジャンプ叩きつけ: 跳躍→急降下→着地衝撃波 */
Kinds.slam = function (c) {
  var mv = c.mv, d = Eng.assist(c.src, c.pos, c.dir, 9), fwd = mv.fwd || 5;
  A.impulse(c.src, [d[0] * fwd, mv.jump || 14, d[2] * fwd]);
  Vfx.leap(c.F, c);
  Sched.at(380, function () { if (Ent.alive(c.src)) A.impulse(c.src, [d[0] * 2, -(mv.dive || 18), d[2] * 2]); }, c.src);
  function land(p) {
    Eng.refresh();
    Vfx.slamLand(c.F, p, mv.range);
    Combat.aoe(c.src, mv, p, mv.range, mv.power, { kb: mv.kb || 9, up: 6 });
  }
  function check(k) {
    if (!Ent.alive(c.src)) return;
    var p = A.pos(c.src);
    if (!p) return;
    if (k > 14 || Eng.solid(p[0], p[1] - 0.3, p[2])) land(p);
    else Sched.at(90, function () { check(k + 1); }, c.src);
  }
  Sched.at(520, function () { check(0); }, c.src);
  return true;
};

/* 4. 直線弾 */
Kinds.bolt = function (c) {
  var mv = c.mv, d = Eng.aimAssist(c.src, c.eye, c.dir, mv.range), sp = mv.speed || 20;
  Proj.spawn({ owner: c.src, mv: mv, pos: muzzle(c, d), dir: d, speed: sp, life: mv.range / sp * (mv.boom ? 2.2 : 1), radius: mv.radius || 0.9,
               power: mv.power, aoe: mv.boom ? 0 : mv.aoe, kb: mv.kb, size: mv.size || 0.55, F: c.F, boom: !!mv.boom, pierce: !!mv.boom });
  Vfx.snd(c.F, 'cast', c.pos, 0.9, 1);
  return true;
};

/* 5. 連射弾 */
Kinds.barrage = function (c) {
  var mv = c.mv, n = mv.shots || 5, gap = mv.fan ? 0 : (mv.gap || 0.14) * 1000, sp = mv.speed || 22, per = mv.power / n;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * gap, function () {
        if (!Ent.alive(c.src) || Status.isBound(c.src)) return;
        var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
        d = Eng.aimAssist(c.src, eye, d, mv.range, 0.95);
        if (mv.fan) d = V.rotY(d, (i - (n - 1) / 2) * mv.fan);     // 扇状に一斉発射
        else d = V.norm(V.add(d, [U.rand(-1, 1) * (mv.spread || 0.05), U.rand(-1, 1) * (mv.spread || 0.05) * 0.6, U.rand(-1, 1) * (mv.spread || 0.05)]));
        Proj.spawn({ owner: c.src, mv: mv, pos: V.add(V.add(eye, V.mul(d, 1.8)), Vfx.muzzleOff(d, i)), dir: d, speed: sp, life: mv.range / sp,
                     radius: mv.radius || 0.8, power: per, aoe: mv.aoe, kb: mv.kb === undefined ? 2 : mv.kb, size: 0.4, F: c.F, procScale: Math.min(1, 2 / n) });
        Vfx.snd(c.F, 'cast', eye, 0.55, 1 + Math.min(i, 4) * 0.08);   // 連射はテンポよくピッチを上げる
      }, c.src);
    })(i);
  }
  return true;
};

/* 6. ビーム: 照準線上の全員に命中(貫通) */
Kinds.beam = function (c) {
  var mv = c.mv, wu = (mv.windup || 0.2) * 1000;
  if (c.pre) wu = Math.max(80, wu - c.pre);          // 予備動作の分だけ詠唱を短縮(合計は従来通り)
  Vfx.ring(c.F, c.pos, 0.3, 1.5, wu + 120, 6, 0.1, 'debris');
  Sched.at(wu, function () {
    if (!Ent.alive(c.src)) return;
    var eye = A.eye(c.src) || c.eye, d = Eng.aimAssist(c.src, eye, A.facing(c.src), mv.range, 0.97);
    var e = Eng.rayEnd(eye, d, mv.range), len = e.dist;
    Vfx.beam(c.F, V.add(eye, V.mul(d, 1.2)), e.pos, mv.width || 1.3);
    var hits = [];
    for (var i = 0; i < Eng.snap.length; i++) {
      var t = Eng.snap[i];
      if (t.id === c.src || !t.ok) continue;
      var v = V.sub(t.center, eye), proj = V.dot(v, d);
      if (proj < 0 || proj > len + 0.6) continue;
      var perp = V.len(V.sub(v, V.mul(d, proj)));
      if (perp <= (mv.width || 1.3)) hits.push({ t: t, p: proj });
    }
    hits.sort(function (a, b) { return a.p - b.p; });
    for (var k = 0; k < hits.length; k++) {
      Combat.hit(c.src, hits[k].t.id, mv, mv.power, { dir: d, kb: mv.kb || 4, up: 1.2 });
      if (mv.pierce === false) break;
    }
  }, c.src);
  return true;
};

/* 7. 頭上落下: 照準点に予兆リング→隕石/氷柱などが落下(複数可) */
Kinds.skyfall = function (c) {
  var mv = c.mv, ctr = aimPoint(c), rad = mv.radius || 3.5, rain = mv.rain || 1;
  var delay = (mv.delay || 0.8) * 1000, h = mv.height || 14;
  var per = rain > 1 ? mv.power / rain * (mv.rainBoost || 1.6) : mv.power;
  Vfx.fallWarn(c.F, ctr, rad, delay);
  Vfx.snd(c.F, 'cast', c.pos, 0.9, 0.8);
  for (var i = 0; i < rain; i++) {
    (function (i) {
      var off = rain > 1 ? [U.rand(-1, 1) * rad * 1.2, U.rand(-1, 1) * rad * 1.2] : [0, 0];
      var cx = ctr[0] + off[0], cz = ctr[2] + off[1];
      Sched.at(delay + i * (mv.stagger || 0.14) * 1000, function () {
        if (!Ent.exists(c.src)) return;
        var gy = Eng.groundY(cx, ctr[1] + h, cz, h + 20);
        Proj.spawn({ owner: c.src, mv: mv, pos: [cx, gy + h, cz], dir: [0, -1, 0], speed: 24, life: 2.5,
                     radius: 0.8, power: per, aoe: rain > 1 ? Math.max(2.2, rad * 0.55) : rad,
                     kb: mv.kb === undefined ? 7 : mv.kb, fall: true, groundY: gy, size: rain > 1 ? 0.7 : 1.1, F: c.F, procScale: rain > 1 ? Math.min(1, 2 / rain) : 1 });
      }, c.src);
    })(i);
  }
  return true;
};

/* 8. 追尾弾 */
Kinds.homing = function (c) {
  var mv = c.mv, n = mv.n || 1, sp = mv.speed || 14, per = mv.power / n;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * 170, function () {
        if (!Ent.alive(c.src)) return;
        var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
        d = V.rotY(d, (i - (n - 1) / 2) * 0.4);
        d = V.norm([d[0], d[1] + 0.25, d[2]]);
        Proj.spawn({ owner: c.src, mv: mv, pos: V.add(eye, V.mul(d, 1.6)), dir: d, speed: sp, life: mv.range / sp + 0.6,
                     radius: 0.9, power: per, homing: true, turn: mv.turn || 3.5, aoe: mv.aoe, kb: mv.kb, size: 0.55, F: c.F, procScale: Math.min(1, 1.5 / n) });
        Vfx.snd(c.F, 'cast', eye, 0.6, 1.1 + i * 0.06);
      }, c.src);
    })(i);
  }
  return true;
};

/* 9. モブ召喚(使い魔) */
Kinds.summon = function (c) {
  var mv = c.mv, n = mv.n || 2, made = 0;
  for (var i = 0; i < n; i++) if (Fam.spawn(c.src, mv, i, n, c.F)) made++;
  if (!made) return false;
  Vfx.summon(c.F, c.pos);
  return true;
};

/* 10. 氷漬け拘束: 前方の敵を一定時間動けなくする */
Kinds.freeze = function (c) {
  var mv = c.mv, list = Eng.cone3(c.src, c.eye, c.dir, mv.range, mv.cone || 0.6);
  if (!list.length) { A.fly(c.src, '対象が居ない', '#aaaaaa', 700); return false; }
  var bm = TYPE_BY_ID[c.P.type].passive.bindMult || 1;
  var ms = (mv.dur || 3) * 1000 * bm;
  var max = mv.maxTargets || 2;
  for (var i = 0; i < list.length && i < max; i++) {
    var t = list[i];
    if (!Combat.canHit(c.src, t.id)) continue;
    Combat.hit(c.src, t.id, mv, mv.power, { kb: 0, quiet: true });
    Status.bind(t.id, ms, t.pos);
    var p = t.pos;
    Vfx.bind(c.F, p, ms);
    A.fly(c.src, Ent.label(t.id) + ' を拘束！ ' + U.r1(ms / 1000) + '秒', '#9ff0ff');
    if (t.isP) A.fly(t.id, '氷漬けにされた！', '#9ff0ff', 1200);
  }
  return true;
};

/* 11. 設置ダメージ陣 */
Kinds.zone = function (c) {
  var mv = c.mv, ctr = mv.self ? [c.pos[0], c.pos[1], c.pos[2]] : aimPoint(c);
  var dur = mv.dur || 5, tick = mv.tick || 0.5;
  Zone.spawn({ owner: c.src, mv: mv, pos: ctr, r: mv.radius || 3.5, dur: dur, tick: tick,
               per: mv.power * tick / dur, kind: 'dmg', pull: mv.pull || 0, F: c.F });
  return true;
};

/* 12. 回復エリア */
Kinds.healZone = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), dur = mv.dur || 6, tick = mv.tick || 0.6;
  var total = mv.power * 0.8 * Calc.magF(mag);
  Zone.spawn({ owner: c.src, mv: mv, pos: [c.pos[0], c.pos[1], c.pos[2]], r: mv.radius || 3.5, dur: dur, tick: tick,
               per: total * tick / dur, kind: 'heal', F: c.F });
  Vfx.snd(c.F, 'heal', c.pos, 0.9, 1);
  return true;
};

/* 13. バリア: ダメージを吸収 */
Kinds.barrier = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), dur = (mv.dur || 6) * 1000;
  Status.addBarrier(c.src, mv.power * 0.8 * Calc.magF(mag), dur);
  if (mv.reflect) Status.get(c.src).reflect = { until: U.now() + dur, v: mv.reflect };
  if (mv.heal) HitFx.selfHeal(c.src, mv.heal);
  Vfx.shield(c.F, c.src, c.pos, dur);
  return true;
};

/* 14. ワープ: 視線方向へ瞬間移動(任意で到着時に斬撃) */
Kinds.warp = function (c) {
  var mv = c.mv, d = V.hdir(c.dir), best = 0, y = c.pos[1];
  if (mv.rear) d = V.mul(d, -1);          // 後退ワープ: 視線と逆へ跳ぶ
  for (var k = 1; k <= mv.range; k++) {
    var x = c.pos[0] + d[0] * k, z = c.pos[2] + d[2] * k;
    if (Eng.solid(x, y + 0.2, z) || Eng.solid(x, y + 1.2, z)) break;
    if (!Eng.solid(x, y - 1, z) && !Eng.solid(x, y - 2, z)) { if (!Eng.solid(x, y - 3, z)) break; }
    best = k;
  }
  if (best < 2) { A.fly(c.src, '進めない', '#aaaaaa', 600); return false; }
  var dest = [c.pos[0] + d[0] * best, c.pos[1], c.pos[2] + d[2] * best];
  Vfx.blink(c.F, c.pos, dest);
  A.setPos(c.src, dest);
  A.stop(c.src);
  Status.get(c.src).invuln = U.now() + 350;
  if (mv.strike) {
    Sched.at(140, function () {
      if (!Ent.alive(c.src)) return;
      Eng.refresh();
      var hits = Eng.cone(c.src, dest, d, mv.strikeRange || 3.5, 0.0);
      Vfx.strike(c.F, dest, d, mv.strikeRange || 3.5, 0, 1, true);
      for (var i = 0; i < hits.length; i++) Combat.hit(c.src, hits[i].id, mv, mv.strike, { dir: d, kb: 5, up: 2 });
    }, c.src);
  }
  return true;
};

/* 15. バフ */
Kinds.buff = function (c) {
  var mv = c.mv, mag = Ent.stat(c.src, 'mag'), scale = Calc.magF(mag) / 1.25, ms = (mv.dur || 8) * 1000;
  var msgs = [];
  for (var k in mv.buffs) {
    var m = 1 + (mv.buffs[k] - 1) * scale;
    Status.addBuff(c.src, k, m, ms);
    msgs.push((STAT_LABEL[k] || '全能力') + '×' + U.r1(m));
  }
  Vfx.aura(c.F, { owner: c.src, pos: c.pos });
  if (mv.heal) { HitFx.selfHeal(c.src, mv.heal); msgs.push('HP+' + mv.heal + '%'); }
  A.fly(c.src, msgs.join(' ') + ' (' + (ms / 1000) + '秒)', TYPE_BY_ID[mv.type].color, 1100);
  Eng.applyEffects(c.src);
  return true;
};

/* 16. SS 一撃必殺: 予兆(照準線)→狭い範囲の最寄りの敵を即死 */
Kinds.ohko = function (c) {
  var mv = c.mv, wind = (mv.windup || 0.9) * 1000;
  if (c.pre) wind = Math.max(120, wind - c.pre);     // SSの1秒チャージが詠唱を兼ねる
  Vfx.bar(c.F, V.add(c.eye, V.mul(c.dir, 1.5)), V.add(c.eye, V.mul(c.dir, mv.range)), 0.08, 'shell', wind + 150, 4);
  if (!c.pre) A.fly(c.src, '…' + mv.name + '、詠唱中', TYPE_BY_ID[mv.type].color, wind);
  Sched.at(wind, function () {
    if (!Ent.alive(c.src)) return;
    var eye = A.eye(c.src) || c.eye, d = A.facing(c.src);
    var list = Eng.cone3(c.src, eye, d, mv.range, mv.cone || 0.93);
    var cc = { src: c.src, pos: A.pos(c.src) || c.pos, eye: eye, dir: d };
    Vfx.ult(c.F, cc, list.length ? list[0].pos : null);
    if (!list.length) { A.fly(c.src, '外れた…', '#aaaaaa', 800); return; }
    Combat.ohko(c.src, list[0].id, mv);
  }, c.src);
  return true;
};

/* ---------------------------------------------------------------------
 * 毎tick更新 / 1秒ごとの更新
 * ------------------------------------------------------------------- */

/* 速度・ジャンプ系のポーション効果を現在値に合わせて付け直す */
Eng.applyEffects = function (id) {
  var P = Players[id];
  if (!P) return;
  var pa = TYPE_BY_ID[P.type].passive;
  var spd = P.stats.spd * Status.mult(id, 'spd');
  var lv = Calc.speedLv(spd) + (pa.speedLv || 0);
  if (lv > 0) A.effect(id, CFG.EFFECT.speed, 4500, lv);
  else if (lv < 0) A.effect(id, CFG.EFFECT.slow, 4500, 1);
  if (pa.jumpLv) A.effect(id, CFG.EFFECT.jump, 4500, pa.jumpLv);
};

Eng.statusUpdate = function () {
  var t = U.now();
  for (var id in St) {
    var s = St[id];
    if (!Ent.exists(id)) { delete St[id]; continue; }
    for (var dk in s.dots) {
      var dd = s.dots[dk];
      if (!dd) continue;
      if (t >= dd.until) { s.dots[dk] = null; if (dk === 'burn') s.burn = null; continue; }
      if (t >= dd.next) {
        dd.next += 1000;
        Combat.dot(id, dd.pts, dd.src, HitFx.DEF[dk] ? HitFx.DEF[dk].name : 'やけど');
        var bp = A.pos(id);
        if (bp) Fx.spark([bp[0], bp[1] + 1, bp[2]], HitFx.DEF[dk] ? HitFx.DEF[dk].fxType : 'fire', 2);
      }
    }
    if (s.reflect && s.reflect.until <= t) s.reflect = null;
    if (s.barrier && s.barrier.until <= t) s.barrier = null;
    if (s.bindUntil > t && s.bindPos) {
      var p = A.pos(id);
      if (p && V.dist(p, s.bindPos) > 0.35) { A.setPos(id, s.bindPos); A.stop(id); }
    } else if (s.bindUntil && s.bindUntil <= t) { s.bindUntil = 0; s.bindPos = null; }
  }
};

Eng.slowUpdate = function () {
  for (var id in Players) {
    var P = Players[id];
    var pa = TYPE_BY_ID[P.type].passive;
    if (!Ent.alive(id)) continue;
    if (pa.regenPct) {
      var h = A.health(id);
      var mx = A.maxHealth(id);
      if (h !== null && h > 0 && h < mx) A.hpChange(id, mx * pa.regenPct, id);
    }
  }
  /* 効果の付け直しは3秒に1回 */
  if (U.now() - Eng.effAt >= 3000) {
    Eng.effAt = U.now();
    for (var id2 in Players) Eng.applyEffects(id2);
  }
};

Eng.update = function () {
  var t = U.now();
  var dt = Eng.last ? (t - Eng.last) / 1000 : 0.033;
  Eng.last = t;
  dt = U.clamp(dt, 0.001, CFG.ENG.DT_MAX);
  Eng.tickN++;

  Eng.refresh();
  safe(Sched.run, null, 'sched.run');
  safe(function () { Proj.update(dt); }, null, 'proj');
  safe(Zone.update, null, 'zone');
  safe(function () { Fam.update(dt); }, null, 'fam');
  safe(Eng.statusUpdate, null, 'status');
  safe(Mobs.update, null, 'mobs');
  if (t - Eng.slowAt >= 1000) { Eng.slowAt = t; safe(Eng.slowUpdate, null, 'slow'); }
  safe(Anim.update, null, 'anim');
  safe(Mesh.update, null, 'mesh');
};

/* 参加者が抜けた/倒れた時の後始末 */
Eng.purge = function (id) {
  Sched.clearOwner(id);
  Anim.clearOwner(id);
  Mesh.clearOwner(id);
  var i;
  for (i = Proj.list.length - 1; i >= 0; i--) if (Proj.list[i].owner === id) Proj._end(i, false);
  for (i = Zone.list.length - 1; i >= 0; i--) if (Zone.list[i].owner === id) Zone.list.splice(i, 1);
  for (i = Fam.list.length - 1; i >= 0; i--) {
    if (Fam.list[i].owner === id) { Vfx.famEnd(Fam.list[i]); Fam.list.splice(i, 1); }
  }
  Status.clear(id);
  Msg.forget(id);
};
