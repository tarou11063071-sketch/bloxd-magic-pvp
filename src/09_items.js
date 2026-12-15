// ==================================================
// 09_items.js
// The 16 board items (max 3 held). All are used before hitting the
// dice (right click while the dice spins), except the passive key
// which opens locked doors when you pass them.
// target: "rival" (any other player), "rivalItems", "rivalCoins"
// ==================================================
BP.ITEMS = [
  { key: "mushroom",  price: 3,  abbr: "KN", weight: 5 },
  { key: "double",    price: 8,  abbr: "2D", weight: 4 },
  { key: "triple",    price: 14, abbr: "3D", weight: 2 },
  { key: "custom",    price: 10, abbr: "CD", weight: 2 },
  { key: "cursed",    price: 5,  abbr: "CR", weight: 3, target: "rival" },
  { key: "pipe",      price: 20, abbr: "GP", weight: 1 },
  { key: "warp",      price: 5,  abbr: "WB", weight: 3 },
  { key: "teleport",  price: 7,  abbr: "TP", weight: 3, target: "rival" },
  { key: "bell",      price: 10, abbr: "BL", weight: 2 },
  { key: "boocall",   price: 15, abbr: "BO", weight: 2 },
  { key: "steal",     price: 8,  abbr: "IS", weight: 2, target: "rivalItems" },
  { key: "coin_trap", price: 6,  abbr: "CT", weight: 3 },
  { key: "half_trap", price: 10, abbr: "HT", weight: 2 },
  { key: "key",       price: 5,  abbr: "KY", weight: 3, passive: true },
  { key: "duel",      price: 6,  abbr: "DG", weight: 2, target: "rivalCoins" },
  { key: "bag",       price: 15, abbr: "BG", weight: 1 }
];

BP.Items = {
  def: function (key) {
    for (var i = 0; i < BP.ITEMS.length; i++) if (BP.ITEMS[i].key === key) return BP.ITEMS[i];
    return BP.ITEMS[0];
  },
  nameFn: function (key) { return function (lang) { return BP.itemName(lang, key); }; },
  random: function (exclude) {
    var list = BP.ITEMS.filter(function (it) { return it.key !== exclude; }), sum = 0, i;
    for (i = 0; i < list.length; i++) sum += list[i].weight;
    var r = Math.random() * sum;
    for (i = 0; i < list.length; i++) { r -= list[i].weight; if (r < 0) return list[i].key; }
    return list[0].key;
  },
  give: function (slot, key) {
    if (slot.items.length >= BP.CFG.MAX_ITEMS) return false;
    slot.items.push(key);
    return true;
  },
  // valid targets for an item
  targets: function (slot, key) {
    var t = this.def(key).target, R = BP.Game.rivals(slot);
    if (t === "rivalItems") return R.filter(function (s) { return s.items.length > 0; });
    if (t === "rivalCoins") return R.filter(function (s) { return s.coins > 0; });
    return R;
  },
  usable: function (slot, key) {
    var d = this.def(key);
    if (d.passive) return false;
    if (d.target && !this.targets(slot, key).length) return false;
    return true;
  },
  // Request to use an item during the dice phase. Humans pick targets /
  // values in menus; CPUs pass them in. Returns true when accepted.
  use: function (slot, key, target) {
    var a = BP.Dice.a, self = this;
    if (!a || a.slot !== slot || !a.rolling || a.itemUsed || a.busy || slot.items.indexOf(key) < 0 || !this.usable(slot, key)) return false;
    var d = this.def(key);
    if (key === "custom" && target === undefined) {
      if (slot.cpu) target = BP.AI.customValue(slot);
      else {
        var nums = [];
        for (var n = 1; n <= 10; n++) nums.push({ v: n, label: function (nn) { return function () { return String(nn); }; }(n) });
        nums.push({ v: 0, label: ["opt_cancel"] });
        BP.Menu.open(slot, {
          title: ["menu_custom"], opts: nums, def: 0,
          cpu: function () { return BP.AI.customValue(slot); },
          onPick: function (v) { if (v) self.apply(slot, key, v); }
        });
        return true;
      }
    }
    if (d.target && !target) {
      var cand = this.targets(slot, key);
      if (slot.cpu) target = BP.AI.itemTarget(slot, key, cand);
      else {
        var opts = cand.map(function (s) { return { v: s.idx, label: BP.Game.label(s) }; });
        opts.push({ v: -1, label: ["opt_cancel"] });
        BP.Menu.open(slot, {
          title: ["menu_target", [this.nameFn(key)]], opts: opts, def: 0,
          cpu: function () { return BP.AI.itemTarget(slot, key, cand).idx; },
          onPick: function (v) { if (v >= 0) self.apply(slot, key, BP.G.slots[v]); }
        });
        return true;
      }
    }
    this.apply(slot, key, target);
    return true;
  },

  apply: function (slot, key, target) {
    var a = BP.Dice.a, B = BP.Board, G = BP.G, self = this;
    var at = slot.items.indexOf(key);
    if (!a || a.slot !== slot || !a.rolling || a.itemUsed || at < 0) return;
    slot.items.splice(at, 1);
    a.itemUsed = true;
    slot.itemsUsed++;
    var lab = BP.Game.label(slot);
    BP.UI.sayAll("item_used", [lab, this.nameFn(key)], "#ffe066");
    BP.Game.mark();
    var busy = function () { a.busy = true; };
    var free = function () { a.busy = false; BP.Game.mark(); };

    if (key === "mushroom") a.bonus += 3;
    else if (key === "double") a.n = 2;
    else if (key === "triple") a.n = 3;
    else if (key === "custom") { a.fixed = BP.clamp(target || 6, 1, 10); BP.UI.sayAll("it_custom_set", [lab, a.fixed], "#ffe066"); }
    else if (key === "cursed") {
      target.cursed = true;
      BP.UI.sayAll("it_cursed_on", [lab, BP.Game.label(target)], "#c080ff");
    } else if (key === "pipe") {
      var stars = B.starTiles(), st = BP.pick(stars), before = [];
      B.ins[st].forEach(function (lk) { if (!lk.lock && B.linkOpen(lk) && lk.a !== st) before.push(lk.a); });
      if (before.length) {
        BP.Game.warp(slot, BP.pick(before));
        BP.UI.sayAll("it_pipe_go", [lab], "#ffe066");
      }
    } else if (key === "warp") {
      var o = BP.pick(BP.Game.rivals(slot)), t = slot.tile;
      slot.tile = o.tile; o.tile = t;
      BP.Game.placePiece(o);
      BP.Game.warp(slot, slot.tile);
      BP.UI.sayAll("it_warp_go", [lab, BP.Game.label(o)], "#ffe066");
    } else if (key === "teleport") {
      BP.Game.warp(slot, target.tile);
      BP.UI.sayAll("it_tp_go", [lab, BP.Game.label(target)], "#ffe066");
    } else if (key === "bell") {
      B.placeStars();
      BP.UI.sayAll("it_bell_go", [], "#ffe066");
      BP.Cam.focusTurn(slot);
    } else if (key === "boocall") {
      busy();
      BP.Events.boo(slot, free);
    } else if (key === "steal") {
      var it = BP.pick(target.items);
      target.items.splice(target.items.indexOf(it), 1);
      this.give(slot, it);
      BP.UI.sayAll("it_steal_go", [lab, BP.Game.label(target), this.nameFn(it)], "#ffe066");
    } else if (key === "coin_trap" || key === "half_trap") {
      B.setTrap(slot.tile, slot.idx, key);
      BP.UI.sayAll("it_trap_set", [lab, this.nameFn(key)], "#ffe066");
    } else if (key === "duel") {
      busy();
      var r1 = BP.rand(1, 10), r2 = BP.rand(1, 10);
      while (r2 === r1) r2 = BP.rand(1, 10);
      BP.UI.sayAll("it_duel_start", [lab, BP.Game.label(target)], "#ffa040");
      BP.Roulette.spin("roulette_duel", ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], function () {
        var win = r1 > r2 ? slot : target, lose = win === slot ? target : slot;
        var n = BP.Game.transfer(lose, win, 10);
        BP.UI.sayAll("it_duel_end", [lab, r1, BP.Game.label(target), r2, BP.Game.label(win), n], "#ffa040");
        BP.Sched.after(1000, free);
      }, r1 - 1);
    } else if (key === "bag") {
      while (slot.items.length < BP.CFG.MAX_ITEMS) slot.items.push(this.random("bag"));
      BP.UI.sayAll("it_bag_go", [lab], "#ffe066");
    }
  },

  // right click during the dice: choose an item
  openMenu: function (slot) {
    var a = BP.Dice.a, self = this;
    if (!a || a.slot !== slot || a.itemUsed || a.busy || !slot.items.length) return;
    var opts = [];
    slot.items.forEach(function (k) {
      opts.push({ v: k, label: function (lang) { return BP.itemName(lang, k) + (self.usable(slot, k) ? "" : " " + BP.tl(lang, "item_cannot")); } });
    });
    opts.push({ label: ["opt_cancel"], v: null });
    BP.Menu.open(slot, {
      title: ["menu_items"], opts: opts, def: opts.length - 1,
      cpu: function () { return null; },
      onPick: function (v) {
        if (!v) return;
        if (!self.usable(slot, v)) { if (!slot.cpu) BP.UI.chat(slot.pid, BP.t(slot.pid, "item_cannot_msg"), "#ffb060"); return; }
        self.use(slot, v);
      }
    });
  }
};
