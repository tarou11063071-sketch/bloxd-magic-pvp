// ==================================================
// 06_cpu_ai.js
// CPU brain: character pick, dice items, branch choice, star, shop,
// mini game behaviour. Every decision is a pure function of the state.
// ==================================================
BP.AI = {
  think: function () { return BP.rand(BP.CFG.CPU_THINK_MS[0], BP.CFG.CPU_THINK_MS[1]); },

  // Free character not in "used" (object of keys).
  pickChar: function (used) {
    var free = BP.CHARS.filter(function (c) { return !used[c.key]; });
    return (free.length ? BP.pick(free) : BP.pick(BP.CHARS)).key;
  },

  starDist: function (slot) { return BP.Board.dist(slot.tile, BP.Board.starTile); },

  // Branch: the route with the shortest distance to the star.
  branch: function (slot, options) {
    var best = [], bd = 1e9;
    for (var i = 0; i < options.length; i++) {
      var d = BP.Board.dist(options[i], BP.Board.starTile);
      if (d < bd) { bd = d; best = [options[i]]; } else if (d === bd) best.push(options[i]);
    }
    return BP.pick(best.length ? best : options);
  },

  // Always buy the star when the coins are there.
  buyStar: function (slot) { return slot.coins >= BP.CFG.STAR_PRICE; },

  // Decide which item to use before hitting the dice (or null).
  useItem: function (slot) {
    if (!slot.items.length) return null;
    var has = function (k) { return slot.items.indexOf(k) >= 0; };
    var d = this.starDist(slot), rich = slot.coins >= BP.CFG.STAR_PRICE - 3;
    if (has("magnet")) {
      var others = BP.G.slots.filter(function (s) { return s !== slot; });
      var top = Math.max.apply(null, others.map(function (s) { return s.coins; }));
      if (top >= 8 && top > slot.coins) return "magnet";
    }
    if (rich) {
      if (has("triple") && d >= 9) return "triple";
      if (has("double") && d >= 5) return "double";
      if (has("boots") && d >= 2 && d <= 9) return "boots";
    }
    // inventory full: spend something to make room
    if (slot.items.length >= BP.CFG.MAX_ITEMS) {
      if (has("double")) return "double";
      if (has("boots")) return "boots";
      if (has("triple")) return "triple";
    }
    // late game: burn movement items
    if (BP.Game.isLastTurns() && (has("triple") || has("double"))) return has("triple") ? "triple" : "double";
    return null;
  },

  // Shop: keep enough for the star; prefer stronger items.
  shop: function (slot, affordable) {
    if (slot.items.length >= BP.CFG.MAX_ITEMS || !affordable.length) return null;
    var pref = ["triple", "double", "magnet", "boots"];
    for (var i = 0; i < pref.length; i++) {
      var it = affordable.filter(function (x) { return x.key === pref[i]; })[0];
      if (!it) continue;
      var after = slot.coins - it.price;
      if (after >= BP.CFG.STAR_PRICE) return it.key;
      if (slot.coins < BP.CFG.STAR_PRICE - 8 && it.price <= 5 && Math.random() < 0.5) return it.key;
    }
    return null;
  },

  // Mini games
  rushTarget: function () { return BP.rand(22, 42); },
  box: function () { return BP.rand(0, 3); }
};
