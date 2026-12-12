/* =====================================================================
 * 特殊・魔法PvP  06_progress.js
 *   成長要素: コイン / ガチャ(3種) / 技レベル(Lv1〜5) / ランク / データ保存
 *
 *   Eco   コインの増減           Gacha  ガチャ抽選          Lv   技の強化
 *   Rank  木〜ムーンオーブ(各Ⅰ〜Ⅲ)  Store  永続保存(コイン/所持技/技Lv/タイプ/配分/ランク)
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * Eco: コイン
 * ------------------------------------------------------------------- */
var Eco = {};

Eco.add = function (P, n, why) {
  n = Math.round(n);
  if (!n) return;
  P.coins = Math.max(0, (P.coins || 0) + n);
  Store.touch(P);
};
Eco.can = function (P, n) { return (P.coins || 0) >= n; };
Eco.pay = function (P, n) {
  if (!Eco.can(P, n)) return false;
  P.coins -= n;
  Store.touch(P);
  return true;
};
Eco.fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

/* ---------------------------------------------------------------------
 * Lv: 技レベル Lv1〜Lv5
 *   威力 +8%/Lv ・ CT -5%/Lv ・ 魔法の効果時間 +10%/Lv  (Moves.at が反映)
 * ------------------------------------------------------------------- */
var Lv = {};

Lv.get = function (P, mid) { return Moves.lvOf(P, mid); };
Lv.isMax = function (P, mid) { return Lv.get(P, mid) >= CFG.ECON.MAX_LV; };
Lv.cost = function (P, mid) {
  var mv = Moves.byId[mid];
  return CFG.ECON.LV_COST[mv.rank] * Lv.get(P, mid);
};

/* 次のLvで何が良くなるか(表示用) */
Lv.effectText = function (mv, lv) {
  var E = CFG.ECON, a = Moves.at(mv, lv), b = Moves.at(mv, Math.min(CFG.ECON.MAX_LV, lv + 1));
  var parts = [];
  if (mv.kind !== 'ohko') parts.push((mv.cat === 'support' ? '効果' : '威力') + ' ' + a.power + '→' + b.power);
  parts.push('CT ' + a.ct + 's→' + b.ct + 's');
  if (mv.dur && CATS[mv.cat].magic) parts.push('持続 ' + a.dur + 's→' + b.dur + 's');
  return parts.join(' / ');
};

Lv.up = function (P, mid) {
  var mv = Moves.byId[mid];
  if (!mv || P.moves.indexOf(mid) < 0) return { ok: false, msg: 'その技は未所持です' };
  if (Lv.isMax(P, mid)) return { ok: false, msg: mv.name + ' はすでに最大(Lv' + CFG.ECON.MAX_LV + ')です' };
  var cost = Lv.cost(P, mid);
  if (!Eco.can(P, cost)) return { ok: false, msg: 'コイン不足: 必要 ' + Eco.fmt(cost) + ' / 所持 ' + Eco.fmt(P.coins) };
  var cur = Lv.get(P, mid);
  Eco.pay(P, cost);
  P.lv[mid] = cur + 1;
  return { ok: true, msg: mv.name + ' が Lv' + (cur + 1) + ' に強化！ (-' + Eco.fmt(cost) + 'コイン) ' + Lv.effectText(mv, cur + 1) };
};

/* ---------------------------------------------------------------------
 * Gacha: 技ガチャ(物理・特殊) / 魔法ガチャ(攻撃魔法・補助魔法) / ミックス
 * ------------------------------------------------------------------- */
var Gacha = {};

Gacha.kinds = function () { return Object.keys(CFG.ECON.GACHA); };

Gacha.rollRank = function (minRank) {
  var R = CFG.ECON.RATE, total = 0, k, i;
  for (i = 0; i < RANK_ORDER.length; i++) total += R[RANK_ORDER[i]];
  var x = Math.random() * total;
  var got = 'C';
  for (i = 0; i < RANK_ORDER.length; i++) {
    k = RANK_ORDER[i];
    if (x < R[k]) { got = k; break; }
    x -= R[k];
  }
  if (minRank && RANK_ORDER.indexOf(got) < RANK_ORDER.indexOf(minRank)) got = minRank;
  return got;
};

/* そのランクの排出候補。空なら 一段下 → 一段上 の順に探す(技が増えるまでの暫定措置) */
Gacha.pool = function (kind, rank) {
  var cats = CFG.ECON.GACHA[kind].cats;
  var at = function (r) { return Moves.list.filter(function (m) { return m.rank === r && cats.indexOf(m.cat) >= 0; }); };
  var idx = RANK_ORDER.indexOf(rank), i, l;
  for (i = idx; i >= 0; i--) { l = at(RANK_ORDER[i]); if (l.length) return l; }
  for (i = idx + 1; i < RANK_ORDER.length; i++) { l = at(RANK_ORDER[i]); if (l.length) return l; }
  return [];
};

Gacha.price = function (kind, n) {
  var g = CFG.ECON.GACHA[kind];
  return n >= 10 ? g.ten : g.cost * n;
};

/* 抽選して付与。n=1 or 10。10連は B以上を1つ保証。 */
Gacha.pull = function (P, kind, n) {
  var g = CFG.ECON.GACHA[kind];
  if (!g) return { ok: false, msg: '不明なガチャ' };
  n = n >= 10 ? 10 : 1;
  var price = Gacha.price(kind, n);
  if (!Eco.can(P, price)) return { ok: false, msg: 'コイン不足: 必要 ' + Eco.fmt(price) + ' / 所持 ' + Eco.fmt(P.coins) };
  Eco.pay(P, price);
  var results = [], i, anyB = false;
  for (i = 0; i < n; i++) {
    var need = (n === 10 && i === 9 && !anyB) ? 'B' : null;
    var rank = Gacha.rollRank(need);
    var pool = Gacha.pool(kind, rank);
    if (!pool.length) continue;
    var mv = U.pick(pool);
    if (RANK_ORDER.indexOf(mv.rank) >= 1) anyB = true;
    var r = { mv: mv, isNew: false, lvUp: false, refund: 0 };
    if (P.moves.indexOf(mv.id) < 0) {
      P.moves.push(mv.id);
      r.isNew = true;
    } else if (Lv.get(P, mv.id) < CFG.ECON.MAX_LV) {
      P.lv[mv.id] = Lv.get(P, mv.id) + 1;      // 重複 → 技レベル+1
      r.lvUp = true;
    } else {
      r.refund = Math.round(g.cost * CFG.ECON.DUP_REFUND);   // Lv最大の重複 → コイン還元
      P.coins += r.refund;
    }
    results.push(r);
  }
  P.pulls = (P.pulls || 0) + results.length;
  Store.touch(P);
  return { ok: true, kind: kind, n: n, price: price, results: results };
};

Gacha.resultLine = function (r, P) {
  var mv = r.mv, t = TYPE_BY_ID[mv.type];
  var tag = r.isNew ? 'NEW! ' : (r.lvUp ? 'Lv UP→' + Lv.get(P, mv.id) + ' ' : '重複 +' + r.refund + 'c ');
  return '[' + mv.rank + '] ' + mv.name + ' (' + t.name + '・' + CATS[mv.cat].name + ') ' + tag;
};

/* 結果をチャット/画面に出し、ショップ表示用の短い要約を返す */
Gacha.announce = function (P, res) {
  var best = null, i, lines = [];
  for (i = 0; i < res.results.length; i++) {
    var r = res.results[i];
    if (!best || RANK_ORDER.indexOf(r.mv.rank) > RANK_ORDER.indexOf(best.mv.rank)) best = r;
    var showAll = res.results.length === 1 || RANK_ORDER.indexOf(r.mv.rank) >= 2 || r.isNew;
    if (showAll) A.msg(P.id, Gacha.resultLine(r, P), RANKS[r.mv.rank].color);
    lines.push(r.mv.name);
  }
  if (res.results.length > 1) {
    var cnt = {};
    res.results.forEach(function (r) { cnt[r.mv.rank] = (cnt[r.mv.rank] || 0) + 1; });
    A.msg(P.id, '10連結果: ' + RANK_ORDER.map(function (k) { return k + '×' + (cnt[k] || 0); }).join(' '), '#ffffff');
  }
  if (best) {
    A.fly(P.id, '[' + best.mv.rank + '] ' + best.mv.name + (best.isNew ? ' 入手！' : ''), RANKS[best.mv.rank].color, 1400);
    if (RANK_ORDER.indexOf(best.mv.rank) >= 3) A.broadcast('★ ' + A.name(P.id) + ' が [' + best.mv.rank + '] ' + best.mv.name + ' を引き当てた！', RANKS[best.mv.rank].color);
  }
  A.msg(P.id, '所持コイン ' + Eco.fmt(P.coins), '#ffe070');
  var b = best;
  return b ? '[' + b.mv.rank + '] ' + b.mv.name + (b.isNew ? ' NEW!' : (b.lvUp ? ' Lv UP' : ' 重複')) + (res.results.length > 1 ? ' ほか' + (res.results.length - 1) + '個' : '') : '排出なし';
};

/* ---------------------------------------------------------------------
 * Rank: 木 → 石 → 鉄 → 金 → ダイヤ → ムーンオーブ (各 Ⅰ〜Ⅲ)  100pt ごとに1段階
 * ------------------------------------------------------------------- */
var RANK_TIERS = [
  { id: 'wood',    name: '木',           color: '#c8a070' },
  { id: 'stone',   name: '石',           color: '#b0b0b0' },
  { id: 'iron',    name: '鉄',           color: '#d8dce8' },
  { id: 'gold',    name: '金',           color: '#ffd040' },
  { id: 'diamond', name: 'ダイヤ',       color: '#60e8ff' },
  { id: 'moon',    name: 'ムーンオーブ', color: '#d8a0ff' }
];
var RANK_ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
var RANK_STEP = 100;

var Rank = {};
Rank.MAX_IDX = RANK_TIERS.length * 3 - 1;
Rank.idx = function (pts) { return U.clamp(Math.floor(Math.max(0, pts) / RANK_STEP), 0, Rank.MAX_IDX); };
Rank.tier = function (pts) { return RANK_TIERS[Math.floor(Rank.idx(pts) / 3)]; };
Rank.name = function (pts) { return Rank.tier(pts).name + RANK_ROMAN[Rank.idx(pts) % 3]; };
Rank.label = function (pts) {
  var i = Rank.idx(pts);
  if (i >= Rank.MAX_IDX) return Rank.name(pts) + ' (' + Math.round(pts) + 'pt MAX)';
  return Rank.name(pts) + ' (' + (Math.round(pts) - i * RANK_STEP) + '/' + RANK_STEP + ')';
};
Rank.color = function (pts) { return Rank.tier(pts).color; };

/* 勝敗の結果を適用。戻り値: { pts, coin, before, after } */
Rank.apply = function (P, outcome, oppPts) {
  var C = CFG.MODE, base = outcome === 'win' ? C.RANKED_WIN : (outcome === 'lose' ? C.RANKED_LOSE : C.RANKED_DRAW);
  var diff = U.clamp(Rank.idx(oppPts || 0) - Rank.idx(P.pts), -4, 4);        // 格上に勝つと多め/格下に負けると痛い
  var dp = base.pts;
  if (outcome === 'win') dp += diff * 3;
  else if (outcome === 'lose') dp -= diff * 2;
  var before = P.pts;
  P.pts = Math.max(0, P.pts + dp);
  if (outcome === 'win') P.wins++; else if (outcome === 'lose') P.losses++;
  Eco.add(P, base.coin);
  return { pts: P.pts - before, coin: base.coin, before: before, after: P.pts };
};

/* ---------------------------------------------------------------------
 * Store: 永続保存
 *   保存対象: コイン / 所持技 / 技レベル / タイプ / ステータス配分 / 技の編成 / ランク / 戦績
 *   書き込み先(上から順に試し、使えたものを全て更新。読み込みは最初に見つかったもの):
 *     1. Bloxd のプレイヤー永続データAPI(名前が不確かなため CFG.SAVE.NATIVE_* の候補を試す)
 *     2. インベントリの非表示スロットのセーブアイテム(入室時に全アイテムを消す前に読む)
 *     3. サーバーメモリ(同じサーバー稼働中の再入室用)
 *   !save でセーブコードを表示 / !load <コード> で復元(どのAPIも使えない環境の保険)
 *   ※ 技IDは Moves.list の並び順(インデックス)で保存する。新しい技は必ず末尾(SSの手前でも可だが既存順を崩さない)に追加すること。
 * ------------------------------------------------------------------- */
var Store = { mem: {}, last: {} };

Store.key = function (id) { return A.dbId(id) || ('n:' + A.name(id)); };

Store.encode = function (P) {
  var idx = {}, i;
  Moves.list.forEach(function (m, k) { idx[m.id] = k; });
  /* 所持技は500技でも短く済むようビット列(16進)で保存。Lv2以上だけ「番号.Lv」を別に並べる */
  var bits = [], lvs = [];
  for (i = 0; i < Moves.list.length; i += 4) bits.push(0);
  P.moves.forEach(function (m) {
    var k = idx[m];
    if (k === undefined) return;
    bits[k >> 2] |= (1 << (k & 3));
    var lv = Moves.lvOf(P, m);
    if (lv > 1) lvs.push(k.toString(36) + '.' + lv);
  });
  var owned = bits.map(function (b) { return b.toString(16); }).join('');
  var slots = P.slots.map(function (m) { return m && idx[m] !== undefined ? idx[m].toString(36) : ''; }).join(',');
  var o = {
    v: 2, c: Math.round(P.coins), t: TYPE_IDS.indexOf(P.type),
    s: STAT_KEYS.map(function (k) { return P.stats[k]; }),
    m: owned, l: lvs.join(','), q: slots, r: Math.round(P.pts), w: [P.wins, P.losses, P.kills, P.cpuWins, P.pulls, P.bestWave]
  };
  return JSON.stringify(o);
};

/* 文字列 → P に反映。壊れた/改ざんされた値は安全な値に丸める。成功で true */
Store.decode = function (P, str) {
  var o;
  try { o = JSON.parse(str); } catch (e) { return false; }
  if (!o || o.v !== 2) return false;
  var i;
  if (typeof o.c === 'number' && o.c >= 0 && o.c < 1e9) P.coins = Math.floor(o.c);
  if (typeof o.t === 'number' && TYPE_IDS[o.t]) P.type = TYPE_IDS[o.t];
  if (o.s && o.s.length === STAT_KEYS.length) {
    var st = {}, sum = 0, okS = true;
    for (i = 0; i < STAT_KEYS.length; i++) {
      var v = Math.floor(o.s[i]);
      if (!(v >= 0 && v <= CFG.STAT_MAX)) okS = false;
      st[STAT_KEYS[i]] = v; sum += v;
    }
    if (okS && sum <= CFG.STAT_TOTAL) P.stats = st;
  }
  if (typeof o.m === 'string') {
    var owned = [], lv = {}, k;
    for (k = 0; k < o.m.length * 4 && k < Moves.list.length; k++) {
      var d = parseInt(o.m.charAt(k >> 2), 16);
      if (!isNaN(d) && (d & (1 << (k & 3)))) owned.push(Moves.list[k].id);
    }
    var parts = typeof o.l === 'string' && o.l ? o.l.split(',') : [];
    for (i = 0; i < parts.length; i++) {
      var pp = parts[i].split('.'), mv = Moves.list[parseInt(pp[0], 36)];
      var l = parseInt(pp[1], 10);
      if (mv && owned.indexOf(mv.id) >= 0 && l > 1) lv[mv.id] = U.clamp(l, 1, CFG.ECON.MAX_LV);
    }
    if (owned.length) { P.moves = owned; P.lv = lv; }
  }
  if (typeof o.q === 'string') {
    var sl = o.q.split(','), slots = [];
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var mm = sl[i] ? Moves.list[parseInt(sl[i], 36)] : null;
      slots.push(mm && P.moves.indexOf(mm.id) >= 0 ? mm.id : null);
    }
    P.slots = slots;
    if (!slots.some(function (x) { return !!x; })) Loadout.setDefault(P);
  }
  if (typeof o.r === 'number' && o.r >= 0 && o.r < 1e6) P.pts = Math.floor(o.r);
  if (o.w && o.w.length >= 5) {
    P.wins = Math.max(0, o.w[0] | 0); P.losses = Math.max(0, o.w[1] | 0); P.kills = Math.max(0, o.w[2] | 0);
    P.cpuWins = Math.max(0, o.w[3] | 0); P.pulls = Math.max(0, o.w[4] | 0); P.bestWave = Math.max(0, o.w[5] | 0);
  }
  return true;
};

Store.PREFIX = 'SAVE1:';

Store._nativeRead = function (id) {
  var names = CFG.SAVE.NATIVE_GET;
  for (var i = 0; i < names.length; i++) {
    if (!A.has(names[i])) continue;
    try {
      var v = api[names[i]](id);
      if (v && typeof v === 'object') v = v.save || v.data || null;
      if (typeof v === 'string' && v.indexOf('{') === 0) return v;
    } catch (e) { Dbg.fail(names[i]); }
  }
  return null;
};

Store._nativeWrite = function (id, str) {
  var names = CFG.SAVE.NATIVE_SET;
  for (var i = 0; i < names.length; i++) {
    if (!A.has(names[i])) continue;
    try { api[names[i]](id, str); return true; } catch (e) { Dbg.fail(names[i]); }
  }
  return false;
};

Store._stashRead = function (id) {
  var it = A.getItemSlot(id, CFG.SAVE.SLOT);
  if (!it) return null;
  var at = it.attributes || it;
  var d = at && (at.customDescription || at.description);
  if (typeof d === 'string' && d.indexOf(Store.PREFIX) === 0) return d.slice(Store.PREFIX.length);
  return null;
};

Store._stashWrite = function (id, str) {
  return !!A.setItemAny(id, CFG.SAVE.SLOT, CFG.SAVE.ITEM, 1,
    { customDisplayName: 'セーブデータ(動かさないで)', customDescription: Store.PREFIX + str });
};

/* 読み込み: P に反映して true / 保存データ無しなら false */
Store.load = function (P) {
  var id = P.id, str = Store._nativeRead(id) || Store._stashRead(id) || Store.mem[Store.key(id)] || null;
  if (!str) return false;
  var ok = Store.decode(P, str);
  Store.last[id] = ok ? str : null;
  return ok;
};

Store.touch = function (P) { P.dirty = true; };

Store.save = function (P, force) {
  var str = Store.encode(P), id = P.id;
  P.savedAt = U.now();
  if (!force && Store.last[id] === str) { P.dirty = false; return; }
  Store.last[id] = str;
  Store.mem[Store.key(id)] = str;
  Store._nativeWrite(id, str);
  Store._stashWrite(id, str);
  P.dirty = false;
};

/* tick から呼ぶ: 変更があれば間隔を空けて保存 */
Store.pump = function () {
  var t = U.now();
  for (var id in Players) {
    var P = Players[id];
    if (P.dirty && t - (P.savedAt || 0) >= 3000) Store.save(P);
    else if (t - (P.savedAt || 0) >= CFG.SAVE.AUTOSAVE_MS) Store.save(P);
  }
};

Store.saveAll = function () { for (var id in Players) Store.save(Players[id], true); };
