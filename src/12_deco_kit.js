// ==================================================
// 12_deco_kit.js
// Decoration kit for the board builders (local coordinates, y = 0 is the
// ground level right above the floor layer y = -1).
// - shapes: disc, ring, cylinder, dome, cone, line, arch
// - occupancy: knows where tiles and paths are, so props never sit on the
//   route and tall props are only placed where they cannot hide a tile
//   from the tilted camera (which looks towards +z)
// - prefabs: trees, palms, flowers, lamps, benches, banners, fountain,
//   gazebo, stalls, ship, train, roulette, slot tower, rocket, dome...
// Everything is plain setBlock work (no mesh entities).
// ==================================================

BP.Deco.prototype.seed = function (n) { this._s = (n >>> 0) || 1; };
BP.Deco.prototype.r = function () {
  this._s = (Math.imul(this._s || 1, 1103515245) + 12345) >>> 0;
  return (this._s >>> 8) / 16777216;
};
BP.Deco.prototype.ri = function (a, b) { return a + Math.floor(this.r() * (b - a + 1)); };
BP.Deco.prototype.pk = function (arr) { return arr[Math.floor(this.r() * arr.length)]; };

// ---------------- shapes ----------------
BP.Deco.prototype.rect = function (x1, z1, x2, z2, y, k) { this.box(x1, y, z1, x2, y, z2, k); };
BP.Deco.prototype.disc = function (cx, cz, r, y, k) {
  for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (var z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    var dx = x - cx, dz = z - cz;
    if (dx * dx + dz * dz <= r * r + 0.3) this.cell(x, y, z, k);
  }
};
BP.Deco.prototype.ring = function (cx, cz, r, y, k, th) {
  th = th || 1;
  for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (var z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    var d = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz));
    if (d <= r + 0.5 && d > r - th + 0.5 - 1) this.cell(x, y, z, k);
  }
};
BP.Deco.prototype.cyl = function (cx, cz, r, y1, y2, k, hollow) {
  for (var y = y1; y <= y2; y++) { if (hollow) this.ring(cx, cz, r, y, k); else this.disc(cx, cz, r, y, k); }
};
// hollow half sphere, centre at (cx, y, cz)
BP.Deco.prototype.dome = function (cx, y, cz, r, k) {
  for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (var z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (var dy = 0; dy <= r; dy++) {
    var d = Math.sqrt((x - cx) * (x - cx) + dy * dy + (z - cz) * (z - cz));
    if (d <= r + 0.5 && d > r - 0.5) this.cell(x, y + dy, z, k);
  }
};
BP.Deco.prototype.sphere = function (cx, cy, cz, r, k) {
  for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (var z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    var d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy) + (z - cz) * (z - cz));
    if (d <= r + 0.3) this.cell(x, y, z, k);
  }
};
// stacked discs shrinking from r0 at y to r1 at y + h
BP.Deco.prototype.cone = function (cx, cz, r0, r1, y, h, kFn) {
  for (var i = 0; i <= h; i++) {
    var r = r0 + (r1 - r0) * i / Math.max(1, h);
    this.disc(cx, cz, r, y + i, typeof kFn === "function" ? kFn(i) : kFn);
  }
};
BP.Deco.prototype.line = function (x1, y1, z1, x2, y2, z2, k) {
  var n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)) || 1;
  for (var i = 0; i <= n; i++) this.cell(Math.round(x1 + (x2 - x1) * i / n), Math.round(y1 + (y2 - y1) * i / n), Math.round(z1 + (z2 - z1) * i / n), k);
};
// arch over a gap: axis "x" spans x..x+w-1 at z, axis "z" spans z..z+w-1 at x
BP.Deco.prototype.arch = function (x, z, axis, w, h, y, kp, kt) {
  var r = (w - 1) / 2;
  for (var i = 0; i < w; i++) {
    var ax = axis === "x" ? x + i : x, az = axis === "x" ? z : z + i;
    var top = y + h + Math.round(Math.sqrt(Math.max(0, r * r - (i - r) * (i - r))) * 0.7);
    if (i === 0 || i === w - 1) this.box(ax, y, az, ax, top, az, kp);
    else this.cell(ax, top, az, kt || kp);
  }
};

// ---------------- occupancy (tiles + paths of the current board) ----------------
BP.Deco.prototype.initOcc = function () {
  if (this.occ) return;
  var B = BP.Board, O = B.O, occ = {}, i;
  for (i = 0; i < B.tiles.length; i++) {
    var c = B.corner(i);
    for (var x = 0; x < 3; x++) for (var z = 0; z < 3; z++) occ[(c[0] - O[0] + x) + "," + (c[1] - O[2] + z)] = B.tiles[i].h;
  }
  for (i = 0; i < B.links.length; i++) B.pathCells(B.links[i]).forEach(function (p) { occ[(p[0] - O[0]) + "," + (p[2] - O[2])] = p[1] - O[1]; });
  this.occ = occ;
  this.claimed = {};
};
BP.Deco.prototype.isOcc = function (x, z) { this.initOcc(); return this.occ[x + "," + z] !== undefined; };
// rect (expanded by margin m) touches no tile, path or earlier prop
BP.Deco.prototype.free = function (x1, z1, x2, z2, m) {
  this.initOcc();
  m = m === undefined ? 1 : m;
  var A = BP.CFG.AREA_MIN, Z = A + BP.CFG.AREA - 1;
  if (x1 < A || z1 < A || x2 > Z || z2 > Z) return false;
  for (var x = x1 - m; x <= x2 + m; x++) for (var z = z1 - m; z <= z2 + m; z++) {
    var id = x + "," + z;
    if (this.occ[id] !== undefined) return false;
    if ((x >= x1 && x <= x2 && z >= z1 && z <= z2) && this.claimed[id]) return false;
  }
  return true;
};
BP.Deco.prototype.claim = function (x1, z1, x2, z2) {
  this.initOcc();
  for (var x = x1; x <= x2; x++) for (var z = z1; z <= z2; z++) this.claimed[x + "," + z] = true;
};
// how tall a prop at x1..x2 / z can be without hiding a tile behind it (+z)
BP.Deco.prototype.maxH = function (x1, x2, z) {
  this.initOcc();
  for (var d = 1; d <= 24; d++) for (var x = x1 - 1; x <= x2 + 1; x++) {
    var h = this.occ[x + "," + (z + d)];
    if (h !== undefined) return Math.max(1, h + Math.floor(d * 1.15));
  }
  return 40;
};

// ---------------- plants ----------------
BP.Deco.prototype.palm = function (x, y, z, h) {
  h = h || 6;
  var lean = this.ri(0, 1);
  for (var i = 0; i < h; i++) this.cell(x + (i > h * 0.6 ? lean : 0), y + i, z, "PALM_LOG");
  var tx = x + lean, ty = y + h;
  this.cell(tx, ty, z, "PALM_LEAVES");
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (var d = 0; d < dirs.length; d++) {
    var len = d < 4 ? 3 : 2;
    for (var s = 1; s <= len; s++) this.cell(tx + dirs[d][0] * s, ty - (s === len ? 1 : 0), z + dirs[d][1] * s, "PALM_LEAVES");
  }
  this.cell(tx + 1, ty - 1, z, "BROWN"); this.cell(tx, ty - 1, z + 1, "BROWN");
};
BP.Deco.prototype.tree = function (x, y, z, kind, h) {
  kind = kind || "maple";
  h = h || 5;
  var log = { maple: "LOG", cherry: "CHERRY_LOG", pine: "PINE_LOG", jungle: "PALM_LOG" }[kind] || "LOG";
  var leaf = { maple: "LEAVES", cherry: "CHERRY_LEAVES", pine: "PINE_LEAVES", jungle: "JUNGLE_LEAVES" }[kind] || "LEAVES";
  this.box(x, y, z, x, y + h - 1, z, log);
  if (kind === "pine") {
    for (var k = 0; k < 4; k++) this.disc(x, z, 2.2 - k * 0.6, y + h - 3 + k, leaf);
    this.cell(x, y + h + 1, z, leaf);
    return;
  }
  var cy = y + h, r = kind === "cherry" ? 2.4 : 2;
  for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) for (var dy = -1; dy <= 2; dy++) {
    var d = dx * dx + dz * dz + dy * dy * 1.6;
    if (d <= r * r && (this.r() > 0.12 || d < 2)) this.cell(x + dx, cy + dy, z + dz, leaf);
  }
  if (kind === "cherry") for (var p = 0; p < 6; p++) this.cell(x + this.ri(-2, 2), y, z + this.ri(-2, 2), "CHERRY_FALLEN");
};
BP.Deco.prototype.bush = function (x, y, z, k) {
  this.cell(x, y, z, k || "LEAVES");
  if (this.r() > 0.4) this.cell(x + this.ri(-1, 1), y, z + this.ri(-1, 1), k || "LEAVES");
};
BP.Deco.prototype.flowers = function (x1, z1, x2, z2, y, dens) {
  var fl = ["TULIP_R", "TULIP_P", "TULIP_W", "TULIP_O", "DAISY"];
  for (var x = x1; x <= x2; x++) for (var z = z1; z <= z2; z++) if (this.r() < (dens || 0.55)) this.cell(x, y, z, this.pk(fl));
};

// ---------------- street furniture ----------------
BP.Deco.prototype.lamp = function (x, y, z, h, head, post) {
  h = h || 3;
  this.box(x, y, z, x, y + h - 1, z, post || "DFENCE");
  this.cell(x, y + h, z, head || "LANTERN");
};
BP.Deco.prototype.bench = function (x, y, z, axis) {
  for (var i = -1; i <= 1; i++) {
    var bx = axis === "x" ? x + i : x, bz = axis === "x" ? z : z + i;
    this.cell(bx, y, bz, "SLAB");
    this.cell(axis === "x" ? bx : bx + 1, y + 1, axis === "x" ? bz + 1 : bz, "PL_BROWN");
  }
};
BP.Deco.prototype.banner = function (x, y, z, h, col) {
  this.box(x, y, z, x, y + h - 1, z, "IRON");
  this.cell(x, y + h, z, "GOLD");
  for (var i = 1; i <= 3; i++) { this.cell(x + 1, y + h - i, z, "W_" + col); this.cell(x + 2, y + h - i, z, i === 3 ? "W_WHITE" : "W_" + col); }
};
BP.Deco.prototype.crates = function (x, y, z) {
  this.cell(x, y, z, "PLANKS"); this.cell(x + 1, y, z, "CHEST"); this.cell(x, y + 1, z, "HAY");
};
BP.Deco.prototype.treasure = function (x, y, z) {
  this.cell(x, y, z, "CHEST"); this.cell(x + 1, y, z, "GOLD"); this.cell(x, y, z + 1, "GOLD");
  this.cell(x + 1, y, z + 1, "TROPHY"); this.cell(x + 1, y + 1, z, "GOLD");
};

// ---------------- buildings & landmarks ----------------
// tiered fountain (tiers = radii from bottom to top)
BP.Deco.prototype.fountain = function (cx, cz, y, tiers, rim) {
  rim = rim || "QUARTZ";
  var yy = y;
  for (var t = 0; t < tiers.length; t++) {
    var r = tiers[t];
    this.disc(cx, cz, r, yy, rim);
    this.ring(cx, cz, r, yy + 1, rim);
    this.disc(cx, cz, r - 1, yy + 1, "WATER");
    if (t === 0) this.disc(cx, cz, r - 1.5, yy, "NE_LBLUE");
    this.box(Math.floor(cx), yy + 1, Math.floor(cz), Math.ceil(cx), yy + 3, Math.ceil(cz), "QUARTZC");
    yy += 3;
  }
  this.box(Math.floor(cx), yy + 1, Math.floor(cz), Math.ceil(cx), yy + 3, Math.ceil(cz), "WATER");
  this.box(Math.floor(cx), yy + 4, Math.floor(cz), Math.ceil(cx), yy + 4, Math.ceil(cz), "GOLD");
};
BP.Deco.prototype.gazebo = function (cx, cz, y, k, roof) {
  k = k || "QUARTZ";
  this.disc(cx, cz, 3, y, "QUARTZC");
  [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (p) { this.box(cx + p[0], y + 1, cz + p[1], cx + p[0], y + 4, cz + p[1], k); }, this);
  this.disc(cx, cz, 3, y + 5, roof || "WHITE");
  this.disc(cx, cz, 2, y + 6, roof || "WHITE");
  this.disc(cx, cz, 1, y + 7, k);
  this.cell(cx, y + 8, cz, "GOLD");
  this.cell(cx, y + 4, cz, "LANTERN");
  this.bench(cx, y + 1, cz - 1, "x");
};
// market stall: counter, goods and a striped awning
BP.Deco.prototype.stall = function (x, y, z, c1, c2) {
  this.box(x, y, z, x + 3, y, z, "PLANKS");
  this.cell(x, y + 1, z, "MELON"); this.cell(x + 1, y + 1, z, "PUMPKIN"); this.cell(x + 2, y + 1, z, "CHEST"); this.cell(x + 3, y + 1, z, "GOLD");
  this.box(x, y, z + 2, x, y + 2, z + 2, "FENCE"); this.box(x + 3, y, z + 2, x + 3, y + 2, z + 2, "FENCE");
  for (var i = 0; i <= 3; i++) for (var j = 0; j <= 2; j++) this.cell(x + i, y + 3, z + j, (i + j) % 2 ? c1 : c2);
};
// multi storey building with window bands; glass upper floors keep the view open
BP.Deco.prototype.building = function (x1, z1, x2, z2, y, h, wall, accent, neon) {
  for (var yy = y; yy < y + h; yy++) {
    var glassy = yy - y >= 3;
    for (var x = x1; x <= x2; x++) for (var z = z1; z <= z2; z++) {
      var edgeX = x === x1 || x === x2, edgeZ = z === z1 || z === z2;
      if (!edgeX && !edgeZ) continue;
      var corner = edgeX && edgeZ;
      var k = corner ? accent : ((yy - y) % 3 === 0 ? wall : (glassy ? "GL_LBLUE" : "GL_WHITE"));
      this.cell(x, yy, z, k);
    }
    if ((yy - y) % 3 === 0) this.rect(x1 + 1, z1 + 1, x2 - 1, z2 - 1, yy, "GL_LBLUE");
  }
  this.rect(x1, z1, x2, z2, y + h, wall);
  if (neon) for (var nx = x1; nx <= x2; nx++) { this.cell(nx, y + h, z1, neon); this.cell(nx, y + 2, z1, neon); }
};
// rails along an axis with a parked train
BP.Deco.prototype.rails = function (x1, z1, x2, z2, y) {
  var alongX = x2 - x1 >= z2 - z1;
  for (var x = x1; x <= x2; x++) for (var z = z1; z <= z2; z++) {
    var side = alongX ? (z === z1 || z === z2) : (x === x1 || x === x2);
    var tie = alongX ? x % 2 === 0 : z % 2 === 0;
    this.cell(x, y, z, side ? "IRON" : (tie ? "PL_BROWN" : "GRAVEL"));
  }
};
BP.Deco.prototype.train = function (x, z, y, axis, cars, cols) {
  for (var c = 0; c < cars; c++) {
    var col = cols[c % cols.length];
    for (var i = 0; i < 5; i++) for (var w = 0; w < 3; w++) for (var hh = 0; hh < 3; hh++) {
      var px = axis === "x" ? x + c * 6 + i : x + w, pz = axis === "x" ? z + w : z + c * 6 + i;
      var win = hh === 1 && (w === 0 || w === 2) && i > 0 && i < 4;
      var k = hh === 2 ? "WHITE" : (win ? "GL_LBLUE" : col);
      if (hh === 0 && (i === 0 || i === 4)) k = "BLACK";
      this.cell(px, y + hh, pz, k);
    }
    if (c < cars - 1) this.cell(axis === "x" ? x + c * 6 + 5 : x + 1, y, axis === "x" ? z + 1 : z + c * 6 + 5, "IRON");
  }
};
BP.Deco.prototype.cannon = function (x, y, z, axis) {
  for (var i = 0; i < 3; i++) this.cell(axis === "x" ? x + i : x, y + 1, axis === "x" ? z : z + i, i === 2 ? "BLACK" : "IRON");
  this.cell(x, y, z, "PL_BROWN");
  this.cell(axis === "x" ? x + 1 : x + 1, y, axis === "x" ? z + 1 : z, "PL_BROWN");
};
// pirate ship along +z: hull, deck, masts, sails, flag
BP.Deco.prototype.ship = function (x, z, y, len, mastH, sail) {
  var half = 3, i, w;
  for (i = 0; i < len; i++) {
    var taper = i < 3 ? 3 - i : (i > len - 3 ? i - (len - 3) : 0);
    var hw = Math.max(1, half - taper);
    for (w = -hw; w <= hw; w++) {
      this.cell(x + w, y, z + i, "PINE_PLANKS");
      this.cell(x + w, y + 1, z + i, Math.abs(w) === hw ? "PINE_PLANKS" : "PLANKS");
      if (Math.abs(w) === hw) { this.cell(x + w, y + 2, z + i, "PINE_PLANKS"); if (i % 3 === 1) this.cell(x + w, y + 2, z + i, "BLACK"); }
    }
    this.cell(x - hw, y + 1, z + i, "BROWN");
    this.cell(x + hw, y + 1, z + i, "BROWN");
  }
  this.box(x - 2, y + 2, z + len - 4, x + 2, y + 4, z + len - 1, "PINE_PLANKS");
  this.box(x - 1, y + 3, z + len - 4, x + 1, y + 3, z + len - 4, "GL_YELLOW");
  var masts = [Math.floor(len * 0.3), Math.floor(len * 0.62)];
  for (var m = 0; m < masts.length; m++) {
    var mz = z + masts[m], top = y + mastH - m * 2;
    this.box(x, y + 2, mz, x, top, mz, "PINE_LOG");
    for (var sy = y + 5; sy <= top - 2; sy++) for (w = -3; w <= 3; w++) {
      var bulge = sy === y + 5 || sy === top - 2 ? Math.abs(w) <= 2 : true;
      if (bulge && w !== 0) this.cell(x + w, sy, mz + 1, sail || "W_WHITE");
    }
    this.box(x - 1, top, mz - 1, x + 1, top, mz + 1, "PINE_PLANKS");
  }
  this.cell(x, y + mastH + 1, z + masts[0], "W_BLACK"); this.cell(x + 1, y + mastH + 1, z + masts[0], "W_BLACK");
  this.cell(x + 1, y + mastH, z + masts[0], "W_WHITE");
  this.line(x, y + 2, z - 1, x, y + 4, z - 3, "PINE_LOG");
};
BP.Deco.prototype.roulette = function (cx, cz, y, r) {
  for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (var z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    var dx = x - cx, dz = z - cz, d = Math.sqrt(dx * dx + dz * dz);
    if (d > r + 0.4) continue;
    var a = Math.atan2(dz, dx), seg = Math.floor((a + Math.PI) / (Math.PI * 2) * 16);
    var k = d > r - 0.6 ? "GOLD" : (d < 1.6 ? "GOLDDEC" : (seg === 0 ? "GREEN" : (seg % 2 ? "RED" : "BLACK")));
    this.cell(x, y, z, k);
    if (d > r - 0.6) this.cell(x, y + 1, z, seg % 4 === 0 ? "NE_YELLOW" : "GOLD");
  }
  this.box(Math.floor(cx), y + 1, Math.floor(cz), Math.ceil(cx), y + 2, Math.ceil(cz), "GOLD");
  this.cell(Math.floor(cx), y + 3, Math.floor(cz), "DIAMOND");
};
BP.Deco.prototype.slotTower = function (x, z, y, h) {
  this.box(x, y, z, x + 8, y + h, z + 4, "BLACK");
  for (var i = 0; i < 3; i++) {
    var rx = x + 1 + i * 2.5 | 0;
    this.box(rx, y + h - 7, z - 1, rx + 1, y + h - 4, z - 1, "GL_WHITE");
    this.cell(rx, y + h - 6, z - 1, ["NE_RED", "NE_YELLOW", "NE_CYAN"][i]);
    this.cell(rx + 1, y + h - 5, z - 1, "GOLD");
  }
  for (var yy = y; yy <= y + h; yy += 2) { this.cell(x, yy, z - 1, "NE_MAGENTA"); this.cell(x + 8, yy, z - 1, "NE_MAGENTA"); }
  this.box(x, y + h + 1, z, x + 8, y + h + 1, z + 4, "GOLD");
  for (var nx = x; nx <= x + 8; nx++) this.cell(nx, y + h - 2, z - 1, nx % 2 ? "NE_YELLOW" : "NE_RED");
  this.box(x + 9, y + h - 6, z + 2, x + 9, y + h - 3, z + 2, "IRON");
  this.cell(x + 9, y + h - 2, z + 2, "NE_RED");
  this.box(x + 2, y, z - 1, x + 6, y + 2, z - 1, "GOLDDEC");
};
BP.Deco.prototype.rocket = function (cx, cz, y, h) {
  this.disc(cx, cz, 4, y, "LGRAY");
  this.ring(cx, cz, 4, y + 1, "NE_YELLOW");
  for (var i = 0; i < h; i++) {
    var r = i > h - 4 ? Math.max(0, (h - i) * 0.5) : 1.6;
    this.disc(cx, cz, r, y + 1 + i, i > h - 4 ? "RED" : (i % 5 === 2 ? "GL_LBLUE" : "WHITE"));
  }
  [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (f) { this.box(cx + f[0], y + 1, cz + f[1], cx + f[0], y + 4, cz + f[1], "RED"); }, this);
  this.cell(cx, y, cz, "NE_ORANGE");
  this.box(cx + 4, y + 1, cz, cx + 4, y + h - 3, cz, "IRON");
  this.line(cx + 4, y + h - 4, cz, cx + 2, y + h - 4, cz, "IRON");
};
// perimeter frame: low wall, pillars with lights, arches on the far (+z) and side edges
BP.Deco.prototype.frame = function (o) {
  var A = BP.CFG.AREA_MIN, Z = A + BP.CFG.AREA - 1, i;
  for (i = A; i <= Z; i++) {
    [[i, A], [i, Z], [A, i], [Z, i]].forEach(function (p) {
      if (o.wall) this.box(p[0], 0, p[1], p[0], (o.wallH || 1) - 1, p[1], o.wall);
      if (o.trim) this.cell(p[0], o.wallH || 1, p[1], o.trim);
    }, this);
  }
  for (i = A; i <= Z; i += o.step || 7) {
    var spots = [[i, Z], [A, i], [Z, i]];
    if (o.south) spots.push([i, A]);
    for (var s = 0; s < spots.length; s++) {
      var p = spots[s], south = p[1] === A && p[0] !== A && p[0] !== Z;
      var ph = south ? 2 : (o.pillarH || 6);
      this.box(p[0], 0, p[1], p[0], ph - 1, p[1], o.pillar);
      this.cell(p[0], ph, p[1], o.light || "LANTERN");
      if (o.banners && !south && (i / (o.step || 7)) % 2 === 1) {
        var col = o.banners[Math.floor(i / (o.step || 7)) % o.banners.length];
        this.cell(p[0], ph - 2, p[1] + (p[1] === Z ? -1 : 0), "W_" + col);
        this.cell(p[0], ph - 3, p[1] + (p[1] === Z ? -1 : 0), "W_" + col);
      }
    }
  }
  if (o.arch) {
    var st = o.step || 7;
    for (i = A; i + st <= Z; i += st) {
      this.arch(i, Z, "x", st + 1, (o.pillarH || 6) - 1, 0, o.pillar, o.arch);
      this.arch(A, i, "z", st + 1, (o.pillarH || 6) - 1, 0, o.pillar, o.arch);
      this.arch(Z, i, "z", st + 1, (o.pillarH || 6) - 1, 0, o.pillar, o.arch);
    }
  }
};
// fill free space with props: list of { w, d, h, fn(x, z) } tried in order
// (first one whose height fits the camera rule wins)
BP.Deco.prototype.scatter = function (x1, z1, x2, z2, step, list, chance) {
  for (var z = z1; z <= z2; z += step) for (var x = x1; x <= x2; x += step) {
    if (this.r() > (chance === undefined ? 0.8 : chance)) continue;
    var jx = x + this.ri(0, 1), jz = z + this.ri(0, 1);
    for (var i = 0; i < list.length; i++) {
      var it = list[i], w = it.w || 1, d = it.d || 1;
      if (!this.free(jx, jz, jx + w - 1, jz + d - 1, it.m === undefined ? 1 : it.m)) continue;
      if ((it.h || 1) > this.maxH(jx, jx + w - 1, jz + d - 1)) continue;
      this.claim(jx, jz, jx + w - 1, jz + d - 1);
      it.fn.call(this, jx, jz);
      break;
    }
  }
};
// railings next to a tile (bridges): along both sides of the travel axis
BP.Deco.prototype.rail = function (gx, gz, h, axis, k) {
  var x = gx * BP.CFG.TILE_SPACING, z = gz * BP.CFG.TILE_SPACING;
  for (var i = -1; i <= 3; i++) {
    if (axis === "x") { this.cell(x + i, h + 1, z - 1, k); this.cell(x + i, h + 1, z + 3, k); this.cell(x + i, h, z - 1, "SBRICKS"); this.cell(x + i, h, z + 3, "SBRICKS"); }
    else { this.cell(x - 1, h + 1, z + i, k); this.cell(x + 3, h + 1, z + i, k); this.cell(x - 1, h, z + i, "SBRICKS"); this.cell(x + 3, h, z + i, "SBRICKS"); }
  }
};
