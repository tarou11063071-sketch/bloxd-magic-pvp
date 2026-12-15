// ==================================================
// 13_stage_art.js
// The scenery of the 6 boards (plain setBlock work through the build
// queue; no mesh entities). Every builder works in local coordinates:
// floor at y = -1, a tile (gx, gz) covers x = gx*5 .. gx*5+2 at y = h.
// Board.cells() drops any decoration above a tile or path column and
// clips to the 80 x 80 area, so props can never cover the route.
// Tall landmarks sit on the far side (+z) or on the flanks because the
// camera looks towards +z.
// ==================================================

BP.Art = {
  // 1 x 1 slot machine facing -z (towards the camera)
  slot: function (D, x, y, z, neon) {
    D.cell(x, y, z, "BLACK");
    D.cell(x, y + 1, z, neon);
    D.cell(x, y + 2, z, "GOLD");
    D.cell(x, y, z - 1, "CP_RED");
  },
  // card table with 4 chairs
  table: function (D, x, z, y, top) {
    D.box(x, y, z, x + 2, y, z + 1, "IRON");
    D.box(x, y + 1, z, x + 2, y + 1, z + 1, top || "GREEN");
    D.cell(x + 1, y + 1, z, "GOLD");
    [[-1, 0], [3, 1], [1, -1], [1, 2]].forEach(function (c) { D.cell(x + c[0], y, z + c[1], "PL_RED"); });
  },
  // giant dice sculpture (3 x 3 x 3, pips on the camera side and the top)
  dice: function (D, x, y, z) {
    D.box(x, y, z, x + 2, y + 2, z + 2, "WHITE");
    [[0, 0], [2, 2], [1, 1]].forEach(function (p) { D.cell(x + p[0], y + 2 - p[1], z, "BLACK"); });
    [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(function (p) { D.cell(x + p[0], y + 3, z + p[1], "RED"); });
  },
  // glass tube walls along a bridge tile (space)
  tube: function (D, t, axis) {
    var x = t.gx * 5, z = t.gz * 5, h = t.h;
    for (var i = -1; i <= 3; i++) {
      var a = axis === "x" ? [x + i, z - 1] : [x - 1, z + i], b = axis === "x" ? [x + i, z + 3] : [x + 3, z + i];
      [a, b].forEach(function (p) {
        D.cell(p[0], h, p[1], "NE_CYAN");
        D.cell(p[0], h + 1, p[1], "GL_CYAN");
        D.cell(p[0], h + 2, p[1], i === 1 ? "NE_WHITE" : "GL_CYAN");
        D.cell(p[0], h - 1, p[1], "IRON");
      });
    }
  },
  // parapet along a raised tile (bridges): stone base, rail, lamp posts
  parapet: function (D, gx, gz, h, axis, base, top, lamp) {
    var x = gx * 5, z = gz * 5;
    for (var i = -1; i <= 3; i++) {
      var a = axis === "x" ? [x + i, z - 1] : [x - 1, z + i], b = axis === "x" ? [x + i, z + 3] : [x + 3, z + i];
      [a, b].forEach(function (p) {
        D.box(p[0], 0, p[1], p[0], h, p[1], base);
        D.cell(p[0], h + 1, p[1], (i === -1 || i === 3) ? (lamp ? "QUARTZC" : top) : top);
        if (lamp && (i === -1 || i === 3)) D.cell(p[0], h + 2, p[1], lamp);
      });
    }
  },
  // tiles of the current board that match a test
  tiles: function (fn) {
    var out = [];
    BP.Board.tiles.forEach(function (t, i) { if (fn(t, i)) out.push(t); });
    return out;
  },
  podium: function (D, st, k) {
    var p = st.podium;
    D.claim(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3);
    D.ring(p[0], p[1], 3, -1, k || "GOLD");
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (c) { D.lamp(p[0] + c[0], 0, p[1] + c[1], 2, "LANTERN", "IRON"); });
  }
};

// ==================================================
// 1. GRAND GARDEN (four-leaf clover)
// raised marble ring around a 3-tier fountain, 4 petal gardens with their
// own flowers, a cross-shaped moat with stone bridges, a marble gazebo
// behind the board, corner gazebos, cherry and maple rows
// ==================================================
BP.STAGES.garden.icon = "Apple";
BP.STAGES.garden.decor = function (D) {
  var x, z;
  D.seed(1101);
  D.floor(-1, "GRASS");
  var plaza = function (xx, zz) { return xx >= 23 && xx <= 44 && zz >= 23 && zz <= 44; };
  // cross-shaped moat between the petals (water over a stone bed, lantern curb)
  for (x = -3; x <= 76; x++) for (z = -3; z <= 66; z++) {
    var cross = (x >= 29 && x <= 38) || (z >= 29 && z <= 38);
    if (!cross || plaza(x, z) || x > 66 || x < 0) continue;
    D.cell(x, -2, z, "SBRICKS");
    D.cell(x, -1, z, "WATER");
    var curb = (x === 28 || x === 39 || z === 28 || z === 39);
    if (curb) D.cell(x, -1, z, "SBRICKS");
  }
  for (x = 0; x <= 66; x++) [28, 39].forEach(function (c) {
    if (!plaza(x, c) && !(x >= 29 && x <= 38)) { D.cell(x, 0, c, "SBRICKS"); if (x % 4 === 0) D.cell(x, 1, c, "LANTERN"); }
    if (!plaza(c, x) && !(x >= 29 && x <= 38)) { D.cell(c, 0, x, "SBRICKS"); if (x % 4 === 0) D.cell(c, 1, x, "LANTERN"); }
  });
  // raised marble plaza (top y 2) with balustrade
  for (x = 23; x <= 44; x++) for (z = 23; z <= 44; z++) {
    var edge = x === 23 || x === 44 || z === 23 || z === 44;
    D.box(x, 0, z, x, 1, z, edge ? "SBRICKS" : "STONE");
    D.cell(x, 2, z, edge ? "QUARTZC" : (((x >> 1) + (z >> 1)) % 2 ? "QUARTZ" : "WHITE"));
    if (edge) D.cell(x, 3, z, (x + z) % 2 ? "QSLAB" : "QUARTZ");
  }
  D.disc(33.5, 33.5, 5.2, 2, "SSBRICKS");
  D.fountain(33.5, 33.5, 3, [5, 3.4, 1.8], "QUARTZ");
  [[29, 29], [38, 29], [29, 38], [38, 38]].forEach(function (c) { D.lamp(c[0], 3, c[1], 2, "LANTERN", "DFENCE"); });
  // petal gardens: hedge borders and flower carpets in their own colours
  var petal = function (x1, z1, x2, z2, fl) {
    for (var xx = x1; xx <= x2; xx++) for (var zz = z1; zz <= z2; zz++) {
      var b = xx === x1 || xx === x2 || zz === z1 || zz === z2;
      D.cell(xx, 0, zz, b ? "LEAVES" : (D.r() < 0.6 ? D.pk(fl) : "GRASS"));
    }
  };
  petal(8, 8, 22, 22, ["TULIP_R", "TULIP_R", "TULIP_W"]);
  petal(43, 8, 57, 22, ["TULIP_O", "TULIP_O", "DAISY"]);
  petal(43, 43, 57, 57, ["TULIP_P", "TULIP_P", "TULIP_W"]);
  petal(8, 43, 22, 57, ["DAISY", "TULIP_O", "TULIP_R"]);
  // petal centres: small marble statue / sundial (low, in front of tiles)
  D.box(10, 0, 10, 12, 0, 12, "QUARTZC"); D.cell(11, 1, 11, "GOLD");
  D.box(50, 0, 15, 52, 0, 17, "QUARTZC"); D.cell(51, 1, 16, "LANTERN");
  D.disc(51, 51, 2.4, 0, "WATER"); D.ring(51, 51, 2.4, 0, "QUARTZ");
  D.box(15, 0, 50, 17, 0, 52, "HAY"); D.cell(16, 1, 51, "PUMPKIN");
  // stone bridges and the key-door stem
  [[6, 1, 1, "x"], [7, 1, 2, "x"], [6, 12, 1, "x"], [7, 12, 1, "x"], [7, 2, 2, "z"], [7, 3, 3, "z"], [7, 4, 3, "z"]].forEach(function (b) {
    BP.Art.parapet(D, b[0], b[1], b[2], b[3], "SBRICKS", "QSLAB", "LANTERN");
  });
  BP.Art.podium(D, BP.STAGES.garden, "QUARTZ");
  // grand white marble gazebo behind the board (landmark, 17 high)
  var gx = 33, gz = 70;
  D.claim(26, 63, 40, 76);
  D.disc(gx, gz, 5.6, 0, "QUARTZC");
  D.disc(gx, gz, 4.6, 1, "QUARTZ");
  for (var a = 0; a < 8; a++) {
    var px = Math.round(gx + Math.cos(a * Math.PI / 4) * 4.2), pz = Math.round(gz + Math.sin(a * Math.PI / 4) * 4.2);
    D.box(px, 2, pz, px, 9, pz, "QUARTZ");
    D.cell(px, 10, pz, "GOLD");
  }
  D.disc(gx, gz, 5.4, 10, "WHITE");
  D.dome(gx, 11, gz, 4.4, "QUARTZ");
  D.box(gx, 16, gz, gx, 17, gz, "GOLD");
  D.fountain(gx, gz, 2, [2.6], "QUARTZ");
  D.claim(-3, 64, 6, 76); D.gazebo(1, 71, 0, "QUARTZ", "PINK");
  D.claim(66, 64, 76, 76); D.gazebo(72, 71, 0, "QUARTZ", "LIME");
  D.claim(-3, -3, 3, 4); D.gazebo(0, 0, 0, "QUARTZ", "YELLOW");
  D.claim(68, -3, 76, 4); D.gazebo(73, 0, 0, "QUARTZ", "LBLUE");
  D.frame({ wall: "LEAVES", wallH: 1, pillar: "QUARTZ", pillarH: 7, step: 8, light: "LANTERN", banners: ["PINK", "YELLOW", "LIME", "WHITE"], arch: "GLASS" });
  for (z = 10; z <= 58; z += 6) D.tree(0, 0, z, "cherry", 5);
  for (z = 8; z <= 60; z += 6) if (z < 44 || z > 56) { D.tree(69, 0, z, z % 12 ? "maple" : "cherry", 5); D.tree(74, 0, z + 3, "cherry", 6); }
  for (x = 8; x <= 64; x += 6) if (x < 24 || x > 42) D.tree(x, 0, 70, x % 12 ? "cherry" : "maple", 6);
  for (x = 8; x <= 62; x += 4) { D.flowers(x, -2, x + 2, 1, 0, 0.75); D.cell(x + 1, 0, 2, "LEAVES"); }
  D.scatter(-2, 6, 75, 66, 4, [
    { w: 3, d: 1, h: 2, fn: function (x, z) { D.bench(x + 1, 0, z, "x"); } },
    { w: 1, d: 1, h: 4, fn: function (x, z) { D.lamp(x, 0, z, 3, "LANTERN", "DFENCE"); } },
    { w: 2, d: 2, h: 1, fn: function (x, z) { D.flowers(x, z, x + 1, z + 1, 0, 0.9); } }
  ], 0.6);
};

// ==================================================
// 2. PIRATE BAY
// 3 sand / jungle islands, piers on posts, a pirate ship you walk on
// (two decks, masts with glass sails), a lighthouse, skull rock, a wreck,
// treasure on the sea floor below the low-tide shortcut, cannons
// ==================================================
BP.STAGES.pirates.icon = "Boat";
BP.STAGES.pirates.decor = function (D) {
  var x, z, i;
  D.seed(2202);
  D.floor(-2, "SAND");
  D.floor(-1, "WATER");
  var island = function (x1, z1, x2, z2) {
    for (var xx = x1; xx <= x2; xx++) for (var zz = z1; zz <= z2; zz++) {
      var cx = (xx === x1 || xx === x2), cz = (zz === z1 || zz === z2);
      if (cx && cz) continue;
      D.cell(xx, -1, zz, "SAND");
      D.cell(xx, 0, zz, "SAND");
      if (!cx && !cz) D.cell(xx, 1, zz, (xx > x1 + 2 && xx < x2 - 2 && zz > z1 + 2 && zz < z2 - 2) ? "GRASS" : "SAND");
    }
  };
  island(2, 2, 25, 25);    // A (start)
  island(37, -2, 60, 25);  // B (hill)
  island(22, 37, 55, 60);  // C (treasure vault)
  // sunken treasure under the low-tide shortcut
  for (x = 23; x <= 34; x++) for (z = 12; z <= 39; z++) {
    if (!((z <= 19 && x >= 25) || (x >= 29 && x <= 33))) continue;
    D.cell(x, -2, z, (x + z) % 3 ? "GOLD" : "GOLDDEC");
  }
  [[28, 13], [34, 20], [28, 27], [34, 33]].forEach(function (p) { D.treasure(p[0], -1, p[1]); });
  for (i = 0; i < 70; i++) {
    x = D.ri(35, 56); z = D.ri(27, 37);
    if (!D.isOcc(x, z)) D.cell(x, -2, z, D.pk(["PINK", "ORANGE", "YELLOW", "MAGENTA", "LIME", "CYAN"]));
  }
  // piers: posts with torches and rope rails
  var pier = function (gx, gz, axis) {
    var bx = gx * 5, bz = gz * 5;
    for (var k = -1; k <= 3; k++) {
      var a = axis === "x" ? [bx + k, bz - 1] : [bx - 1, bz + k], b = axis === "x" ? [bx + k, bz + 3] : [bx + 3, bz + k];
      [a, b].forEach(function (p) {
        if (k === -1 || k === 3) { D.box(p[0], -2, p[1], p[0], 2, p[1], "PINE_LOG"); D.cell(p[0], 3, p[1], "TORCH"); }
        else D.cell(p[0], 2, p[1], "FENCE");
      });
    }
  };
  [[5, 1], [6, 1], [7, 1], [2, 10], [3, 10], [4, 10], [12, 2]].forEach(function (p) { pier(p[0], p[1], "x"); });
  [[2, 5], [2, 6], [2, 7], [2, 8], [2, 9], [10, 5], [10, 6], [10, 7]].forEach(function (p) { pier(p[0], p[1], "z"); });
  // island courtyards: campfire, tiki huts, treasure piles
  var hut = function (hx, hz) {
    D.box(hx, 2, hz, hx + 2, 2, hz + 2, "PLANKS");
    [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(function (c) { D.cell(hx + c[0], 3, hz + c[1], "FENCE"); });
    D.box(hx, 4, hz, hx + 2, 4, hz + 2, "HAY");
  };
  D.box(10, 2, 10, 12, 2, 12, "SAND"); D.cell(11, 2, 11, "MAGMA"); D.cell(11, 3, 11, "TORCH");
  hut(14, 13);
  D.treasure(46, 3, 11); hut(50, 13);
  for (x = 31; x <= 46; x += 5) { D.treasure(x, 2, 46); D.cell(x + 2, 2, 46, "CHEST"); }
  // cannons next to the cannon tiles
  var cannon = function (cx, cy, cz, dx, dz) {
    for (var k = 0; k < 3; k++) D.cell(cx + dx * k, cy + 1, cz + dz * k, k === 2 ? "BLACK" : "IRON");
    D.cell(cx + dz, cy, cz + dx, "PL_BROWN"); D.cell(cx - dz, cy, cz - dx, "PL_BROWN");
    D.cell(cx - dx, cy, cz - dz, "BLACK");
  };
  cannon(3, 2, 6, -1, 0);
  cannon(36, 2, 59, 0, 1);
  // the pirate ship: hull around both deck lanes, masts, glass sails, stern castle
  D.claim(57, 4, 71, 62);
  var half = function (zz) { return zz < 12 ? Math.max(1, 6 - Math.floor((12 - zz) / 1.2)) : 6; };
  for (z = 5; z <= 56; z++) {
    var w = half(z);
    for (x = 63.5 - w - 0.5; x <= 63.5 + w + 0.5; x++) {
      var side = x <= 63 - w || x >= 64 + w;
      D.box(x, -2, z, x, 1, z, side ? "PINE_PLANKS" : "PINE_LOG");
      if (side && z >= 12) { D.box(x, 2, z, x, 3, z, "PINE_PLANKS"); D.cell(x, 4, z, (z % 3) ? "PINE_PLANKS" : "LANTERN"); }
      else if (side) D.cell(x, 2, z, "FENCE");
      else D.cell(x, x >= 64 ? 3 : 2, z, "PLANKS");
    }
    D.cell(57, 0, z, "GOLDDEC"); D.cell(70, 0, z, "GOLDDEC");
  }
  for (x = 60; x <= 67; x++) D.box(x, 2, 57, x, 8, 61, (x === 60 || x === 67) ? "PINE_LOG" : "PINE_PLANKS");
  for (x = 61; x <= 66; x++) { D.cell(x, 6, 57, "GL_YELLOW"); D.cell(x, 9, 59, "PINE_PLANKS"); }
  D.box(63, 10, 59, 64, 12, 59, "PINE_LOG"); D.box(63, 13, 59, 64, 14, 59, "W_BLACK");
  [[14, 16], [29, 18], [44, 16]].forEach(function (m) {
    D.box(69, 2, m[0], 69, m[1], m[0], "PINE_LOG");
    for (var yy = 7; yy <= m[1] - 2; yy++) for (var xx = 59; xx <= 68; xx++) D.cell(xx, yy, m[0], "GL_WHITE");
    D.box(59, m[1] - 3, m[0], 68, m[1] - 3, m[0], "FENCE");
    D.cell(69, m[1] + 1, m[0], "W_BLACK"); D.cell(70, m[1] + 1, m[0], "W_RED");
  });
  D.box(63, 2, 2, 64, 3, 4, "PINE_LOG"); D.cell(63, 4, 1, "GOLD");
  // lighthouse on the south-west islet (landmark, 19 high)
  D.claim(1, 63, 15, 76);
  D.disc(8, 70, 5, -1, "SAND"); D.disc(8, 70, 4.5, 0, "SAND"); D.disc(8, 70, 3.5, 1, "MOSSY");
  for (var y = 2; y <= 14; y++) D.ring(8, 70, 2, y, ((y - 2) >> 1) % 2 ? "WHITE" : "RED", 2);
  D.disc(8, 70, 2.6, 15, "IRON");
  D.ring(8, 70, 2, 16, "GL_YELLOW"); D.ring(8, 70, 2, 17, "GL_YELLOW");
  D.cell(8, 16, 70, "LIGHT"); D.cell(8, 17, 70, "GOLD");
  D.cone(8, 70, 2.6, 0.5, 18, 2, "RED");
  // skull rock behind island C, wreck in the corner, palm islets
  D.claim(30, 63, 44, 76);
  D.dome(37, -1, 70, 4, "STONE");
  D.disc(37, 70, 3.4, -1, "STONE");
  D.cell(35, 2, 66, "BLACK"); D.cell(39, 2, 66, "BLACK"); D.cell(37, 0, 66, "BLACK");
  D.treasure(42, 0, 73);
  D.claim(48, 65, 58, 76);
  D.box(49, -2, 69, 56, -1, 72, "PINE_PLANKS"); D.box(52, 0, 70, 52, 7, 70, "PINE_LOG"); D.box(51, 3, 71, 53, 6, 71, "W_WHITE");
  [[0, 30], [0, 52], [19, 66], [26, 70], [74, 30], [74, 50], [73, 66]].forEach(function (p) {
    D.disc(p[0], p[1], 2, -1, "SAND"); D.disc(p[0], p[1], 1.4, 0, "SAND"); D.palm(p[0], 1, p[1], 6);
  });
  D.scatter(3, 3, 60, 60, 4, [
    { w: 3, d: 3, h: 8, m: 1, fn: function (x, z) { if (D.isOcc(x, z - 2)) return; D.palm(x + 1, 2, z + 1, 5); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 2, z, D.pk(["CHEST", "HAY", "PL_BROWN"])); } }
  ], 0.5);
  D.frame({ pillar: "PINE_LOG", pillarH: 5, step: 8, light: "LANTERN", banners: ["BLACK", "RED", "BLACK", "BLUE"] });
  BP.Art.podium(D, BP.STAGES.pirates, "GOLD");
};

// ==================================================
// 3. METRO CITY (one-way street grid)
// street grid with crosswalks, an elevated highway with glass rails,
// city blocks with shops / offices (kept low in front of streets),
// a central park, a ring railway with 4 stations and parked trains,
// a 2-floor mall with an atrium and a clock tower behind the board
// ==================================================
BP.STAGES.metro.icon = "Speed Potion";
BP.STAGES.metro.decor = function (D) {
  var x, z, i;
  D.seed(3303);
  for (x = -3; x <= 76; x++) for (z = -3; z <= 76; z++) D.cell(x, -1, z, ((x >> 1) + (z >> 1)) % 2 ? "LGRAY" : "SMOOTH");
  // asphalt under the streets, white crosswalk stripes at the junctions
  BP.Board.tiles.forEach(function (t) {
    var bx = t.gx * 5, bz = t.gz * 5;
    D.box(bx - 1, -1, bz - 1, bx + 3, -1, bz + 3, "BLACK");
  });
  [1, 4, 8, 11].forEach(function (gz) { for (x = 4; x <= 70; x++) D.box(x, -1, gz * 5 - 1, x, -1, gz * 5 + 3, (x % 5 === 3 || x % 5 === 4) ? ((x % 2) ? "WHITE" : "BLACK") : "BLACK"); });
  [1, 5, 9, 13].forEach(function (gx) { for (z = 4; z <= 58; z++) D.box(gx * 5 - 1, -1, z, gx * 5 + 3, -1, z, (z % 5 === 3 || z % 5 === 4) ? ((z % 2) ? "WHITE" : "BLACK") : "BLACK"); });
  // ring railway + 4 stations
  D.rails(-3, -3, 76, -1, -1);
  D.rails(-3, 0, -1, 61, -1);
  D.rails(70, 0, 72, 61, -1);
  D.rails(-3, 59, 72, 61, -1);
  var station = function (x1, z1, x2, z2, col) {
    D.box(x1, 0, z1, x2, 0, z2, "QSLAB");
    for (var xx = x1; xx <= x2; xx++) for (var zz = z1; zz <= z2; zz++) {
      var ed = xx === x1 || xx === x2 || zz === z1 || zz === z2;
      D.cell(xx, 4, zz, ed ? "GL_WHITE" : "GL_" + col);
    }
    [[x1, z1], [x2, z1], [x1, z2], [x2, z2]].forEach(function (c) { D.box(c[0], 1, c[1], c[0], 3, c[1], "IRON"); D.cell(c[0], 4, c[1], "NE_" + col); });
  };
  station(9, 0, 23, 2, "YELLOW");    // N  (3,1)
  station(68, 24, 69, 38, "CYAN");   // E  (13,6)
  station(50, 58, 62, 58, "PINK");   // S  (11,11)
  station(0, 24, 2, 38, "LIME");     // W  (1,6)
  D.train(26, -3, 0, "x", 3, ["YELLOW", "RED", "YELLOW"]);
  D.train(70, 6, 0, "z", 3, ["CYAN", "BLUE", "CYAN"]);
  D.train(30, 59, 0, "x", 3, ["PINK", "MAGENTA", "PINK"]);
  D.train(-3, 40, 0, "z", 3, ["LIME", "GREEN", "LIME"]);
  // highway: glass rails and neon on both sides of row 4 and its ramps
  BP.Board.tiles.forEach(function (t) {
    if (t.h < 2) return;
    var bx = t.gx * 5, bz = t.gz * 5;
    for (var k = -1; k <= 3; k++) {
      if (t.gz === 4 && t.gx !== 5 && t.gx !== 9) { D.cell(bx + k, t.h, bz - 1, "NE_CYAN"); D.cell(bx + k, t.h + 1, bz - 1, "GL_WHITE"); D.cell(bx + k, t.h, bz + 3, "NE_MAGENTA"); D.cell(bx + k, t.h + 1, bz + 3, "GL_WHITE"); }
      if (t.gz !== 4) { D.cell(bx - 1, t.h, bz + k, "NE_CYAN"); D.cell(bx + 3, t.h, bz + k, "NE_CYAN"); D.cell(bx - 1, t.h + 1, bz + k, "GL_WHITE"); D.cell(bx + 3, t.h + 1, bz + k, "GL_WHITE"); }
    }
  });
  // city blocks: building heights follow the camera rule
  var cols = ["PINK", "CYAN", "YELLOW", "LIME", "ORANGE", "MAGENTA", "LBLUE", "RED", "PURPLE"];
  var block = function (x1, z1, x2, z2, n) {
    var w = Math.floor((x2 - x1 + 1) / n);
    for (var k = 0; k < n; k++) {
      var bx1 = x1 + k * w + (k ? 1 : 0), bx2 = x1 + (k + 1) * w - 1, bz2 = z1 + 4 + (k % 2);
      var h = Math.min(4 + (k * 3) % 7, D.maxH(bx1, bx2, bz2) - 1);
      if (h >= 2 && D.free(bx1, z1, bx2, bz2, 0)) { D.claim(bx1, z1, bx2, bz2); D.building(bx1, z1, bx2, bz2, 0, h, k % 2 ? "WHITE" : "LGRAY", cols[(x1 + k) % cols.length], "NE_" + cols[(z1 + k) % cols.length]); }
    }
  };
  [[9, 9, 23, 18], [49, 9, 60, 18], [9, 44, 23, 53], [49, 44, 60, 53]].forEach(function (b) { block(b[0], b[1], b[2], b[3], 3); });
  [[9, 24, 23, 38], [49, 24, 63, 38]].forEach(function (b) {
    // shop rows: market stalls in front, a low glass arcade behind
    for (var sx = b[0]; sx <= b[2] - 3; sx += 5) D.stall(sx, 0, b[1] + 1, "W_" + cols[sx % cols.length], "W_WHITE");
    D.building(b[0], b[1] + 6, b[2], b[1] + 10, 0, 3, "WHITE", "BLUE", "NE_PINK");
    D.claim(b[0], b[1], b[2], b[3]);
  });
  [[29, 9, 43, 18]].forEach(function (b) {
    for (var sx = b[0]; sx <= b[2] - 3; sx += 5) D.stall(sx, 0, b[1] + 2, "W_" + cols[(sx + 2) % cols.length], "W_WHITE");
    D.claim(b[0], b[1], b[2], b[3]);
  });
  // central park (between the highway and row 8)
  D.claim(28, 23, 44, 39);
  for (x = 28; x <= 44; x++) for (z = 23; z <= 38; z++) D.cell(x, -1, z, "GRASS");
  D.fountain(36.5, 30.5, 0, [3.6, 2], "QUARTZ");
  D.flowers(29, 24, 43, 26, 0, 0.6);
  D.flowers(29, 35, 43, 37, 0, 0.6);
  [[30, 28], [42, 28], [30, 33], [42, 33]].forEach(function (c) { D.lamp(c[0], 0, c[1], 3, "NE_WHITE", "IRON"); });
  D.bench(33, 0, 26, "x"); D.bench(39, 0, 26, "x");
  // block behind the park: food court around the back alley
  D.claim(28, 43, 44, 54);
  for (x = 29; x <= 33; x += 4) BP.Art.table(D, x, 45, 0, "WHITE");
  for (x = 40; x <= 42; x += 4) BP.Art.table(D, x, 45, 0, "WHITE");
  D.stall(29, 0, 50, "W_ORANGE", "W_WHITE"); D.stall(40, 0, 50, "W_LIME", "W_WHITE");
  // the mall: shop fronts, balcony, glass 2nd floor, neon signs, atrium
  D.claim(1, 62, 67, 76);
  for (x = 2; x <= 66; x++) {
    var shop = Math.floor((x - 2) / 6), c = cols[shop % cols.length], atrium = x >= 28 && x <= 39;
    for (z = 63; z <= 75; z++) D.cell(x, 8, z, z === 63 ? "NE_" + cols[(shop + 3) % cols.length] : "WHITE");
    D.box(x, 0, 75, x, 7, 75, "WHITE");
    if (atrium) continue;
    var post = (x - 2) % 6 === 0;
    D.box(x, 0, 63, x, 3, 63, post ? "WHITE" : (x % 2 ? "GL_WHITE" : "GL_LBLUE"));
    D.cell(x, 3, 62, "W_" + c);
    D.cell(x, 4, 62, post ? "WHITE" : "QSLAB");
    D.cell(x, 5, 62, "GL_WHITE");
    D.box(x, 4, 64, x, 7, 64, post ? "WHITE" : "GL_LBLUE");
    if (!post && x % 3 === 0) D.cell(x, 6, 63, "NE_" + c);
    D.cell(x, 4, 63, "LGRAY");
  }
  D.box(28, -1, 63, 39, -1, 74, "QUARTZ");
  D.fountain(33.5, 66.5, 0, [2.4, 1.3], "QUARTZ");
  for (i = 0; i < 4; i++) { D.box(28 + i, 0, 72, 28 + i, i, 73, "GRAY"); D.box(28 + i, i, 72, 28 + i, i, 73, "BLACK"); D.box(39 - i, 0, 72, 39 - i, i, 73, "GRAY"); D.box(39 - i, i, 72, 39 - i, i, 73, "BLACK"); }
  D.rect(28, 63, 39, 74, 9, "GL_WHITE");
  D.box(32, 0, 73, 35, 15, 76, "WHITE");
  D.box(32, 4, 72, 35, 15, 72, "GL_LBLUE");
  D.box(32, 12, 72, 35, 15, 72, "GOLD");
  D.box(33, 13, 71, 34, 14, 71, "NE_WHITE");
  D.cell(33, 14, 70, "BLACK"); D.cell(34, 13, 70, "BLACK");
  D.box(32, 16, 72, 35, 16, 76, "NE_CYAN");
  D.box(33, 17, 73, 34, 18, 74, "GOLD");
  [[4, "PINK"], [14, "CYAN"], [44, "YELLOW"], [56, "LIME"]].forEach(function (b) {
    D.box(b[0], 9, 65, b[0] + 5, 11, 65, "BLACK");
    D.box(b[0] + 1, 10, 64, b[0] + 4, 10, 64, "NE_" + b[1]);
  });
  D.scatter(-2, 3, 76, 57, 3, [
    { w: 1, d: 1, h: 4, fn: function (x, z) { D.lamp(x, 0, z, 3, "NE_WHITE", "IRON"); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 0, z, "PL_BROWN"); D.cell(x, 1, z, "LEAVES"); } }
  ], 0.5);
  BP.Art.podium(D, BP.STAGES.metro, "NE_YELLOW");
};

// ==================================================
// 4. ROYAL CASINO (amidakuji)
// black / gold floor, red carpet loop, purple stage between the two
// ladder lanes with a giant glowing roulette, crystal chandelier,
// slot tower, VIP lounge with velvet ropes, slot rows, card tables
// ==================================================
BP.STAGES.casino.icon = "Gold Bar";
BP.STAGES.casino.decor = function (D) {
  var x, z, i;
  D.seed(4404);
  for (x = -3; x <= 76; x++) for (z = -3; z <= 76; z++) {
    var line = (x % 5 === 4) || (z % 5 === 4);
    D.cell(x, -1, z, line ? "GOLDDEC" : (((x + z) & 1) ? "BLACK" : "OBSIDIAN"));
  }
  for (x = 3; x <= 64; x++) for (z = 3; z <= 59; z++) {
    if (x > 9 && x < 58 && z > 9 && z < 53) continue;
    D.cell(x, 0, z, x === 3 || x === 64 || z === 3 || z === 59 ? "CP_YELLOW" : "CP_RED");
  }
  // purple stage between the lanes (top y 2), neon trim
  for (x = 19; x <= 48; x++) for (z = 13; z <= 49; z++) {
    var ed = x === 19 || x === 48 || z === 13 || z === 49;
    if (ed) { D.box(x, 0, z, x, 1, z, "PURPLE"); D.cell(x, 2, z, (x + z) % 3 ? "NE_MAGENTA" : "GOLD"); }
    else D.cell(x, 2, z, ((x + z) & 1) ? "BLACK" : "PURPLE");
  }
  D.claim(18, 12, 49, 50);
  D.roulette(33.5, 33.5, 3, 9.5);
  D.ring(33.5, 33.5, 4.5, 20, "GL_YELLOW");
  D.ring(33.5, 33.5, 2.5, 21, "GL_WHITE");
  for (i = 0; i < 8; i++) D.cell(Math.round(33.5 + Math.cos(i * Math.PI / 4) * 4.5), 19, Math.round(33.5 + Math.sin(i * Math.PI / 4) * 4.5), "LANTERN");
  D.box(33, 21, 33, 33, 25, 33, "GL_YELLOW");
  D.cell(33, 26, 33, "GOLD");
  // gold rails along the ladder rungs
  BP.Board.tiles.forEach(function (t) {
    if (t.h < 1 || t.gx === 13) return;
    var bx = t.gx * 5, bz = t.gz * 5, alongX = t.gz === 3 || t.gz === 9 || t.gz === 5 || t.gz === 7;
    if (t.gx === 4 || t.gx === 9) alongX = false;
    for (var k = -1; k <= 3; k++) {
      if (alongX) { D.cell(bx + k, t.h, bz - 1, k % 2 ? "GOLD" : "NE_YELLOW"); D.cell(bx + k, t.h, bz + 3, k % 2 ? "GOLD" : "NE_YELLOW"); }
      else { D.cell(bx - 1, t.h, bz + k, k % 2 ? "GOLD" : "NE_YELLOW"); D.cell(bx + 3, t.h, bz + k, k % 2 ? "GOLD" : "NE_YELLOW"); }
    }
  });
  // VIP lounge: velvet floor, rope posts, chandeliers
  D.claim(63, 8, 70, 46);
  for (x = 63; x <= 69; x++) for (z = 13; z <= 44; z++) { D.box(x, 0, z, x, 1, z, "PURPLE"); D.cell(x, 2, z, x === 63 || x === 69 ? "GOLD" : "CP_MAGENTA"); }
  for (z = 13; z <= 44; z += 3) { D.cell(69, 3, z, "GOLD"); D.cell(69, 4, z, "NE_MAGENTA"); D.cell(63, 3, z, "FENCE"); }
  // slot tower behind the board (landmark) + dice statues
  D.claim(27, 64, 40, 74);
  D.slotTower(29, 67, 0, 16);
  D.claim(12, 66, 18, 72); BP.Art.dice(D, 14, 0, 68);
  D.claim(50, 66, 56, 72); BP.Art.dice(D, 52, 0, 68);
  var neon = ["NE_PINK", "NE_CYAN", "NE_YELLOW", "NE_MAGENTA", "NE_LIME"];
  // east neon gallery: slot rows facing each other, arches
  D.claim(71, -3, 76, 76);
  for (z = -2, i = 0; z <= 74; z += 4, i++) {
    BP.Art.slot(D, 75, 0, z + 1, neon[i % neon.length]);
    D.box(72, 0, z, 72, 4, z, "BLACK"); D.cell(72, 5, z, neon[(i + 1) % neon.length]);
  }
  // west slot rows
  D.claim(-3, 6, 3, 62);
  for (z = 8; z <= 61; z += 2) { BP.Art.slot(D, -1, 0, z, neon[z % neon.length]); BP.Art.slot(D, 2, 0, z, neon[(z + 2) % neon.length]); }
  // card tables in front, low slot clusters on the floor between lanes and loop
  for (x = 8; x <= 58; x += 6) BP.Art.table(D, x, -1, 0, x % 12 === 8 ? "GREEN" : "RED");
  D.scatter(8, 8, 60, 60, 4, [
    { w: 1, d: 1, h: 3, fn: function (x, z) { BP.Art.slot(D, x, 0, z, D.pk(neon)); } },
    { w: 2, d: 1, h: 1, fn: function (x, z) { D.cell(x, 0, z, "GOLD"); D.cell(x + 1, 0, z, "GOLDDEC"); } }
  ], 0.8);
  D.frame({ wall: "BLACK", wallH: 1, trim: "GOLD", pillar: "BLACK", pillarH: 7, step: 8, light: "NE_YELLOW", banners: ["RED", "PURPLE", "YELLOW", "MAGENTA"], arch: "NE_MAGENTA" });
  BP.Art.podium(D, BP.STAGES.casino, "GOLD");
};

// ==================================================
// 5. SPACE STATION
// starfield far below, 4 corner decks with thrusters and greenhouses,
// glass tube bridges, an orbit ring with a glass halo above a swirling
// black hole, observation dome, rocket pad, planets
// ==================================================
BP.STAGES.space.icon = "Moonstone Orb";
BP.STAGES.space.decor = function (D) {
  var x, z, i;
  D.seed(5505);
  D.floor(-12, "BLACK");
  for (i = 0; i < 340; i++) D.cell(D.ri(-3, 76), D.ri(-11, -9), D.ri(-3, 76), D.pk(["NE_WHITE", "NE_WHITE", "NE_YELLOW", "NE_CYAN", "NE_PURPLE"]));
  [[1, 1, 2], [11, 1, 4], [11, 11, 6], [1, 11, 3]].forEach(function (d) {
    var x0 = d[0] * 5 - 1, z0 = d[1] * 5 - 1, h = d[2], x1 = x0 + 14, z1 = z0 + 14;
    for (var xx = x0; xx <= x1; xx++) for (var zz = z0; zz <= z1; zz++) {
      var rim = xx === x0 || xx === x1 || zz === z0 || zz === z1;
      D.cell(xx, h - 1, zz, rim ? "NE_CYAN" : (((xx + zz) & 1) ? "WHITE" : "LGRAY"));
      if (!rim && xx > x0 + 1 && xx < x1 - 1 && zz > z0 + 1 && zz < z1 - 1) D.cell(xx, h - 2, zz, "IRON");
    }
    [[x0 + 3, z0 + 3], [x1 - 3, z0 + 3], [x0 + 3, z1 - 3], [x1 - 3, z1 - 3]].forEach(function (c) {
      D.cone(c[0], c[1], 1.8, 0.4, h - 5, 2, "IRON");
      D.cell(c[0], h - 6, c[1], "NE_ORANGE");
      D.cell(c[0], h - 7, c[1], "NE_YELLOW");
    });
    var cx = x0 + 7, cz = z0 + 7;
    D.disc(cx, cz, 1.6, h, "NE_PURPLE");
    D.dome(cx, h + 1, cz, 1.6, "GL_LIME");
    D.cell(cx, h + 1, cz, "LIME");
  });
  // glass tubes on bridges and spokes
  BP.Board.tiles.forEach(function (t, idx) {
    if (t.tags.deck || t.tags.orbit) return;
    var ax = "z";
    BP.Board.links.forEach(function (l) {
      if (l.a !== idx && l.b !== idx) return;
      var o = BP.Board.tiles[l.a === idx ? l.b : l.a];
      if (o.gx !== t.gx) ax = "x";
    });
    BP.Art.tube(D, t, ax);
  });
  // black hole under the orbit ring: spiral disk, dark core, jets, glass halo
  var cx = 36.5, cz = 36.5;
  for (x = 22; x <= 51; x++) for (z = 22; z <= 51; z++) {
    var dx = x - cx, dz = z - cz, r = Math.sqrt(dx * dx + dz * dz);
    if (r > 13.5 || r < 2.5) continue;
    var a = Math.atan2(dz, dx) + r * 0.36, arm = ((a % (Math.PI * 2 / 3)) + Math.PI * 2) % (Math.PI * 2 / 3);
    var k = arm < 0.55 ? (r < 7 ? "NE_MAGENTA" : "NE_PURPLE") : (arm < 1.1 ? "PURPLE" : (r < 6 ? "MAGENTA" : "BLACK"));
    D.cell(x, r < 5 ? -3 : (r < 9 ? -2 : -1), z, k);
  }
  D.ring(cx, cz, 4, -1, "GL_MAGENTA");
  D.sphere(cx, -2, cz, 2.8, "OBSIDIAN");
  for (i = 1; i <= 14; i++) D.cell(36, i, 36, i % 3 ? "NE_PURPLE" : "GL_PURPLE");
  for (i = -11; i <= -5; i++) D.cell(36, i, 36, "NE_PURPLE");
  for (x = 23; x <= 49; x++) for (z = 23; z <= 49; z++) {
    if (x === 23 || x === 49 || z === 23 || z === 49) D.cell(x, 4, z, (x + z) % 4 ? "GL_MAGENTA" : "NE_PURPLE");
  }
  D.claim(22, 22, 50, 50);
  // observation dome, rocket pad, planets
  D.claim(29, 68, 44, 76);
  D.disc(36.5, 72.5, 4.5, 0, "WHITE");
  D.ring(36.5, 72.5, 4.5, 0, "NE_CYAN");
  D.dome(36.5, 1, 72.5, 4, "GL_LBLUE");
  D.tree(36, 1, 72, "jungle", 3);
  D.claim(-3, 26, 6, 46);
  D.rocket(1, 36, 0, 18);
  D.claim(64, 26, 76, 46);
  D.sphere(73, 8, 40, 3, "ORANGE");
  D.ring(73, 40, 4.5, 8, "YELLOW");
  D.sphere(-1, 12, 72, 2, "LBLUE");
  D.cell(0, 13, 71, "WHITE");
  D.sphere(73, 2, -1, 1.6, "MOONSTONE");
  D.frame({ pillar: "IRON", pillarH: 5, step: 8, light: "NE_CYAN", banners: ["PURPLE", "CYAN", "WHITE", "MAGENTA"], arch: "GL_CYAN" });
  D.scatter(-2, -2, 75, 75, 6, [
    { w: 1, d: 1, h: 3, fn: function (x, z) { var y = D.ri(-6, -2); D.cell(x, y, z, "IRON"); D.cell(x + 1, y, z, "GL_LBLUE"); D.cell(x - 1, y, z, "GL_LBLUE"); D.cell(x, y + 1, z, "NE_RED"); } }
  ], 0.35);
  BP.Art.podium(D, BP.STAGES.space, "NE_CYAN");
};

// ==================================================
// 6. VOLCANO FORTRESS
// lava sea with dark crust and glowing rivers, a terraced mountain that
// follows the switchback trail up to the crater, lava falls, crater lake,
// gondola posts, obsidian gate towers at the start, a fortress behind
// ==================================================
BP.STAGES.volcano.icon = "Fireball";
BP.STAGES.volcano.decor = function (D) {
  var x, z, y;
  D.seed(6606);
  var cx = 33.5, cz = 33.5;
  for (x = -3; x <= 76; x++) for (z = -3; z <= 76; z++) {
    var ax = Math.abs(x - cx), az = Math.abs(z - cz), river = Math.abs(ax - az) <= 1 && ax >= 16;
    D.cell(x, -1, z, river ? "LAVA" : (D.r() < 0.18 ? "LAVA" : (D.r() < 0.5 ? "MAGMA" : "DARKSTONE")));
  }
  D.floor(-2, "LAVA");
  // mountain height field: each trail tile (h >= 2) raises the ground
  // around it, falling 1 block per block, so it never hides a tile
  var HM = {};
  BP.Board.tiles.forEach(function (t) {
    if (t.h < 2) return;
    var bx = t.gx * 5, bz = t.gz * 5;
    for (var xx = bx - 12; xx <= bx + 14; xx++) for (var zz = bz - 12; zz <= bz + 14; zz++) {
      var d = Math.max(xx < bx ? bx - xx : (xx > bx + 2 ? xx - bx - 2 : 0), zz < bz ? bz - zz : (zz > bz + 2 ? zz - bz - 2 : 0));
      var hh = t.h - d * 1.05;
      if (hh >= 1 && (HM[xx + "," + zz] || 0) < hh) HM[xx + "," + zz] = hh;
    }
  });
  var bands = ["DREDBRICK", "DARKSTONE", "OBSIDIAN"];
  Object.keys(HM).forEach(function (id) {
    var p = id.split(","), xx = +p[0], zz = +p[1], top = Math.floor(HM[id]);
    var low = Math.min(top, Math.floor(Math.min(HM[(xx - 1) + "," + zz] || 0, HM[(xx + 1) + "," + zz] || 0, HM[xx + "," + (zz - 1)] || 0, HM[xx + "," + (zz + 1)] || 0)));
    for (var yy = Math.max(0, low - 1); yy < top; yy++) {
      var diag = Math.abs(Math.abs(xx - cx) - Math.abs(zz - cz)) < 0.7;
      D.cell(xx, yy, zz, diag && yy < top - 1 ? "LAVA" : (yy === top - 1 && D.r() < 0.1 ? "MAGMA" : ((yy % 4 === 2 && (xx + zz) % 5 === 0) ? "NE_ORANGE" : bands[yy % 3])));
    }
  });
  // crater lake inside the summit ring
  for (x = 28; x <= 39; x++) for (z = 28; z <= 39; z++) {
    var dd = Math.max(Math.abs(x - cx), Math.abs(z - cz));
    D.box(x, 0, z, x, 7, z, "OBSIDIAN");
    D.cell(x, 8, z, dd > 4.6 ? "DREDBRICK" : "MAGMA");
    D.cell(x, 9, z, dd > 4.6 ? "OBSIDIAN" : "LAVA");
  }
  // gondola posts along the locked lift
  [[2, 4], [3, 4]].forEach(function (g) {
    var bx = g[0] * 5, bz = g[1] * 5;
    D.box(bx + 1, 0, bz - 2, bx + 1, 9, bz - 2, "IRON");
    D.cell(bx + 1, 10, bz - 2, "NE_RED");
  });
  // obsidian gate towers at the start (west edge)
  D.claim(-3, 42, 3, 60);
  [[44, 48], [54, 58]].forEach(function (t) {
    D.box(-2, 0, t[0], 2, 11, t[1], "OBSIDIAN");
    for (var yy = 3; yy <= 10; yy += 3) { D.cell(2, yy, t[0] + 2, "NE_RED"); D.cell(1, yy, t[0], "NE_ORANGE"); }
    for (var k = 0; k <= 4; k += 2) { D.cell(-2 + k, 12, t[0], "DREDBRICK"); D.cell(-2 + k, 12, t[1], "DREDBRICK"); D.cell(-2, 12, t[0] + k, "DREDBRICK"); D.cell(2, 12, t[0] + k, "DREDBRICK"); }
    D.cell(0, 12, t[0] + 2, "MAGMA"); D.cell(0, 13, t[0] + 2, "LIGHT");
  });
  for (z = 49; z <= 53; z++) { D.box(0, 9, z, 2, 10, z, "OBSIDIAN"); if (z % 2) D.cell(1, 8, z, "IRON"); }
  D.box(0, 11, 51, 2, 11, 51, "GOLD");
  // fortress behind the lava plain: wall, towers, spires (landmark 15)
  D.claim(4, 62, 66, 76);
  for (x = 6; x <= 64; x++) {
    D.box(x, 0, 68, x, 5, 69, "DREDBRICK");
    if (x % 2) D.cell(x, 6, 68, "DREDBRICK");
    if (x % 6 === 0) D.cell(x, 4, 67, "MAGMA");
  }
  [[8, 12], [22, 15], [45, 15], [62, 12]].forEach(function (t) {
    D.box(t[0] - 2, 0, 66, t[0] + 2, t[1] - 3, 70, "OBSIDIAN");
    D.cone(t[0], 68, 3, 0.4, t[1] - 2, 4, function (j) { return j > 2 ? "MAGMA" : "DREDBRICK"; });
    D.cell(t[0], t[1] - 5, 65, "NE_RED");
  });
  D.box(31, 0, 67, 36, 7, 70, "OBSIDIAN"); D.box(32, 0, 66, 35, 5, 66, "LAVA"); D.box(32, 8, 68, 35, 8, 68, "GOLD");
  D.scatter(-2, -2, 75, 61, 5, [
    { w: 2, d: 2, h: 6, m: 1, fn: function (x, z) { var hh = D.ri(2, 5); D.cone(x, z, 1.4, 0.2, 0, hh, function (k) { return k === hh ? "MAGMA" : "OBSIDIAN"; }); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 0, z, "DARKSTONE"); D.cell(x, 1, z, "MAGMA"); } }
  ], 0.45);
  D.frame({ wall: "DREDBRICK", wallH: 2, trim: "DARKSTONE", pillar: "OBSIDIAN", pillarH: 7, step: 8, light: "MAGMA", banners: ["RED", "ORANGE", "BLACK", "RED"], arch: "NE_RED" });
  BP.Art.podium(D, BP.STAGES.volcano, "MAGMA");
};
