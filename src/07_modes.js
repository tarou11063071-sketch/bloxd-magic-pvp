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
 *   P.col = { wave, state:'prep'|'fight', nextAt, mobs:[], earned, spawnFail }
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
  if (P.mode !== 'colosseum') { Mode.leave(P); Game.toArena(P.id); }
  var Ar = CFG.ARENA;
  Mode.fresh(P);
  A.setPos(P.id, [Ar.x - 6 + 0.5, Ar.y + 1, Ar.z + 0.5]);
  A.stop(P.id);
  Mode.protect(P.id, 2500);
  P.col = { wave: 1, state: 'prep', nextAt: U.now() + 2500, mobs: [], earned: 0, spawnFail: 0 };
  A.fly(P.id, 'コロシアム開始！', '#ffcc88', 1400);
  A.msg(P.id, '[コロシアム] ウェーブ連戦。' + CFG.COLOSSEUM.BOSS_EVERY + 'ウェーブごとにボス。進むほど敵が強くなりコインも増える。' +
    'いつでも退出OK(稼いだコインと最高W' + P.bestWave + 'はそのまま持ち帰れる): ホットバー7番 / !exit', '#ffcc88');
  return true;
};

Colo.spawnWave = function (P) {
  var c = P.col, w = c.wave, comp = Colo.compose(w), Ar = CFG.ARENA, made = [], i;
  for (i = 0; i < comp.list.length; i++) {
    var e = comp.list[i], sp = Colo.spec(w, e), ty = TYPE_BY_ID[U.pick(TYPE_IDS)];
    var ang = U.rand(0, Math.PI * 2), rr = e.role === 'boss' ? 7 : U.rand(6, 10);
    var role = e.role === 'boss' ? '【BOSS】' : (e.role === 'elite' ? '精鋭' : '');
    var m = Mobs.spawn({
      kind: e.role === 'boss' ? 'boss' : 'cpu', type: ty.id, owner: P.id, once: true, run: c, role: e.role,
      pos: [Ar.x + 0.5 + Math.cos(ang) * rr, Ar.y + 1, Ar.z + 0.5 + Math.sin(ang) * rr],
      hp: sp.hp, stats: sp.stats, reward: sp.reward, ai: sp.ai, label: 'W' + w + ' ' + role + ty.name
    });
    if (m.id) made.push(m); else Mobs.drop(m);
  }
  c.mobs = made;
  if (!made.length) { c.spawnFail++; c.nextAt = U.now() + 3000; return; }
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
    if (t < c.nextAt) return;
    if (c.spawnFail >= 3) { A.msg(P.id, '[コロシアム] 敵を出現できません。退出します', '#ff9a9a'); Game.toLobby(P.id); return; }
    Colo.spawnWave(P);
    return;
  }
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
  c.wave = w + 1; c.state = 'prep'; c.nextAt = t + CFG.COLOSSEUM.PREP_MS; c.mobs = [];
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
  var Ar = CFG.ARENA, B = CFG.MODE.BRAWL, R = CFG.MODE.RANKED;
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
