/* =====================================================================
 * 特殊・魔法PvP  06_ui.js
 *   メニューUI: ステータス振り / 技編成 / タイプ選択 / チャットコマンド
 *
 * 【Bキー】World Code には「キーが押された」イベントが無い。しかし Bloxd では B キーで
 *   標準のショップ画面が開く。そこで Shop API(createShopItemForPlayer / onPlayerBoughtShopItem)
 *   でショップ画面そのものをメニューにしている（数値入力・ドロップダウンつき）。
 *     B キー → [ステータス] [技の編成] [タイプ] [情報] タブ
 *   予備: 9番スロット右クリック / チャット !menu でも同じ画面を開く。
 *   ホットバー型メニュー(!hotbar)は、ショップAPIが使えない環境向けのフォールバック。
 *   モード: battle / main / stats / loadout / type
 * ===================================================================== */

var UI = {};
var Loadout = {};

var UI_FILTERS = ['all'].concat(TYPE_IDS).concat(['phys', 'spec', 'atkMagic', 'support']);
var UI_STEPS = [1, 5, 10, 25];
var UI_PER_PAGE = 5;

/* ロビー限定ゲート */
UI.editOk = function (id, what) {
  if (CFG.MENU_LOBBY_ONLY && !Game.inLobby(id)) {
    A.fly(id, what + 'はロビー(安全地帯)で変更できる  → !lobby', '#ff9a9a', 1400);
    return false;
  }
  return true;
};

UI.filterName = function (f) {
  if (f === 'all') return '全ての技';
  if (TYPE_BY_ID[f]) return TYPE_BY_ID[f].name + 'タイプ';
  if (CATS[f]) return CATS[f].name;
  return f;
};

/* ---------------------------------------------------------------------
 * アイテム描画
 * ------------------------------------------------------------------- */
UI.moveItemList = function (mv) {
  if (mv.cat === 'phys') return (mv.rank === 'C' || mv.rank === 'B') ? CFG.ITEM.phys : CFG.ITEM.physHigh;
  return CFG.ITEM[mv.cat] || CFG.ITEM.ui;
};

UI.put = function (P, slot, cands, amount, name, desc) {
  var done = A.setItemAny(P.id, slot, cands, amount || 1, { customDisplayName: name, customDescription: desc || '' });
  P.shown[slot] = amount || 1;
  return done;
};

UI.clear = function (P, from, to) {
  for (var s = from; s <= to; s++) { A.clearSlot(P.id, s); P.shown[s] = null; }
};

UI.drawMove = function (P, slot) {
  var mid = P.slots[slot], t = U.now();
  if (!mid) { A.clearSlot(P.id, slot); P.shown[slot] = null; return; }
  var mv0 = Moves.byId[mid], lv = Moves.lvOf(P, mid), mv = Moves.at(mv0, lv);
  var rem = Math.ceil(((P.cd[mid] || 0) - t) / 1000);
  var amt = rem > 0 ? Math.min(rem, 64) : 1;
  var name = (slot + 1) + ':' + mv.name + ' [' + mv.rank + '] Lv' + lv + (rem > 0 ? ' CT' + rem : '');
  var desc = moveLine(mv) + ' | ' + mv.desc + ' | 右クリックで発動';
  UI.put(P, slot, UI.moveItemList(mv), amt, name, desc);
};

/* ---------------------------------------------------------------------
 * 画面(モード)描画
 * ------------------------------------------------------------------- */
UI.render = function (P) {
  var m = P.ui.mode;
  if (m === 'battle') UI.renderBattle(P);
  else if (m === 'main') UI.renderMain(P);
  else if (m === 'stats') UI.renderStats(P);
  else if (m === 'loadout') UI.renderLoadout(P);
  else if (m === 'type') UI.renderType(P);
};

UI.setMode = function (P, mode, silent) {
  P.ui.mode = mode;
  UI.render(P);
  if (!silent) {
    var titles = { battle: '戦闘', main: 'メニュー', stats: 'ステータス振り', loadout: '技の編成', type: 'タイプ選択' };
    A.fly(P.id, '【' + titles[mode] + '】', '#ffffff', 800);
  }
};

UI.renderBattle = function (P) {
  var s, T = TYPE_BY_ID[P.type], lobby = P.mode === 'lobby';
  for (s = 0; s < CFG.SKILL_SLOTS; s++) UI.drawMove(P, s);
  UI.put(P, 5, CFG.ITEM.info, 1, T.name + ' | ' + Eco.fmt(P.coins) + 'コイン | ' + Rank.name(P.pts),
    'モード: ' + Mode.NAMES[P.mode] + ' | パッシブ【' + T.passive.name + '】' + T.passive.desc + ' | 右クリックで詳細をチャットに表示');
  if (lobby) {
    UI.put(P, 6, CFG.ITEM.warp, 1, 'コロシアムに挑戦 (最高W' + P.bestWave + ')', '右クリックで1人でも遊べるウェーブ連戦へ。3ウェーブごとにボス。いつでも退出OK');
    UI.put(P, 7, CFG.ITEM.warp, 1, '大乱闘に参加', '全員が敵のフリーアリーナ。キルでコイン');
    UI.put(P, 9, CFG.ITEM.warp, 1, P.queued ? 'ランクマッチ待機中…(右クリックで取消)' : 'ランクマッチに参加', '1vs1 / 現在 ' + Rank.label(P.pts));
  } else {
    UI.put(P, 6, CFG.ITEM.warp, 1,
      P.mode === 'ranked' ? '降参してロビーへ(2回押す)' : (P.col ? 'コロシアム退出 (W' + P.col.wave + ' 獲得' + P.col.earned + 'c)' : 'ロビーへ戻る'),
      P.col ? '右クリックでいつでも退出。稼いだコインと最高ウェーブはそのまま持ち帰れる' : '右クリックでロビーへ');
    if (CFG.TEST_MODE) UI.put(P, 7, CFG.ITEM.ui, 1, '[テスト] CTを全てリセット', '右クリックで全技のクールタイムを0に');
    else A.clearSlot(P.id, 7);
    A.clearSlot(P.id, 9);
  }
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.menu, 1, 'メニュー (Bキー / 右クリック)', 'バトル / ガチャ / 技強化 / 編成 / ステータス / タイプ');
};

UI.renderMain = function (P) {
  UI.clear(P, 0, 9);
  UI.put(P, 0, CFG.ITEM.ui, 1, '技の編成', '所持技から5枠に自由にセット');
  UI.put(P, 1, CFG.ITEM.ui, 1, 'ステータス振り (合計' + CFG.STAT_TOTAL + 'pt)', '6ステータスを自由に配分');
  UI.put(P, 2, CFG.ITEM.ui, 1, 'タイプ選択 (現在:' + TYPE_BY_ID[P.type].name + ')', 'ロビー(安全地帯)でのみ変更可');
  UI.put(P, 3, CFG.ITEM.info, 1, '所持技の一覧をチャットに出す', '!moves でも可。ガチャ/強化/バトルは Bキー か !gacha !up !battle');
  UI.put(P, 4, CFG.ITEM.info, 1, 'ヘルプ', '!help でも可');
  UI.put(P, 5, CFG.ITEM.warp, 1, 'ロビーへ移動', '安全地帯');
  UI.put(P, 6, CFG.ITEM.warp, 1, '練習場へ移動', '試し撃ち用ダミーあり(コロシアム会場)');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← 戦闘に戻る', '');
};

UI.statText = function (P, k) {
  return STAT_LABEL[k] + ' ' + P.stats[k];
};

UI.renderStats = function (P) {
  UI.clear(P, 0, 9);
  var step = UI_STEPS[P.ui.step], sign = P.ui.sign > 0 ? '+' : '-';
  for (var i = 0; i < STAT_KEYS.length; i++) {
    var k = STAT_KEYS[i];
    UI.put(P, i, CFG.ITEM.ui, 1, UI.statText(P, k) + '  (右クリックで ' + sign + step + ')',
      STAT_HELP[k] + ' | 残りプール ' + StatUtil.pool(P.stats) + 'pt / 合計' + CFG.STAT_TOTAL);
  }
  UI.put(P, 6, CFG.ITEM.ui, 1, '操作: ' + (P.ui.sign > 0 ? '＋(増やす)' : '－(減らす)') + ' ← 右クリックで切替', '減らすと プール に戻り、別のステータスへ振れる');
  UI.put(P, 7, CFG.ITEM.ui, 1, '刻み: ' + step + 'pt ← 右クリックで切替', '1 / 5 / 10 / 25');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← メニューに戻る  [残り' + StatUtil.pool(P.stats) + 'pt]', 'プリセット: !preset balance|phys|spec|magic|tank|speed');
};

/* 編成画面の候補リスト */
UI.moveList = function (P) {
  var f = UI_FILTERS[P.ui.filter];
  return P.moves.map(function (id) { return Moves.byId[id]; }).filter(function (mv) {
    if (!mv) return false;
    if (f === 'all') return true;
    if (TYPE_BY_ID[f]) return mv.type === f;
    return mv.cat === f;
  });
};

UI.pageCount = function (P) { return Math.max(1, Math.ceil(UI.moveList(P).length / UI_PER_PAGE)); };

UI.renderLoadout = function (P) {
  UI.clear(P, 0, 9);
  var list = UI.moveList(P), pages = UI.pageCount(P);
  if (P.ui.page >= pages) P.ui.page = 0;
  for (var i = 0; i < UI_PER_PAGE; i++) {
    var mv = list[P.ui.page * UI_PER_PAGE + i];
    if (!mv) continue;
    var at = P.slots.indexOf(mv.id);
    UI.put(P, i, UI.moveItemList(mv), 1,
      moveLine(mv) + (at >= 0 ? '  ✔枠' + (at + 1) : ''),
      mv.desc + ' | 右クリックで 枠' + (P.ui.target + 1) + ' に装備');
  }
  var cur = P.slots[P.ui.target] ? Moves.byId[P.slots[P.ui.target]].name : '(空)';
  UI.put(P, 5, CFG.ITEM.ui, 1, 'ページ ' + (P.ui.page + 1) + '/' + pages + ' ← 右クリックで次へ', UI.filterName(UI_FILTERS[P.ui.filter]) + ' ' + list.length + '技');
  UI.put(P, 6, CFG.ITEM.ui, 1, '装備先: 枠' + (P.ui.target + 1) + ' [' + cur + '] ← 右クリックで切替', '装備すると次の枠へ自動で進む');
  UI.put(P, 7, CFG.ITEM.ui, 1, '絞り込み: ' + UI.filterName(UI_FILTERS[P.ui.filter]) + ' ← 右クリックで切替', 'タイプ別 / 技種別');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← メニューに戻る', '編成は自動保存');
};

UI.renderType = function (P) {
  UI.clear(P, 0, 9);
  var base = P.ui.typePage * 5;
  for (var i = 0; i < 5; i++) {
    var T = TYPES[base + i];
    if (!T) continue;
    UI.put(P, i, CFG.ITEM.ui, 1, T.name + (P.type === T.id ? '  ◀現在' : ''),
      '【' + T.passive.name + '】' + T.passive.desc + ' | 右クリックで決定(技の編成もそのタイプ標準に)');
  }
  UI.put(P, 5, CFG.ITEM.ui, 1, '次のページ (' + (P.ui.typePage + 1) + '/2)', '');
  UI.put(P, CFG.MENU_SLOT, CFG.ITEM.ui, 1, '← メニューに戻る', '');
};

/* ---------------------------------------------------------------------
 * クールタイム表示の同期（0.5秒ごと。アイテム個数=残り秒）
 * ------------------------------------------------------------------- */
UI.syncCooldowns = function () {
  var t = U.now();
  for (var id in Players) {
    var P = Players[id];
    if (P.ui.mode !== 'battle') continue;
    for (var s = 0; s < CFG.SKILL_SLOTS; s++) {
      var mid = P.slots[s];
      if (!mid) continue;
      var rem = Math.ceil(((P.cd[mid] || 0) - t) / 1000);
      var amt = rem > 0 ? Math.min(rem, 64) : 1;
      if (P.shown[s] !== amt) UI.drawMove(P, s);
    }
  }
};

/* ---------------------------------------------------------------------
 * 編成
 * ------------------------------------------------------------------- */
Loadout.equip = function (P, slot, moveId) {
  if (P.moves.indexOf(moveId) < 0 || !Moves.byId[moveId]) return false;
  var j = P.slots.indexOf(moveId);
  if (j >= 0 && j !== slot) P.slots[j] = P.slots[slot];   // 入れ替え
  P.slots[slot] = moveId;
  return true;
};

Loadout.setDefault = function (P) {
  var d = Moves.defaultLoadout(P.type, P.moves);
  for (var i = 0; i < CFG.SKILL_SLOTS; i++) P.slots[i] = d[i] || null;
};

/* ---------------------------------------------------------------------
 * クリック処理 (右クリック)
 * ------------------------------------------------------------------- */
UI.click = function (id, slot) {
  var P = Players[id];
  if (!P) return;
  var m = P.ui.mode;

  if (m === 'battle') {
    if (slot >= 0 && slot < CFG.SKILL_SLOTS) { Eng.cast(id, slot); return; }
    if (slot === CFG.MENU_SLOT) { UI.openMenu(id); return; }
    if (slot === 5) { UI.printStatus(id); return; }
    if (P.mode === 'lobby') {
      if (slot === 6) Mode.startColosseum(P);
      else if (slot === 7) Mode.joinBrawl(P);
      else if (slot === 9) { if (P.queued) { Mode.cancelQueue(P); UI.render(P); } else Mode.enterQueue(P); UI.render(P); }
      return;
    }
    if (slot === 6) {
      var t0 = U.now();
      if (P.mode === 'ranked' && P.match && P.match.state !== 'done' && !(P.leaveAt > t0)) {
        P.leaveAt = t0 + 3000;
        A.fly(id, 'ランクマッチ中！ もう一度押すと降参(敗北)', '#ff9a9a', 1500);
        return;
      }
      Game.toLobby(id);
      return;
    }
    if (slot === 7 && CFG.TEST_MODE) { P.cd = {}; UI.render(P); A.fly(id, 'CTをリセット', '#9fd0ff'); return; }
    return;
  }

  if (m === 'main') {
    if (slot === 0) { P.ui.page = 0; UI.setMode(P, 'loadout'); }
    else if (slot === 1) UI.setMode(P, 'stats');
    else if (slot === 2) { P.ui.typePage = 0; UI.setMode(P, 'type'); }
    else if (slot === 3) UI.printMoves(id, 'all');
    else if (slot === 4) UI.printHelp(id);
    else if (slot === 5) Game.toLobby(id);
    else if (slot === 6) Game.toArena(id);
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'battle');
    return;
  }

  if (m === 'stats') {
    if (slot >= 0 && slot < STAT_KEYS.length) {
      if (!UI.editOk(id, 'ステータス変更')) return;
      var d = StatUtil.add(P.stats, STAT_KEYS[slot], P.ui.sign * UI_STEPS[P.ui.step]);
      if (d === 0) A.fly(id, P.ui.sign > 0 ? '増やせない(プール不足/上限' + CFG.STAT_MAX + ')' : 'これ以上減らせない', '#ff9a9a', 700);
      Eng.applyEffects(id);
      UI.renderStats(P);
    } else if (slot === 6) { P.ui.sign = -P.ui.sign; UI.renderStats(P); }
    else if (slot === 7) { P.ui.step = (P.ui.step + 1) % UI_STEPS.length; UI.renderStats(P); }
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'main');
    return;
  }

  if (m === 'loadout') {
    if (slot >= 0 && slot < UI_PER_PAGE) {
      var mv = UI.moveList(P)[P.ui.page * UI_PER_PAGE + slot];
      if (!mv) return;
      if (!UI.editOk(id, '技の編成')) return;
      if (Loadout.equip(P, P.ui.target, mv.id)) {
        A.fly(id, '枠' + (P.ui.target + 1) + ' に ' + mv.name + ' を装備', TYPE_BY_ID[mv.type].color, 800);
        P.ui.target = (P.ui.target + 1) % CFG.SKILL_SLOTS;
      }
      UI.renderLoadout(P);
    } else if (slot === 5) { P.ui.page = (P.ui.page + 1) % UI.pageCount(P); UI.renderLoadout(P); }
    else if (slot === 6) { P.ui.target = (P.ui.target + 1) % CFG.SKILL_SLOTS; UI.renderLoadout(P); }
    else if (slot === 7) { P.ui.filter = (P.ui.filter + 1) % UI_FILTERS.length; P.ui.page = 0; UI.renderLoadout(P); }
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'main');
    return;
  }

  if (m === 'type') {
    if (slot >= 0 && slot < 5) {
      var T = TYPES[P.ui.typePage * 5 + slot];
      if (!T) return;
      if (!Game.inLobby(id)) { A.fly(id, 'タイプ変更はロビー(安全地帯)でのみ可能', '#ff9a9a', 1000); return; }
      UI.setType(P, T.id);
      UI.renderType(P);
    } else if (slot === 5) { P.ui.typePage = (P.ui.typePage + 1) % 2; UI.renderType(P); }
    else if (slot === CFG.MENU_SLOT) UI.setMode(P, 'main');
  }
};

UI.setType = function (P, typeId) {
  P.type = typeId;
  Loadout.setDefault(P);
  Eng.applyEffects(P.id);
  var T = TYPE_BY_ID[typeId];
  A.msg(P.id, '【' + T.name + 'タイプ】パッシブ「' + T.passive.name + '」: ' + T.passive.desc, T.color);
  A.fly(P.id, T.name + 'タイプに決定！', T.color, 1000);
};

/* ---------------------------------------------------------------------
 * チャット出力
 * ------------------------------------------------------------------- */
UI.printHelp = function (id) {
  var lines = [
    '== 特殊・魔法PvP ヘルプ ==',
    '1〜5番=技(選んで右クリックで発動)。★Bキー(ショップ画面)= バトル / ガチャ / 技強化 / 編成 / ステータス / タイプ。',
    'バトル: ランクマッチ(1vs1・ランク制) / 大乱闘(キルでコイン) / コロシアム(ソロOK・ウェーブ連戦→ボス・いつでも退出)。コインはバトルで稼いで ガチャ・技強化 に使う。',
    '!battle !ranked !brawl !col(コロシアム) !exit(退出) !cancel / !gacha <move|magic|mix> [10] / !up <枠1-5> / !coin / !rank / !save',
    '!menu = Bキーと同じ画面 / !hotbar = ホットバー型メニュー(予備)' + (CFG.MENU_LOBBY_ONLY ? ' / 変更はロビーで' : ''),
    '!status 状態  !stat <hp|atk|spa|mag|def|spd> <値>  !preset <balance|phys|spec|magic|tank|speed>',
    '!type <タイプ名>  !moves [タイプ/種別]  !equip <枠1-5> <技ID>  !lobby  !arena',
    '合計' + CFG.STAT_TOTAL + 'ptを6ステータスに自由配分。タイプ一致の技は威力1.5倍、相性は抜群2倍/半減0.5倍(無効なし)。'
  ];
  if (CFG.TEST_MODE) lines.push('テスト: !cd (CT全リセット)  !dummies  !mesh  !debug  !clear  !give <コイン>  !load <セーブコード>');
  for (var i = 0; i < lines.length; i++) A.msg(id, lines[i], '#cfe8ff');
};

UI.printStatus = function (id) {
  var P = Players[id];
  if (!P) return;
  var T = TYPE_BY_ID[P.type];
  A.msg(id, '== ステータス ==  タイプ: ' + T.name + ' / パッシブ「' + T.passive.name + '」' + T.passive.desc, T.color);
  A.msg(id, STAT_KEYS.map(function (k) { return STAT_LABEL[k] + ' ' + P.stats[k]; }).join(' / ') + '  (プール ' + StatUtil.pool(P.stats) + ')', '#ffffff');
  A.msg(id, 'コイン ' + Eco.fmt(P.coins) + ' / ランク ' + Rank.label(P.pts) + ' / ' + P.wins + '勝' + P.losses + '敗 / キル' + P.kills + ' / コロシアム最高W' + P.bestWave + '・撃破' + P.cpuWins + ' / 所持技' + P.moves.length + ' / ガチャ' + P.pulls + '回', Rank.color(P.pts));
  for (var i = 0; i < CFG.SKILL_SLOTS; i++) {
    var mv = P.slots[i] ? Moves.at(Moves.byId[P.slots[i]], Lv.get(P, P.slots[i])) : null;
    A.msg(id, '枠' + (i + 1) + ': ' + (mv ? 'Lv' + Lv.get(P, mv.id) + ' ' + moveLine(mv) : '(空)'), mv ? TYPE_BY_ID[mv.type].color : '#888888');
  }
};

UI.printSave = function (id) {
  var P = Players[id];
  if (!P) return;
  Store.save(P, true);
  A.msg(id, 'セーブコード(コイン/所持技/技Lv/タイプ/配分/ランク): ' + Store.encode(P), '#cfe8ff');
};

UI.printMoves = function (id, filter) {
  var P = Players[id];
  if (!P) return;
  var list = P.moves.map(function (m) { return Moves.byId[m]; });
  if (filter && filter !== 'all') {
    list = list.filter(function (mv) {
      return mv.type === filter || mv.cat === filter || TYPE_BY_ID[mv.type].name === filter || CATS[mv.cat].name === filter;
    });
  }
  if (!list.length) { A.msg(id, '該当する技が無い', '#ff9a9a'); return; }
  if (list.length > 14) {
    A.msg(id, '所持技 ' + list.length + '個。!moves <タイプ名/物理/特殊/攻撃魔法/補助魔法> で絞り込み', '#ffffff');
    var per = {};
    list.forEach(function (mv) { per[mv.type] = (per[mv.type] || 0) + 1; });
    A.msg(id, TYPE_IDS.map(function (t) { return TYPE_BY_ID[t].name + ':' + (per[t] || 0); }).join('  '), '#cfe8ff');
    return;
  }
  list.forEach(function (mv) { A.msg(id, mv.id + '  ' + moveLine(mv), TYPE_BY_ID[mv.type].color); });
};

/* ---------------------------------------------------------------------
 * チャットコマンド。処理したら true
 * ------------------------------------------------------------------- */
UI.chat = function (id, text) {
  var P = Players[id];
  if (!P || typeof text !== 'string' || text.charAt(0) !== CFG.PREFIX) return false;
  var args = text.slice(1).trim().split(/\s+/), cmd = (args.shift() || '').toLowerCase();

  if (cmd === 'help' || cmd === 'h') UI.printHelp(id);
  else if (cmd === 'menu' || cmd === 'm') UI.openMenu(id);
  else if (cmd === 'hotbar') UI.setMode(P, P.ui.mode === 'battle' ? 'main' : 'battle');
  else if (cmd === 'status' || cmd === 's') UI.printStatus(id);
  else if (cmd === 'stat') {
    if (args.length >= 2) {
      var k = args[0].toLowerCase(), v = parseInt(args[1], 10);
      if (STAT_KEYS.indexOf(k) < 0 || isNaN(v)) { A.msg(id, '使い方: !stat <hp|atk|spa|mag|def|spd> <値>', '#ff9a9a'); }
      else if (!UI.editOk(id, 'ステータス変更')) { /* ロビー限定 */ }
      else {
        StatUtil.set(P.stats, k, v);
        Eng.applyEffects(id);
        A.msg(id, STAT_LABEL[k] + ' = ' + P.stats[k] + '  (プール ' + StatUtil.pool(P.stats) + ')', '#ffffff');
        if (P.ui.mode === 'stats') UI.renderStats(P);
      }
    } else UI.printStatus(id);
  }
  else if (cmd === 'preset') {
    if (!UI.editOk(id, 'ステータス変更')) { /* ロビー限定 */ }
    else if (StatUtil.applyPreset(P.stats, (args[0] || '').toLowerCase())) {
      Eng.applyEffects(id);
      A.msg(id, 'プリセット適用: ' + args[0], '#ffffff');
      UI.printStatus(id);
      if (P.ui.mode === 'stats') UI.renderStats(P);
    } else A.msg(id, 'プリセット: ' + Object.keys(STAT_PRESETS).join(' / '), '#ff9a9a');
  }
  else if (cmd === 'type') {
    var want = (args[0] || '').toLowerCase(), tid = null;
    TYPES.forEach(function (T) { if (T.id === want || T.name === args[0]) tid = T.id; });
    if (!tid) A.msg(id, 'タイプ: ' + TYPES.map(function (T) { return T.name + '(' + T.id + ')'; }).join(' '), '#cfe8ff');
    else if (!Game.inLobby(id)) A.msg(id, 'タイプ変更はロビーでのみ可能', '#ff9a9a');
    else { UI.setType(P, tid); UI.render(P); }
  }
  else if (cmd === 'moves') UI.printMoves(id, args[0] || 'all');
  else if (cmd === 'equip') {
    var sl = parseInt(args[0], 10) - 1;
    if (!(sl >= 0 && sl < CFG.SKILL_SLOTS) || !args[1]) A.msg(id, '使い方: !equip <枠1-5> <技ID>  (IDは !moves で確認)', '#ff9a9a');
    else if (!UI.editOk(id, '技の編成')) { /* ロビー限定 */ }
    else if (!Loadout.equip(P, sl, args[1])) A.msg(id, '技IDが不明/未所持: ' + args[1], '#ff9a9a');
    else { A.msg(id, '枠' + (sl + 1) + ' に ' + Moves.byId[args[1]].name, '#ffffff'); UI.render(P); }
  }
  else if (cmd === 'lobby') {
    if (P.mode === 'ranked' && P.match && P.match.state !== 'done' && !(P.leaveAt > U.now())) { P.leaveAt = U.now() + 3000; A.msg(id, 'ランクマッチ中です。もう一度 !lobby で降参(敗北)', '#ff9a9a'); }
    else Game.toLobby(id);
  }
  else if (cmd === 'arena' || cmd === 'practice') { Mode.leave(P); Game.toArena(id); }
  else if (cmd === 'battle') {
    A.msg(id, '== バトルモード ==  !ranked ランクマッチ(1vs1)  /  !brawl 大乱闘  /  !col コロシアム(ソロOK・退出 !exit)  /  !arena 練習場', '#ffe070');
  }
  else if (cmd === 'ranked') { if (!Mode.enterQueue(P)) { /* メッセージ済み */ } UI.render(P); }
  else if (cmd === 'cancel') { if (!Mode.cancelQueue(P)) A.msg(id, '待機していません', '#aaaaaa'); UI.render(P); }
  else if (cmd === 'brawl') Mode.joinBrawl(P);
  else if (cmd === 'col' || cmd === 'colosseum' || cmd === 'coliseum') Mode.startColosseum(P);
  else if (cmd === 'exit' || cmd === 'quit') {
    if (P.mode === 'lobby' && !P.queued) A.msg(id, 'いまはロビーです', '#aaaaaa');
    else if (P.mode === 'ranked') A.msg(id, 'ランクマッチ中は !lobby を2回押すと降参', '#ff9a9a');
    else Game.toLobby(id);
  }
  else if (cmd === 'coin' || cmd === 'coins') A.msg(id, 'コイン ' + Eco.fmt(P.coins) + ' / ガチャ: 技' + CFG.ECON.GACHA.move.cost + ' 魔法' + CFG.ECON.GACHA.magic.cost + ' ミックス' + CFG.ECON.GACHA.mix.cost, '#ffe070');
  else if (cmd === 'rank') A.msg(id, 'ランク ' + Rank.label(P.pts) + ' / ' + P.wins + '勝' + P.losses + '敗', Rank.color(P.pts));
  else if (cmd === 'gacha') {
    var gk = (args[0] || '').toLowerCase();
    if (!CFG.ECON.GACHA[gk]) A.msg(id, '使い方: !gacha <move|magic|mix> [10]   move=技(物理/特殊) magic=魔法 mix=両方', '#ff9a9a');
    else {
      var gr = Gacha.pull(P, gk, args[1] === '10' ? 10 : 1);
      if (!gr.ok) A.msg(id, gr.msg, '#ff9a9a'); else { Gacha.announce(P, gr); UI.render(P); }
    }
  }
  else if (cmd === 'up') {
    var us = parseInt(args[0], 10) - 1;
    if (!(us >= 0 && us < CFG.SKILL_SLOTS)) A.msg(id, '使い方: !up <枠1-5>  (編成中の技を強化)', '#ff9a9a');
    else if (!P.slots[us]) A.msg(id, 'その枠は空です', '#ff9a9a');
    else { var ur2 = Lv.up(P, P.slots[us]); A.msg(id, ur2.msg, ur2.ok ? '#ffe070' : '#ff9a9a'); UI.render(P); }
  }
  else if (cmd === 'save') UI.printSave(id);
  else if (cmd === 'load' && CFG.TEST_MODE) {
    if (Store.decode(P, args.join(' '))) { Store.touch(P); UI.render(P); UI.shopBuild(P); A.msg(id, 'セーブコードを読み込んだ', '#ffe070'); }
    else A.msg(id, 'セーブコードが不正です', '#ff9a9a');
  }
  else if (cmd === 'give' && CFG.TEST_MODE) { Eco.add(P, parseInt(args[0], 10) || 1000); UI.render(P); A.msg(id, 'コイン ' + Eco.fmt(P.coins), '#ffe070'); }
  else if (cmd === 'cd' && CFG.TEST_MODE) { P.cd = {}; UI.render(P); A.msg(id, 'CTをリセットした', '#9fd0ff'); }
  else if (cmd === 'dummies' && CFG.TEST_MODE) Game.printDummies(id);
  else if (cmd === 'mesh' && CFG.TEST_MODE) A.msg(id, Mesh.report(), '#cfe8ff');
  else if (cmd === 'clear' && CFG.TEST_MODE) { Mesh.clearAll(); A.msg(id, 'メッシュを全削除した', '#cfe8ff'); }
  else if (cmd === 'debug' && CFG.TEST_MODE) {
    A.msg(id, 'errors=' + Dbg.errCount + ' / ' + Mesh.report(), '#cfe8ff');
    var fails = Object.keys(Dbg.apiFail).map(function (k) { return k + 'x' + Dbg.apiFail[k]; }).join(', ');
    A.msg(id, 'API失敗: ' + (fails || 'なし'), '#cfe8ff');
    if (Dbg.errors.length) A.msg(id, '直近エラー: ' + Dbg.errors[Dbg.errors.length - 1].split('\n')[0], '#ff9a9a');
  }
  else A.msg(id, '不明なコマンド。!help で一覧', '#ff9a9a');
  return true;
};


/* =====================================================================
 * Bキー = ショップ画面メニュー (Shop API)
 *   カテゴリ: Stats(ステータス配分) / Moves(技の編成) / Type(タイプ) / Info(情報・移動)
 *   購入(=決定ボタン)で onPlayerBoughtShopItem が呼ばれ、入力値を反映する。コストは無し。
 * ===================================================================== */
var SHOP_PRESET_LABEL = {
  balance: 'balance : 均等', phys: 'phys : 物理特化', spec: 'spec : 特殊特化',
  magic: 'magic : 魔法特化', tank: 'tank : 耐久特化', speed: 'speed : 素早さ重視'
};

UI.shopReady = false;
UI._shopQ = [];

/* 一度に大量のショップ項目を送ると "Argument too large" になるため、1tickに数個ずつ登録する */
UI.shopEnqueue = function (id, cat, key, item) {
  for (var i = 0; i < UI._shopQ.length; i++) {
    var q = UI._shopQ[i];
    if (q.id === id && q.cat === cat && q.key === key) { q.item = item; return; }
  }
  UI._shopQ.push({ id: id, cat: cat, key: key, item: item });
};
UI.shopPump = function () {
  var n = 3;
  while (n-- > 0 && UI._shopQ.length) {
    var q = UI._shopQ.shift();
    if (Players[q.id]) A.shopItem(q.id, q.cat, q.key, q.item);
  }
};
/* ショップのドロップダウン用ラベル。同名の技(例: フロストノヴァ=特殊/魔法)は タイプ+分類 を付けて区別する */
UI._dup = null;
UI.moveLabel = function (mv) {
  if (!UI._dup) {
    var cnt = {};
    Moves.list.forEach(function (m) { cnt[m.name] = (cnt[m.name] || 0) + 1; });
    UI._dup = cnt;
  }
  return '[' + mv.rank + ']' + mv.name + (UI._dup[mv.name] > 1 ? '・' + TYPE_BY_ID[mv.type].name + CATS[mv.cat].name : '');
};
UI.STEP_OPTS = ['+1', '+5', '+10', '+25', '+50', '-1', '-5', '-10', '-25', '-50'];

UI.lvLabel = function (P, mid) {
  var mv = Moves.byId[mid], lv = Lv.get(P, mid);
  return '[' + mv.rank + ']' + mv.name + ' Lv' + lv + '→' + (lv + 1) + ' (' + Lv.cost(P, mid) + 'c)';
};

UI.shopInit = function () {
  if (UI.shopReady || !A.has('createShopItemForPlayer')) return;
  UI.shopReady = true;
  var C = CFG.SHOP.CAT;
  A.shopCategory(C.battle, { customTitle: 'バトル', sortPriority: 70, description: 'ランクマッチ / 大乱闘 / コロシアム(ソロ可)' });
  A.shopCategory(C.gacha,  { customTitle: 'ガチャ', sortPriority: 60, description: 'コインで技・魔法を入手' });
  A.shopCategory(C.up,     { customTitle: '技強化', sortPriority: 50, description: 'コインで技Lv1〜5' });
  A.shopCategory(C.moves,  { customTitle: '技の編成', sortPriority: 40, description: '所持技から5枠にセット' });
  A.shopCategory(C.stats,  { customTitle: 'ステータス', sortPriority: 30, description: '合計' + CFG.STAT_TOTAL + 'ptを自由に配分' });
  A.shopCategory(C.type,   { customTitle: 'タイプ', sortPriority: 20, description: 'タイプを選ぶ(ロビーのみ)' });
  A.shopCategory(C.info,   { customTitle: '情報', sortPriority: 10, description: '状態 / ヘルプ / セーブコード' });
};

UI.shopSupported = function () { return UI.shopReady && A.has('openShop'); };

/* メニューを開く: Bキーと同じショップ画面。使えない環境ではホットバー型にフォールバック */
UI.openMenu = function (id) {
  var P = Players[id];
  if (!P) return;
  if (UI.shopSupported()) {
    UI.shopBuild(P);
    if (A.openShop(id, true)) return;
  }
  UI.setMode(P, P.ui.mode === 'battle' ? 'main' : 'battle');
};

UI._typeLabel = function (T) { return T.name + '（' + T.passive.desc + '）'; };

/* P のショップ項目を(再)生成。only を指定するとそのカテゴリのみ */
UI.shopBuild = function (P, only) {
  if (!UI.shopReady) return;
  var id = P.id, C = CFG.SHOP.CAT, img = CFG.SHOP.IMAGE, i, k;
  var put = function (cat, key, item) { UI.shopEnqueue(id, cat, key, item); };
  var gate = CFG.MENU_LOBBY_ONLY ? '\n※ ロビー(安全地帯)でのみ変更できます' : '';

  var coinLine = '所持コイン ' + Eco.fmt(P.coins);

  if (!only || only === C.battle) {
    var nq = Mode.queue.length, nb = 0, pid;
    for (pid in Players) if (Players[pid].mode === 'brawl') nb++;
    put(C.battle, 'b_ranked', {
      image: img, customTitle: 'ランクマッチ(1vs1) : ' + Rank.label(P.pts), sortPriority: 100, canBuy: true,
      buyButtonText: P.queued ? '取り消す' : '参加する',
      description: '木→石→鉄→金→ダイヤ→ムーンオーブ(各Ⅰ〜Ⅲ)。勝利 +' + CFG.MODE.RANKED_WIN.pts + 'pt/+' + CFG.MODE.RANKED_WIN.coin + 'コイン、敗北 ' +
        CFG.MODE.RANKED_LOSE.pts + 'pt/+' + CFG.MODE.RANKED_LOSE.coin + 'コイン。待機中 ' + nq + '人 / 戦績 ' + P.wins + '勝' + P.losses + '敗\n' +
        (P.queued ? '★ 対戦相手を探しています' : '参加するとロビーで待機→相手が見つかり次第カウントダウン開始')
    });
    put(C.battle, 'b_brawl', {
      image: img, customTitle: '大乱闘(全員参加)', sortPriority: 90, canBuy: true, buyButtonText: '参加する',
      description: '全員が敵のフリーアリーナ。キル +' + CFG.MODE.BRAWL_KILL_COIN + 'コイン(連続キルでボーナス)。参加中 ' + nb + '人 / 通算キル ' + P.kills + '\n倒されるとロビーへ戻る'
    });
    put(C.battle, 'b_col', {
      image: img, customTitle: 'コロシアム(ソロOK) : 最高 W' + P.bestWave + (P.col ? ' / 挑戦中 W' + P.col.wave : ''), sortPriority: 80, canBuy: !P.col, buyButtonText: '挑戦する',
      description: 'タイプ持ちCPUとのウェーブ連戦。' + CFG.COLOSSEUM.BOSS_EVERY + 'ウェーブごとにボス戦。進むほど敵のHP・攻撃・技ランクが上がり、獲得コインも増える。\n' +
        'いつでも退出OK(稼いだコインと最高ウェーブはそのまま持ち帰り)。撃破数 ' + P.cpuWins
    });
    put(C.battle, 'b_dummy', {
      image: img, customTitle: '練習場(ダミーに試し撃ち)', sortPriority: 70, canBuy: true, buyButtonText: '移動する',
      description: '10タイプのダミーが居るコロシアム会場。報酬なし。ビルドの威力確認用' });
    put(C.battle, 'b_lobby', {
      image: img, customTitle: P.col ? 'コロシアムを退出してロビーへ' : 'ロビーへ戻る', sortPriority: 60, canBuy: true, buyButtonText: P.col ? '退出する' : '戻る',
      description: '現在: ' + Mode.NAMES[P.mode] + (P.col ? '  (W' + P.col.wave + ' / 今回の獲得 ' + P.col.earned + 'コイン → そのまま持ち帰れます)' : '') +
        (P.mode === 'ranked' ? '  ※ランクマッチ中は降参(敗北)になります' : '') });
  }

  if (!only || only === C.gacha) {
    var rates = RANK_ORDER.map(function (r) { return r + ' ' + CFG.ECON.RATE[r] + '%'; }).join(' / ');
    Gacha.kinds().forEach(function (kd, gi) {
      var g = CFG.ECON.GACHA[kd];
      put(C.gacha, 'g_' + kd, {
        image: img, customTitle: g.name + ' : ' + g.cost + 'コイン', sortPriority: 100 - gi, canBuy: true, buyButtonText: '引く',
        description: g.desc + '\n排出率 ' + rates + '\n10連は ' + g.ten + 'コイン(B以上1つ保証)。重複は技Lv+1(Lv5ならコイン還元)\n' + coinLine,
        userInput: { type: 'dropdown', dropdownOptions: ['1回 (' + g.cost + ')', '10連 (' + g.ten + ')'] }
      });
    });
  }

  if (!only || only === C.up) {
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var sm = P.slots[i] ? Moves.byId[P.slots[i]] : null;
      var slv = sm ? Lv.get(P, sm.id) : 0;
      put(C.up, 'u_slot_' + i, {
        image: img, sortPriority: 100 - i, canBuy: !!sm && slv < CFG.ECON.MAX_LV, buyButtonText: '強化',
        customTitle: sm ? '枠' + (i + 1) + ' ' + sm.name + ' Lv' + slv + (slv < CFG.ECON.MAX_LV ? ' → Lv' + (slv + 1) + ' (' + Lv.cost(P, sm.id) + 'c)' : ' (MAX)') : '枠' + (i + 1) + ' : (空)',
        description: sm ? Lv.effectText(sm, slv) + '\n威力+' + (CFG.ECON.LV_POWER * 100) + '% / CT-' + (CFG.ECON.LV_CT * 100) + '% / 魔法の効果時間+' + (CFG.ECON.LV_DUR * 100) + '% (Lvごと)\n' + coinLine : '技を編成してください'
      });
    }
    var cand = P.moves.filter(function (m) { return !Lv.isMax(P, m); });
    cand.sort(function (a, b) { return RANK_ORDER.indexOf(Moves.byId[b].rank) - RANK_ORDER.indexOf(Moves.byId[a].rank); });
    put(C.up, 'u_any', {
      image: img, customTitle: '所持技から選んで強化 (' + cand.length + '技)', sortPriority: 50, canBuy: cand.length > 0, buyButtonText: '強化',
      description: '強化できる技(最大Lv未満)の一覧。' + coinLine + '\n費用 = ランク基本額(C100/B200/A400/S800/SS1500) × 現在Lv',
      userInput: { type: 'dropdown', dropdownOptions: cand.length ? cand.slice(0, 70).map(function (m) { return UI.lvLabel(P, m); }) : ['(強化できる技なし)'] }
    });
  }

  if (!only || only === C.stats) {
    var pool = StatUtil.pool(P.stats);
    for (i = 0; i < STAT_KEYS.length; i++) {
      k = STAT_KEYS[i];
      put(C.stats, 'stat_' + k, {
        image: img, customTitle: STAT_LABEL[k] + ' : ' + P.stats[k], sortPriority: 100 - i, canBuy: true,
        buyButtonText: '増減する',
        description: STAT_HELP[k] + '\n残りプール ' + pool + 'pt / 合計' + CFG.STAT_TOTAL + 'pt (1つ最大' + CFG.STAT_MAX + ')\n' +
          '↓ 増減量(+で増やす / -で減らす)を選んで「増減する」。減らした分はプールに戻り、他へ振れる' + gate,
        userInput: { type: 'dropdown', dropdownOptions: UI.STEP_OPTS }
      });
    }
    put(C.stats, 'stat_preset', {
      image: img, customTitle: 'プリセット', sortPriority: 50, canBuy: true, buyButtonText: '適用',
      description: '6つの配分をまとめて切り替え\n現在: ' + STAT_KEYS.map(function (x) { return STAT_LABEL[x] + P.stats[x]; }).join(' ') + gate,
      userInput: { type: 'dropdown', dropdownOptions: Object.keys(STAT_PRESETS).map(function (n) { return SHOP_PRESET_LABEL[n]; }) }
    });
  }

  if (!only || only === C.moves) {
    /* 500技ぶんの選択肢は一度に送れないので、タイプで絞ったリスト(最大50技)から選ぶ */
    var ft = TYPE_BY_ID[P.ui.mvType] ? P.ui.mvType : P.type;
    var fl = P.moves.map(function (mid) { return Moves.byId[mid]; }).filter(function (m) { return m && m.type === ft; });
    fl.sort(function (a, b) { return RANK_ORDER.indexOf(b.rank) - RANK_ORDER.indexOf(a.rank); });
    var opts = fl.map(UI.moveLabel);
    put(C.moves, 'slot_filter', {
      image: img, customTitle: '① 表示するタイプ : ' + TYPE_BY_ID[ft].name + ' (所持' + fl.length + '/' + Moves.ofType(ft).length + '技)', sortPriority: 110, canBuy: true, buyButtonText: '切替',
      description: '下の各枠の選択肢に出す技のタイプを選ぶ(所持技はランクの高い順)。別タイプの技も装備できる',
      userInput: { type: 'dropdown', dropdownOptions: TYPES.map(function (t) { return t.name; }) }
    });
    for (i = 0; i < CFG.SKILL_SLOTS; i++) {
      var mv = P.slots[i] ? Moves.byId[P.slots[i]] : null;
      put(C.moves, 'slot_' + i, {
        image: img, customTitle: '② 枠' + (i + 1) + ' : ' + (mv ? mv.name + ' [' + mv.rank + '] Lv' + Lv.get(P, mv.id) : '(空)'), sortPriority: 100 - i, canBuy: opts.length > 0,
        buyButtonText: '装備',
        description: (mv ? moveLine(mv) + '\n' + mv.desc : '技が未設定') + '\n↓ ' + TYPE_BY_ID[ft].name + 'タイプの所持技から選んで「装備」(同じ技が他の枠にあれば入れ替え)' + gate,
        userInput: { type: 'dropdown', dropdownOptions: opts.length ? opts : ['(このタイプの所持技なし)'] }
      });
    }
    put(C.moves, 'slot_default', {
      image: img, customTitle: 'タイプ標準の5技に戻す', sortPriority: 10, canBuy: true, buyButtonText: '実行',
      description: TYPE_BY_ID[P.type].name + 'タイプの標準編成にリセット' + gate
    });
  }

  if (!only || only === C.type) {
    var T = TYPE_BY_ID[P.type];
    put(C.type, 'type_sel', {
      image: img, customTitle: 'タイプ : ' + T.name, sortPriority: 100, canBuy: true, buyButtonText: '決定',
      description: '現在のパッシブ【' + T.passive.name + '】' + T.passive.desc + '\nタイプ一致の技は威力1.5倍。変更すると技の編成もそのタイプの標準になる\n※ ロビーでのみ変更できます',
      userInput: { type: 'dropdown', dropdownOptions: TYPES.map(UI._typeLabel) }
    });
  }

  if (!only || only === C.info) {
    put(C.info, 'info_status', { image: img, customTitle: '現在の状態をチャットに表示', sortPriority: 100, canBuy: true, buyButtonText: '表示',
      description: 'タイプ・ステータス・5枠の技を表示' });
    put(C.info, 'info_save', { image: img, customTitle: 'セーブコードを表示', sortPriority: 90, canBuy: true, buyButtonText: '表示',
      description: 'データは自動保存。念のため引き継ぎ用コードをチャットに表示' });
    put(C.info, 'info_help', { image: img, customTitle: '遊び方 / コマンド', sortPriority: 80, canBuy: true, buyButtonText: '表示', description: 'チャットにヘルプを表示' });
    if (CFG.TEST_MODE) {
      put(C.info, 'info_cd', { image: img, customTitle: '[テスト] CTを全てリセット', sortPriority: 10, canBuy: true, buyButtonText: '実行', description: '全技のクールタイムを0に' });
    }
  }
};

/* 購入(=決定)時の処理。結果はショップ画面上にメッセージ表示 */
UI.shopBought = function (id, cat, key, item, input) {
  var P = Players[id];
  if (!P) return;
  var C = CFG.SHOP.CAT, res = null, text = String(input === undefined || input === null ? '' : input).trim(), i, k;

  if (cat === C.battle) {
    if (key === 'b_ranked') {
      if (P.queued) { Mode.cancelQueue(P); res = 'マッチングを取り消した'; }
      else if (Mode.enterQueue(P)) res = 'ランクマッチの待機を開始(相手が見つかると自動で転送)';
      else res = '参加できません';
    }
    else if (key === 'b_brawl') res = Mode.joinBrawl(P) ? '大乱闘に参加！' : '参加できません';
    else if (key === 'b_col') res = Mode.startColosseum(P) ? 'コロシアム開始！' : '開始できません';
    else if (key === 'b_dummy') { Mode.toPractice(P); res = '練習場へ移動'; }
    else if (key === 'b_lobby') {
      if (P.mode === 'ranked' && P.match && P.match.state !== 'done') res = 'ランクマッチ中です。ホットバー7番を2回押すと降参できます';
      else { var had = !!P.col; Game.toLobby(id); res = had ? 'コロシアムを退出(コインと記録はそのまま)' : 'ロビーへ戻った'; }
    }
    UI.shopBuild(P, C.battle);
  }
  else if (cat === C.gacha) {
    var kd = key.slice(2), ten = text.indexOf('10連') === 0;
    var gr = Gacha.pull(P, kd, ten ? 10 : 1);
    if (!gr.ok) res = gr.msg;
    else { res = Gacha.announce(P, gr); UI.shopBuild(P, C.moves); if (P.ui.mode === 'battle') UI.renderBattle(P); }
    UI.shopBuild(P, C.gacha); UI.shopBuild(P, C.up);
  }
  else if (cat === C.up) {
    var umid = null;
    if (key.indexOf('u_slot_') === 0) umid = P.slots[parseInt(key.slice(7), 10)];
    else if (key === 'u_any') {
      for (i = 0; i < P.moves.length; i++) if (!Lv.isMax(P, P.moves[i]) && UI.lvLabel(P, P.moves[i]) === text) umid = P.moves[i];
    }
    if (!umid) res = '強化する技を選んでください';
    else { var ur = Lv.up(P, umid); res = ur.msg; if (ur.ok) A.fly(id, 'Lv' + Lv.get(P, umid) + ' ' + Moves.byId[umid].name, TYPE_BY_ID[Moves.byId[umid].type].color, 1200); }
    UI.shopBuild(P, C.up); UI.shopBuild(P, C.gacha); UI.shopBuild(P, C.moves);
    if (P.ui.mode === 'battle') UI.renderBattle(P);
  }
  else if (cat === C.stats) {
    if (!UI.editOk(id, 'ステータス変更')) res = 'ロビーで変更してください';
    else if (key === 'stat_preset') {
      var pn = text.split(':')[0].trim();
      if (StatUtil.applyPreset(P.stats, pn)) res = 'プリセット「' + pn + '」を適用';
      else res = 'プリセットを選んでください';
    } else if (key.indexOf('stat_') === 0) {
      k = key.slice(5);
      if (STAT_KEYS.indexOf(k) < 0) res = '不明なステータス';
      else if (!/^[+-]\d+$/.test(text)) res = '増減量(+1〜+50 / -1〜-50)を選んでください';
      else {
        var n = parseInt(text, 10);
        var d = StatUtil.add(P.stats, k, n);
        res = STAT_LABEL[k] + ' = ' + P.stats[k] + (d === 0 ? '（変化なし: 残りプール不足か上下限）' : '') + ' / 残りプール ' + StatUtil.pool(P.stats);
      }
    }
    Eng.applyEffects(id);
    UI.shopBuild(P, C.stats);
  }
  else if (cat === C.moves) {
    if (key === 'slot_filter') {
      var ftid = null;
      TYPES.forEach(function (T) { if (T.name === text) ftid = T.id; });
      if (ftid) { P.ui.mvType = ftid; res = TYPE_BY_ID[ftid].name + 'タイプの技を表示'; } else res = 'タイプを選んでください';
    }
    else if (!UI.editOk(id, '技の編成')) res = 'ロビーで変更してください';
    else if (key === 'slot_default') { Loadout.setDefault(P); res = '標準編成に戻した'; }
    else if (key.indexOf('slot_') === 0) {
      var slot = parseInt(key.slice(5), 10), found = null;
      for (i = 0; i < P.moves.length; i++) if (UI.moveLabel(Moves.byId[P.moves[i]]) === text) found = P.moves[i];
      if (!found) res = '技をリストから選んでください';
      else if (Loadout.equip(P, slot, found)) res = '枠' + (slot + 1) + ' に ' + Moves.byId[found].name + ' を装備';
    }
    UI.shopBuild(P, C.moves);
    if (P.ui.mode === 'battle') UI.renderBattle(P);
  }
  else if (cat === C.type) {
    var tid = null;
    TYPES.forEach(function (T) { if (UI._typeLabel(T) === text) tid = T.id; });
    if (!Game.inLobby(id)) res = 'タイプ変更はロビーでのみ可能';
    else if (!tid) res = 'タイプを選んでください';
    else { UI.setType(P, tid); res = TYPE_BY_ID[tid].name + 'タイプに決定'; }
    UI.shopBuild(P);
    if (P.ui.mode === 'battle') UI.renderBattle(P);
  }
  else if (cat === C.info) {
    if (key === 'info_status') { UI.printStatus(id); res = 'チャットに表示した'; }
    else if (key === 'info_save') { UI.printSave(id); res = 'セーブコードをチャットに表示した'; }
    else if (key === 'info_help') { UI.printHelp(id); res = 'チャットに表示した'; }
    else if (key === 'info_cd' && CFG.TEST_MODE) { P.cd = {}; UI.render(P); res = 'CTをリセット'; }
  }
  if (res) { A.shopInfo(id, res); A.msg(id, '[メニュー] ' + res, '#cfe8ff'); }
  Store.touch(P);
};
