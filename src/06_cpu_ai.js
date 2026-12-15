// ==================================================
// 06_cpu_ai.js
// CPU brain: character pick, item use (all 16), branch choice
// (incl. key doors), star, shop, Boo, warps, mini game behaviour.
// ==================================================
BP.AI = {
  think: function () { return BP.rand(BP.CFG.CPU_THINK_MS[0], BP.CFG.CPU_THINK_MS[1]); },

  pickChar: function (used) {
    var free = BP.CHARS.filter(function (c) { return !used[c.key]; });
    return (free.length ? BP.pick(free) : BP.pick(BP.CHARS)).key;
  },

  sd: function (tile) { return BP.Board.starDist(tile); },
  has: function (slot, k) { return slot.items.indexOf(k) >= 0; },
  canBuy: function (slot) { return slot.coins >= BP.Game.starPrice(); },

  // Branch: route closest to the star. A key door is taken only when it
  // saves at least 2 spaces. choices: [{to, lock}] -> index
  branch: function (slot, choices) {
    var best = [], bd = 1e9, self = this;
    choices.forEach(function (c, i) {
      var d = self.sd(c.to) + (c.lock ? 2 : 0);
      if (d < bd) { bd = d; best = [i]; } else if (d === bd) best.push(i);
    });
    return BP.pick(best.length ? best : [0]);
  },

  buyStar: function (slot) { return this.canBuy(slot); },

  // worth warping to tile (cannon / train)?
  warpWorth: function (slot, tile) { return this.sd(tile) + 3 < this.sd(slot.tile); },
  pickWarp: function (slot, tiles) {
    var self = this, best = -1, bd = this.sd(slot.tile) - 3;
    tiles.forEach(function (t) { var d = self.sd(t); if (d < bd) { bd = d; best = t; } });
    return best;
  },

  // The most dangerous rival: most stars, then coins, then closest to a star.
  leader: function (slot, list) {
    var self = this;
    return (list || BP.Game.rivals(slot)).slice().sort(function (a, b) {
      return (b.stars - a.stars) || (b.coins - a.coins) || (self.sd(a.tile) - self.sd(b.tile));
    })[0];
  },
  itemTarget: function (slot, key, cand) {
    if (key === "teleport") {
      var self = this;
      return cand.slice().sort(function (a, b) { return self.sd(a.tile) - self.sd(b.tile); })[0];
    }
    if (key === "steal") return cand.slice().sort(function (a, b) { return b.items.length - a.items.length; })[0];
    if (key === "duel") return cand.slice().sort(function (a, b) { return b.coins - a.coins; })[0];
    return this.leader(slot, cand);
  },
  customValue: function (slot) {
    var d = this.sd(slot.tile);
    return (d >= 1 && d <= 10 && this.canBuy(slot)) ? d : 10;
  },

  // Item to use before the dice: { key, target } or null.
  useItem: function (slot) {
    if (!slot.items.length) return null;
    var self = this, has = function (k) { return self.has(slot, k) && BP.Items.usable(slot, k); };
    var d = this.sd(slot.tile), rich = this.canBuy(slot), R = BP.Game.rivals(slot);
    var plan = function (k, t) { return { key: k, target: t }; };
    if (has("pipe") && rich && d > 3) return plan("pipe");
    if (has("custom") && rich && d >= 1 && d <= 10) return plan("custom", d);
    if (has("boocall") && ((slot.coins >= BP.CFG.BOO_STAR_PRICE && R.some(function (s) { return s.stars > 0; })) || R.some(function (s) { return s.coins >= 15; }))) return plan("boocall");
    if (has("bell") && d > 12 && R.some(function (s) { return self.sd(s.tile) <= 4; })) return plan("bell");
    if (has("teleport") && rich) {
      var near = this.itemTarget(slot, "teleport", BP.Items.targets(slot, "teleport"));
      if (near && this.sd(near.tile) + 4 < d) return plan("teleport", near);
    }
    if (has("warp") && R.reduce(function (m, s) { return Math.min(m, self.sd(s.tile)); }, 99) + 6 < d && rich) return plan("warp");
    if (rich) {
      if (has("triple") && d >= 9) return plan("triple");
      if (has("double") && d >= 5) return plan("double");
      if (has("mushroom") && d >= 2 && d <= 9) return plan("mushroom");
    }
    if (has("cursed")) {
      var lead = this.leader(slot);
      if (lead && this.sd(lead.tile) <= 8) return plan("cursed", lead);
    }
    if (has("steal") && BP.Items.targets(slot, "steal").some(function (s) { return s.items.length >= 2; })) return plan("steal");
    if (has("duel") && R.some(function (s) { return s.coins >= 15; }) && Math.random() < 0.5) return plan("duel");
    if (has("bag") && slot.items.length === 1) return plan("bag");
    if (has("coin_trap") && Math.random() < 0.4) return plan("coin_trap");
    if (has("half_trap") && Math.random() < 0.3) return plan("half_trap");
    // inventory full: spend something to make room
    if (slot.items.length >= BP.CFG.MAX_ITEMS) {
      var spend = ["double", "mushroom", "triple", "coin_trap", "half_trap", "cursed", "duel", "bag"];
      for (var i = 0; i < spend.length; i++) if (has(spend[i])) {
        var t = BP.Items.def(spend[i]).target ? this.itemTarget(slot, spend[i], BP.Items.targets(slot, spend[i])) : undefined;
        return plan(spend[i], t);
      }
    }
    if (BP.Game.isLastTurns() && (has("triple") || has("double"))) return plan(has("triple") ? "triple" : "double");
    return null;
  },

  // Shop: keep enough for the star; prefer strong items. stock: [{key, price}]
  shop: function (slot, stock) {
    if (slot.items.length >= BP.CFG.MAX_ITEMS || !stock.length) return null;
    var pref = ["pipe", "boocall", "triple", "custom", "double", "key", "teleport", "bell", "mushroom", "steal", "duel", "cursed", "coin_trap", "half_trap", "warp", "bag"];
    var sp = BP.Game.starPrice();
    for (var i = 0; i < pref.length; i++) {
      var it = stock.filter(function (x) { return x.key === pref[i]; })[0];
      if (!it) continue;
      var after = slot.coins - it.price;
      if (after >= sp) return it.key;
      if (slot.coins < sp - 8 && it.price <= 6 && Math.random() < 0.5) return it.key;
    }
    return null;
  },

  // Boo: star if affordable, else coins from the richest
  boo: function (slot, coinT, starT) {
    if (starT.length) return { mode: "star", target: this.leader(slot, starT) };
    if (coinT.length) {
      var rich = coinT.slice().sort(function (a, b) { return b.coins - a.coins; })[0];
      if (rich.coins >= 3) return { mode: "coins", target: rich };
    }
    return null;
  },

  // Mini games
  rushTarget: function () { return BP.rand(22, 42); },
  box: function () { return BP.rand(0, 3); }
};
