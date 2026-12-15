// ==================================================
// 13_stage_art.js
// The scenery of the 6 boards (plain setBlock work through the build
// queue; no mesh entities). Every builder works in local coordinates:
// floor at y = -1, a tile (gx, gz) covers x = gx*5 .. gx*5+2 at y = h.
// Board.cells() drops any decoration above a tile or path column and
// clips to the 60 x 60 area, so props can never cover the route.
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
  var A = BP.CFG.AREA_MIN, Z = A + BP.CFG.AREA - 1, x, z;
  D.seed(1101);
  D.floor(-1, "GRASS");
  // gravel walk around the outer loop
  for (x = 8; x <= 49; x++) for (z = 8; z <= 49; z++) {
    var ring = x <= 13 || x >= 44 || z <= 13 || z >= 44;
    if (ring) D.cell(x, -1, z, (x + z) % 2 ? "GRAVEL" : "PATH");
  }
  // moat between the loops (water over a stone bed, curb around it)
  for (x = 14; x <= 43; x++) for (z = 14; z <= 43; z++) {
    if (x >= 19 && x <= 38 && z >= 19 && z <= 38) continue;
    D.cell(x, -2, z, "SBRICKS");
    D.cell(x, -1, z, "WATER");
  }
  for (x = 13; x <= 44; x++) { D.cell(x, 0, 13, "SBRICKS"); D.cell(x, 0, 44, "SBRICKS"); D.cell(13, 0, x, "SBRICKS"); D.cell(44, 0, x, "SBRICKS"); }
  for (x = 13; x <= 44; x += 4) { D.cell(x, 1, 13, "LANTERN"); D.cell(x, 1, 44, "LANTERN"); D.cell(13, 1, x, "LANTERN"); D.cell(44, 1, x, "LANTERN"); }
  // raised plaza (y 1) with a quartz checker floor and a balustrade
  for (x = 19; x <= 38; x++) for (z = 19; z <= 38; z++) {
    var edge = x === 19 || x === 38 || z === 19 || z === 38;
    if (edge) { D.cell(x, 0, z, "SBRICKS"); D.cell(x, 1, z, "QUARTZC"); D.cell(x, 2, z, (x + z) % 2 ? "QSLAB" : "QUARTZ"); }
    else D.cell(x, 1, z, ((x >> 1) + (z >> 1)) % 2 ? "QUARTZ" : "WHITE");
  }
  // centre: 3-tier fountain (top ~ y 15), 4 flower corners, lamps
  D.disc(28.5, 28.5, 5.6, 1, "SSBRICKS");
  D.fountain(28.5, 28.5, 2, [5, 3.2, 1.6], "QUARTZ");
  [[23, 23], [33, 23], [23, 33], [33, 33]].forEach(function (c) {
    D.box(c[0], 2, c[1], c[0] + 1, 2, c[1] + 1, "LEAVES");
    D.cell(c[0], 3, c[1], "TULIP_P"); D.cell(c[0] + 1, 3, c[1] + 1, "TULIP_W");
  });
  [[24, 26], [33, 26], [24, 31], [33, 31]].forEach(function (c) { D.lamp(c[0], 2, c[1], 3, "LANTERN", "DFENCE"); });
  // 4 stone bridges: parapets with lamps
  BP.Art.parapet(D, 3, 5, 1, "x", "SBRICKS", "QSLAB", "LANTERN");
  BP.Art.parapet(D, 5, 3, 1, "z", "SBRICKS", "QSLAB", "LANTERN");
  BP.Art.parapet(D, 6, 8, 1, "z", "SBRICKS", "QSLAB", "LANTERN");
  BP.Art.parapet(D, 8, 6, 2, "x", "SBRICKS", "QSLAB", "LANTERN");
  BP.Art.podium(D, BP.STAGES.garden, "QUARTZ");
  // grand white marble gazebo behind the board (landmark, 14 high)
  var gx = 28, gz = 52;
  D.claim(22, 47, 34, 56);
  D.disc(gx, gz, 4.6, 0, "QUARTZC");
  D.disc(gx, gz, 3.6, 1, "QUARTZ");
  for (var a = 0; a < 8; a++) {
    var px = Math.round(gx + Math.cos(a * Math.PI / 4) * 3.4), pz = Math.round(gz + Math.sin(a * Math.PI / 4) * 3.4);
    D.box(px, 2, pz, px, 8, pz, "QUARTZ");
    D.cell(px, 9, pz, "GOLD");
  }
  D.disc(gx, gz, 4.4, 9, "WHITE");
  D.dome(gx, 10, gz, 3.6, "QUARTZ");
  D.box(gx, 14, gz, gx, 15, gz, "GOLD");
  D.cell(gx, 8, gz, "LANTERN");
  D.fountain(gx, gz, 2, [2.2], "QUARTZ");
  // two smaller gazebos in the corners + flower gardens
  D.claim(-3, -3, 8, 8); D.gazebo(2, 2, 0, "QUARTZ", "PINK");
  D.claim(47, -3, 56, 8); D.gazebo(52, 3, 0, "QUARTZ", "LBLUE");
  D.claim(-3, 47, 8, 56); D.gazebo(2, 52, 0, "QUARTZ", "YELLOW");
  // perimeter: low hedge, quartz pillars with lanterns, glass arches, banners
  D.frame({ wall: "LEAVES", wallH: 1, pillar: "QUARTZ", pillarH: 7, step: 7, light: "LANTERN", banners: ["PINK", "YELLOW", "LIME", "WHITE"], arch: "GLASS" });
  // cherry rows on the flanks and behind, flower beds in front
  for (z = 10; z <= 46; z += 6) { D.tree(-1, 0, z, "cherry", 5); if (z < 35 || z > 45) D.tree(53, 0, z, z % 12 ? "maple" : "cherry", 5); }
  for (x = 10; x <= 46; x += 6) if (x < 20 || x > 36) D.tree(x, 0, 53, "cherry", 6);
  for (x = 10; x <= 46; x += 4) { D.flowers(x, 0, x + 2, 3, 0, 0.7); D.cell(x + 1, 0, 5, "LEAVES"); }
  // fill the remaining grass with small props
  D.scatter(4, 8, 52, 50, 4, [
    { w: 3, d: 1, h: 2, fn: function (x, z) { D.bench(x + 1, 0, z, "x"); } },
    { w: 1, d: 1, h: 4, fn: function (x, z) { D.lamp(x, 0, z, 3, "LANTERN", "DFENCE"); } },
    { w: 2, d: 2, h: 1, fn: function (x, z) { D.flowers(x, z, x + 1, z + 1, 0, 0.9); } }
  ], 0.7);
};

// ==================================================
// 2. PIRATE BAY
// deep sea, 3 sand / jungle islands, piers on posts, a giant pirate
// ship, a lighthouse, skull rock, treasure on the sea floor below the
// low-tide shortcut, cannons next to the cannon tiles
// ==================================================
BP.STAGES.pirates.icon = "Boat";
BP.STAGES.pirates.decor = function (D) {
  var x, z, i;
  D.seed(2202);
  D.floor(-3, "SAND");
  D.floor(-2, "WATER");
  D.floor(-1, "WATER");
  var island = function (x1, z1, x2, z2) {
    for (var xx = x1; xx <= x2; xx++) for (var zz = z1; zz <= z2; zz++) {
      var cx = (xx === x1 || xx === x2), cz = (zz === z1 || zz === z2);
      if (cx && cz) continue;
      D.cell(xx, -1, zz, "SAND");
      D.cell(xx, 0, zz, "SAND");
      if (!cx && !cz && xx > x1 + 1 && xx < x2 - 1 && zz > z1 + 1 && zz < z2 - 1) D.cell(xx, 1, zz, "GRASS");
      else if (!cx && !cz) D.cell(xx, 1, zz, "SAND");
    }
  };
  island(2, 2, 20, 20);    // NW
  island(32, 2, 50, 20);   // NE
  island(7, 33, 45, 39);   // south causeway
  island(17, 38, 36, 50);  // south island
  // sunken treasure under the shortcut (seen through the water at low tide)
  for (x = 19; x <= 29; x++) for (z = 14; z <= 34; z++) {
    var onRoute = (z >= 14 && z <= 18 && x >= 19) || (x >= 24 && x <= 28);
    if (!onRoute) continue;
    D.cell(x, -3, z, (x + z) % 3 ? "GOLD" : "GOLDDEC");
    if ((x === 24 || x === 28) && z % 3 === 0) D.cell(x, -2, z, z % 2 ? "CHEST" : "GOLD");
  }
  [[22, 24], [30, 21], [22, 31], [30, 30]].forEach(function (p) { D.treasure(p[0], -2, p[1]); });
  // coral garden in the open sea
  for (i = 0; i < 40; i++) {
    x = D.ri(30, 38); z = D.ri(20, 32);
    if (!D.isOcc(x, z)) D.cell(x, -2, z, D.pk(["PINK", "ORANGE", "YELLOW", "MAGENTA", "LIME"]));
  }
  // piers: posts and rope rails along the wooden tiles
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
  [[2, 4], [2, 5], [2, 6]].forEach(function (p) { pier(p[0], p[1], "z"); });
  [[8, 4], [8, 5], [8, 6]].forEach(function (p) { pier(p[0], p[1], "z"); });
  [[4, 2], [5, 2], [6, 2]].forEach(function (p) { pier(p[0], p[1], "x"); });
  // island props: courtyard campfires, palms on the flanks, treasure, huts
  D.box(10, 2, 10, 12, 2, 12, "SAND"); D.cell(11, 2, 11, "MAGMA"); D.cell(11, 3, 11, "TORCH");
  D.box(40, 2, 10, 42, 2, 12, "SAND"); D.treasure(40, 3, 10);
  [8, 19].forEach(function (pz) { D.box(0, -1, pz - 1, 1, 0, pz + 1, "SAND"); D.palm(1, 1, pz, 6); });
  for (z = 5; z <= 18; z += 4) D.palm(49, 2, z, 6);
  [[9, 36], [44, 36], [18, 46], [35, 46], [18, 41], [35, 41]].forEach(function (p) { D.palm(p[0], 2, p[1], 5); });
  D.treasure(36, 2, 43); D.treasure(17, 2, 43); D.crates(21, 2, 48); D.crates(30, 2, 49);
  // cannons next to the cannon tiles
  var cannon = function (cx, cy, cz, dx, dz) {
    for (var k = 0; k < 3; k++) D.cell(cx + dx * k, cy + 1, cz + dz * k, k === 2 ? "BLACK" : "IRON");
    D.cell(cx + dz, cy, cz + dx, "PL_BROWN"); D.cell(cx - dz, cy, cz - dx, "PL_BROWN");
    D.cell(cx - dx, cy, cz - dz, "BLACK"); D.cell(cx - dx + dz, cy, cz - dz + dx, "BLACK");
  };
  cannon(3, 2, 6, -1, 0);
  cannon(34, 2, 46, 1, 0);
  // giant pirate ship moored east of the board
  D.claim(47, 28, 56, 53);
  D.ship(51, 32, -1, 21, 14, "W_WHITE");
  // lighthouse on the south-west islet (landmark, 19 high)
  D.disc(2, 47, 5, -1, "SAND"); D.disc(2, 47, 4.5, 0, "SAND"); D.disc(2, 47, 3.5, 1, "MOSSY");
  D.claim(-3, 42, 7, 52);
  for (var y = 2; y <= 14; y++) D.ring(2, 47, 2, y, ((y - 2) >> 1) % 2 ? "WHITE" : "RED", 2);
  D.disc(2, 47, 2.6, 15, "IRON");
  D.ring(2, 47, 2, 16, "GL_YELLOW"); D.ring(2, 47, 2, 17, "GL_YELLOW");
  D.cell(2, 16, 47, "LIGHT"); D.cell(2, 17, 47, "GOLD");
  D.cone(2, 47, 2.6, 0.5, 18, 2, "RED");
  // skull rock in the north-east sea
  D.claim(50, -3, 56, 8);
  D.dome(53, -1, 2, 3, "STONE");
  D.disc(53, 2, 2.4, -1, "STONE");
  D.cell(52, 1, 0, "BLACK"); D.cell(54, 1, 0, "BLACK"); D.cell(53, 0, -1, "BLACK");
  D.treasure(52, 0, 5);
  // wreck in the south-east
  D.claim(39, 51, 46, 56);
  D.box(40, -2, 52, 46, -1, 55, "PINE_PLANKS"); D.box(43, 0, 53, 43, 5, 53, "PINE_LOG"); D.box(42, 3, 54, 44, 4, 54, "W_WHITE");
  // harbour frame: wooden posts with lanterns and pirate flags
  D.frame({ pillar: "PINE_LOG", pillarH: 5, step: 8, light: "LANTERN", banners: ["BLACK", "RED", "BLACK", "BLUE"] });
  // rocks in the open water
  D.scatter(-2, 20, 56, 56, 5, [
    { w: 2, d: 2, h: 2, m: 1, fn: function (x, z) { D.box(x, -1, z, x + 1, 0, z + 1, D.pk(["STONE", "MOSSY", "DARKSTONE"])); D.cell(x, 1, z, "MOSSY"); } }
  ], 0.35);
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
  // plaza paving
  for (x = -3; x <= 56; x++) for (z = -3; z <= 56; z++) D.cell(x, -1, z, ((x >> 1) + (z >> 1)) % 2 ? "LGRAY" : "SMOOTH");
  // asphalt under the loop with yellow dashes between the tiles
  BP.Board.tiles.forEach(function (t) {
    var bx = t.gx * 5, bz = t.gz * 5;
    D.box(bx - 1, -1, bz - 1, bx + 3, -1, bz + 3, "BLACK");
  });
  // ring railway (circle line) + 4 platforms with glass canopies
  D.rails(-3, -2, 56, 0, -1);
  D.rails(-2, 1, 0, 56, -1);
  D.rails(53, 1, 55, 56, -1);
  D.rails(1, 44, 52, 46, -1);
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
  station(48, 11, 51, 21, "CYAN");   // E
  station(32, 43, 41, 43, "PINK");   // S
  station(1, 25, 3, 37, "LIME");     // W
  D.train(6, -2, 0, "x", 3, ["YELLOW", "RED", "YELLOW"]);
  D.train(53, 6, 0, "z", 3, ["CYAN", "BLUE", "CYAN"]);
  D.train(36, 44, 0, "x", 3, ["PINK", "MAGENTA", "PINK"]);
  D.train(-2, 20, 0, "z", 3, ["LIME", "GREEN", "LIME"]);
  // highway: glass railing with a neon strip on the camera side
  for (x = 8; x <= 44; x++) {
    var hh = 0;
    BP.Board.tiles.forEach(function (t) { if (t.gz === 4 && t.h > hh && Math.abs(t.gx * 5 + 1 - x) <= 3) hh = t.h; });
    if (hh > 0) { D.cell(x, hh, 19, "NE_CYAN"); D.cell(x, hh + 1, 19, "GL_WHITE"); D.cell(x, hh, 23, "NE_MAGENTA"); }
  }
  // escalators beside both highway ramps (black steps, steel handrails)
  for (i = 0; i <= 12; i++) {
    var sy = Math.min(5, Math.floor(i / 2.4));
    [9 + i, 43 - i].forEach(function (ex) {
      D.box(ex, 0, 24, ex, sy, 25, "GRAY");
      D.cell(ex, sy, 24, "BLACK"); D.cell(ex, sy, 25, "BLACK");
      D.cell(ex, sy + 1, 26, "IRON");
    });
  }
  // shopping blocks in the 4 quadrants (2 floors, glass fronts, neon)
  D.building(10, 9, 22, 13, 0, 7, "WHITE", "PINK", "NE_PINK");
  D.building(29, 9, 43, 13, 0, 7, "LGRAY", "BLUE", "NE_CYAN");
  D.building(10, 27, 17, 32, 0, 7, "WHITE", "CYAN", "NE_LBLUE");
  [[11, 15, "RED"], [17, 15, "YELLOW"], [30, 15, "LIME"], [36, 15, "ORANGE"]].forEach(function (s) { D.stall(s[0], 0, s[1], "W_" + s[2], "W_WHITE"); });
  [[30, 34, "PINK"], [36, 34, "CYAN"]].forEach(function (s) { D.stall(s[0], 0, s[1], "W_" + s[2], "W_WHITE"); });
  // planters in quadrant D, park in quadrant C
  for (x = 30; x <= 43; x += 3) { D.cell(x, 0, 28, "PL_BROWN"); D.cell(x, 1, 28, "LEAVES"); D.cell(x + 1, 0, 28, "TULIP_R"); }
  D.flowers(10, 35, 17, 37, 0, 0.6);
  D.bench(13, 0, 38, "x");
  // the mall: 2 floors + roof, shop fronts, balcony, neon signs, atrium
  D.claim(-3, 47, 56, 56);
  var cols = ["PINK", "CYAN", "YELLOW", "LIME", "ORANGE", "MAGENTA", "LBLUE", "RED", "PURPLE", "GREEN"];
  for (x = -2; x <= 55; x++) {
    var shop = Math.floor((x + 2) / 6), c = cols[shop % cols.length], atrium = x >= 21 && x <= 32;
    for (z = 48; z <= 55; z++) D.cell(x, 8, z, z === 48 ? "NE_" + cols[(shop + 3) % cols.length] : "WHITE");
    D.box(x, 0, 55, x, 7, 55, "WHITE");
    if (atrium) continue;
    var post = (x + 2) % 6 === 0;
    D.box(x, 0, 48, x, 3, 48, post ? "WHITE" : (x % 2 ? "GL_WHITE" : "GL_LBLUE"));
    D.cell(x, 3, 47, "W_" + c);
    D.cell(x, 4, 47, post ? "WHITE" : "QSLAB");
    D.cell(x, 5, 47, "GL_WHITE");
    D.box(x, 4, 49, x, 7, 49, post ? "WHITE" : "GL_LBLUE");
    if (!post && x % 3 === 0) D.cell(x, 6, 48, "NE_" + c);
    D.cell(x, 4, 48, "LGRAY");
  }
  // atrium: open court with fountain, escalators and a glass roof
  D.box(21, -1, 48, 32, -1, 54, "QUARTZ");
  D.fountain(26.5, 50.5, 0, [2.2, 1.2], "QUARTZ");
  for (i = 0; i < 4; i++) { D.box(21 + i, 0, 53, 21 + i, i, 54, "GRAY"); D.box(21 + i, i, 53, 21 + i, i, 54, "BLACK"); D.box(32 - i, 0, 53, 32 - i, i, 54, "GRAY"); D.box(32 - i, i, 53, 32 - i, i, 54, "BLACK"); }
  D.rect(21, 48, 32, 54, 9, "GL_WHITE");
  // clock tower behind the atrium (landmark, 18 high)
  D.box(25, 0, 54, 28, 15, 56, "WHITE");
  D.box(25, 4, 53, 28, 15, 53, "GL_LBLUE");
  D.box(25, 12, 53, 28, 15, 53, "GOLD");
  D.box(26, 13, 52, 27, 14, 52, "NE_WHITE");
  D.cell(26, 14, 51, "BLACK"); D.cell(27, 13, 51, "BLACK");
  D.box(25, 16, 53, 28, 16, 56, "NE_CYAN");
  D.box(26, 17, 54, 27, 18, 55, "GOLD");
  // neon billboards on the roof
  [[2, "PINK"], [12, "CYAN"], [38, "YELLOW"], [48, "LIME"]].forEach(function (b) {
    D.box(b[0], 9, 50, b[0] + 4, 11, 50, "BLACK");
    D.box(b[0] + 1, 10, 49, b[0] + 3, 10, 49, "NE_" + b[1]);
  });
  // street furniture
  D.scatter(-2, 5, 55, 42, 4, [
    { w: 1, d: 1, h: 4, fn: function (x, z) { D.lamp(x, 0, z, 3, "NE_WHITE", "IRON"); } },
    { w: 3, d: 1, h: 2, fn: function (x, z) { D.bench(x + 1, 0, z, "x"); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 0, z, "PL_BROWN"); D.cell(x, 1, z, "LEAVES"); } }
  ], 0.6);
  BP.Art.podium(D, BP.STAGES.metro, "NE_YELLOW");
};

// ==================================================
// 4. ROYAL CASINO
// black / gold floor, purple stage with a giant glowing roulette,
// gold chandelier, slot tower, neon corridor, card tables, dice statues
// ==================================================
BP.STAGES.casino.icon = "Gold Bar";
BP.STAGES.casino.decor = function (D) {
  var x, z, i;
  D.seed(4404);
  for (x = -3; x <= 56; x++) for (z = -3; z <= 56; z++) {
    var line = (x % 5 === 4) || (z % 5 === 4);
    D.cell(x, -1, z, line ? "GOLDDEC" : (((x + z) & 1) ? "BLACK" : "OBSIDIAN"));
  }
  // red carpet lanes around the outer loop
  for (x = 8; x <= 49; x++) for (z = 8; z <= 49; z++) {
    if (x > 13 && x < 44 && z > 13 && z < 44) continue;
    D.cell(x, 0, z, x === 8 || x === 49 || z === 8 || z === 49 ? "CP_YELLOW" : "CP_RED");
  }
  // purple stage under the inner ring (y 0..2), neon trim, stairs
  for (x = 19; x <= 38; x++) for (z = 19; z <= 38; z++) {
    var ed = x === 19 || x === 38 || z === 19 || z === 38;
    if (ed) { D.box(x, 0, z, x, 1, z, "PURPLE"); D.cell(x, 2, z, (x + z) % 3 ? "NE_MAGENTA" : "GOLD"); }
    else D.cell(x, 2, z, ((x + z) & 1) ? "BLACK" : "PURPLE");
  }
  for (i = 0; i < 3; i++) {
    D.box(24 + i, 0, 18, 24 + i, 1, 18, "GOLD"); D.cell(24 + i, 0, 17, "GOLDDEC");
    D.box(31 + i, 0, 39, 31 + i, 1, 39, "GOLD"); D.cell(31 + i, 0, 40, "GOLDDEC");
    D.box(18, 0, 34 + i, 18, 1, 34 + i, "GOLD"); D.cell(17, 0, 34 + i, "GOLDDEC");
    D.box(39, 0, 21 + i, 39, 1, 21 + i, "GOLD"); D.cell(40, 0, 21 + i, "GOLDDEC");
  }
  D.claim(17, 17, 40, 40);
  // giant roulette in the centre hole, glowing rim
  D.roulette(28.5, 28.5, 3, 5.5);
  // gold chandelier high above the wheel
  D.ring(28.5, 28.5, 3, 19, "GL_YELLOW");
  D.ring(28.5, 28.5, 1.5, 20, "GL_WHITE");
  for (i = 0; i < 8; i++) {
    var ax = Math.round(28.5 + Math.cos(i * Math.PI / 4) * 3), az = Math.round(28.5 + Math.sin(i * Math.PI / 4) * 3);
    D.cell(ax, 18, az, "LANTERN");
  }
  D.box(28, 20, 28, 28, 24, 28, "GL_YELLOW");
  D.cell(28, 25, 28, "GOLD");
  // slot tower behind the board (landmark, 18 high) + 2 dice statues
  D.claim(22, 48, 34, 56);
  D.slotTower(24, 50, 0, 16);
  D.claim(8, 49, 14, 55); BP.Art.dice(D, 10, 0, 51);
  D.claim(42, 49, 48, 55); BP.Art.dice(D, 44, 0, 51);
  // neon corridor on the west side
  D.claim(-3, -3, 8, 47);
  for (z = -2; z <= 46; z++) for (x = 0; x <= 6; x++) D.cell(x, 0, z, x === 0 || x === 6 ? "CP_YELLOW" : "CP_RED");
  var neon = ["NE_PINK", "NE_CYAN", "NE_YELLOW", "NE_MAGENTA", "NE_LIME"];
  for (z = -1, i = 0; z <= 45; z += 4, i++) {
    D.box(-1, 0, z, -1, 4, z, "BLACK"); D.box(7, 0, z, 7, 4, z, "BLACK");
    D.cell(-1, 5, z, "GOLD"); D.cell(7, 5, z, "GOLD");
    D.arch(-1, z, "x", 9, 5, 0, "BLACK", neon[i % neon.length]);
    BP.Art.slot(D, -2, 0, z + 2, neon[(i + 2) % neon.length]);
  }
  // slot rows on the east side
  D.claim(50, 8, 56, 47);
  for (z = 9; z <= 46; z += 2) { BP.Art.slot(D, 52, 0, z, neon[z % neon.length]); BP.Art.slot(D, 55, 0, z, neon[(z + 2) % neon.length]); }
  // card tables in front of the board
  for (x = 9; x <= 46; x += 6) BP.Art.table(D, x, 2, 0, x % 12 === 9 ? "GREEN" : "RED");
  // chips and gold bars between the loops
  D.scatter(14, 14, 43, 43, 4, [
    { w: 1, d: 1, h: 3, fn: function (x, z) { BP.Art.slot(D, x, 0, z, D.pk(neon)); } },
    { w: 2, d: 1, h: 1, fn: function (x, z) { D.cell(x, 0, z, "GOLD"); D.cell(x + 1, 0, z, "GOLDDEC"); } }
  ], 0.75);
  D.frame({ wall: "BLACK", wallH: 1, trim: "GOLD", pillar: "BLACK", pillarH: 7, step: 6, light: "NE_YELLOW", banners: ["RED", "PURPLE", "YELLOW", "MAGENTA"], arch: "NE_MAGENTA" });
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
  for (i = 0; i < 220; i++) D.cell(D.ri(-3, 56), D.ri(-11, -9), D.ri(-3, 56), D.pk(["NE_WHITE", "NE_WHITE", "NE_YELLOW", "NE_CYAN", "NE_PURPLE"]));
  // decks: plate, neon rim, under-structure, thrusters, antenna
  [[1, 1, 2], [7, 1, 4], [7, 7, 6], [1, 7, 3]].forEach(function (d) {
    var x0 = d[0] * 5 - 1, z0 = d[1] * 5 - 1, h = d[2], x1 = x0 + 14, z1 = z0 + 14;
    for (var xx = x0; xx <= x1; xx++) for (var zz = z0; zz <= z1; zz++) {
      var rim = xx === x0 || xx === x1 || zz === z0 || zz === z1;
      D.cell(xx, h - 1, zz, rim ? "NE_CYAN" : (((xx + zz) & 1) ? "WHITE" : "LGRAY"));
      if (!rim && xx > x0 + 1 && xx < x1 - 1 && zz > z0 + 1 && zz < z1 - 1) D.cell(xx, h - 2, zz, "IRON");
    }
    [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x0 + 2, z1 - 2], [x1 - 2, z1 - 2]].forEach(function (c) {
      D.cone(c[0], c[1], 1.6, 0.4, h - 5, 2, "IRON");
      D.cell(c[0], h - 6, c[1], "NE_ORANGE");
      D.cell(c[0], h - 7, c[1], "NE_YELLOW");
    });
    var cx = x0 + 7, cz = z0 + 7;
    D.disc(cx, cz, 1.5, h, "NE_PURPLE");
    D.cell(cx, h + 1, cz, "IRON"); D.cell(cx, h + 2, cz, "NE_RED");
  });
  // glass tube bridges
  BP.Art.tiles(function (t) { return !t.tags.deck; }).forEach(function (t) {
    BP.Art.tube(D, t, (t.gz === 2 || t.gz === 8) ? "x" : "z");
  });
  // black hole: spiral accretion disk, dark core, jets
  var cx = 26.5, cz = 26.5;
  for (x = 13; x <= 40; x++) for (z = 13; z <= 40; z++) {
    var dx = x - cx, dz = z - cz, r = Math.sqrt(dx * dx + dz * dz);
    if (r > 11.5 || r < 2) continue;
    var a = Math.atan2(dz, dx) + r * 0.42, arm = ((a % (Math.PI * 2 / 3)) + Math.PI * 2) % (Math.PI * 2 / 3);
    var k = arm < 0.55 ? (r < 6 ? "NE_MAGENTA" : "NE_PURPLE") : (arm < 1.1 ? "PURPLE" : (r < 5 ? "MAGENTA" : "BLACK"));
    D.cell(x, r < 4 ? -3 : (r < 8 ? -2 : -1), z, k);
  }
  D.ring(cx, cz, 3.2, -1, "GL_MAGENTA");
  D.sphere(cx, -2, cz, 2.2, "OBSIDIAN");
  for (i = 1; i <= 14; i++) D.cell(26, i, 26, i % 3 ? "NE_PURPLE" : "GL_PURPLE");
  for (i = -11; i <= -5; i++) D.cell(26, i, 26, "NE_PURPLE");
  // observation dome (far side)
  D.claim(20, 46, 33, 56);
  D.disc(26.5, 51.5, 5, 0, "WHITE");
  D.ring(26.5, 51.5, 5, 0, "NE_CYAN");
  D.disc(26.5, 51.5, 4, -1, "IRON");
  D.dome(26.5, 1, 51.5, 4.4, "GL_LBLUE");
  D.tree(26, 1, 51, "jungle", 3);
  D.cell(24, 1, 50, "NE_PURPLE"); D.cell(29, 1, 53, "NE_CYAN");
  // rocket pad (west side, 19 high)
  D.claim(-3, 21, 6, 32);
  D.rocket(1, 26, 0, 18);
  // planets
  D.claim(46, 46, 56, 56);
  D.sphere(51, 7, 51, 3, "ORANGE");
  D.ring(51, 51, 4.5, 7, "YELLOW");
  D.sphere(-1, 12, 52, 2, "LBLUE");
  D.cell(0, 13, 51, "WHITE");
  D.sphere(52, 2, -1, 1.6, "MOONSTONE");
  // edge pylons with light rings
  D.frame({ pillar: "IRON", pillarH: 5, step: 8, light: "NE_CYAN", banners: ["PURPLE", "CYAN", "WHITE", "MAGENTA"], arch: "GL_CYAN" });
  // floating debris and satellites
  D.scatter(-2, -2, 55, 55, 6, [
    { w: 1, d: 1, h: 3, fn: function (x, z) { var y = D.ri(-6, -2); D.cell(x, y, z, "IRON"); D.cell(x + 1, y, z, "GL_LBLUE"); D.cell(x - 1, y, z, "GL_LBLUE"); D.cell(x, y + 1, z, "NE_RED"); } }
  ], 0.35);
};

// ==================================================
// 6. VOLCANO FORTRESS
// lava sea with magma crust, stepped obsidian cone up to the summit
// ring (+10), crater lake, 4 lava falls, obsidian gate towers at the
// start, chain bridge posts, fortress walls with braziers
// ==================================================
BP.STAGES.volcano.icon = "Fireball";
BP.STAGES.volcano.decor = function (D) {
  var x, z, y, i;
  D.seed(6606);
  // dark crust over the lava sea, glowing rivers from the 4 lava falls to the corners
  for (x = -3; x <= 56; x++) for (z = -3; z <= 56; z++) {
    var ax = Math.abs(x - 26), az = Math.abs(z - 26), river = Math.abs(ax - az) <= 1 && ax >= 12;
    D.cell(x, -1, z, river ? "LAVA" : (D.r() < 0.18 ? "LAVA" : (D.r() < 0.5 ? "MAGMA" : "DARKSTONE")));
  }
  D.floor(-2, "LAVA");
  // stepped cone (only the visible shell), bands of rock
  var cx = 26, cz = 26, R = function (yy) { return 15.5 - yy * 0.95; };
  for (y = 0; y <= 9; y++) {
    var r0 = R(y), r1 = y < 9 ? R(y + 1) - 1.2 : 0;
    var band = y % 3 === 0 ? "DREDBRICK" : (y % 3 === 1 ? "DARKSTONE" : "OBSIDIAN");
    for (x = Math.floor(cx - r0); x <= Math.ceil(cx + r0); x++) for (z = Math.floor(cz - r0); z <= Math.ceil(cz + r0); z++) {
      var d = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz));
      if (d > r0 + 0.3 || d < r1) continue;
      var diag = Math.abs(Math.abs(x - cx) - Math.abs(z - cz)) <= 0 && d > r0 - 1.3;
      var ember = (y === 2 || y === 5) && d > r0 - 0.8 && (x + z) % 5 === 0;
      D.cell(x, y, z, diag ? "LAVA" : (ember ? "NE_ORANGE" : (D.r() < 0.12 ? "MAGMA" : band)));
    }
  }
  // obsidian spires behind the summit
  [[19, 34], [34, 34], [26, 37]].forEach(function (p, k) {
    D.cone(p[0], p[1], 1.6, 0.3, 0, k === 2 ? 4 : 12, function (j) { return j > 9 ? "MAGMA" : "OBSIDIAN"; });
  });
  // crater lake inside the summit ring
  D.disc(cx, cz, 3.4, 8, "MAGMA");
  D.disc(cx, cz, 3.4, 9, "DREDBRICK");
  D.disc(cx, cz, 2.4, 9, "LAVA");
  D.ring(cx, cz, 3.4, 10, "OBSIDIAN");
  D.cell(cx, 11, cz, "LIGHT");
  // obsidian gate towers at the start (west edge)
  D.claim(-3, 27, 4, 45);
  [[29, 33], [39, 43]].forEach(function (t) {
    D.box(-2, 0, t[0], 2, 11, t[1], "OBSIDIAN");
    for (var yy = 3; yy <= 10; yy += 3) { D.cell(2, yy, t[0] + 2, "NE_RED"); D.cell(1, yy, t[0], "NE_ORANGE"); }
    for (var k = 0; k <= 4; k += 2) { D.cell(-2 + k, 12, t[0], "DREDBRICK"); D.cell(-2 + k, 12, t[1], "DREDBRICK"); D.cell(-2, 12, t[0] + k, "DREDBRICK"); D.cell(2, 12, t[0] + k, "DREDBRICK"); }
    D.cell(0, 12, t[0] + 2, "MAGMA"); D.cell(0, 13, t[0] + 2, "LIGHT");
  });
  for (z = 34; z <= 38; z++) { D.box(0, 9, z, 2, 10, z, "OBSIDIAN"); if (z % 2) D.cell(1, 8, z, "IRON"); }
  D.box(0, 11, 36, 2, 11, 36, "GOLD");
  // chain bridge on the locked shortcut
  [[5, 2, 7], [5, 3, 8]].forEach(function (p) {
    var bx = p[0] * 5, bz = p[1] * 5;
    for (var k = -1; k <= 3; k++) { D.cell(bx - 1, p[2] + 1, bz + k, "IRON"); D.cell(bx + 3, p[2] + 1, bz + k, "IRON"); }
    D.box(bx - 1, 0, bz - 1, bx - 1, p[2] + 2, bz - 1, "OBSIDIAN"); D.box(bx + 3, 0, bz - 1, bx + 3, p[2] + 2, bz - 1, "OBSIDIAN");
  });
  D.claim(9, 9, 43, 43);
  // obsidian spikes in the lava sea
  D.scatter(-2, -2, 55, 55, 5, [
    { w: 2, d: 2, h: 6, m: 1, fn: function (x, z) { var hh = D.ri(2, 5); D.cone(x, z, 1.4, 0.2, 0, hh, function (k) { return k === hh ? "MAGMA" : "OBSIDIAN"; }); } },
    { w: 1, d: 1, h: 2, fn: function (x, z) { D.cell(x, 0, z, "DARKSTONE"); D.cell(x, 1, z, "MAGMA"); } }
  ], 0.45);
  D.frame({ wall: "DREDBRICK", wallH: 2, trim: "DARKSTONE", pillar: "OBSIDIAN", pillarH: 7, step: 7, light: "MAGMA", banners: ["RED", "ORANGE", "BLACK", "RED"], arch: "NE_RED" });
  BP.Art.podium(D, BP.STAGES.volcano, "MAGMA");
};
