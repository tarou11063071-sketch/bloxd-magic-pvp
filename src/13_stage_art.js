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
// 1. GRAND GARDEN
// moat + raised marble plaza with a 3-tier fountain, 4 stone bridges,
// a white marble gazebo behind the board, cherry rows and flower beds
// ==================================================
BP.STAGES.garden.icon = "Apple";
BP.STAGES.garden.decor = function (D) {
  var x, z;
  D.seed(1101);
  D.floor(-1, "GRASS");
  // gravel walk around the outer loop
  for (x = 3; x <= 64; x++) for (z = 3; z <= 64; z++) {
    if (x <= 8 || x >= 59 || z <= 8 || z >= 59) D.cell(x, -1, z, (x + z) % 2 ? "GRAVEL" : "PATH");
  }
  // moat between the loops (water over a stone bed, curb with lanterns)
  for (x = 9; x <= 58; x++) for (z = 9; z <= 58; z++) {
    if (x >= 18 && x <= 49 && z >= 18 && z <= 49) continue;
    D.cell(x, -2, z, "SBRICKS");
    D.cell(x, -1, z, "WATER");
  }
  for (x = 8; x <= 59; x++) { D.cell(x, 0, 8, "SBRICKS"); D.cell(x, 0, 59, "SBRICKS"); D.cell(8, 0, x, "SBRICKS"); D.cell(59, 0, x, "SBRICKS"); }
  for (x = 10; x <= 58; x += 4) { D.cell(x, 1, 8, "LANTERN"); D.cell(x, 1, 59, "LANTERN"); D.cell(8, 1, x, "LANTERN"); D.cell(59, 1, x, "LANTERN"); }
  // raised plaza (y 1): quartz checker floor, balustrade
  for (x = 18; x <= 49; x++) for (z = 18; z <= 49; z++) {
    var edge = x === 18 || x === 49 || z === 18 || z === 49;
    if (edge) { D.cell(x, 0, z, "SBRICKS"); D.cell(x, 1, z, "QUARTZC"); D.cell(x, 2, z, (x + z) % 2 ? "QSLAB" : "QUARTZ"); }
    else D.cell(x, 1, z, ((x >> 1) + (z >> 1)) % 2 ? "QUARTZ" : "WHITE");
  }
  // centre: 3-tier fountain (top y 15), flower corners, lamps
  D.disc(33.5, 33.5, 7.6, 1, "SSBRICKS");
  D.fountain(33.5, 33.5, 2, [7, 4.6, 2.4], "QUARTZ");
  [[23, 23], [43, 23], [23, 43], [43, 43]].forEach(function (c) {
    D.box(c[0], 2, c[1], c[0] + 1, 2, c[1] + 1, "LEAVES");
    D.cell(c[0], 3, c[1], "TULIP_P"); D.cell(c[0] + 1, 3, c[1] + 1, "TULIP_W"); D.cell(c[0] + 1, 3, c[1], "TULIP_R");
  });
  [[24, 30], [43, 30], [24, 37], [43, 37], [30, 24], [37, 24]].forEach(function (c) { D.lamp(c[0], 2, c[1], 3, "LANTERN", "DFENCE"); });
  // 4 stone bridges: parapets with lamps
  [[2, 6, 1, "x"], [3, 6, 1, "x"], [6, 2, 1, "z"], [6, 3, 1, "z"], [10, 7, 2, "x"], [11, 7, 2, "x"], [7, 10, 1, "z"], [7, 11, 1, "z"]].forEach(function (b) {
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
  D.cell(gx, 9, gz, "LANTERN");
  D.fountain(gx, gz, 2, [2.6], "QUARTZ");
  // smaller gazebos in the corners
  D.claim(-3, -3, 6, 6); D.gazebo(1, 1, 0, "QUARTZ", "PINK");
  D.claim(67, -3, 76, 7); D.gazebo(72, 2, 0, "QUARTZ", "LBLUE");
  D.claim(-3, 66, 6, 76); D.gazebo(1, 72, 0, "QUARTZ", "YELLOW");
  D.claim(67, 66, 76, 76); D.gazebo(72, 72, 0, "QUARTZ", "LIME");
  // perimeter: low hedge, quartz pillars with lanterns, glass arches, banners
  D.frame({ wall: "LEAVES", wallH: 1, pillar: "QUARTZ", pillarH: 7, step: 8, light: "LANTERN", banners: ["PINK", "YELLOW", "LIME", "WHITE"], arch: "GLASS" });
  // cherry rows on the flanks and behind, flower beds in front
  for (z = 12; z <= 60; z += 6) { D.tree(0, 0, z, "cherry", 5); if (z < 44 || z > 56) { D.tree(67, 0, z, z % 12 ? "maple" : "cherry", 5); D.tree(73, 0, z + 3, "cherry", 6); } }
  for (x = 8; x <= 64; x += 6) if (x < 25 || x > 41) D.tree(x, 0, 70, "cherry", 6);
  for (x = 8; x <= 62; x += 4) { D.flowers(x, -1, x + 2, 1, 0, 0.75); D.cell(x + 1, 0, 2, "LEAVES"); }
  D.scatter(3, 6, 75, 66, 4, [
    { w: 3, d: 1, h: 2, fn: function (x, z) { D.bench(x + 1, 0, z, "x"); } },
    { w: 1, d: 1, h: 4, fn: function (x, z) { D.lamp(x, 0, z, 3, "LANTERN", "DFENCE"); } },
    { w: 2, d: 2, h: 1, fn: function (x, z) { D.flowers(x, z, x + 1, z + 1, 0, 0.9); } }
  ], 0.6);
};

// ==================================================
// 2. PIRATE BAY
// sea, 3 sand / jungle islands, piers on posts, a giant pirate ship,
// a lighthouse, skull rock, treasure on the sea floor below the
// low-tide shortcut, cannons next to the cannon tiles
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
      if (!cx && !cz) D.cell(xx, 1, zz, (xx > x1 + 1 && xx < x2 - 1 && zz > z1 + 1 && zz < z2 - 1) ? "GRASS" : "SAND");
    }
  };
  island(2, 2, 25, 25);    // NW
  island(42, 2, 65, 25);   // NE
  island(22, 42, 55, 65);  // south
  // sunken treasure under the low-tide shortcut (seen through the water)
  for (x = 23; x <= 34; x++) for (z = 18; z <= 44; z++) {
    if (!((z <= 23) || (x >= 29 && x <= 33))) continue;
    D.cell(x, -2, z, (x + z) % 3 ? "GOLD" : "GOLDDEC");
  }
  [[24, 26], [35, 21], [26, 38], [35, 33]].forEach(function (p) { D.treasure(p[0], -1, p[1]); });
  for (i = 0; i < 60; i++) {
    x = D.ri(36, 52); z = D.ri(27, 42);
    if (!D.isOcc(x, z)) D.cell(x, -2, z, D.pk(["PINK", "ORANGE", "YELLOW", "MAGENTA", "LIME", "CYAN"]));
  }
  // treasure islet in the middle of the bay
  D.disc(44.5, 34.5, 2.6, -1, "SAND"); D.disc(44.5, 34.5, 2, 0, "SAND");
  D.claim(41, 31, 48, 38); D.palm(45, 1, 35, 5); D.treasure(43, 1, 33);
  // piers: posts with torches and rope rails along the wooden tiles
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
  [[5, 2], [6, 2], [7, 2], [8, 2], [3, 10], [4, 10]].forEach(function (p) { pier(p[0], p[1], "x"); });
  [[11, 5], [11, 6], [11, 7], [11, 8], [11, 9], [2, 5], [2, 6], [2, 7], [2, 8], [2, 9]].forEach(function (p) { pier(p[0], p[1], "z"); });
  // island courtyards: campfire, tiki huts, treasure vault
  var hut = function (hx, hz) {
    D.box(hx, 2, hz, hx + 2, 2, hz + 2, "PLANKS");
    [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(function (c) { D.cell(hx + c[0], 3, hz + c[1], "FENCE"); });
    D.box(hx, 4, hz, hx + 2, 4, hz + 2, "HAY");
  };
  D.box(10, 2, 10, 12, 2, 12, "SAND"); D.cell(11, 2, 11, "MAGMA"); D.cell(11, 3, 11, "TORCH");
  hut(14, 13);
  D.treasure(51, 3, 11); hut(54, 13);
  for (x = 30; x <= 46; x += 4) { D.treasure(x, 2, 55); D.cell(x + 2, 2, 56, "CHEST"); }
  // palms on sand mounds outside the islands and on the far shore
  [[0, 9], [0, 20], [67, 9], [67, 20]].forEach(function (p) { D.box(p[0], -1, p[1] - 1, p[0] + 1, 0, p[1] + 1, "SAND"); D.palm(p[0] + (p[0] ? 0 : 1), 1, p[1], 6); });
  [[26, 64], [38, 64], [50, 64]].forEach(function (p) { D.palm(p[0], 2, p[1], 5); });
  // cannons next to the cannon tiles
  var cannon = function (cx, cy, cz, dx, dz) {
    for (var k = 0; k < 3; k++) D.cell(cx + dx * k, cy + 1, cz + dz * k, k === 2 ? "BLACK" : "IRON");
    D.cell(cx + dz, cy, cz + dx, "PL_BROWN"); D.cell(cx - dz, cy, cz - dx, "PL_BROWN");
    D.cell(cx - dx, cy, cz - dz, "BLACK");
  };
  cannon(3, 2, 6, -1, 0);
  cannon(36, 2, 64, 0, 1);
  // giant pirate ship moored east of the board (masts 16 high)
  D.claim(66, 23, 76, 56);
  D.ship(71, 27, -1, 26, 16, "W_WHITE");
  // lighthouse on the south-west islet (landmark, 19 high)
  D.claim(2, 64, 14, 76);
  D.disc(8, 70, 5, -1, "SAND"); D.disc(8, 70, 4.5, 0, "SAND"); D.disc(8, 70, 3.5, 1, "MOSSY");
  for (var y = 2; y <= 14; y++) D.ring(8, 70, 2, y, ((y - 2) >> 1) % 2 ? "WHITE" : "RED", 2);
  D.disc(8, 70, 2.6, 15, "IRON");
  D.ring(8, 70, 2, 16, "GL_YELLOW"); D.ring(8, 70, 2, 17, "GL_YELLOW");
  D.cell(8, 16, 70, "LIGHT"); D.cell(8, 17, 70, "GOLD");
  D.cone(8, 70, 2.6, 0.5, 18, 2, "RED");
  // skull rock in the north-east corner
  D.claim(67, -3, 76, 8);
  D.dome(72, -1, 4, 3, "STONE");
  D.disc(72, 4, 2.4, -1, "STONE");
  D.cell(71, 1, 2, "BLACK"); D.cell(73, 1, 2, "BLACK"); D.cell(72, 0, 1, "BLACK");
  D.treasure(70, 0, 8);
  // wreck in the far south-east
  D.claim(57, 66, 66, 76);
  D.box(58, -2, 70, 64, -1, 73, "PINE_PLANKS"); D.box(61, 0, 71, 61, 6, 71, "PINE_LOG"); D.box(60, 3, 72, 62, 5, 72, "W_WHITE");
  // harbour frame: wooden posts with lanterns and pirate flags
  D.frame({ pillar: "PINE_LOG", pillarH: 5, step: 8, light: "LANTERN", banners: ["BLACK", "RED", "BLACK", "BLUE"] });
  D.scatter(-2, 27, 75, 75, 5, [
    { w: 2, d: 2, h: 2, m: 1, fn: function (x, z) { D.box(x, -1, z, x + 1, 0, z + 1, D.pk(["STONE", "MOSSY", "DARKSTONE"])); D.cell(x, 1, z, "MOSSY"); } }
  ], 0.3);
};

// ==================================================
// 3. METRO CITY
// ring railway around the board with 4 stations and parked trains,
// a 2-floor shopping mall with an atrium and a clock tower behind the
// board, glass highway rails, escalators, neon billboards, plazas
// ==================================================
BP.STAGES.metro.icon = "Speed Potion";
BP.STAGES.metro.decor = function (D) {
  var x, z, i;
  D.seed(3303);
  for (x = -3; x <= 76; x++) for (z = -3; z <= 76; z++) D.cell(x, -1, z, ((x >> 1) + (z >> 1)) % 2 ? "LGRAY" : "SMOOTH");
  BP.Board.tiles.forEach(function (t) {
    var bx = t.gx * 5, bz = t.gz * 5;
    D.box(bx - 1, -1, bz - 1, bx + 3, -1, bz + 3, "BLACK");
  });
  // ring railway (circle line) + 4 platforms with glass canopies
  D.rails(-3, -2, 76, 0, -1);
  D.rails(-2, 1, 0, 76, -1);
  D.rails(68, 1, 70, 76, -1);
  D.rails(1, 59, 67, 61, -1);
  var station = function (x1, z1, x2, z2, col) {
    D.box(x1, 0, z1, x2, 0, z2, "QSLAB");
    for (var xx = x1; xx <= x2; xx++) for (var zz = z1; zz <= z2; zz++) {
      var ed = xx === x1 || xx === x2 || zz === z1 || zz === z2;
      D.cell(xx, 4, zz, ed ? "GL_WHITE" : "GL_" + col);
    }
    [[x1, z1], [x2, z1], [x1, z2], [x2, z2]].forEach(function (c) { D.box(c[0], 1, c[1], c[0], 3, c[1], "IRON"); D.cell(c[0], 4, c[1], "NE_" + col); });
    D.cell(Math.floor((x1 + x2) / 2), 5, Math.floor((z1 + z2) / 2), "NE_WHITE");
  };
  station(10, 1, 22, 3, "YELLOW");   // N
  station(63, 11, 66, 21, "CYAN");   // E
  station(40, 58, 52, 58, "PINK");   // S
  station(1, 40, 3, 52, "LIME");     // W
  D.train(6, -2, 0, "x", 3, ["YELLOW", "RED", "YELLOW"]);
  D.train(68, 8, 0, "z", 3, ["CYAN", "BLUE", "CYAN"]);
  D.train(42, 59, 0, "x", 3, ["PINK", "MAGENTA", "PINK"]);
  D.train(-2, 30, 0, "z", 3, ["LIME", "GREEN", "LIME"]);
  // highway: glass railing + neon strips
  for (x = 8; x <= 59; x++) {
    var hh = 0;
    BP.Board.tiles.forEach(function (t) { if (t.gz === 6 && t.h > hh && Math.abs(t.gx * 5 + 1 - x) <= 3) hh = t.h; });
    if (hh > 0) { D.cell(x, hh, 29, "NE_CYAN"); D.cell(x, hh + 1, 29, "GL_WHITE"); D.cell(x, hh, 33, "NE_MAGENTA"); }
  }
  // escalators beside both highway ramps
  for (i = 0; i <= 13; i++) {
    var sy = Math.min(5, Math.floor(i / 2.4));
    [9 + i, 58 - i].forEach(function (ex) {
      D.box(ex, 0, 34, ex, sy, 35, "GRAY");
      D.cell(ex, sy, 34, "BLACK"); D.cell(ex, sy, 35, "BLACK");
      D.cell(ex, sy + 1, 36, "IRON");
    });
  }
  // shopping blocks (2 floors, glass fronts, neon), stalls, plazas
  D.building(10, 9, 27, 15, 0, 8, "WHITE", "PINK", "NE_PINK");
  D.building(35, 9, 57, 15, 0, 9, "LGRAY", "BLUE", "NE_CYAN");
  D.building(12, 38, 21, 44, 0, 8, "WHITE", "CYAN", "NE_LBLUE");
  [[11, 19, "RED"], [17, 19, "YELLOW"], [23, 19, "ORANGE"], [36, 19, "LIME"], [42, 19, "PINK"], [48, 19, "CYAN"], [54, 19, "ORANGE"],
    [36, 49, "PINK"], [42, 49, "YELLOW"], [48, 49, "LIME"], [54, 49, "RED"]].forEach(function (s) { D.stall(s[0], 0, s[1], "W_" + s[2], "W_WHITE"); });
  D.fountain(18.5, 25.5, 0, [2.6], "QUARTZ");
  for (x = 36; x <= 57; x += 3) { D.cell(x, 0, 25, "PL_BROWN"); D.cell(x, 1, 25, "LEAVES"); D.cell(x + 1, 0, 25, "TULIP_R"); }
  for (x = 36; x <= 44; x += 4) BP.Art.table(D, x, 39, 0, "WHITE");
  D.flowers(9, 47, 22, 53, 0, 0.5);
  D.bench(14, 0, 50, "x");
  // the mall: shop fronts, balcony, glass 2nd floor, neon signs, atrium
  D.claim(1, 62, 67, 76);
  var cols = ["PINK", "CYAN", "YELLOW", "LIME", "ORANGE", "MAGENTA", "LBLUE", "RED", "PURPLE", "GREEN"];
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
  // clock tower behind the atrium (landmark, 18 high)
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
  D.scatter(-2, 5, 76, 57, 4, [
    { w: 1, d: 1, h: 4, fn: function (x, z) { D.lamp(x, 0, z, 3, "NE_WHITE", "IRON"); } },
    { w: 3, d: 1, h: 2, fn: function (x, z) { D.bench(x + 1, 0, z, "x"); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 0, z, "PL_BROWN"); D.cell(x, 1, z, "LEAVES"); } }
  ], 0.6);
  BP.Art.podium(D, BP.STAGES.metro, "NE_YELLOW");
};

// ==================================================
// 4. ROYAL CASINO
// black / gold floor, purple stage with a giant glowing roulette,
// crystal chandelier, slot tower, neon corridor, card tables, dice statues
// ==================================================
BP.STAGES.casino.icon = "Gold Bar";
BP.STAGES.casino.decor = function (D) {
  var x, z, i;
  D.seed(4404);
  for (x = -3; x <= 76; x++) for (z = -3; z <= 76; z++) {
    var line = (x % 5 === 4) || (z % 5 === 4);
    D.cell(x, -1, z, line ? "GOLDDEC" : (((x + z) & 1) ? "BLACK" : "OBSIDIAN"));
  }
  for (x = 3; x <= 64; x++) for (z = 3; z <= 64; z++) {
    if (x > 8 && x < 59 && z > 8 && z < 59) continue;
    D.cell(x, 0, z, x === 3 || x === 64 || z === 3 || z === 64 ? "CP_YELLOW" : "CP_RED");
  }
  // purple stage under the ring (y 0..2), neon trim, golden stairs
  for (x = 18; x <= 49; x++) for (z = 18; z <= 49; z++) {
    var ed = x === 18 || x === 49 || z === 18 || z === 49;
    if (ed) { D.box(x, 0, z, x, 1, z, "PURPLE"); D.cell(x, 2, z, (x + z) % 3 ? "NE_MAGENTA" : "GOLD"); }
    else D.cell(x, 2, z, ((x + z) & 1) ? "BLACK" : "PURPLE");
  }
  for (i = 0; i < 3; i++) {
    D.box(24 + i, 0, 17, 24 + i, 1, 17, "GOLD"); D.cell(24 + i, 0, 16, "GOLDDEC");
    D.box(40 + i, 0, 50, 40 + i, 1, 50, "GOLD"); D.cell(40 + i, 0, 51, "GOLDDEC");
    D.box(17, 0, 24 + i, 17, 1, 24 + i, "GOLD"); D.cell(16, 0, 24 + i, "GOLDDEC");
    D.box(50, 0, 40 + i, 50, 1, 40 + i, "GOLD"); D.cell(51, 0, 40 + i, "GOLDDEC");
  }
  D.claim(16, 16, 51, 51);
  // giant roulette in the centre, glowing rim
  D.roulette(33.5, 33.5, 3, 9.5);
  // crystal chandelier high above the wheel
  D.ring(33.5, 33.5, 4.5, 20, "GL_YELLOW");
  D.ring(33.5, 33.5, 2.5, 21, "GL_WHITE");
  for (i = 0; i < 8; i++) D.cell(Math.round(33.5 + Math.cos(i * Math.PI / 4) * 4.5), 19, Math.round(33.5 + Math.sin(i * Math.PI / 4) * 4.5), "LANTERN");
  D.box(33, 21, 33, 33, 25, 33, "GL_YELLOW");
  D.cell(33, 26, 33, "GOLD");
  // slot tower behind the board (landmark, 18 high) + 2 dice statues
  D.claim(27, 64, 40, 74);
  D.slotTower(29, 67, 0, 16);
  D.claim(12, 66, 18, 72); BP.Art.dice(D, 14, 0, 68);
  D.claim(50, 66, 56, 72); BP.Art.dice(D, 52, 0, 68);
  // neon corridor on the east side
  D.claim(63, -3, 76, 63);
  for (z = -2; z <= 62; z++) for (x = 65; x <= 73; x++) D.cell(x, 0, z, x === 65 || x === 73 ? "CP_YELLOW" : "CP_RED");
  var neon = ["NE_PINK", "NE_CYAN", "NE_YELLOW", "NE_MAGENTA", "NE_LIME"];
  for (z = -1, i = 0; z <= 61; z += 4, i++) {
    D.box(64, 0, z, 64, 4, z, "BLACK"); D.box(74, 0, z, 74, 4, z, "BLACK");
    D.cell(64, 5, z, "GOLD"); D.cell(74, 5, z, "GOLD");
    D.arch(64, z, "x", 11, 5, 0, "BLACK", neon[i % neon.length]);
    BP.Art.slot(D, 75, 0, z + 2, neon[(i + 2) % neon.length]);
  }
  // slot rows on the west side
  D.claim(-3, 6, 3, 62);
  for (z = 8; z <= 61; z += 2) { BP.Art.slot(D, -1, 0, z, neon[z % neon.length]); BP.Art.slot(D, 2, 0, z, neon[(z + 2) % neon.length]); }
  // card tables in front of the board
  for (x = 8; x <= 58; x += 6) BP.Art.table(D, x, 0, 0, x % 12 === 8 ? "GREEN" : "RED");
  D.scatter(9, 9, 58, 58, 4, [
    { w: 1, d: 1, h: 3, fn: function (x, z) { BP.Art.slot(D, x, 0, z, D.pk(neon)); } },
    { w: 2, d: 1, h: 1, fn: function (x, z) { D.cell(x, 0, z, "GOLD"); D.cell(x + 1, 0, z, "GOLDDEC"); } }
  ], 0.75);
  D.frame({ wall: "BLACK", wallH: 1, trim: "GOLD", pillar: "BLACK", pillarH: 7, step: 8, light: "NE_YELLOW", banners: ["RED", "PURPLE", "YELLOW", "MAGENTA"], arch: "NE_MAGENTA" });
  BP.Art.podium(D, BP.STAGES.casino, "GOLD");
};

// ==================================================
// 5. SPACE STATION
// starfield far below, 4 floating decks with thrusters, glass tube
// bridges, a swirling black hole, observation dome, rocket pad, planets
// ==================================================
BP.STAGES.space.icon = "Moonstone Orb";
BP.STAGES.space.decor = function (D) {
  var x, z, i;
  D.seed(5505);
  D.floor(-12, "BLACK");
  for (i = 0; i < 320; i++) D.cell(D.ri(-3, 76), D.ri(-11, -9), D.ri(-3, 76), D.pk(["NE_WHITE", "NE_WHITE", "NE_YELLOW", "NE_CYAN", "NE_PURPLE"]));
  // decks: plate, neon rim, under-structure, thrusters, greenhouse + antenna
  [[1, 1, 2], [10, 1, 4], [10, 10, 6], [1, 10, 3]].forEach(function (d) {
    var x0 = d[0] * 5 - 1, z0 = d[1] * 5 - 1, h = d[2], x1 = x0 + 19, z1 = z0 + 19;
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
    var cx = x0 + 9.5, cz = z0 + 9.5;
    D.disc(cx, cz, 3, h, "NE_PURPLE");
    D.dome(cx, h + 1, cz, 2.6, "GL_LIME");
    D.box(Math.floor(cx), h + 1, Math.floor(cz), Math.floor(cx), h + 3, Math.floor(cz), "IRON");
    D.cell(Math.floor(cx), h + 4, Math.floor(cz), "NE_RED");
  });
  // glass tube bridges
  BP.Art.tiles(function (t) { return !t.tags.deck; }).forEach(function (t) {
    BP.Art.tube(D, t, (t.gz === 2 || t.gz === 12) ? "x" : "z");
  });
  // black hole: spiral accretion disk funnelling down, dark core, jets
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
  for (i = 1; i <= 15; i++) D.cell(36, i, 36, i % 3 ? "NE_PURPLE" : "GL_PURPLE");
  for (i = -11; i <= -5; i++) D.cell(36, i, 36, "NE_PURPLE");
  // observation dome (far side)
  D.claim(29, 64, 44, 76);
  D.disc(36.5, 70.5, 5, 0, "WHITE");
  D.ring(36.5, 70.5, 5, 0, "NE_CYAN");
  D.disc(36.5, 70.5, 4, -1, "IRON");
  D.dome(36.5, 1, 70.5, 4.4, "GL_LBLUE");
  D.tree(36, 1, 70, "jungle", 3);
  D.cell(34, 1, 69, "NE_PURPLE"); D.cell(39, 1, 72, "NE_CYAN");
  // rocket pad (west side, 19 high)
  D.claim(-3, 29, 6, 43);
  D.rocket(1, 36, 0, 18);
  // planets
  D.claim(64, 64, 76, 76);
  D.sphere(71, 7, 71, 3, "ORANGE");
  D.ring(71, 71, 4.5, 7, "YELLOW");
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
// lava sea with a dark crust and glowing rivers, stepped obsidian cone
// up to the summit ring (+10), crater lake, lava falls, obsidian gate
// towers at the start, chain bridge, spires, fortress walls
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
  // stepped cone (visible shell only), rock bands, embers, lava falls on the diagonals
  var R = function (yy) { return 22.5 - yy * 1.4; };
  for (y = 0; y <= 9; y++) {
    var r0 = R(y), r1 = y < 9 ? R(y + 1) - 1.2 : 0;
    var band = y % 3 === 0 ? "DREDBRICK" : (y % 3 === 1 ? "DARKSTONE" : "OBSIDIAN");
    for (x = Math.floor(cx - r0); x <= Math.ceil(cx + r0); x++) for (z = Math.floor(cz - r0); z <= Math.ceil(cz + r0); z++) {
      var d = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz));
      if (d > r0 + 0.3 || d < r1) continue;
      var diag = Math.abs(Math.abs(x - cx) - Math.abs(z - cz)) < 0.6 && d > r0 - 1.5;
      var ember = (y === 2 || y === 5 || y === 8) && d > r0 - 0.8 && (x + z) % 5 === 0;
      D.cell(x, y, z, diag ? "LAVA" : (ember ? "NE_ORANGE" : (D.r() < 0.12 ? "MAGMA" : band)));
    }
  }
  // crater lake inside the summit ring
  D.disc(cx, cz, 4.6, 8, "MAGMA");
  D.disc(cx, cz, 4.6, 9, "DREDBRICK");
  D.disc(cx, cz, 3.6, 9, "LAVA");
  D.ring(cx, cz, 4.6, 10, "OBSIDIAN");
  // obsidian spires behind the summit
  [[23, 47, 12], [44, 47, 12], [52, 53, 4]].forEach(function (p) {
    D.cone(p[0], p[1], 1.6, 0.3, 0, p[2], function (j) { return j > p[2] - 3 ? "MAGMA" : "OBSIDIAN"; });
  });
  // obsidian gate towers at the start (west edge)
  D.claim(-3, 42, 4, 60);
  [[44, 48], [54, 58]].forEach(function (t) {
    D.box(-2, 0, t[0], 2, 11, t[1], "OBSIDIAN");
    for (var yy = 3; yy <= 10; yy += 3) { D.cell(2, yy, t[0] + 2, "NE_RED"); D.cell(1, yy, t[0], "NE_ORANGE"); }
    for (var k = 0; k <= 4; k += 2) { D.cell(-2 + k, 12, t[0], "DREDBRICK"); D.cell(-2 + k, 12, t[1], "DREDBRICK"); D.cell(-2, 12, t[0] + k, "DREDBRICK"); D.cell(2, 12, t[0] + k, "DREDBRICK"); }
    D.cell(0, 12, t[0] + 2, "MAGMA"); D.cell(0, 13, t[0] + 2, "LIGHT");
  });
  for (z = 49; z <= 53; z++) { D.box(0, 9, z, 2, 10, z, "OBSIDIAN"); if (z % 2) D.cell(1, 8, z, "IRON"); }
  D.box(0, 11, 51, 2, 11, 51, "GOLD");
  // chain bridge on the locked shortcut
  [[6, 2, 7], [6, 3, 8], [6, 4, 9]].forEach(function (p) {
    var bx = p[0] * 5, bz = p[1] * 5;
    for (var k = -1; k <= 3; k++) { D.cell(bx - 1, p[2] + 1, bz + k, "IRON"); D.cell(bx + 3, p[2] + 1, bz + k, "IRON"); }
    D.box(bx - 1, 0, bz - 1, bx - 1, p[2] + 2, bz - 1, "OBSIDIAN"); D.box(bx + 3, 0, bz - 1, bx + 3, p[2] + 2, bz - 1, "OBSIDIAN");
  });
  D.claim(10, 10, 57, 57);
  D.scatter(-2, -2, 75, 75, 5, [
    { w: 2, d: 2, h: 6, m: 1, fn: function (x, z) { var hh = D.ri(2, 5); D.cone(x, z, 1.4, 0.2, 0, hh, function (k) { return k === hh ? "MAGMA" : "OBSIDIAN"; }); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 0, z, "DARKSTONE"); D.cell(x, 1, z, "MAGMA"); } }
  ], 0.45);
  D.frame({ wall: "DREDBRICK", wallH: 2, trim: "DARKSTONE", pillar: "OBSIDIAN", pillarH: 7, step: 8, light: "MAGMA", banners: ["RED", "ORANGE", "BLACK", "RED"], arch: "NE_RED" });
  BP.Art.podium(D, BP.STAGES.volcano, "MAGMA");
};
