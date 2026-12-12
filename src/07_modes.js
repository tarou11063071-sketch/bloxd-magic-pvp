/* =====================================================================
 * 特殊・魔法PvP  07_modes.js
 *   3つのバトルモード
 *     ranked : ランクマッチ(1vs1)  参加→マッチング→カウントダウン→勝敗でポイント&コイン
 *     brawl  : 大乱闘(全員参加のフリーアリーナ)  キルでコイン(連続キルボーナス)
 *     colosseum : コロシアム(ソロ可)  ウェーブ連戦 → 3ウェーブごとにボス。敵は進むほど強く、コインも増える。
 *                 いつでも退出でき、稼いだコインと最高到達ウェーブはそのまま持ち帰れる。ダミーでの試し撃ちも兼ねる。
 *   P.mode = 'lobby' | 'ranked' | 'brawl' | 'colosseum'   (colosseum で P.col があれば連戦中、無ければ練習場)
 *   PvPダメージが通るのは「大乱闘の参加者同士」と「ランクマッチの対戦相手同士(開始後)」だけ。
 * ===================================================================== */

var Mode = { queue: [], matches: [], tickN: 0, venueAt: 0 };

Mode.NAMES = { lobby: 'ロビー', ranked: 'ランクマッチ', brawl: '大乱闘', colosseum: 'コロシアム' };

/* ---------------------------------------------------------------------
 * 判定
 * ------------------------------------------------------------------- */
Mode.pvpOk = function (a, b) {
  var Pa = Players[a], Pb = Players[b];
  if (!Pa || !Pb) return false;
  if (Pa.mode === 'brawl' && Pb.mode === 'brawl') return true;
  if (Pa.mode === 'ranked' && Pb.mode === 'ranked' && Pa.match && Pa.match === Pb.match && Pa.match.state === 'fight') return true;
  return false;
};

/* 照準/範囲の対象に入れてよいか(t は Eng.snap の要素) */
Mode.targetOk = function (src, t) {
  var S = Players[src];
  if (!S) return true;                       // 発信元がモブ
  if (t.isP) return Mode.pvpOk(src, t.id);
  return S.mode !== 'lobby';
};

/* ---------------------------------------------------------------------
 * 位置
 * ------------------------------------------------------------------- */
Mode.spot = function (mode) {
  var C = CFG.MODE.BRAWL, a;
  if (mode === 'brawl') {
    a = U.rand(0, Math.PI * 2);
    var rr = U.rand(4, C.r - 5);
    return [C.x + 0.5 + Math.cos(a) * rr, C.y + 1, C.z + 0.5 + Math.sin(a) * rr];
  }
  return [CFG.ARENA.x + 0.5, CFG.ARENA.y + 1, CFG.ARENA.z + 0.5];
};

Mode.protect = function (id, ms) {
  Status.get(id).invuln = U.now() + ms;
};

Mode.fresh = function (P) {
  Game.resetStatus(P.id);
  P.cd = {};
  A.healFull(P.id);
  Eng.applyEffects(P.id);
  UI.render(P);
};

/* ---------------------------------------------------------------------
 * モード切替(離脱処理を一箇所に集約)
 * ------------------------------------------------------------------- */
Mode.leave = function (P) {
  var qi = Mode.queue.indexOf(P.id);
  if (qi >= 0) Mode.queue.splice(qi, 1);
  P.queued = false;
  if (P.match && P.match.state !== 'done') Mode.endMatch(P.match, P.match.a === P.id ? P.match.b : P.match.a, false, true);
  P.match = null;
  Colo.end(P);
  P.streak = 0;
};

/* mode を変更(ロビー以外へ移る時は呼び出し側が移動する) */
Mode.set = function (P, mode) {
  if (P.mode !== mode || mode === 'lobby') Mode.leave(P);
  if (P.mode !== mode || mode === 'lobby') {
    if (mode === 'lobby') A.lobbyMode(P.id); else A.survivalAdventure(P.id);   // バトル参加でサバイバル+アドベンチャー
  }
  P.mode = mode;
  P.lockUntil = 0;
  UI.render(P);
  UI.shopBuild(P, CFG.SHOP.CAT.battle);
};

Mode.requireLobby = function (P) {
  if (P.mode !== 'lobby' || P.queued) {
    A.fly(P.id, 'まずロビーへ戻ってください (!lobby)', '#ff9a9a', 1200);
    return false;
  }
  return true;
};

/* ---------------------------------------------------------------------
 * 頭上の体力表示(見る人ごと)。コロシアム: 自分の敵の実数値 / 大乱闘・ランク: 相手の残り%
 * ------------------------------------------------------------------- */
var Head = { shown: {} };   // viewer -> { target: text }
Head.want = function (P) {
  var w = {}, i, r;
  if (P.col) {
    for (i = 0; i < P.col.mobs.length; i++) {
      var m = P.col.mobs[i];
      if (m.dead || m.gone || m.id === null) continue;
      r = m.hp / m.max;
      w[m.id] = { t: (m.role === 'boss' ? 'BOSS ' : '') + '\u2764 ' + Math.max(0, Math.ceil(m.hp)) + ' / ' + Math.ceil(m.max), c: r > 0.5 ? '#80ff80' : (r > 0.25 ? '#ffd040' : '#ff5050') };
    }
  } else if (P.mode === 'brawl' || (P.mode === 'ranked' && P.match && P.match.state !== 'done')) {
    for (var oid in Players) {
      var O = Players[oid];
      if (oid === P.id || O.mode !== P.mode) continue;
      if (P.mode === 'ranked' && O.match !== P.match) continue;
      r = Ent.hpRatio(oid);
      w[oid] = { t: 'HP ' + Math.round(r * 100) + '%', c: r > 0.5 ? '#80ff80' : (r > 0.25 ? '#ffd040' : '#ff5050') };
    }
  }
  return w;
};
Head.update = function () {
  for (var id in Players) {
    var P = Players[id], w = Head.want(P), cur = Head.shown[id] || (Head.shown[id] = {}), k;
    for (k in w) if (cur[k] !== w[k].t) { cur[k] = w[k].t; A.headTag(id, k, w[k].t, w[k].c); }
    for (k in cur) if (!w[k]) { if (Players[k] || Mobs.byId[k]) A.headTag(id, k, null); delete cur[k]; }
  }
  for (var v in Head.shown) if (!Players[v]) delete Head.shown[v];
};
Head.forget = function (id) {
  delete Head.shown[id];
  for (var v in Head.shown) delete Head.shown[v][id];
};

/* ---------------------------------------------------------------------
 * 大乱闘
 * ------------------------------------------------------------------- */
Mode.joinBrawl = function (P) {
  if (P.mode === 'brawl') { A.fly(P.id, 'すでに大乱闘に参加中', '#aaaaaa', 800); return false; }
  if (P.mode !== 'lobby' || P.queued) Game.toLobby(P.id);
  Mode.set(P, 'brawl');
  A.setPos(P.id, Mode.spot('brawl'));
  A.stop(P.id);
  Mode.fresh(P);
  Mode.protect(P.id, 3000);
  A.fly(P.id, '大乱闘！ キル1つにつき コイン獲得', '#ff9a60', 1400);
  A.msg(P.id, '[大乱闘] 全員が敵。倒すとコイン(連続キルでボーナス)。倒されるとロビーへ戻る', '#ffcc88');
  return true;
};

/* ---------------------------------------------------------------------
 * コロシアム: ウェーブ連戦 → ボス戦
 *   P.col = { wave, state:'prep'|'intro'|'fight', nextAt, mobs:[], earned, spawnFail, plan:[], cd }
 *   専用の円形闘技場 CFG.COLOSSEUM.POS で行う(練習場 ARENA とは別)。
 *   prep(カウントダウン 3-2-1) → intro(出現地点に魔法陣。ボスは赤い警告+収束) → fight → クリア(花火・回復オーラ)
 * ------------------------------------------------------------------- */
var Colo = {};

Colo.isBoss = function (w) { return w % CFG.COLOSSEUM.BOSS_EVERY === 0; };

/* ウェーブ n の敵が使う技ランクの上限(0=C .. 4=SS)。ボス戦は一段上 */
Colo.rankMax = function (w, boss) {
  return U.clamp(Math.floor((w - 1) / 3) + (boss ? 1 : 0), 0, RANK_ORDER.length - 1);
};

/* ウェーブ n の編成: [{ role:'grunt'|'elite'|'boss', hpMul, atkMul }]  (種類を変えて飽きさせない) */
Colo.compose = function (w) {
  var C = CFG.COLOSSEUM, out = [], i;
  var base = U.clamp(2 + Math.floor((w - 1) / 2), 2, 5);
  var add = function (role, n, hpMul, atkMul) { for (var k = 0; k < n; k++) out.push({ role: role, hpMul: hpMul, atkMul: atkMul }); };
  if (Colo.isBoss(w)) {
    out.push({ role: 'boss', hpMul: 1, atkMul: 1 });
    add('grunt', U.clamp(Math.floor(w / C.BOSS_EVERY) - 1, 0, 3), 0.8, 1);          // 取り巻き(ウェーブが進むほど増える)
    return { pattern: 'boss', list: out.slice(0, C.MAX_MOBS) };
  }
  var pats = ['swarm', 'duo', 'mixed', 'elite'];
  var pat = w === 1 ? 'swarm' : pats[(w + U.irand(0, 3)) % pats.length];
  if (pat === 'swarm') add('grunt', base + 1, 0.6, 0.9);                                   // 小物の群れ
  else if (pat === 'duo') add('elite', 2, 1.4, 1.15);                                      // 精鋭2体
  else if (pat === 'mixed') { add('grunt', base - 1, 0.9, 1); add('elite', 1, 1.5, 1.2); } // 混成
  else { add('elite', 1, 2.2, 1.3); add('grunt', base - 1, 0.8, 1); }                      // 精鋭1+お供
  return { pattern: pat, list: out.slice(0, C.MAX_MOBS) };
};

Colo.PAT_NAME = { swarm: '群れ', duo: '精鋭ペア', mixed: '混成部隊', elite: '精鋭+お供', boss: 'ボス戦' };

Colo.spec = function (w, e) {
  var C = CFG.COLOSSEUM, boss = e.role === 'boss', n = w - 1;
  var hp = boss ? C.BOSS_HP * (1 + C.BOSS_HP_PER_WAVE * n) : (e.role === 'elite' ? C.ELITE_HP : C.GRUNT_HP) * (1 + C.HP_PER_WAVE * n) * e.hpMul;
  var atk = (C.ATK_BASE + C.ATK_PER_WAVE * w) * e.atkMul * (boss ? 1.15 : 1);
  var def = (C.DEF_BASE + C.DEF_PER_WAVE * w) * (boss ? 1.2 : 1);
  var reward = boss ? 150 + 50 * w : (e.role === 'elite' ? 35 + 9 * w : 20 + 6 * w);
  var gap = boss ? Math.max(1100, 2100 - 60 * w) : Math.max(1500, 3500 - 90 * w);
  return {
    hp: Math.round(hp), reward: Math.round(reward),
    stats: { hp: 100, atk: atk, spa: atk, mag: atk, def: def, spd: 100 },
    ai: { rankMax: Colo.rankMax(w, boss), powMult: Math.min(1.5, 0.6 + 0.03 * w) * (boss ? 1.1 : 1), gapMs: gap, range: C.ATK_RANGE, boss: boss }
  };
};

/* 練習場(ダミー)へ。連戦は始めない */
Mode.toPractice = function (P) {
  if (P.mode !== 'colosseum') { Mode.leave(P); Game.toArena(P.id); }
  else Colo.end(P);
  UI.render(P);
};

/* コロシアム開始(ウェーブ1から)。すでに連戦中なら false */
Mode.startColosseum = function (P) {
  if (P.queued || P.mode === 'ranked') { A.fly(P.id, 'ランクマッチ中/待機中は挑戦できません', '#ff9a9a', 1200); return false; }
  if (P.col) { A.fly(P.id, 'すでにコロシアム挑戦中(退出: ロビーへ戻る)', '#aaaaaa', 900); return false; }
  if (P.mode !== 'colosseum') Mode.leave(P);
  Game.toColosseum(P.id);
  var C = CFG.COLOSSEUM.POS;
  Mode.fresh(P);
  A.setPos(P.id, [C.x - 6 + 0.5, C.y + 1, C.z + 0.5]);
  A.stop(P.id);
  Mode.protect(P.id, 2500);
  P.col = { wave: 1, state: 'prep', nextAt: U.now() + CFG.COLOSSEUM.FIRST_PREP_MS, mobs: [], earned: 0, spawnFail: 0, plan: null, cd: -1 };
  A.fly(P.id, 'コロシアム開始！', '#ffcc88', 1400);
  Colo.gates();
  A.msg(P.id, '[コロシアム] ウェーブ連戦。' + CFG.COLOSSEUM.BOSS_EVERY + 'ウェーブごとにボス。進むほど敵が強くなりコインも増える。' +
    'いつでも退出OK(稼いだコインと最高W' + P.bestWave + 'はそのまま持ち帰れる): ホットバー7番 / !exit', '#ffcc88');
  return true;
};

/* ---- 演出 ---- */
Colo.F = function (type, sc) { var F = Object.create(Vfx.style0(type || 'normal', sc || 1)); F.own = null; return F; };
Colo.center = function () { var C = CFG.COLOSSEUM.POS; return [C.x + 0.5, C.y, C.z + 0.5]; };

/* 開始時: 4つの門から光の柱 + 中央の魔法陣 */
Colo.gates = function () {
  var C = CFG.COLOSSEUM.POS, F = Colo.F('fire', 1.2), c = Colo.center();
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d, i) {
    var g = [C.x + 0.5 + d[0] * (C.r + 1), C.y, C.z + 0.5 + d[1] * (C.r + 1)];
    Sched.at(i * 120, function () { Vfx.pillar(F, g, 12, 1.2, 1400, 'shell'); Vfx.flash(F, [g[0], g[1] + 6, g[2]], 1.4, 300); });
  });
  Vfx.circle(F, c, 6, 1800, 1.2, 4);
  Vfx.snd(F, 'charge', c, 1, 0.8);
};

/* ウェーブの出現計画(位置・タイプ)。intro の魔法陣と実際の出現で同じ物を使う */
Colo.plan = function (w) {
  var comp = Colo.compose(w), c = Colo.center(), out = [];
  for (var i = 0; i < comp.list.length; i++) {
    var e = comp.list[i], ty = TYPE_BY_ID[U.pick(TYPE_IDS)];
    var ang = U.rand(0, Math.PI * 2), rr = e.role === 'boss' ? 7 : U.rand(6, 10);
    out.push({ e: e, ty: ty, pos: [c[0] + Math.cos(ang) * rr, c[1] + 1, c[2] + Math.sin(ang) * rr] });
  }
  return { comp: comp, list: out };
};

/* intro: 出現地点ごとに魔法陣。ボスは赤い警告円 + 8方向から光が吸い込まれる + 低音 + 揺れ */
Colo.intro = function (P) {
  var c = P.col, w = c.wave, boss = Colo.isBoss(w);
  c.plan = Colo.plan(w);
  for (var i = 0; i < c.plan.list.length; i++) {
    var s = c.plan.list[i], F = Colo.F(s.ty.id, s.e.role === 'boss' ? 1.6 : 1), g = [s.pos[0], s.pos[1] - 1, s.pos[2]];
    Vfx.circle(F, g, s.e.role === 'boss' ? 3.2 : 1.8, 1500, 2, s.e.role === 'boss' ? 6 : 3);
    if (s.e.role === 'boss') {
      Vfx.fallWarn(F, g, 4.5, CFG.COLOSSEUM.BOSS_INTRO_MS);
      Vfx.converge(F, [g[0], g[1] + 1.5, g[2]], 10, 7, CFG.COLOSSEUM.BOSS_INTRO_MS - 200, 'core');
      Vfx.snd(F, 'charge', g, 1.2, 0.6);
      Vfx.shake(g, 0.5);
    }
  }
  c.state = 'intro';
  c.nextAt = U.now() + (boss ? CFG.COLOSSEUM.BOSS_INTRO_MS : CFG.COLOSSEUM.INTRO_MS);
  A.fly(P.id, boss ? '⚠ 強大な気配… BOSS接近！' : 'WAVE ' + w + '  敵が召喚される…', boss ? '#ff5050' : '#ffcc88', 1100);
};

/* 撃破: その場で爆発。ボスは連鎖爆発+揺れ */
Colo.deathFx = function (m, p) {
  var F = Colo.F(m.type, m.role === 'boss' ? 1.6 : 1), c = [p[0], p[1] + 1, p[2]];
  Vfx.impact(F, c, m.role === 'boss' ? 4 : 2.2, { big: m.role === 'boss' ? 1.6 : 1, ground: true });
  Vfx.burst(F, c, 2.5, 'star', 8);
  Vfx.snd(F, 'boom', c, 1, 1);
  if (m.role !== 'boss') return;
  Vfx.shake(c, 1);
  for (var i = 1; i <= 4; i++) {
    (function (i) {
      Sched.at(i * 220, function () {
        var q = [c[0] + U.rand(-3, 3), c[1] + U.rand(-0.5, 2), c[2] + U.rand(-3, 3)];
        Vfx.impact(F, q, 2.5, { big: 1.2 });
        Vfx.snd(F, 'boom', q, 1, 0.8 + i * 0.08);
      });
    })(i);
  }
  Sched.at(1000, function () { Vfx.pillar(F, [c[0], c[1] - 1, c[2]], 16, 2, 1500, 'core'); });
};

/* クリア: 中央から花火 + 回復オーラ + 上がっていく音 */
Colo.clearFx = function (P, boss) {
  var c = Colo.center(), pp = A.pos(P.id);
  for (var i = 0; i < (boss ? 6 : 3); i++) {
    (function (i) {
      Sched.at(i * 180, function () {
        var F = Colo.F(TYPE_IDS[(i * 3 + (P.col ? P.col.wave : 0)) % TYPE_IDS.length], 1.2);
        var q = [c[0] + U.rand(-8, 8), c[1] + U.rand(8, 13), c[2] + U.rand(-8, 8)];
        Vfx.bar(F, [q[0], c[1] + 1, q[2]], q, 0.2, 'core', 260, 3);
        Sched.at(260, function () { Vfx.burst(F, q, 3, 'star', 10); Vfx.flash(F, q, 1.6, 240); Vfx.snd(F, 'cast', q, 0.8, 1 + i * 0.1); });
      });
    })(i);
  }
  if (pp) Vfx.aura(Colo.F('grass', 1), { owner: P.id, pos: pp });
  Vfx.snd(Colo.F('normal'), 'heal', pp || c, 1, 1.2);
};

/* 予告攻撃: 赤い円 → TELE_MS 後に、円の中にいれば命中。ボスは パターン(狙い撃ち/周囲ノヴァ/3連の雨) */
Colo.telegraph = function (m, p, best, mv) {
  var CC = CFG.COLOSSEUM, boss = m.ai.boss, tele = boss ? CC.BOSS_TELE_MS : CC.TELE_MS;
  var F = Vfx.ctx(mv, null), spots = [], R = boss ? CC.BOSS_TELE_R : CC.TELE_R;
  var tp = A.pos(best.id) || best.center, pat = boss ? U.pick(['aim', 'nova', 'rain']) : 'aim';
  if (pat === 'aim') spots.push({ c: [tp[0], tp[1], tp[2]], r: R });
  else if (pat === 'nova') spots.push({ c: [p[0], p[1], p[2]], r: R * 2.2 });
  else for (var k = 0; k < 3; k++) spots.push({ c: [tp[0] + U.rand(-2.5, 2.5), tp[1], tp[2] + U.rand(-2.5, 2.5)], r: R * 0.85 });
  if (pat === 'rain') spots[0].c = [tp[0], tp[1], tp[2]];
  m.atkAt += boss ? 300 : 0;
  Vfx.flash(F, [p[0], p[1] + 1.6, p[2]], 1, tele);
  spots.forEach(function (s, i) {
    var delay = tele + i * 180;
    Vfx.fallWarn(F, s.c, s.r, delay);
    Sched.at(delay, function () {
      if (m.dead || m.gone || !Players[best.id] || !Players[best.id].col) return;
      Vfx.impact(F, [s.c[0], s.c[1] + 0.5, s.c[2]], s.r, { big: boss ? 1.4 : 1, ground: true });
      if (boss) Vfx.shake(s.c, 0.6);
      var now = A.pos(best.id);
      var dx = now ? now[0] - s.c[0] : 99, dz = now ? now[2] - s.c[2] : 99;
      if (dx * dx + dz * dz <= (s.r + 0.4) * (s.r + 0.4)) {
        Combat.hit(m.id, best.id, mv, mv.power * m.ai.powMult * (pat === 'aim' ? 1.15 : 1), { dir: [dx, 0, dz], kb: 5, up: 2, quiet: true });
      } else if (i === spots.length - 1) {
        A.fly(best.id, '回避！', '#9fffb0', 500);
        Colo.dodges = (Colo.dodges || 0) + 1;
      }
    }, m.owner);
  });
};

/* ボスのHPを数値と棒で表示(0.6秒おき) */
Colo.bossBar = function (P) {
  var c = P.col, t = U.now();
  if (!c || c.state !== 'fight' || t < (c.barAt || 0)) return;
  for (var i = 0; i < c.mobs.length; i++) {
    var m = c.mobs[i];
    if (m.role !== 'boss' || m.dead || m.gone) continue;
    var r = Math.max(0, m.hp / m.max), n = Math.round(r * 20);
    if (c.lastBar === n) return;
    c.lastBar = n; c.barAt = t + 600;
    A.fly(P.id, 'BOSS ' + new Array(n + 1).join('■') + new Array(21 - n).join('□') + ' ' + Math.ceil(m.hp), r > 0.3 ? '#ff9060' : '#ff3030', 700);
    return;
  }
};

Colo.spawnWave = function (P) {
  var c = P.col, w = c.wave, pl = c.plan || Colo.plan(w), comp = pl.comp, made = [], i;
  c.plan = null;
  for (i = 0; i < pl.list.length; i++) {
    var s = pl.list[i], e = s.e, sp = Colo.spec(w, e), ty = s.ty;
    var role = e.role === 'boss' ? '【BOSS】' : (e.role === 'elite' ? '精鋭' : '');
    var m = Mobs.spawn({
      kind: e.role === 'boss' ? 'boss' : 'cpu', type: ty.id, owner: P.id, once: true, run: c, role: e.role,
      pos: s.pos, hp: sp.hp, stats: sp.stats, reward: sp.reward, ai: sp.ai, label: 'W' + w + ' ' + role + ty.name
    });
    if (m.id) {
      made.push(m);
      var F = Colo.F(ty.id, e.role === 'boss' ? 1.6 : 1), g = [s.pos[0], s.pos[1] - 1, s.pos[2]];
      Vfx.pillar(F, g, e.role === 'boss' ? 14 : 7, e.role === 'boss' ? 1.8 : 1, 700, 'core');
      Vfx.impact(F, s.pos, e.role === 'boss' ? 4 : 2, { big: e.role === 'boss' ? 1.5 : 1, ground: true, quiet: e.role !== 'boss' });
      if (e.role === 'boss') { Vfx.shake(g, 1.2); Vfx.snd(F, 'boom', g, 1.3, 0.6); }
    } else Mobs.drop(m);
  }
  c.mobs = made;
  if (!made.length) { c.spawnFail++; c.state = 'prep'; c.nextAt = U.now() + 3000; return; }
  c.spawnFail = 0; c.state = 'fight';
  if (w > P.bestWave) { P.bestWave = w; Store.touch(P); }
  var boss = Colo.isBoss(w);
  A.fly(P.id, boss ? 'WAVE ' + w + '  BOSS出現！' : 'WAVE ' + w + '  ' + Colo.PAT_NAME[comp.pattern], boss ? '#ff6060' : '#ffe070', 1600);
  A.msg(P.id, '[コロシアム] WAVE ' + w + (boss ? ' ★ボス戦' : '') + ' (' + Colo.PAT_NAME[comp.pattern] + ') 敵' + made.length + '体: ' +
    made.map(function (m) { return TYPE_BY_ID[m.type].name; }).join('・') + ' / 最高到達 W' + P.bestWave, boss ? '#ff9090' : '#ffcc88');
};

Colo.update = function (P) {
  var c = P.col, t = U.now();
  if (!c) return;
  if (c.state === 'prep') {
    /* 3-2-1 カウントダウン(音程が上がっていく) */
    var left = Math.ceil((c.nextAt - t) / 1000);
    if (left >= 1 && left <= 3 && left !== c.cd) {
      c.cd = left;
      A.fly(P.id, 'WAVE ' + c.wave + '  ' + left, '#ffe070', 700);
      A.sound('metal', A.pos(P.id) || Colo.center(), 1, 0.8 + (3 - left) * 0.2);
    }
    if (t < c.nextAt) return;
    if (c.spawnFail >= 3) { A.msg(P.id, '[コロシアム] 敵を出現できません。退出します', '#ff9a9a'); Game.toLobby(P.id); return; }
    Colo.intro(P);
    return;
  }
  if (c.state === 'intro') {
    if (t < c.nextAt) return;
    Colo.spawnWave(P);
    return;
  }
  Colo.bossBar(P);
  var alive = 0;
  for (var i = 0; i < c.mobs.length; i++) if (!c.mobs[i].gone && !c.mobs[i].dead) alive++;
  if (alive > 0) return;
  /* ウェーブクリア */
  var w = c.wave, boss = Colo.isBoss(w), bonus = 25 + 8 * w + (boss ? 100 : 0);
  Eco.add(P, bonus); c.earned += bonus;
  A.fly(P.id, 'WAVE ' + w + ' クリア！ +' + bonus + 'コイン', '#ffe070', 1500);
  A.msg(P.id, '[コロシアム] WAVE ' + w + ' クリア！ ボーナス +' + bonus + ' / 今回の獲得 ' + c.earned + 'コイン(所持 ' + Eco.fmt(P.coins) + ')。次は WAVE ' + (w + 1) +
    (Colo.isBoss(w + 1) ? ' ★ボス戦' : '') + '。退出するなら 7番/!exit', '#ffe070');
  var mx = A.maxHealth(P.id);
  A.hpChange(P.id, mx * CFG.COLOSSEUM.HEAL_ON_CLEAR, P.id);
  Colo.clearFx(P, boss);
  c.wave = w + 1; c.state = 'prep'; c.nextAt = t + CFG.COLOSSEUM.PREP_MS; c.mobs = []; c.cd = -1; c.lastBar = -1;
};

/* 連戦を終える(退出/死亡/モード変更/離脱の全経路で呼ばれる)。獲得コインは既に加算済みなのでそのまま残る */
Colo.end = function (P) {
  var c = P.col;
  if (!c) return;
  for (var i = 0; i < c.mobs.length; i++) Mobs.drop(c.mobs[i]);
  P.col = null;
  Store.touch(P);
  A.msg(P.id, '[コロシアム] 終了  到達 WAVE ' + c.wave + ' / 最高到達 W' + P.bestWave + ' / 今回の獲得 ' + c.earned + 'コイン → 所持 ' + Eco.fmt(P.coins) + '（すべて持ち帰り）', '#ffcc88');
};

/* モブ撃破: 報酬は倒した本人へ */
Mode.onMobDie = function (m, src) {
  var P = src ? Players[src] : null;
  if (!P || m.reward <= 0) return;
  Eco.add(P, m.reward);
  P.cpuWins++;
  if (P.col && m.run === P.col) P.col.earned += m.reward;
  A.msg(P.id, '[コロシアム] ' + m.label + ' を撃破！ +' + m.reward + 'コイン (所持 ' + Eco.fmt(P.coins) + ')', '#ffe070');
  A.fly(P.id, '+' + m.reward + ' コイン', '#ffe070', 900);
};

/* ---------------------------------------------------------------------
 * ランクマッチ(1vs1)
 * ------------------------------------------------------------------- */
Mode.enterQueue = function (P) {
  if (P.queued) { A.fly(P.id, 'すでにマッチング待機中', '#aaaaaa', 800); return false; }
  if (P.mode !== 'lobby') Game.toLobby(P.id);
  P.queued = true;
  P.queuedAt = U.now();
  Mode.queue.push(P.id);
  A.fly(P.id, 'ランクマッチ: 対戦相手を探しています…', '#9fd0ff', 1400);
  A.msg(P.id, '[ランクマッチ] 待機中(' + Rank.label(P.pts) + ')。ロビーで待てます。一人ならコロシアムでコイン稼ぎ！ 取り消し: !cancel', '#9fd0ff');
  return true;
};

Mode.cancelQueue = function (P) {
  if (!P.queued) return false;
  var qi = Mode.queue.indexOf(P.id);
  if (qi >= 0) Mode.queue.splice(qi, 1);
  P.queued = false;
  if (!Game.inLobby(P.id)) Game.toLobby(P.id);       // コードブロックで会場に入って待っていた場合はロビーへ戻す
  A.fly(P.id, 'マッチングを取り消した', '#aaaaaa', 800);
  return true;
};

Mode.makeMatch = function (a, b) {
  var R = CFG.MODE.RANKED, t = U.now();
  var m = { a: a, b: b, state: 'count', t0: t, until: t + CFG.MODE.RANKED_COUNTDOWN_MS, end: 0, shown: -1 };
  Mode.matches.push(m);
  [a, b].forEach(function (id, k) {
    var P = Players[id], Q = Players[k === 0 ? b : a];
    P.queued = false;
    var qi = Mode.queue.indexOf(id);
    if (qi >= 0) Mode.queue.splice(qi, 1);
    Colo.end(P);
    P.mode = 'ranked';
    P.match = m;
    P.lockUntil = m.until;
    Mode.fresh(P);
    A.setPos(id, [R.x + 0.5 + (k === 0 ? -8 : 8), R.y + 1, R.z + 0.5]);
    A.stop(id);
    Mode.protect(id, CFG.MODE.RANKED_COUNTDOWN_MS + 500);
    A.msg(id, '[ランクマッチ] 対戦相手: ' + A.name(Q.id) + ' (' + Rank.name(Q.pts) + ')  ／ 制限時間 ' + (CFG.MODE.RANKED_MAX_MS / 1000) + '秒(時間切れはHP割合で判定)', Rank.color(Q.pts));
  });
};

Mode.endMatch = function (m, winnerId, draw, forfeit) {
  if (m.state === 'done') return;
  m.state = 'done';
  m.end = U.now() + 3500;
  var ids = [m.a, m.b];
  ids.forEach(function (id) {
    var P = Players[id];
    if (!P) return;
    var opp = Players[id === m.a ? m.b : m.a];
    var outcome = draw ? 'draw' : (id === winnerId ? 'win' : 'lose');
    var r = Rank.apply(P, outcome, opp ? opp.pts : P.pts);
    var before = Rank.name(r.before), after = Rank.name(r.after);
    var head = outcome === 'win' ? '勝利！' : (outcome === 'lose' ? '敗北…' : '引き分け');
    A.fly(id, head + ' ' + (r.pts >= 0 ? '+' : '') + r.pts + 'pt  +' + r.coin + 'コイン', outcome === 'win' ? '#ffe070' : '#aaaaaa', 2200);
    A.msg(id, '[ランクマッチ] ' + head + (forfeit ? '(相手の離脱)' : '') + '  ' + (r.pts >= 0 ? '+' : '') + r.pts + 'pt / +' + r.coin + 'コイン  → ' + Rank.label(P.pts), Rank.color(P.pts));
    if (before !== after) {
      var up = r.after > r.before;
      A.broadcast('★ ' + A.name(id) + ' が ' + (up ? '昇格！ ' : '降格… ') + before + ' → ' + after, up ? Rank.color(P.pts) : '#aaaaaa');
    }
    P.lockUntil = 0;
    Store.touch(P);
  });
};

Mode.updateMatches = function () {
  var t = U.now(), i;
  for (i = Mode.matches.length - 1; i >= 0; i--) {
    var m = Mode.matches[i], Pa = Players[m.a], Pb = Players[m.b];
    if (m.state === 'done') {
      if (t >= m.end) {
        [m.a, m.b].forEach(function (id) {
          var P = Players[id];
          if (P && P.match === m) { P.match = null; if (P.mode === 'ranked') Game.toLobby(id); }
        });
        Mode.matches.splice(i, 1);
      }
      continue;
    }
    if (!Pa || !Pb || Pa.mode !== 'ranked' || Pb.mode !== 'ranked') {          // どちらかが離脱/移動
      Mode.endMatch(m, Pa && Pa.mode === 'ranked' ? m.a : m.b, false, true);
      continue;
    }
    if (m.state === 'count') {
      var left = Math.ceil((m.until - t) / 1000);
      if (left !== m.shown) {
        m.shown = left;
        if (left > 0) { A.fly(m.a, String(left), '#ffe070', 600); A.fly(m.b, String(left), '#ffe070', 600); }
      }
      if (t >= m.until) {
        m.state = 'fight';
        m.fightAt = t;
        A.fly(m.a, 'FIGHT!', '#ff7070', 900); A.fly(m.b, 'FIGHT!', '#ff7070', 900);
      }
      continue;
    }
    var la = Ent.alive(m.a), lb = Ent.alive(m.b);
    if (!la || !lb) {
      if (!la && !lb) Mode.endMatch(m, null, true);
      else Mode.endMatch(m, la ? m.a : m.b, false);
    } else if (t - m.fightAt >= CFG.MODE.RANKED_MAX_MS) {
      var ha = Ent.hpRatio(m.a), hb = Ent.hpRatio(m.b);
      if (Math.abs(ha - hb) < 0.02) Mode.endMatch(m, null, true);
      else Mode.endMatch(m, ha > hb ? m.a : m.b, false);
    }
  }
};

/* 待機列のマッチング: ランクが近い順に2人ずつ */
Mode.matchmake = function () {
  var q = Mode.queue.filter(function (id) { return Players[id] && Players[id].queued; });
  if (q.length < 2) return;
  q.sort(function (x, y) { return Players[x].pts - Players[y].pts; });
  var i = 0;
  while (i + 1 < q.length) { Mode.makeMatch(q[i], q[i + 1]); i += 2; }
};

/* ---------------------------------------------------------------------
 * キー入力: キル/撃破
 * ------------------------------------------------------------------- */
Mode.onKill = function (src, id) {
  var S = Players[src], V_ = Players[id];
  if (V_) V_.streak = 0;
  if (!S || !V_) return;
  if (S.mode === 'brawl' && V_.mode === 'brawl') {
    S.streak = (S.streak || 0) + 1;
    S.kills++;
    var bonus = Math.min(6, S.streak - 1) * CFG.MODE.BRAWL_STREAK_BONUS;
    var coin = CFG.MODE.BRAWL_KILL_COIN + bonus;
    Eco.add(S, coin);
    A.fly(src, 'KILL +' + coin + 'コイン' + (S.streak > 1 ? '  ' + S.streak + '連続！' : ''), '#ffe070', 1200);
    A.msg(src, '[大乱闘] ' + A.name(id) + ' を撃破 +' + coin + 'コイン (所持 ' + Eco.fmt(S.coins) + ')', '#ffe070');
  }
};

/* ---------------------------------------------------------------------
 * 毎tick(6tickごと)
 * ------------------------------------------------------------------- */
Mode.update = function () {
  Mode.tickN++;
  if (Mode.tickN % 6 !== 0) return;
  safe(Mode.matchmake, null, 'matchmake');
  safe(Mode.updateMatches, null, 'matches');
  /* 持ち主が居なくなった/モードを抜けたCPUを片付ける */
  for (var i = Mobs.list.length - 1; i >= 0; i--) {
    var m = Mobs.list[i];
    if (m.once && (!m.owner || !Players[m.owner] || Players[m.owner].mode !== 'colosseum' || Players[m.owner].col !== m.run)) Mobs.drop(m);
  }
  for (var id in Players) if (Players[id].col) safe(function () { Colo.update(Players[id]); }, null, 'colo');
  if (U.now() - Mode.venueAt >= CFG.VENUE.DETECT_MS) { Mode.venueAt = U.now(); safe(Mode.venueWatch, null, 'venue'); }
};

/* ---------------------------------------------------------------------
 * 会場の自動検知(コードブロック連携)
 *   ロビーのコードブロックで 会場の座標(CFG.VENUE のコメント参照)へテレポートしてきた「ロビー状態」のプレイヤーを
 *   検知して、その会場のモードを即開始する。
 * ------------------------------------------------------------------- */
Mode.venues = function () {
  var Ar = CFG.COLOSSEUM.POS, B = CFG.MODE.BRAWL, R = CFG.MODE.RANKED;
  return [
    { id: 'colosseum', c: [Ar.x, Ar.y + 1, Ar.z], start: function (P) { return Mode.startColosseum(P); } },
    { id: 'brawl',     c: [B.x, B.y + 1, B.z],    start: function (P) { return Mode.joinBrawl(P); } },
    { id: 'ranked',    c: [R.x, R.y + 1, R.z],    start: function (P) { return Mode.enterQueue(P); } }
  ];
};

Mode.venueWatch = function () {
  var vs = Mode.venues(), t = U.now(), R = CFG.VENUE.R;
  for (var id in Players) {
    var P = Players[id];
    if (P.mode !== 'lobby' || P.queued || P.dead || t < (P.venueCool || 0)) continue;
    var p = A.pos(id);
    if (!p) continue;
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      if (V.dist2(p, v.c) <= R && Math.abs(p[1] - v.c[1]) <= 6) {
        P.venueCool = t + 3000;
        A.fly(id, Mode.NAMES[v.id] + 'へ入場', '#ffe070', 800);
        v.start(P);
        break;
      }
    }
  }
};
