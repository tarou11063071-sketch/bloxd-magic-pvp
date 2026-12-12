/* =====================================================================
 * 特殊・魔法PvP  07_modes.js
 *   3つのバトルモード
 *     ranked : ランクマッチ(1vs1)  参加→マッチング→カウントダウン→勝敗でポイント&コイン
 *     brawl  : 大乱闘(全員参加のフリーアリーナ)  キルでコイン(連続キルボーナス)
 *     cpu    : CPU戦(ソロ可)  タイプ持ちCPU(ザコ/強敵/ボス)を倒してコイン + 試し撃ち用ダミー
 *   P.mode = 'lobby' | 'ranked' | 'brawl' | 'cpu'
 *   PvPダメージが通るのは「大乱闘の参加者同士」と「ランクマッチの対戦相手同士(開始後)」だけ。
 * ===================================================================== */

var Mode = { queue: [], matches: [], tickN: 0 };

Mode.NAMES = { lobby: 'ロビー', ranked: 'ランクマッチ', brawl: '大乱闘', cpu: 'CPU戦' };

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
  Mode.dropCpu(P);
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
 * CPU戦
 * ------------------------------------------------------------------- */
Mode.dropCpu = function (P) {
  if (P.cpuMob) { Mobs.drop(P.cpuMob); P.cpuMob = null; }
};

/* tier: easy|mid|boss  typeId: タイプID or 'random' */
Mode.startCpu = function (P, tierKey, typeId) {
  var T = CFG.MODE.CPU_TIERS[tierKey];
  if (!T) return false;
  if (P.queued || P.mode === 'ranked') { A.fly(P.id, 'ランクマッチ中/待機中は挑戦できません', '#ff9a9a', 1200); return false; }
  if (!TYPE_BY_ID[typeId]) typeId = U.pick(TYPE_IDS);
  if (P.mode !== 'cpu') { Mode.leave(P); Game.toArena(P.id); }
  Mode.dropCpu(P);
  var Ar = CFG.ARENA, a = U.rand(0, Math.PI * 2);
  var pos = [Ar.x + 0.5 + Math.cos(a) * 6, Ar.y + 1, Ar.z + 0.5 + Math.sin(a) * 6];
  var stats = { hp: 100, atk: T.atk, spa: T.atk, mag: T.atk, def: T.def, spd: 100 };
  var tn = TYPE_BY_ID[typeId];
  var m = Mobs.spawn({ kind: tierKey === 'boss' ? 'boss' : 'cpu', type: typeId, pos: pos, hp: T.hp, stats: stats, reward: T.reward,
                       owner: P.id, tier: tierKey, once: true, label: (tierKey === 'boss' ? '【BOSS】' : 'CPU') + tn.name + ' ' + T.name });
  if (!m.id) { A.fly(P.id, 'CPUを出現できませんでした(もう一度)', '#ff9a9a', 1200); Mobs.drop(m); return false; }
  P.cpuMob = m;
  Mode.fresh(P);
  A.setPos(P.id, [Ar.x - 6 + 0.5, Ar.y + 1, Ar.z + 0.5]);
  Mode.protect(P.id, 1500);
  A.fly(P.id, 'CPU戦: ' + m.label + ' (' + tn.name + 'タイプ)', tn.color, 1500);
  A.msg(P.id, '[CPU戦] ' + m.label + '  HP' + T.hp + ' / 撃破で +' + T.reward + 'コイン。タイプ相性を狙おう（' + tn.name + 'は ' +
    TYPES.filter(function (x) { return Chart.mult(x.id, typeId) > 1; }).map(function (x) { return x.name; }).join('・') + ' が弱点）', tn.color);
  return true;
};

Mode.onMobDie = function (m, src) {
  var P = src ? Players[src] : null;
  if (!P) { if (m.owner && Players[m.owner]) Players[m.owner].cpuMob = null; return; }
  var owner = m.owner ? Players[m.owner] : null;
  if (owner && owner.cpuMob === m) owner.cpuMob = null;
  if (m.reward > 0) {
    Eco.add(P, m.reward);
    P.cpuWins++;
    A.msg(P.id, '[CPU戦] ' + m.label + ' を撃破！ +' + m.reward + 'コイン (所持 ' + Eco.fmt(P.coins) + ')', '#ffe070');
    A.fly(P.id, '+' + m.reward + ' コイン', '#ffe070', 1200);
    A.msg(P.id, 'もう一度挑戦: Bキー → バトル → CPU戦 / !cpu', '#cfe8ff');
  }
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
  A.msg(P.id, '[ランクマッチ] 待機中(' + Rank.label(P.pts) + ')。ロビーで待てます。一人なら CPU戦 で練習/コイン稼ぎ！ 取り消し: !cancel', '#9fd0ff');
  return true;
};

Mode.cancelQueue = function (P) {
  if (!P.queued) return false;
  var qi = Mode.queue.indexOf(P.id);
  if (qi >= 0) Mode.queue.splice(qi, 1);
  P.queued = false;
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
    Mode.dropCpu(P);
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
    if (m.once && (!m.owner || !Players[m.owner] || Players[m.owner].mode !== 'cpu' || Players[m.owner].cpuMob !== m)) Mobs.drop(m);
  }
};
