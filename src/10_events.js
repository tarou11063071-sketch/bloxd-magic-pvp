// ==================================================
// 10_events.js
// Tile events.
// Pass events (no move used): star (real / fake), shop, Boo point,
//   stage stops (station, cannon) via the stage gimmick.
// Landing: blue, red, lucky, bad, item, happening (stage gimmick),
//   demon king, chance, VS, slot (casino), traps placed by items.
// ==================================================
BP.Events = {
  // ---------------- passing ----------------
  pass: function (slot, tile, cont) {
    var self = this, B = BP.Board;
    var rest = function () {
      var kind = B.kindAt(tile);
      if (kind === "shop") self.shopOffer(slot, cont);
      else if (B.isBoo(tile)) self.boo(slot, cont);
      else if (!BP.gim("pass", slot, tile, cont)) cont();
    };
    var star = B.starAt(tile);
    if (star) this.starOffer(slot, star, rest);
    else rest();
  },

  starOffer: function (slot, star, cont) {
    var price = BP.Game.starPrice(), lab = BP.Game.label(slot);
    if (star.fake) {
      var n = -BP.Game.addCoins(slot, -10);
      BP.UI.bigAll("fake_star", []);
      BP.UI.sayAll("fake_star_info", [lab, n], "#ff8040");
      BP.Sched.after(1300, function () { BP.Board.moveStar(star); BP.Sched.after(900, cont); });
      return;
    }
    if (slot.coins < price) {
      BP.UI.sayAll("star_short", [lab, price], "#ffb060");
      BP.Sched.after(900, cont);
      return;
    }
    BP.Menu.open(slot, {
      title: ["menu_star", [price]], opts: [{ label: ["opt_buy"], v: true }, { label: ["opt_skip"], v: false }],
      cpu: function () { return BP.AI.buyStar(slot); },
      onPick: function (yes) {
        if (!yes) { BP.Sched.after(300, cont); return; }
        BP.Game.addCoins(slot, -price);
        slot.stars++;
        BP.UI.sayAll("star_got", [lab, slot.stars], "#ffe066");
        BP.UI.bigAll("star_got_big", [lab]);
        BP.Sched.after(1400, function () {
          BP.Board.placeStars();
          BP.UI.sayAll("star_moved", [], "#ffe680");
          BP.Sched.after(1200, cont);
        });
      }
    });
  },

  shopOffer: function (slot, cont) {
    var lab = BP.Game.label(slot);
    if (slot.items.length >= BP.CFG.MAX_ITEMS) { if (!slot.cpu) BP.UI.chat(slot.pid, BP.t(slot.pid, "shop_full"), "#ffb060"); cont(); return; }
    var half = slot.halfShop;
    var stock = BP.shuffle(BP.ITEMS).slice(0, BP.CFG.SHOP_STOCK).map(function (it) {
      return { key: it.key, price: half ? Math.ceil(it.price / 2) : it.price };
    });
    var can = stock.filter(function (it) { return it.price <= slot.coins; });
    if (!can.length) { if (!slot.cpu) BP.UI.chat(slot.pid, BP.t(slot.pid, "shop_poor"), "#ffb060"); cont(); return; }
    var opts = can.map(function (it) {
      return { v: it.key, label: function (lang) { return BP.itemName(lang, it.key) + " " + it.price + BP.tl(lang, "coin_unit"); } };
    });
    opts.push({ label: ["opt_leave"], v: null });
    BP.Menu.open(slot, {
      title: [half ? "menu_shop_half" : "menu_shop", [slot.coins]], opts: opts, def: opts.length - 1,
      cpu: function () { return BP.AI.shop(slot, can); },
      onPick: function (k) {
        if (k) {
          var it = can.filter(function (x) { return x.key === k; })[0];
          if (it && slot.coins >= it.price && BP.Items.give(slot, k)) {
            BP.Game.addCoins(slot, -it.price);
            slot.halfShop = false;
            BP.UI.sayAll("shop_bought", [lab, BP.Items.nameFn(k)], "#80e0ff");
          }
        }
        BP.Sched.after(400, cont);
      }
    });
  },

  // Boo: steal coins for free, or a star for 50 coins.
  boo: function (slot, cont) {
    var R = BP.Game.rivals(slot), price = BP.CFG.BOO_STAR_PRICE;
    var coinT = R.filter(function (s) { return s.coins > 0; });
    var starT = slot.coins >= price ? R.filter(function (s) { return s.stars > 0; }) : [];
    if (!coinT.length && !starT.length) { cont(); return; }
    BP.UI.sayAll("boo_appear", [BP.Game.label(slot)], "#e0e0ff");
    var opts = [];
    if (coinT.length) opts.push({ v: "coins", label: ["opt_boo_coins"] });
    if (starT.length) opts.push({ v: "star", label: ["opt_boo_star", [price]] });
    opts.push({ v: null, label: ["opt_skip"] });
    var plan = slot.cpu ? BP.AI.boo(slot, coinT, starT) : null;
    BP.Menu.open(slot, {
      title: ["menu_boo"], opts: opts, def: 0,
      cpu: function () { return plan ? plan.mode : null; },
      onPick: function (mode) {
        if (!mode) { cont(); return; }
        var cand = mode === "star" ? starT : coinT;
        BP.Menu.open(slot, {
          title: ["menu_boo_target"], def: 0,
          opts: cand.map(function (s) { return { v: s.idx, label: BP.Game.label(s) }; }),
          cpu: function () { return (plan && plan.target ? plan.target : cand[0]).idx; },
          onPick: function (ti) { BP.Events.booSteal(slot, mode, BP.G.slots[ti], cont); }
        });
      }
    });
  },
  booSteal: function (slot, mode, target, cont) {
    var lab = BP.Game.label(slot), tl = BP.Game.label(target);
    if (mode === "star" && target.stars > 0 && slot.coins >= BP.CFG.BOO_STAR_PRICE) {
      BP.Game.addCoins(slot, -BP.CFG.BOO_STAR_PRICE);
      target.stars--; slot.stars++;
      BP.UI.bigAll("boo_star_big", [lab]);
      BP.UI.sayAll("boo_star", [lab, tl], "#e0e0ff");
    } else {
      var n = BP.Game.transfer(target, slot, BP.rand(5, 15));
      BP.UI.sayAll("boo_coins", [lab, tl, n], "#e0e0ff");
    }
    BP.Sched.after(1400, cont);
  },

  // ---------------- landing ----------------
  land: function (slot, done) {
    var self = this, B = BP.Board, kind = B.kindAt(slot.tile);
    BP.G.sub = ["sub_landed", [function (l) { return BP.tileName(l, kind); }, function (l) { return BP.tileDesc(l, kind); }]];
    BP.gim("anyLand", slot);
    var go = function () { self.landKind(slot, kind, done); };
    var tr = B.traps[slot.tile];
    if (tr && tr.owner !== slot.idx) {
      B.takeTrap(slot.tile);
      var owner = BP.G.slots[tr.owner];
      var n = BP.Game.transfer(slot, owner, tr.type === "coin_trap" ? 10 : Math.floor(slot.coins / 2));
      BP.UI.bigAll("trap_hit", []);
      BP.UI.sayAll("trap_hit_info", [BP.Game.label(slot), BP.Items.nameFn(tr.type), BP.Game.label(owner), n], "#ff8080");
      BP.Sched.after(1400, go);
    } else go();
  },

  landKind: function (slot, kind, done) {
    var mult = BP.Game.isLastTurns() ? 2 : 1, lab = BP.Game.label(slot), n;
    if (kind === "blue" || kind === "start") {
      n = BP.Game.addCoins(slot, BP.CFG.BLUE_COINS * mult);
      BP.UI.sayAll("ev_blue", [lab, n], "#80b0ff");
      BP.Game.bigTo(slot, "coins_plus", [n]);
      done();
    } else if (kind === "red") {
      n = -BP.Game.addCoins(slot, -BP.CFG.RED_COINS * mult);
      BP.UI.sayAll("ev_red", [lab, n], "#ff8080");
      BP.Game.bigTo(slot, "coins_minus", [n]);
      done();
    } else if (kind === "item") {
      var key = BP.Items.random();
      if (BP.Items.give(slot, key)) BP.UI.sayAll("ev_item", [lab, BP.Items.nameFn(key)], "#ffe066");
      else { n = BP.Game.addCoins(slot, 3); BP.UI.sayAll("ev_item_full", [lab, n], "#ffe066"); }
      done();
    } else if (kind === "lucky") this.lucky(slot, done);
    else if (kind === "bad") this.bad(slot, done);
    else if (kind === "happen") {
      slot.happenCount++;
      BP.UI.bigAll("hp_title", []);
      var st = BP.Board.stage;
      BP.Sched.after(1000, function () {
        if (st.gimmick && st.gimmick.happen) BP.gim("happen", slot, done);
        else { BP.G.slots.forEach(function (s) { BP.Game.addCoins(s, 3); }); BP.UI.sayAll("gd_hp_fountain", [], "#80ff80"); BP.Sched.after(1200, done); }
      });
    } else if (kind === "demon") this.demon(slot, done);
    else if (kind === "chance") this.chance(slot, done);
    else if (kind === "vs") this.vs(slot, done);
    else if (!BP.gim("land", slot, kind, done)) done();
  },

  // Lucky: coins +7..12 / random item / next shop half price
  lucky: function (slot, done) {
    var lab = BP.Game.label(slot);
    BP.UI.bigAll("lk_title", []);
    var opts = ["lk_coins", "lk_item", "lk_half"];
    BP.Roulette.spin("lk_title", opts.map(function (k) { return function (l) { return BP.tl(l, k); }; }), function (i) {
      if (i === 0) { var n = BP.Game.addCoins(slot, BP.rand(7, 12)); BP.UI.sayAll("lk_coins_r", [lab, n], "#9cff7a"); }
      else if (i === 1) {
        var key = BP.Items.random();
        if (BP.Items.give(slot, key)) BP.UI.sayAll("ev_item", [lab, BP.Items.nameFn(key)], "#9cff7a");
        else { var m = BP.Game.addCoins(slot, 7); BP.UI.sayAll("lk_coins_r", [lab, m], "#9cff7a"); }
      } else { slot.halfShop = true; BP.UI.sayAll("lk_half_r", [lab], "#9cff7a"); }
      BP.Sched.after(1200, done);
    });
  },

  // Bad: coins -5 / give 3 coins to someone / lose an item
  bad: function (slot, done) {
    var lab = BP.Game.label(slot);
    BP.UI.bigAll("bd_title", []);
    var opts = ["bd_lose", "bd_give", "bd_item"];
    BP.Roulette.spin("bd_title", opts.map(function (k) { return function (l) { return BP.tl(l, k); }; }), function (i) {
      var n;
      if (i === 1) {
        var to = BP.pick(BP.Game.rivals(slot));
        n = BP.Game.transfer(slot, to, 3);
        BP.UI.sayAll("bd_give_r", [lab, BP.Game.label(to), n], "#ff8080");
      } else if (i === 2 && slot.items.length) {
        var it = slot.items.splice(BP.rand(0, slot.items.length - 1), 1)[0];
        BP.UI.sayAll("bd_item_r", [lab, BP.Items.nameFn(it)], "#ff8080");
      } else {
        n = -BP.Game.addCoins(slot, -5);
        BP.UI.sayAll("bd_lose_r", [lab, n], "#ff8080");
      }
      BP.Sched.after(1200, done);
    });
  },

  // Demon King: big chaos (amounts x2 at garden night)
  demon: function (slot, done) {
    var lab = BP.Game.label(slot), mult = BP.gim("demonMult") || 1, S = BP.G.slots;
    BP.UI.bigAll("dm_title", []);
    if (mult > 1) BP.UI.sayAll("dm_double", [], "#c06aff");
    var opts = ["dm_take", "dm_equal", "dm_items", "dm_tax", "dm_star"];
    BP.Roulette.spin("dm_title", opts.map(function (k) { return function (l) { return BP.tl(l, k); }; }), function (i) {
      var n;
      if (i === 0) {
        n = -BP.Game.addCoins(slot, -15 * mult);
        BP.UI.sayAll("dm_take_r", [lab, n], "#c06aff");
      } else if (i === 1) {
        var total = 0;
        S.forEach(function (s) { total += s.coins; });
        var each = Math.floor(total / S.length);
        S.forEach(function (s) { s.coins = each; if (each > s.maxCoins) s.maxCoins = each; });
        BP.UI.sayAll("dm_equal_r", [each], "#c06aff");
      } else if (i === 2) {
        S.forEach(function (s) { s.items = []; });
        BP.UI.sayAll("dm_items_r", [], "#c06aff");
      } else if (i === 3) {
        S.forEach(function (s) { BP.Game.addCoins(s, -5 * mult); });
        BP.UI.sayAll("dm_tax_r", [5 * mult], "#c06aff");
      } else {
        if (slot.stars > 0) { slot.stars--; BP.UI.sayAll("dm_star_r", [lab], "#c06aff"); }
        else { n = -BP.Game.addCoins(slot, -10 * mult); BP.UI.sayAll("dm_take_r", [lab, n], "#c06aff"); }
      }
      BP.Sched.after(1500, done);
    });
  },

  // Chance: roulette picks player A, player B and what happens between them
  chance: function (slot, done) {
    var S = BP.G.slots, labs = S.map(function (s) { return BP.Game.label(s); });
    BP.UI.bigAll("ch_title", []);
    var a = BP.rand(0, 3), b = BP.rand(0, 2);
    if (b >= a) b++;
    var kinds = ["ch_coin_swap", "ch_star_swap", "ch_give10", "ch_give20", "ch_give_star"];
    var kind = BP.rand(0, kinds.length - 1);
    BP.Roulette.spin("ch_left", labs, function () {
      BP.Roulette.spin("ch_right", labs, function () {
        BP.Roulette.spin("ch_what", kinds.map(function (k) { return function (l) { return BP.tl(l, k); }; }), function () {
          var A = S[a], B = S[b], t;
          if (kind === 0) { t = A.coins; A.coins = B.coins; B.coins = t; BP.Game.addCoins(A, 0); BP.Game.addCoins(B, 0); }
          else if (kind === 1) { t = A.stars; A.stars = B.stars; B.stars = t; }
          else if (kind === 2) BP.Game.transfer(A, B, 10);
          else if (kind === 3) BP.Game.transfer(A, B, 20);
          else if (A.stars > 0) { A.stars--; B.stars++; }
          BP.UI.bigAll("ch_done", []);
          BP.UI.sayAll(kinds[kind] + "_r", [labs[a], labs[b]], "#ff9ad0");
          BP.Sched.after(1600, done);
        }, kind);
      }, b);
    }, a);
  },

  // VS: everybody pays 5-10, minigame, winner takes all
  vs: function (slot, done) {
    BP.UI.bigAll("vs_title", []);
    var amounts = [5, 6, 7, 8, 9, 10];
    BP.Roulette.spin("vs_title", amounts.map(String), function (i) {
      var pot = 0;
      BP.G.slots.forEach(function (s) { pot += -BP.Game.addCoins(s, -amounts[i]); });
      BP.UI.sayAll("vs_pot", [amounts[i], pot], "#ffa040");
      BP.Sched.after(1000, function () { BP.MG.run(done, { pot: Math.max(pot, 1) }); });
    });
  }
};
