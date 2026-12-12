/* =====================================================================
 * 特殊・魔法PvP  04b_vfx.js
 *   技の演出ライブラリ Vfx: 12モチーフ × バリエーション × 10タイプの質感
 *
 *  ・全演出は Mesh.spawn(上限・TTL・hideDist 管理)で作り、Anim(毎tick補間)で動かす。
 *  ・全技は3段階: ①予備動作 Vfx.charge  ②展開・飛翔(各モチーフの main 関数)  ③命中・炸裂 Vfx.impact
 *  ・パーツの層: core=芯(白〜発光・prio2=絶対に残す) / shell=外殻(タイプ色・prio1) / debris=破片・残像(prio0=軽量化で間引く)
 *  ・各技の見た目は技データの animStyle で決まる(src/moves/*.js):
 *      m  モチーフ(下の VFX_MOTIFS のキー)     v  バリエーション(モチーフごとの形)
 *      sp 回転速度倍率   sc サイズ倍率   n 枚数/本数/粒数   tn 色味(0標準/1差し色外殻/2差し色芯)
 *      sh カメラ揺れ(1=有り)   bp 炸裂パターン(VFX_BURST)   u SSアルティメット(1秒チャージ+2.5倍)
 * ===================================================================== */

var VFX_MOTIFS = {
  slash:    { name: '斬撃',       kinds: ['dashSlash', 'combo'],  v: ['arc', 'x', 'cross', 'fang', 'claw', 'whip', 'spin', 'thrust', 'crescent'] },
  rush:     { name: '突進',       kinds: ['dashSlash', 'warp'],   v: ['charge', 'comet', 'zigzag', 'spiral', 'horn', 'roll', 'blink', 'phase'] },
  impact:   { name: '打撃',       kinds: ['combo', 'slam'],       v: ['punch', 'kick', 'stomp', 'quake', 'crater', 'pillar', 'hammer', 'body'] },
  beam:     { name: 'ビーム',     kinds: ['beam'],                v: ['laser', 'wide', 'twin', 'spiral', 'wave', 'prism'] },
  orb:      { name: '弾',         kinds: ['bolt', 'homing'],      v: ['ball', 'bomb', 'shard', 'bubble', 'spinner', 'star', 'disc', 'skull', 'wisp', 'seek', 'gem'] },
  multi:    { name: '連射',       kinds: ['barrage', 'homing'],   v: ['needle', 'arrow', 'pellet', 'star', 'seed', 'spark', 'leaf', 'bone', 'swarm'] },
  fall:     { name: '落下',       kinds: ['skyfall'],             v: ['meteor', 'thunder', 'icicle', 'rain', 'geyser', 'erupt', 'rock', 'spear', 'star', 'curse'] },
  breath:   { name: 'ブレス',     kinds: ['beam'],                v: ['flame', 'blizzard', 'wind', 'sonic', 'mist', 'stream', 'spore'] },
  field:    { name: '設置陣',     kinds: ['zone', 'healZone', 'barrier', 'buff'],
              v: ['circle', 'storm', 'spike', 'vortex', 'mist', 'thorn', 'static', 'frost', 'curse', 'quake', 'heal', 'aura', 'shield'] },
  bind:     { name: '拘束',       kinds: ['freeze'],              v: ['ice', 'vine', 'chain', 'web', 'shadow', 'stone', 'magnet'] },
  summon:   { name: '召喚',       kinds: ['summon'],              v: ['gate', 'swarm', 'golem', 'spirit'] },
  ultimate: { name: 'アルティメット', kinds: ['ohko'],            v: ['zero', 'meteor', 'sword', 'scythe'] }
};
var VFX_BURST = ['ring', 'star', 'cross', 'x', 'dai', 'flower', 'spiral', 'dome', 'column', 'shards'];
/* field の専用バリエーションと kind の対応(回復=heal / バリア=shield / バフ=aura) */
var VFX_FIELD_KIND = { heal: 'healZone', shield: 'barrier', aura: 'buff' };

var Vfx = { _cache: {}, _blk: {}, _s0: {}, _combo: {}, stat: { charge: 0, main: 0, impact: 0, hit: 0 } };
Vfx.RS = { C: 0.85, B: 1, A: 1.15, S: 1.35, SS: 1.6 };
Vfx.TAU = Math.PI * 2;

/* ---- 技データ検証(defineMove から呼ぶ) ---- */
Vfx.check = function (d) {
  var a = d.animStyle, e = [];
  if (!a || typeof a !== 'object') return ['animStyle必須'];
  var M = VFX_MOTIFS[a.m];
  if (!M) return ['animStyle.m不正:' + a.m];
  if (M.kinds.indexOf(d.kind) < 0) e.push('animStyle.m=' + a.m + ' は kind=' + d.kind + ' に使えない');
  if (M.v.indexOf(a.v) < 0) e.push('animStyle.v不正:' + a.v);
  if (a.m === 'field') {
    var need = VFX_FIELD_KIND[a.v];
    if (need && need !== d.kind) e.push('animStyle.v=' + a.v + ' は kind=' + need + ' 専用');
    if (!need && d.kind !== 'zone') e.push('kind=' + d.kind + ' の field は heal/shield/aura');
  }
  if (a.bp !== undefined && VFX_BURST.indexOf(a.bp) < 0) e.push('animStyle.bp不正:' + a.bp);
  if (a.sp !== undefined && !(a.sp >= 0.3 && a.sp <= 3)) e.push('animStyle.sp範囲外');
  if (a.sc !== undefined && !(a.sc >= 0.5 && a.sc <= 2.5)) e.push('animStyle.sc範囲外');
  if (a.n !== undefined && !(a.n >= 1 && a.n <= 12)) e.push('animStyle.n範囲外');
  if ((d.rank === 'SS') !== !!a.u) e.push('animStyle.u はSSランクだけ1');
  return e;
};

/* ---- スタイル解決(技ごとにキャッシュ) ---- */
Vfx.style = function (mv) {
  var c = Vfx._cache[mv.id];
  if (c) return c;
  var a = mv.animStyle || {}, T = TYPE_FX[mv.type] || TYPE_FX.normal, tn = a.tn || 0;
  c = {
    id: mv.id, type: mv.type, rank: mv.rank, kind: mv.kind, T: T, mote: T.mote,
    m: a.m || 'orb', v: a.v || 'ball', sp: a.sp || 1, sc: (a.sc || 1) * (Vfx.RS[mv.rank] || 1), n: a.n || 3,
    bp: a.bp || 'ring', sh: a.sh || 0, u: a.u || 0, big: a.u ? CFG.FX.ULT_SCALE : 1,
    c0: tn === 2 ? T.acc : T.core, c1: tn === 1 ? T.acc : T.shell, c2: tn === 1 ? T.shell : T.acc,
    pitch: T.pitch * (1 + ((a.n || 3) % 3 - 1) * 0.04)
  };
  Vfx._cache[mv.id] = c;
  return c;
};

/* タイプだけ分かる共通演出(CPU攻撃・やけど等)用のスタイル */
Vfx.style0 = function (type, sc) {
  var k = type + '@' + (sc || 1);
  if (Vfx._s0[k]) return Vfx._s0[k];
  var T = TYPE_FX[type] || TYPE_FX.normal;
  return (Vfx._s0[k] = { id: '_' + type, type: type, rank: 'B', T: T, mote: T.mote, m: 'orb', v: 'ball', sp: 1, sc: sc || 1, n: 3,
                         bp: 'ring', sh: 0, u: 0, big: 1, c0: T.core, c1: T.shell, c2: T.acc, pitch: T.pitch });
};

/* 1回の発動ごとの文脈(スタイル + 持ち主)。Object.create でキャッシュを汚さない */
Vfx.ctx = function (mv, owner) {
  var F = Object.create(Vfx.style(mv));
  F.own = owner || null;
  return F;
};

/* 層ごとのブロック(ブロック代替描画用) */
Vfx.blk = function (type, layer) {
  var k = type + ':' + layer;
  if (Vfx._blk[k]) return Vfx._blk[k];
  var T = TYPE_FX[type], list = T ? (layer === 'core' ? T.cb : (layer === 'shell' ? T.sb : T.db)) : null, name = null;
  if (list) for (var i = 0; i < list.length && !name; i++) if (A.blockOk(list[i])) name = list[i];
  return (Vfx._blk[k] = name || Fx.blk(type));
};

/* 粒子数の品質係数(ブロック代替/軽量化時は減らす。コアは別扱いで減らさない) */
Vfx.k = function (n) {
  var q = (Mesh.mode === 'block' ? CFG.FX.BLOCK_QUALITY : 1) * (Mesh.isLight() ? CFG.FX.LIGHT_QUALITY : 1);
  return Math.max(1, Math.round(n * q));
};

/* ---- パーツ生成(全演出の唯一の入口) ---- */
Vfx.part = function (F, layer, pos, scl, rot, ttl, prio, moving) {
  return Mesh.spawn({ moving: !!moving,
    pos: pos, block: Vfx.blk(F.type, layer), scl: scl, size: scl[0], rot: rot || [0, 0, 0], ttl: ttl,
    prio: prio === undefined ? (layer === 'core' ? 2 : (layer === 'shell' ? 1 : 0)) : prio,
    owner: F.own || null, layer: layer,
    e: layer === 'debris' ? F.c2 : F.c0, d: layer === 'core' ? F.c0 : F.c1
  });
};

/* 生成 + トラック。h が作れなかった(上限/距離)ときは何もしない */
Vfx.anim = function (F, layer, pos, scl, rot, ttl, o, prio) {
  var h = Vfx.part(F, layer, pos, scl, rot, ttl, prio, !!o);
  if (h && o) { o.dur = o.dur || ttl; Anim.add(h, o); }
  return h;
};

/* ---- 音 ---- */
Vfx.snd = function (F, kind, pos, vol, rate) { A.sound(kind, pos, vol || 1, (rate || 1) * F.pitch); };

/* 命中音: 低音(重み)+高音(タイプの音色)の2層。連続ヒットはピッチが 1.0→1.15→1.3 と上がる */
Vfx.hitSnd = function (F, pos, src) {
  var t = U.now(), cb = Vfx._combo[src];
  if (!cb || t - cb.t > 450) cb = Vfx._combo[src] = { t: t, k: 0 };
  else { cb.k = Math.min(2, cb.k + 1); cb.t = t; }
  A.sound('heavy', pos, 1, (F.T.heavy ? 0.45 : 0.6));
  A.sound(F.T.snd, pos, 0.8, F.pitch * (1 + 0.15 * cb.k) * 1.25);
  return cb.k;
};

/* カメラ揺れ(APIが有る環境のみ)。近くのプレイヤー全員 */
Vfx.shake = function (pos, power) {
  for (var i = 0; i < Eng.players.length; i++) {
    var p = Eng.players[i];
    if (p && p.pos && V.dist(p.pos, pos) <= CFG.FX.SHAKE_R) A.shake(p.id, power, 260);
  }
};

/* =====================================================================
 * 基本部品
 * ===================================================================== */

/* 中心へ一瞬膨らんで消える閃光(コア) */
Vfx.flash = function (F, pos, s, dur, layer) {
  return Vfx.anim(F, layer || 'core', pos, [s * 0.3, s * 0.3, s * 0.3], [0, 0.7, 0.7], dur || 160,
                  { s1: [s, s, s], spin: [0, 9, 6], ease: 'out', kill: true });
};

/* タイプの質感をもった粒子 n 個(火の粉/水滴/葉/稲妻/結晶/岩/金属片/闇/霊火/プリズム) */
Vfx.motes = function (F, pos, n, spd, bias) {
  n = Vfx.k(n);
  var s = 0.22 * Math.sqrt(F.sc), m = F.mote;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Vfx.TAU, h = Math.cos(a), z = Math.sin(a), v = spd * U.rand(0.6, 1.2);
    var b = bias || [0, 0, 0], ttl = U.rand(380, 720), p0 = [pos[0], pos[1], pos[2]];
    var vel = [h * v + b[0], U.rand(1.5, 4) + b[1], z * v + b[2]];
    switch (m) {
      case 'ember':
        Vfx.anim(F, 'debris', p0, [s, s, s], [0, a, 0.6], ttl, { vel: [vel[0] * 0.5, U.rand(1.5, 3.5), vel[2] * 0.5], grav: -4, spin: [3, 5, 0], s1: [0.04, 0.04, 0.04], kill: true });
        break;
      case 'drop':
        Vfx.anim(F, 'debris', p0, [s * 0.8, s * 1.2, s * 0.8], [0, 0, 0], ttl, { vel: vel, grav: 20, face: true, s1: [0.05, 0.08, 0.05], kill: true,
          then: i < 2 ? function (hh) { Vfx.ring(F, [hh.pos[0], hh.pos[1] - 0.2, hh.pos[2]], 0.2, 0.9, 260, 6, 0, 'debris'); } : null });
        break;
      case 'leaf':
        (function (ph, dx, dz) {
          Vfx.anim(F, 'debris', p0, [s * 1.4, 0.05, s * 0.9], [0, ph, 0], ttl + 300, { dur: ttl + 300, ease: 'lin', spin: [2.5, 4, 1.5], s1: [0.05, 0.03, 0.05], kill: true,
            fn: function (e, el) { return [p0[0] + dx * el + Math.sin(el * 9 + ph) * 0.45, p0[1] + 2.2 * el - 2.4 * el * el, p0[2] + dz * el + Math.cos(el * 7 + ph) * 0.45]; } });
        })(a, vel[0] * 0.6, vel[2] * 0.6);
        break;
      case 'bolt':
        Vfx.anim(F, i % 2 ? 'shell' : 'debris', p0, [U.rand(0.5, 0.9), 0.06, 0.06], [U.rand(-1, 1), a, U.rand(-1, 1)], 160,
          { p1: V.add(p0, [h * v * 0.22, U.rand(-0.3, 0.6), z * v * 0.22]), ease: 'snap', s1: [0.1, 0.03, 0.03], kill: true }, 0);
        break;
      case 'crystal':
        Vfx.anim(F, 'debris', p0, [s, s * 1.4, s], [0, a, Math.PI / 4], ttl, { vel: vel, grav: 11, spin: [0, 12, 0], s1: [0.05, 0.08, 0.05], kill: true });
        break;
      case 'rock':
        Vfx.anim(F, 'debris', p0, [s * 1.7, s * 1.5, s * 1.6], [a, a, 0], ttl, { vel: [vel[0] * 0.8, vel[1] * 1.2, vel[2] * 0.8], grav: 26, spin: [3, 2, 4], s1: [s, s, s], kill: true });
        break;
      case 'glint':
        Vfx.anim(F, 'debris', p0, [s * 1.8, 0.04, s * 0.5], [0, a, 0], ttl * 0.8, { vel: [vel[0] * 1.4, vel[1], vel[2] * 1.4], grav: 9, spin: [0, 20, 14], s1: [0.05, 0.02, 0.05], kill: true });
        break;
      case 'void':
        var r0 = U.rand(1.6, 2.6);
        Vfx.anim(F, 'debris', [p0[0] + h * r0, p0[1] + U.rand(-0.4, 1.2), p0[2] + z * r0], [s * 1.2, s * 1.2, s * 1.2], [0, a, 0], ttl,
          { p1: p0, ease: 'in', spin: [0, -9, 0], s1: [0.05, 0.05, 0.05], kill: true });
        break;
      case 'wisp':
        (function (ph) {
          Vfx.anim(F, 'debris', p0, [s, s * 1.3, s], [0, 0, 0], ttl + 400, { dur: ttl + 400, ease: 'lin', spin: [0, 3, 0], s1: [0.04, 0.12, 0.04], kill: true,
            fn: function (e, el) { return [p0[0] + Math.sin(el * 5 + ph) * 0.5 + h * el * 0.8, p0[1] + el * 1.6, p0[2] + Math.cos(el * 4 + ph) * 0.5 + z * el * 0.8]; } });
        })(a);
        break;
      default:   /* prism: 芯/外殻/差し色を順番に使って虹色に散る */
        Vfx.anim(F, i % 3 === 0 ? 'shell' : 'debris', p0, [s, s, s], [0, a, 0.78], ttl, { vel: vel, grav: 12, spin: [8, 6, 0], s1: [0.04, 0.04, 0.04], kill: true }, 0);
    }
  }
};

/* 拡大する衝撃波リング(接線方向に寝かせた板 n 枚)。ax で任意の平面({r,u,f}基底)に立てられる */
Vfx.ring = function (F, c, r0, r1, dur, n, y, layer, ax, prio) {
  n = layer === 'core' ? n : Vfx.k(n);
  ax = ax || { r: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0] };
  var out = [];
  for (var i = 0; i < n; i++) {
    (function (a) {
      var tg = V.add(V.mul(ax.r, -Math.sin(a)), V.mul(ax.u, Math.cos(a)));
      var w0 = Math.max(0.15, Vfx.TAU * r0 / n * 0.8), w1 = Math.max(0.2, Vfx.TAU * r1 / n * 0.8);
      var base = V.add(c, V.mul(ax.f, y || 0));
      out.push(Vfx.anim(F, layer || 'shell', V.add(base, V.add(V.mul(ax.r, Math.cos(a) * r0), V.mul(ax.u, Math.sin(a) * r0))),
        [w0, 0.08, 0.24], V.euler(tg, ax.f), dur + 60,
        { dur: dur, ease: 'out', s1: [w1, 0.04, 0.14], kill: true,
          fn: function (e) { var r = r0 + (r1 - r0) * e; return V.add(base, V.add(V.mul(ax.r, Math.cos(a) * r), V.mul(ax.u, Math.sin(a) * r))); } }, prio));
    })(i / n * Vfx.TAU);
  }
  return out;
};

/* 2点間の棒(ビームの柱・稲妻の節)。chunk ごとに分割(ブロック代替でも途切れない) */
Vfx.bar = function (F, a, b, thick, layer, ttl, chunk, o) {
  var d = V.sub(b, a), L = V.len(d);
  if (L < 0.2) return [];
  var u = V.mul(d, 1 / L), rot = V.euler(u, Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]);
  var k = Math.max(1, Math.ceil(L / (chunk || 4))), seg = L / k, out = [];
  for (var i = 0; i < k; i++) {
    var c = V.add(a, V.mul(u, seg * (i + 0.5)));
    var h = Vfx.part(F, layer, c, [seg, thick, thick], rot, ttl);
    if (h) {
      out.push(h);
      if (o) Anim.add(h, { dur: o.dur || ttl, spin: o.spin ? [o.spin, 0, 0] : null, s1: o.s1 ? [seg, o.s1, o.s1] : null, ease: 'out' });
    }
  }
  return out;
};

/* 剣閃: 3枚重ね(芯=白 細 / 外殻=タイプ色 ×2 を少し遅らせる)の発光板が弧を描きながら拡大して振り抜く
 *   c 中心 / dir 向き / len 刃の長さ / a0→a1 振り角(rad) / dur ms / roll 刃の面の傾き(0=水平, π/2=縦) / off 横ずらし */
Vfx.blade = function (F, c, dir, len, a0, a1, dur, roll, off, thickMul) {
  var B = V.basis(V.hdir(dir)), ax = V.add(V.mul(B.r, Math.cos(roll)), V.mul(B.u, Math.sin(roll)));
  var N = V.cross(B.f, ax), base = off ? V.add(c, V.mul(B.r, off)) : c, tk = thickMul || 1;
  var layers = [['core', 0, 0.12, 1], ['shell', 0.16, 0.2, 1.08], ['shell', 0.32, 0.28, 1.16]];
  for (var i = 0; i < layers.length; i++) {
    (function (L) {
      function at(th) {
        var w = V.add(V.mul(B.f, Math.cos(th)), V.mul(ax, Math.sin(th)));
        var t = V.add(V.mul(B.f, -Math.sin(th)), V.mul(ax, Math.cos(th)));
        return { p: V.add(base, V.mul(w, len * 0.55)), r: V.euler(t, N) };
      }
      var s0 = at(a0 - L[1] * (a1 > a0 ? 1 : -1));
      var h = Vfx.part(F, L[0], s0.p, [len * 0.4 * L[3], L[2] * tk, 0.3 * tk], s0.r, dur + 90, L[0] === 'core' ? 2 : 1);
      if (!h) return;
      Anim.add(h, { dur: dur, ease: 'out', s1: [len * 1.15 * L[3], L[2] * 0.6 * tk, 0.3 * tk], kill: true,
        fn: function (e) { var q = at(a0 + (a1 - a0) * e - L[1] * (a1 > a0 ? 1 : -1) * (1 - e)); return { p: q.p, r: q.r }; } });
      if (L[0] !== 'core') return;
      /* 刃が通った軌跡に残像の光片を置いていく(外へ流れながら縮む) */
      for (var j = 1; j <= 3; j++) {
        (function (j) {
          Sched.at(dur * j / 4, function () {
            var q = at(a0 + (a1 - a0) * j / 4), out = V.mul(V.norm(V.sub(q.p, base)), 1.2);
            Vfx.anim(F, 'debris', q.p, [len * 0.35, 0.06, 0.18], q.r, 260, { p1: V.add(q.p, out), ease: 'out', s1: [0.08, 0.03, 0.05], kill: true }, 0);
          }, F.own);
        })(j);
      }
    })(layers[i]);
  }
};

/* 周囲8方向から中心へ光の粒が吸い込まれる(チャージ) */
Vfx.converge = function (F, c, n, r, dur, layer) {
  n = Vfx.k(n);
  for (var i = 0; i < n; i++) {
    var a = i / n * Vfx.TAU + Math.random() * 0.3, y = U.rand(-0.8, 1.2) * r * 0.4;
    var p0 = [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
    Vfx.anim(F, layer || 'debris', p0, [0.5, 0.07, 0.07], V.euler(V.sub(c, p0), [0, 1, 0]), dur + 40,
             { dur: dur, p1: c, ease: 'in', s1: [0.12, 0.05, 0.05], kill: true }, layer === 'shell' ? 1 : 0);
  }
};

/* 魔法陣: 正方形2枚を45度ずらした8芒星を地面スレスレで回転 + 外周から立ち上る光の柱 + 中心の宝珠 */
Vfx.circle = function (F, c, r, dur, spin, pillars, layer2) {
  var y = 0.12, edge = r * 1.414, out = [];
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < 4; i++) {
      (function (base, lay) {
        var p0 = [c[0] + Math.cos(base) * r * 0.707, c[1] + y, c[2] + Math.sin(base) * r * 0.707];
        var h = Vfx.part(F, lay, p0, [edge, 0.06, 0.16], [0, -base + Math.PI / 2, 0], dur, lay === 'core' ? 2 : 1);
        if (!h) return;
        out.push(h);
        Anim.add(h, { dur: dur, ease: 'lin', kill: true,
          fn: function (e, el) {
            var a = base + spin * (k ? -1 : 1) * el;
            return { p: [c[0] + Math.cos(a) * r * 0.707, c[1] + y + k * 0.04, c[2] + Math.sin(a) * r * 0.707], r: [0, -a + Math.PI / 2, 0] };
          } });
      })(i * Math.PI / 2 + k * Math.PI / 4, k ? (layer2 || 'shell') : 'core');
    }
  }
  /* 中心の宝珠(回転) */
  Vfx.anim(F, 'shell', [c[0], c[1] + 0.5, c[2]], [0.35, 0.35, 0.35], [0.6, 0, 0.6], dur, { spin: [0, spin * 2, 0], ease: 'lin', kill: true });
  /* 外周の光の柱: 立ち上がる → ゆっくり明滅 */
  var np = pillars === undefined ? 4 : pillars;
  for (var j = 0; j < np; j++) {
    var a = j / np * Vfx.TAU;
    var pb = [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r];
    Vfx.anim(F, 'shell', [pb[0], c[1] + 0.2, pb[2]], [0.16, 0.2, 0.16], [0, a, 0], Math.min(dur, 1400),
      { dur: 420, ease: 'back', s1: [0.16, 2.6, 0.16], fn: (function (pb) { return function (e) { return [pb[0], c[1] + 1.3 * e + 0.1, pb[2]]; }; })(pb) });
  }
  return out;
};

/* 立ち上がる柱(間欠泉・光柱・岩柱) */
Vfx.pillar = function (F, base, h, w, dur, layer) {
  return Vfx.anim(F, layer || 'shell', [base[0], base[1] + 0.1, base[2]], [w, 0.2, w], [0, 0.4, 0], dur + 80,
    { dur: dur, ease: 'back', s1: [w * 0.7, h, w * 0.7], kill: true, fn: function (e) { return [base[0], base[1] + h * 0.5 * e, base[2]]; } });
};

/* 折れ線の稲妻(カクカク) */
Vfx.zig = function (F, a, b, segs, jit, ttl, thick) {
  var pts = [a], B = V.basis(V.sub(b, a));
  for (var i = 1; i < segs; i++) {
    var p = V.lerp(a, b, i / segs);
    pts.push(V.add(p, V.add(V.mul(B.r, U.rand(-jit, jit)), V.mul(B.u, U.rand(-jit, jit) * 0.6))));
  }
  pts.push(b);
  for (var k = 0; k < pts.length - 1; k++) {
    Vfx.bar(F, pts[k], pts[k + 1], thick || 0.16, 'core', ttl, 5);
    if (k % 2 === 0) Vfx.bar(F, pts[k], pts[k + 1], (thick || 0.16) * 2.2, 'debris', ttl * 0.7, 5);
  }
};

/* 炸裂パターン(破片の飛び方): ring/star/cross/x/dai(大の字)/flower/spiral/dome/column/shards */
Vfx.burst = function (F, c, r, pat, n) {
  var dirs = [], i, a;
  n = n || 8;
  switch (pat) {
    case 'star':   for (i = 0; i < 5; i++) { a = i / 5 * Vfx.TAU; dirs.push([Math.cos(a), 0.15, Math.sin(a), 1.4]); } break;
    case 'cross':  dirs = [[1, 0.1, 0, 1.5], [-1, 0.1, 0, 1.5], [0, 0.1, 1, 1.5], [0, 0.1, -1, 1.5], [0, 1, 0, 1.2]]; break;
    case 'x':      dirs = [[0.7, 0.1, 0.7, 1.5], [-0.7, 0.1, 0.7, 1.5], [0.7, 0.1, -0.7, 1.5], [-0.7, 0.1, -0.7, 1.5]]; break;
    case 'dai':    dirs = [[1, 0.55, 0, 1.6], [-1, 0.55, 0, 1.6], [0, 1, 0, 1.6], [0.6, -0.6, 0.1, 1.4], [-0.6, -0.6, 0.1, 1.4]]; break;
    case 'flower': for (i = 0; i < 6; i++) { a = i / 6 * Vfx.TAU; dirs.push([Math.cos(a), 0.55, Math.sin(a), 0.9]); } break;
    case 'spiral': for (i = 0; i < n; i++) { a = i * 0.9; dirs.push([Math.cos(a), i / n * 0.8, Math.sin(a), 0.6 + i / n]); } break;
    case 'dome':   for (i = 0; i < n; i++) { a = i / n * Vfx.TAU; dirs.push([Math.cos(a) * 0.6, 0.9, Math.sin(a) * 0.6, 1.1]); } break;
    case 'column': for (i = 0; i < 4; i++) { a = i / 4 * Vfx.TAU; dirs.push([Math.cos(a) * 0.15, 1, Math.sin(a) * 0.15, 1.6 + i * 0.2]); } break;
    case 'shards': for (i = 0; i < n; i++) { a = Math.random() * Vfx.TAU; dirs.push([Math.cos(a), U.rand(0, 0.9), Math.sin(a), U.rand(0.8, 1.5)]); } break;
    default:       for (i = 0; i < n; i++) { a = i / n * Vfx.TAU; dirs.push([Math.cos(a), 0.25, Math.sin(a), 1]); }
  }
  var cnt = Vfx.k(dirs.length) < dirs.length && pat !== 'dai' && pat !== 'cross' ? Vfx.k(dirs.length) : dirs.length;
  for (i = 0; i < cnt; i++) {
    var d = V.norm([dirs[i][0], dirs[i][1], dirs[i][2]]), L = r * dirs[i][3];
    /* 放射状に伸びる光条(外殻) + 先端の破片 */
    Vfx.anim(F, i % 2 ? 'shell' : 'debris', V.add(c, V.mul(d, 0.3)), [0.3, 0.1, 0.1], V.euler(d, [0, 1, 0]), 320,
      { p1: V.add(c, V.mul(d, L * 0.6)), ease: 'out', s1: [L * 0.6, 0.05, 0.05], kill: true }, i % 2 ? 1 : 0);
  }
};

/* =====================================================================
 * ③ 命中・炸裂: 閃光 + 衝撃波リング + 破片飛散 + 音 (+ 揺れ)
 *   o: { big:倍率, ring2:2段リング, ground:地面基準, quiet:音なし }
 * ===================================================================== */
Vfx.impact = function (F, pos, r, o) {
  o = o || {};
  Vfx.stat.impact++;
  var big = (o.big || 1), R = Math.max(1, Math.min(r * big, 14)), s = F.sc * big;
  var g = [pos[0], pos[1] + (o.ground ? 0.1 : 0), pos[2]];
  Vfx.flash(F, [pos[0], pos[1] + 0.6, pos[2]], Math.min(3.5, 0.9 * s + r * 0.15), 180 + 40 * big);
  Vfx.ring(F, g, 0.3, R, 300 + 60 * big, Math.min(16, 8 + Math.round(R)), 0.15, 'shell');
  if (o.ring2 || F.sh || big > 1) Vfx.ring(F, g, 0.2, R * 0.6, 420 + 60 * big, 8, 0.3, 'debris');
  Vfx.burst(F, [pos[0], pos[1] + 0.5, pos[2]], Math.min(6, 1.2 + r * 0.4) * Math.sqrt(big), F.bp, 8);
  Vfx.motes(F, [pos[0], pos[1] + 0.6, pos[2]], Math.round(4 + r + (big > 1 ? 6 : 0)), 3 + r * 0.4);
  if (!o.quiet) {
    A.sound('boom', pos, 1, (F.T.heavy ? 0.5 : 0.7) / Math.sqrt(big));
    Vfx.snd(F, F.T.snd, pos, 0.8, 1.1);
  }
  if (F.sh || F.T.heavy || big > 1) Vfx.shake(pos, 0.4 * big + (F.T.heavy ? 0.3 : 0));
};

/* 命中の瞬間(Combat.hit から): 閃光 + 火花4〜6 + 抜群なら差し色のリング + 2層ヒット音 */
Vfx.onHit = function (mv, src, tc, tm, stab) {
  var F = Vfx.style(mv);
  Vfx.stat.hit++;
  Vfx.flash(F, tc, 0.7 * Math.sqrt(F.sc), 130);
  Vfx.motes(F, tc, 4 + (tm > 1 ? 2 : 0), 3.2);
  if (F.m === 'slash' || F.m === 'rush') Vfx.burst(F, tc, 1.1, 'x');
  if (tm > 1) Vfx.ring(F, [tc[0], tc[1] - 0.4, tc[2]], 0.3, 1.6, 240, 6, 0, 'shell');
  if (stab) Vfx.ring(F, [tc[0], tc[1] + 0.2, tc[2]], 1.2, 0.2, 200, 4, 0, 'debris');
  return Vfx.hitSnd(F, tc, src);
};

/* =====================================================================
 * ① 予備動作(全技共通の入口)。c = Kinds の ctx(src,pos,eye,dir)。ms = 予備動作の長さ
 * ===================================================================== */
Vfx.hand = function (c) {
  var B = V.basis(c.dir);
  return V.add(V.add(c.eye, V.mul(B.f, 0.9)), V.add(V.mul(B.r, 0.35), V.mul(B.u, -0.3)));
};

Vfx.charge = function (F, c, ms) {
  Vfx.stat.charge++;
  var hand = Vfx.hand(c), feet = c.pos, d = Math.max(140, ms);
  if (F.u) return Vfx.ultCharge(F, c, ms);
  switch (F.m) {
    case 'slash':   /* 手元で刃がきらめく */
      Vfx.anim(F, 'core', hand, [0.1, 0.08, 0.08], [0, 0, 0], d + 60, { dur: d, s1: [1.2 * F.sc, 0.08, 0.1], spin: [0, 0, 8 * F.sp], ease: 'out', kill: true });
      Vfx.converge(F, hand, 3, 1.2, d);
      break;
    case 'rush':    /* 足元に属性オーラのリング2重 + 踏み込みの砂煙 */
      Vfx.ring(F, feet, 1.4, 0.6, d, 6, 0.15, 'shell');
      Vfx.ring(F, feet, 0.6, 1.5, d, 6, 0.9, 'debris');
      Vfx.motes(F, feet, 3, 1.5, V.mul(V.hdir(c.dir), -2));
      break;
    case 'impact':  /* 拳に光が溜まる */
      Vfx.anim(F, 'core', hand, [0.2, 0.2, 0.2], [0.5, 0.5, 0], d + 60, { dur: d, s1: [0.55 * F.sc, 0.55 * F.sc, 0.55 * F.sc], spin: [6, 9, 0], kill: true });
      Vfx.ring(F, feet, 0.3, 1.2, d, 6, 0.1, 'debris');
      break;
    case 'beam': case 'orb':   /* 発射口に回転する収束光球 */
      Vfx.anim(F, 'core', hand, [0.15, 0.15, 0.15], [0.6, 0, 0.6], d + 300, { dur: d + 250, s1: [0.45 * F.sc, 0.45 * F.sc, 0.45 * F.sc], spin: [0, 14 * F.sp, 7], kill: true });
      Vfx.anim(F, 'shell', hand, [0.7, 0.7, 0.7], [0, 0, 0], d + 300, { dur: d + 250, s1: [0.25, 0.25, 0.25], spin: [0, -10 * F.sp, -6], kill: true });
      Vfx.converge(F, hand, F.m === 'beam' ? 6 : 3, 1.6, d + 200);
      break;
    case 'multi':   /* 手元を小粒が周回 */
      for (var i = 0; i < Math.min(5, F.n); i++) {
        Vfx.anim(F, i % 2 ? 'shell' : 'debris', hand, [0.15, 0.15, 0.15], [0, 0, 0], d + 80,
          { dur: d, orb: { c: hand, r0: 0.6, r1: 0.15, a0: i * 1.3, w: 14 * F.sp }, spin: [0, 9, 0], kill: true });
      }
      break;
    case 'fall':    /* 手を天に掲げる: 細い光柱が空へ */
      Vfx.bar(F, hand, V.add(hand, [0, 9, 0]), 0.12, 'core', d + 150, 4);
      Vfx.ring(F, V.add(c.pos, [0, 2.6, 0]), 0.3, 1.2, d, 6, 0, 'debris');
      break;
    case 'breath':  /* 口元が光る + 前方から粒が吸い込まれる */
      Vfx.flash(F, V.add(c.eye, V.mul(c.dir, 0.8)), 0.6, d);
      Vfx.converge(F, V.add(c.eye, V.mul(c.dir, 0.8)), 4, 1.4, d);
      break;
    default:        /* field / bind / summon: 足元に小さな魔法陣が高速回転 */
      Vfx.circle(F, feet, 1.1, d + 200, 7 * F.sp, 0);
  }
  Vfx.snd(F, 'cast', c.pos, 0.6, 1.15);
};

/* SS: 約1秒、周囲8方向から光の粒が猛スピードで吸い込まれる + 低音チャージSE(ピッチが上がる3段) */
Vfx.ultCharge = function (F, c, ms) {
  var core = [c.pos[0], c.pos[1] + 1.1, c.pos[2]], waves = 3, own = c.src;
  Vfx.circle(F, c.pos, 2.6, ms + 400, 3 * F.sp, 6);
  Vfx.anim(F, 'core', core, [0.2, 0.2, 0.2], [0.7, 0, 0.7], ms + 120, { dur: ms, s1: [1.1, 1.1, 1.1], spin: [0, 16, 9], ease: 'in', kill: true });
  for (var w = 0; w < waves; w++) {
    (function (w) {
      Sched.at(w * ms / waves, function () {
        Vfx.converge(F, core, 8, 4.5 - w, ms / waves + 60, w === waves - 1 ? 'shell' : 'debris');
        A.sound('charge', c.pos, 1, 0.45 + w * 0.12);
      }, own);
    })(w);
  }
};

/* =====================================================================
 * ② 展開・飛翔: モチーフ別
 * ===================================================================== */

/* --- 斬撃: バリエーションごとの「振り」の組み合わせ(ρ=刃面の傾き, a0→a1, 遅延, 横ずらし) --- */
Vfx.STROKES = {
  arc:      [[0.6, -1.3, 1.3, 0, 0]],
  x:        [[0.85, -1.2, 1.2, 0, 0], [-0.85, -1.2, 1.2, 60, 0]],
  cross:    [[0, -1.2, 1.2, 0, 0], [Math.PI / 2, -1.2, 1.2, 70, 0]],
  fang:     [[Math.PI / 2, 1.3, 0.1, 0, 0], [Math.PI / 2, -1.3, -0.1, 0, 0]],
  claw:     [[1.25, -1.1, 1.1, 0, -0.38], [1.25, -1.1, 1.1, 25, 0], [1.25, -1.1, 1.1, 50, 0.38]],
  whip:     [[0.25, -1.6, 1.4, 0, 0]],
  spin:     [[0, -Math.PI, Math.PI, 0, 0]],
  crescent: [[Math.PI / 2, -1.45, 1.45, 0, 0]]
};

/* 近接ヒット1回分の見た目(dashSlash / combo / warp斬り)。i=何撃目 n=全撃数 */
Vfx.strike = function (F, p, d, reach, i, n, last) {
  Vfx.stat.main++;
  var c = [p[0], p[1] + 1.05, p[2]], big = last ? 1.25 * (F.u ? F.big * 0.6 : 1) : 1, mir = (i % 2) ? -1 : 1;
  var len = reach * 0.85 * Math.sqrt(F.sc) * big, dur = Math.round(150 / F.sp);
  if (F.m === 'impact') return Vfx.punch(F, p, d, reach, i, last);
  if (F.m === 'rush') {     /* 体当たり: 前方に衝撃の板 + 縦リング */
    var tip = V.add(c, V.mul(V.hdir(d), reach * 0.6));
    Vfx.ring(F, tip, 0.3, 1.3 * big, 220, 8, 0, 'shell', { r: V.basis(d).r, u: [0, 1, 0], f: V.hdir(d) });
    Vfx.flash(F, tip, 0.9 * big, 150);
    return;
  }
  if (F.v === 'thrust') {   /* 突き: 手元から前方へ一直線に伸びる光の刃 + 先端リング */
    var B = V.basis(V.hdir(d)), a = V.add(c, V.mul(B.f, 0.5));
    Vfx.anim(F, 'core', a, [0.3, 0.1, 0.1], V.euler(B.f, [0, 1, 0]), dur + 120,
      { dur: dur, s1: [len * 1.3, 0.12, 0.12], fn: function (e) { return V.add(a, V.mul(B.f, len * 0.65 * e)); }, kill: true });
    Vfx.anim(F, 'shell', a, [0.3, 0.24, 0.24], V.euler(B.f, [0, 1, 0]), dur + 160,
      { dur: dur + 40, s1: [len * 1.2, 0.22, 0.22], fn: function (e) { return V.add(a, V.mul(B.f, len * 0.6 * e)); }, kill: true });
    Vfx.ring(F, V.add(a, V.mul(B.f, len)), 0.2, 0.9 * big, 200, 6, 0, 'debris', { r: B.r, u: B.u, f: B.f });
    return;
  }
  var S = Vfx.STROKES[F.v] || Vfx.STROKES.arc;
  for (var k = 0; k < S.length; k++) {
    (function (st) {
      var go = function () {
        var a0 = st[1] * mir, a1 = st[2] * mir;
        if (F.v === 'whip') {   /* ムチ: 長くしなる。刃先が波打つ */
          Vfx.blade(F, [c[0], c[1] + Math.sin(i) * 0.3, c[2]], d, len * 1.5, a0, a1, dur * 1.4, st[0] * mir, st[4], 0.7);
        } else {
          Vfx.blade(F, c, d, F.v === 'spin' ? len * 1.1 : len, a0, a1, F.v === 'spin' ? dur * 1.6 : dur, st[0] * mir, st[4], F.v === 'crescent' ? 1.6 : 1);
        }
      };
      if (st[3]) Sched.at(st[3], go, F.own); else go();
    })(S[k]);
  }
  if (last) Vfx.motes(F, V.add(c, V.mul(V.hdir(d), reach * 0.6)), 3, 3);
};

/* 打撃(拳・蹴り): 前方へ突き出す拳 + 拳を囲む縦リング */
Vfx.punch = function (F, p, d, reach, i, last) {
  var B = V.basis(V.hdir(d)), low = F.v === 'kick' ? 0.55 : 1.15, side = (i % 2 ? -0.35 : 0.35);
  var a = V.add([p[0], p[1] + low, p[2]], V.mul(B.r, side)), b = V.add(a, V.mul(B.f, reach * 0.8));
  var s = 0.45 * Math.sqrt(F.sc) * (last ? 1.4 : 1);
  if (F.v === 'kick') {     /* 蹴り: 足元で弧を描く太い軌跡 */
    Vfx.blade(F, [p[0], p[1] + 0.6, p[2]], d, reach * 0.9, -1.1 * (i % 2 ? -1 : 1), 1.1 * (i % 2 ? -1 : 1), 160 / F.sp, 0.35, 0, 1.8);
  } else {
    Vfx.anim(F, 'core', a, [s, s, s], [0, 0, 0], 200, { dur: 110, p1: b, ease: 'out', spin: [0, 0, 18 * F.sp], kill: true });
    Vfx.anim(F, 'shell', a, [s * 1.5, s * 1.5, s * 1.5], [0.4, 0, 0.4], 240, { dur: 140, p1: b, ease: 'out', spin: [0, 0, -12 * F.sp], s1: [s * 0.8, s * 0.8, s * 0.8], kill: true });
  }
  Vfx.ring(F, b, 0.2, (last ? 1.5 : 0.9), 200, 6, 0, last ? 'shell' : 'debris', { r: B.r, u: B.u, f: B.f });
  if (last) Vfx.burst(F, b, 1.6, F.bp, 6);
};

/* 突進中: プレイヤー周囲に属性オーラのリングを2重展開して高速追従 + 後方に残像 */
Vfx.dash = function (F, c, d, dur) {
  Vfx.stat.main++;
  var off = [0, 0.9, 0], own = c.src, B = V.basis(V.hdir(d)), n = F.v === 'zigzag' ? 6 : 8;
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < Vfx.k(n); i++) {
      Vfx.anim(F, k ? 'debris' : 'shell', V.add(c.pos, off), [0.5, 0.08, 0.2], [0, 0, 0], dur + 80,
        { dur: dur, ease: 'lin', orb: { follow: own, off: [0, 0.5 + k * 0.8, 0], r0: 1.0 + k * 0.35, r1: 1.3 + k * 0.2, a0: i / n * Vfx.TAU, w: (k ? -14 : 16) * F.sp },
          spin: [0, (k ? 14 : -16) * F.sp, 0], kill: true }, k ? 0 : 1);
    }
  }
  /* 形の個性 */
  if (F.v === 'horn' || F.v === 'comet') {
    Vfx.anim(F, 'core', V.add(c.pos, [0, 1.2, 0]), [1.4, 0.18, 0.18], V.euler(B.f, [0, 1, 0]), dur + 60,
      { dur: dur, ease: 'lin', orb: { follow: own, off: V.add([0, 1.2, 0], V.mul(B.f, 1.1)), r0: 0, a0: 0, w: 0 }, kill: true });
  }
  if (F.v === 'spiral' || F.v === 'roll') {
    for (var j = 0; j < 3; j++) {
      Vfx.anim(F, 'core', V.add(c.pos, off), [0.25, 0.25, 0.25], [0, 0, 0], dur + 60,
        { dur: dur, ease: 'lin', orb: { follow: own, off: [0, 0.2, 0], r0: 0.9, a0: j * 2.1, w: 22 * F.sp, y0: 0, y1: 1.8 }, kill: true });
    }
  }
  /* 後方へ流れる残像(2tickおき) */
  for (var t = 0; t < 4; t++) {
    Sched.at(t * 90, function () {
      var p = A.pos(own);
      if (p) Vfx.anim(F, 'debris', [p[0], p[1] + 0.9, p[2]], [0.6, 1.2, 0.2], [0, Math.atan2(d[0], d[2]), 0], 260,
        { s1: [0.05, 0.4, 0.05], ease: 'in', kill: true }, 0);
    }, own);
  }
  Vfx.snd(F, F.type === 'steel' ? 'metal' : 'dash', c.pos, 0.9, 0.9);
};

/* ジャンプ叩きつけ: 跳躍(足元リング+砂煙)→降下中の軌跡 */
Vfx.leap = function (F, c) {
  Vfx.stat.main++;
  Vfx.ring(F, c.pos, 0.4, 1.8, 260, 8, 0.1, 'shell');
  Vfx.motes(F, c.pos, 4, 2);
  for (var t = 1; t < 6; t++) {
    Sched.at(80 * t, function () {
      var p = A.pos(c.src);
      if (p) Vfx.anim(F, 'debris', [p[0], p[1] + 0.8, p[2]], [0.5, 0.5, 0.5], [0.7, 0.7, 0], 240, { s1: [0.05, 0.05, 0.05], spin: [6, 6, 0], kill: true }, 0);
    }, c.src);
  }
};

/* 着地: 放射8方向の岩・光片 + 同心円の衝撃波2段 (+ 形の個性) */
Vfx.slamLand = function (F, p, r) {
  var g = [p[0], p[1], p[2]], big = F.u ? F.big : 1, R = r * Math.min(big, 1.6), i, a;
  for (i = 0; i < 8; i++) {   /* 放射状の破片 */
    a = i / 8 * Vfx.TAU;
    var dv = [Math.cos(a), 0, Math.sin(a)];
    Vfx.anim(F, i % 2 ? 'shell' : 'debris', [g[0], g[1] + 0.4, g[2]], [0.45, 0.45, 0.45], [a, a, 0], 520,
      { vel: [dv[0] * R * 1.6, 5.5, dv[2] * R * 1.6], grav: 22, spin: [6, 4, 0], s1: [0.15, 0.15, 0.15], kill: true }, i % 2 ? 1 : 0);
  }
  Vfx.ring(F, g, 0.4, R, 300, 12, 0.12, 'shell');
  Sched.at(120, function () { Vfx.ring(F, g, 0.3, R * 1.35, 380, 10, 0.18, 'debris'); }, F.own);
  switch (F.v) {
    case 'quake':   /* 地割れ: 地面を走る亀裂 */
      for (i = 0; i < 6; i++) { a = i / 6 * Vfx.TAU + 0.3; Vfx.bar(F, [g[0], g[1] + 0.06, g[2]], [g[0] + Math.cos(a) * R, g[1] + 0.06, g[2] + Math.sin(a) * R], 0.12, 'core', 700, 3); }
      break;
    case 'crater':  Vfx.burst(F, [g[0], g[1] + 0.3, g[2]], R * 0.8, 'dome', 10); break;
    case 'pillar':  /* 周囲から柱が突き出す */
      for (i = 0; i < 6; i++) { a = i / 6 * Vfx.TAU; Vfx.pillar(F, [g[0] + Math.cos(a) * R * 0.7, g[1], g[2] + Math.sin(a) * R * 0.7], 2.5 * F.sc, 0.6, 520, i % 2 ? 'shell' : 'core'); }
      break;
    case 'hammer':  /* 天から巨大な槌が落ちる */
      Vfx.anim(F, 'core', [g[0], g[1] + 7, g[2]], [1.6 * F.sc, 1.6 * F.sc, 1.6 * F.sc], [0, 0.6, 0], 330, { dur: 140, p1: [g[0], g[1] + 0.8, g[2]], ease: 'in', kill: true });
      break;
    case 'body':    Vfx.anim(F, 'shell', [g[0], g[1] + 0.2, g[2]], [0.5, 0.1, 0.5], [0, 0, 0], 300, { s1: [R * 1.4, 0.06, R * 1.4], kill: true }); break;
    default:        Vfx.burst(F, [g[0], g[1] + 0.3, g[2]], R * 0.6, 'ring', 8);
  }
  Vfx.impact(F, g, r, { big: big, ring2: true, ground: true });
};

/* --- 弾: 内外逆回転の2重キューブ + 形のバリエーション。Proj が毎tick動かす --- */
Vfx.projNew = function (F, p) {
  Vfx.stat.main++;
  var s = (p.size || 0.5) * Math.sqrt(F.sc) * (p.fall && F.u ? F.big * 0.8 : 1), pos = p.pos, v = F.v, parts = [], sp = F.sp;
  var ttl = p.life * 1000 + 500;
  function add(layer, scl, rot, spin, prio) {
    var h = Vfx.part(F, layer, pos, scl, rot || [0, 0, 0], ttl, prio === undefined ? (layer === 'core' ? 2 : 1) : prio, true);
    if (h) { parts.push({ h: h, spin: spin || [0, 0, 0], r0: (rot || [0, 0, 0]).slice(), face: false }); }
    return h;
  }
  var long = (v === 'needle' || v === 'arrow' || v === 'shard' || v === 'spear' || v === 'icicle' || v === 'bone');
  if (long) {
    add('core', [s * 2.2, s * 0.3, s * 0.3], null, [v === 'bone' ? 0 : 0, 0, v === 'bone' ? 14 * sp : 0]);
    add('shell', [s * 1.6, s * 0.55, s * 0.55], null, [0, 0, 0]);
    if (v === 'arrow') add('debris', [s * 0.4, s * 0.8, s * 0.1], null, [0, 0, 0], 1);
    parts.forEach(function (q) { q.face = (v !== 'bone'); });
  } else if (v === 'spinner' || v === 'disc') {
    add('core', [s * 1.6, s * 0.12, s * 1.6], [0, 0, 0], [0, 22 * sp, 0]);
    add('shell', [s * 0.5, s * 0.5, s * 0.5], [0.7, 0, 0.7], [0, -14 * sp, 8]);
  } else if (v === 'star' || v === 'leaf') {
    add('core', [s * 1.5, s * 0.12, s * 0.5], [0, 0, 0], [0, 0, 16 * sp]);
    add('shell', [s * 0.5, s * 0.12, s * 1.5], [0, 0, 0], [0, 0, 16 * sp]);
  } else if (v === 'bubble') {
    add('debris', [s * 1.6, s * 1.6, s * 1.6], [0, 0, 0], [0, 2 * sp, 0], 1);
    add('core', [s * 0.4, s * 0.4, s * 0.4], [0.7, 0.7, 0], [0, 6, 0]);
  } else if (v === 'meteor' || v === 'rock' || v === 'bomb') {
    add('shell', [s * 1.6, s * 1.6, s * 1.6], [0.4, 0.4, 0], [3 * sp, 2 * sp, 0]);       // 赤黒の岩殻
    add('core', [s * 0.9, s * 0.9, s * 0.9], [0, 0.7, 0.7], [-6 * sp, -5 * sp, 0]);       // 橙の発光芯(逆回転)
  } else {      /* ball / gem / wisp / seek / skull / pellet / seed / spark / swarm / 落下物の既定: 逆回転2重キューブ */
    add('core', [s * 0.6, s * 0.6, s * 0.6], [0.6, 0, 0.6], [9 * sp, 13 * sp, 0]);
    add('shell', [s * 1.15, s * 1.15, s * 1.15], [0, 0.78, 0], [-7 * sp, -10 * sp, 5]);
  }
  if (v === 'seek' || v === 'swarm' || v === 'disc') {   /* 周回する衛星 */
    for (var k = 0; k < 3; k++) parts.push({ h: Vfx.part(F, 'debris', pos, [s * 0.3, s * 0.3, s * 0.3], [0, 0, 0], ttl, 1, true), orb: k * 2.1, spin: [0, 9, 0], r0: [0, 0, 0] });
  }
  return { parts: parts.filter(function (q) { return !!q.h; }), t0: U.now(), tick: 0, F: F, last: pos.slice() };
};

/* 毎tick: 位置・回転を反映 + 2tickごとに縮小しながら消える残像 */
Vfx.projStep = function (p) {
  var vis = p.vis;
  if (!vis) return;
  var F = vis.F, el = (U.now() - vis.t0) / 1000, d = p.dir, pos = p.pos;
  if (F.v === 'wisp' || F.v === 'skull') pos = V.add(pos, [Math.sin(el * 9) * 0.3, Math.cos(el * 7) * 0.2, 0]);
  for (var i = 0; i < vis.parts.length; i++) {
    var q = vis.parts[i], rot;
    if (q.face) rot = V.add(V.euler(d, [0, 1, 0]), [0, 0, q.spin[2] * el]);
    else rot = [q.r0[0] + q.spin[0] * el, q.r0[1] + q.spin[1] * el, q.r0[2] + q.spin[2] * el];
    var pp = pos;
    if (q.orb !== undefined) { var a = q.orb + el * 12; pp = V.add(pos, [Math.cos(a) * 0.7, Math.sin(a * 0.5) * 0.3, Math.sin(a) * 0.7]); }
    if (F.v === 'bubble' && i === 0) { var w = 1 + Math.sin(el * 14) * 0.12; Mesh.xform(q.h, pp, rot, [q.h.scl[0], q.h.scl[0] * w, q.h.scl[0]]); continue; }
    Mesh.xform(q.h, pp, rot, null);
  }
  if ((++vis.tick) % 2 === 0) {
    var s = vis.parts.length ? vis.parts[0].h.scl[0] * 0.9 : 0.4;
    Vfx.anim(F, 'debris', vis.last, [s, s, s], [0.5, Math.atan2(d[0], d[2]), 0.5], 220, { s1: [0.04, 0.04, 0.04], ease: 'in', spin: [0, 6, 0], kill: true }, 0);
    if (F.mote === 'ember' || F.mote === 'wisp' || F.mote === 'leaf') { if (vis.tick % 6 === 0) Vfx.motes(F, vis.last, 1, 0.6); }
  }
  vis.last = pos.slice();
};

/* 弾の終わり: 本体を消し、着弾なら十字スパーク + 破片 (爆発弾は大きく) */
Vfx.projEnd = function (p, explode) {
  var vis = p.vis;
  if (!vis) return;
  for (var i = 0; i < vis.parts.length; i++) Mesh.remove(vis.parts[i].h);
  p.vis = null;
  var F = vis.F, c = p.pos;
  if (p.fall && p.groundY !== undefined) c = [p.pos[0], Math.max(p.groundY, p.pos[1] - 0.5), p.pos[2]];
  if (p.fall) return Vfx.fallLand(F, c, p.aoe || 2);
  if (explode && p.aoe > 0) return Vfx.impact(F, c, p.aoe, { big: F.u ? F.big : 1 });
  /* 十字スパーク */
  Vfx.burst(F, c, 0.9 * Math.sqrt(F.sc), 'cross');
  Vfx.flash(F, c, 0.6 * Math.sqrt(F.sc), 110);
  Vfx.motes(F, c, 2, 2.5);
};

/* 連射の発射口ずらし(左右上下にテンポよく) */
Vfx.MUZ = [[-0.35, 0], [0.35, 0.12], [0, 0.35], [0.2, -0.2], [-0.2, 0.25], [0.4, -0.05], [-0.4, 0.15]];
Vfx.muzzleOff = function (dir, i) {
  var B = V.basis(dir), o = Vfx.MUZ[i % Vfx.MUZ.length];
  return V.add(V.mul(B.r, o[0]), V.mul(B.u, o[1]));
};

/* --- ビーム: 白コア+属性色アウターの2重極太柱 → 周囲を光リングが螺旋 → 着弾点で球状の大爆発 --- */
Vfx.beam = function (F, a, b, w) {
  Vfx.stat.main++;
  if (F.m === 'breath') return Vfx.breath(F, a, b, w);
  var d = V.norm(V.sub(b, a)), L = V.dist(a, b), B = V.basis(d), big = F.u ? Math.min(F.big, 2) : 1;
  var cw = 0.35 * w * big, ow = 0.85 * w * big, ttl = 380 + 80 * big, grow = 120;
  function column(off, thick, layer, delay) {
    var a2 = V.add(a, off), segs = Math.max(1, Math.ceil(L / 5)), seg = L / segs;
    for (var i = 0; i < segs; i++) {
      (function (i) {
        var c0 = V.add(a2, V.mul(d, seg * (i + 0.5)));
        Vfx.anim(F, layer, a2, [0.2, thick, thick], V.euler(d, B.u), ttl + delay,
          { at: delay, dur: grow + i * 25, ease: 'out', s1: [seg, thick, thick], fn: function (e) { return V.lerp(a2, c0, e); } });
      })(i);
    }
  }
  var v = F.v;
  if (v === 'twin') { column(V.mul(B.r, 0.45), cw * 0.7, 'core', 0); column(V.mul(B.r, -0.45), cw * 0.7, 'core', 40); column([0, 0, 0], ow, 'debris', 0); }
  else if (v === 'wave') { column([0, 0, 0], cw * 0.5, 'core', 0); }
  else if (v === 'prism') { column([0, 0, 0], cw, 'core', 0); column(V.mul(B.u, 0.3), ow * 0.6, 'shell', 30); column(V.mul(B.u, -0.3), ow * 0.6, 'debris', 60); }
  else { column([0, 0, 0], cw, 'core', 0); column([0, 0, 0], ow * (v === 'wide' ? 1.4 : 1), 'shell', 20); }
  /* 螺旋する光リング / 進む波動リング */
  var nr = v === 'wave' ? 5 : (v === 'spiral' ? 4 : 3);
  for (var k = 0; k < nr; k++) {
    (function (k) {
      if (v === 'wave') {
        Sched.at(k * 50, function () { Vfx.ring(F, V.add(a, V.mul(d, L * (k + 1) / (nr + 1))), 0.3, w * 1.4, 260, 6, 0, k % 2 ? 'shell' : 'debris', { r: B.r, u: B.u, f: d }); }, F.own);
        return;
      }
      var st = v === 'spiral' ? 3 : 1;
      for (var j = 0; j < st; j++) {
        Vfx.anim(F, 'debris', a, [0.3, 0.3, 0.3], [0, 0, 0], ttl + 60, { dur: ttl, ease: 'lin', spin: [0, 12, 0], kill: true,
          fn: (function (ph) { return function (e, el) { var ang = ph + el * 26 * F.sp, rr = ow + 0.35; return V.add(V.add(a, V.mul(d, L * e)), V.add(V.mul(B.r, Math.cos(ang) * rr), V.mul(B.u, Math.sin(ang) * rr))); }; })(k * 2.1 + j * 2.09) }, 1);
      }
      Vfx.ring(F, V.add(a, V.mul(d, L * (0.25 + 0.25 * k))), ow + 0.2, ow + 0.9, ttl, 6, 0, 'debris', { r: B.r, u: B.u, f: d });
    })(k);
  }
  Sched.at(grow, function () {
    Vfx.burst(F, b, 1.8 * big, 'dome', 8);
    Vfx.impact(F, b, 2 * Math.sqrt(F.sc), { big: big });
  }, F.own);
};

/* --- ブレス: 前方へ扇状に広がる半透明の風・炎・雪シートを連続展開し、うねりながら前進 --- */
Vfx.breath = function (F, a, b, w) {
  var d = V.norm(V.sub(b, a)), L = V.dist(a, b), B = V.basis(d), v = F.v, n = Vfx.k(Math.max(4, F.n + 2)), big = F.u ? 1.6 : 1;
  for (var i = 0; i < n; i++) {
    (function (i) {
      Sched.at(i * 45, function () {
        var ph = i * 0.9, yaw = (i % 2 ? 1 : -1) * 0.18, dur = 300 + i * 20;
        if (v === 'sonic') {   /* 音波: 同心の縦リングが前進しながら拡大 */
          Vfx.ring(F, V.add(a, V.mul(d, L * 0.15 * (i + 1) / n * 5)), 0.3, w * (0.5 + i / n) * big, 260, 8, 0, i % 2 ? 'shell' : 'debris', { r: B.r, u: B.u, f: d });
          return;
        }
        if (v === 'stream') {  /* 水流: 細く速い連続の水塊 */
          Vfx.anim(F, i % 2 ? 'core' : 'shell', a, [0.5, 0.35, 0.35], V.euler(d, B.u), 260, { p1: b, ease: 'lin', s1: [0.9, 0.5, 0.5], kill: true });
          return;
        }
        var wid = (v === 'wind' ? 0.6 : 1) * w * big, layer = i % 3 === 0 ? 'core' : (i % 3 === 1 ? 'shell' : 'debris');
        Vfx.anim(F, layer, a, [0.4, 0.06, 0.6], [0, 0, 0], dur + 60, { dur: dur, ease: v === 'mist' ? 'lin' : 'out', kill: true,
          s1: [wid * 2.2, v === 'mist' ? 0.4 : 0.06, v === 'wind' ? 1.6 : 0.8], spin: v === 'wind' ? [0, 0, 9 * F.sp] : null,
          fn: function (e, el) {
            var side = Math.sin(el * 12 + ph) * 0.6 * e, dd = V.rot(d, [0, yaw * e, 0]);
            return V.add(V.add(a, V.mul(dd, L * e)), V.add(V.mul(B.r, side), V.mul(B.u, Math.cos(el * 9 + ph) * 0.25)));
          } });
        if (v === 'flame' || v === 'blizzard' || v === 'spore') Vfx.motes(F, V.add(a, V.mul(d, L * (0.3 + 0.1 * i))), 1, 1.5);
      }, F.own);
    })(i);
  }
  Sched.at(n * 45 + 200, function () { Vfx.impact(F, b, 1.6, { quiet: true, big: big }); }, F.own);
  Vfx.snd(F, 'cast', a, 0.8, 0.8);
};

/* --- 頭上落下: 赤い着弾予告リング → 上空から急降下 --- */
Vfx.fallWarn = function (F, ctr, rad, delay) {
  Vfx.stat.main++;
  var W = Object.create(F);
  W.c0 = '#ff2020'; W.c1 = '#ff4040'; W.c2 = '#ff8080';     /* 予告は赤 */
  var R = rad * (F.u ? 1.25 : 1);
  for (var k = 0; k < 2; k++) {
    Vfx.ring(W, ctr, R * (k ? 0.5 : 1.05), R * (k ? 0.45 : 0.95), delay + 300, k ? 6 : 12, 0.1, k ? 'shell' : 'core');
  }
  Vfx.anim(W, 'core', [ctr[0], ctr[1] + 0.12, ctr[2]], [0.3, 0.05, 0.3], [0, 0, 0], delay + 300, { dur: delay, ease: 'io', s1: [R * 1.4, 0.05, R * 1.4], spin: [0, 3, 0], kill: true });
  if (F.v === 'erupt' || F.v === 'geyser') {   /* 噴火/間欠泉: 先に地面から火柱・水柱が噴き上がる */
    Sched.at(delay * 0.5, function () {
      Vfx.pillar(F, ctr, 7 * F.sc, 1.1, 420, 'core');
      Vfx.pillar(F, ctr, 6 * F.sc, 1.8, 480, 'shell');
      Vfx.burst(F, [ctr[0], ctr[1] + 1, ctr[2]], 3, 'column', 6);
      Vfx.shake(ctr, 0.5);
    }, F.own);
  }
};

/* 落下物の出現(Proj 生成時): 雷はジグザグの稲妻柱が一瞬で落ちる */
Vfx.fallStart = function (F, p) {
  if (F.v === 'thunder') Vfx.zig(F, p.pos, [p.pos[0], p.groundY + 0.2, p.pos[2]], 6, 0.8, 260, 0.18 * Math.sqrt(F.sc));
  if (F.v === 'curse') Vfx.motes(F, [p.pos[0], p.groundY + 1, p.pos[2]], 3, 1);
};

/* 着弾: 爆風リング + 砕け散る破片(形ごとに個性) */
Vfx.fallLand = function (F, c, r) {
  var big = F.u ? F.big : 1;
  switch (F.v) {
    case 'icicle': case 'spear': Vfx.burst(F, [c[0], c[1] + 0.4, c[2]], r * 0.7, 'shards', 10); break;
    case 'thunder': Vfx.zig(F, [c[0], c[1] + 6, c[2]], c, 4, 0.6, 180, 0.24); break;
    case 'geyser': case 'erupt': Vfx.pillar(F, c, 4 * F.sc, 0.9, 360, 'core'); break;
    case 'rain': Vfx.ring(F, c, 0.2, r * 0.6, 260, 6, 0.1, 'debris'); break;
    default: break;
  }
  Vfx.impact(F, c, r, { big: big, ring2: true, ground: true });
};

/* --- 設置陣・フィールド --- */
Vfx.field = function (F, z) {
  Vfx.stat.main++;
  var c = z.pos, r = z.r, dur = Math.min(z.until - U.now(), CFG.MESH.MAX_TTL), v = F.v;
  Vfx.circle(F, c, r, dur, 1.6 * F.sp, Math.min(8, 3 + Math.round(r)));
  if (v === 'storm' || v === 'vortex') {   /* 陣の中を周回する流れ(渦は内側へ縮む) */
    for (var i = 0; i < Vfx.k(6); i++) {
      Vfx.anim(F, i % 2 ? 'shell' : 'debris', c, [0.9, 0.08, 0.2], [0, 0, 0], dur,
        { dur: dur, ease: 'lin', orb: { c: c, r0: r * 0.85, r1: v === 'vortex' ? r * 0.2 : r * 0.7, a0: i, w: (v === 'vortex' ? 5 : 3.5) * F.sp, y0: 0.3 + i * 0.25, y1: v === 'vortex' ? 0.2 : 1.6 },
          spin: [0, -4 * F.sp, 0], kill: true }, i % 2 ? 1 : 0);
    }
  } else if (v === 'mist' || v === 'curse') {
    for (var j = 0; j < Vfx.k(4); j++) {
      Vfx.anim(F, 'debris', [c[0] + U.rand(-r, r) * 0.5, c[1] + 0.5, c[2] + U.rand(-r, r) * 0.5], [1.4, 0.3, 1.4], [0, j, 0], dur,
        { dur: dur, ease: 'lin', orb: { c: c, r0: r * 0.4, a0: j * 1.6, w: 0.8, y0: 0.4, y1: 1 }, spin: [0, 0.8, 0], kill: true }, 1);
    }
  } else if (v === 'aura') {
    Vfx.stat.main--;
    return Vfx.aura(F, z);
  } else if (v === 'heal') {
    Vfx.pillar(F, c, 4, 0.5, 500, 'core');
  }
  Vfx.snd(F, 'cast', c, 0.8, 0.85);
};

/* 陣の継続中(ダメージ/回復の各tick) */
Vfx.fieldTick = function (F, z, n) {
  var c = z.pos, r = z.r, p = [c[0] + U.rand(-r, r) * 0.7, c[1], c[2] + U.rand(-r, r) * 0.7];
  switch (F.v) {
    case 'spike': case 'thorn': case 'frost':
      Vfx.pillar(F, p, F.v === 'thorn' ? 1.4 : 1.8, 0.35, 280, F.v === 'frost' ? 'core' : 'shell'); break;
    case 'static': {
      var a = Math.random() * Vfx.TAU;
      Vfx.zig(F, [c[0] + Math.cos(a) * r, c[1] + 2, c[2] + Math.sin(a) * r], [c[0] - Math.cos(a) * r * 0.3, c[1] + 0.3, c[2] - Math.sin(a) * r * 0.3], 4, 0.5, 160, 0.1);
      break;
    }
    case 'quake': Vfx.ring(F, c, 0.3, r, 300, 8, 0.1, 'debris'); break;
    case 'heal': Vfx.anim(F, 'shell', [p[0], p[1] + 0.3, p[2]], [0.45, 0.12, 0.12], [0, 0, 0], 700, { p1: [p[0], p[1] + 2.2, p[2]], ease: 'out', s1: [0.1, 0.1, 0.1], kill: true });
      Vfx.anim(F, 'shell', [p[0], p[1] + 0.3, p[2]], [0.12, 0.45, 0.12], [0, 0, 0], 700, { p1: [p[0], p[1] + 2.2, p[2]], ease: 'out', s1: [0.1, 0.1, 0.1], kill: true }); break;
    default: Vfx.motes(F, [p[0], p[1] + 0.4, p[2]], n || 2, 1.2);
  }
};

/* バフ: 体の周りを螺旋に昇るリング + 光柱 */
Vfx.aura = function (F, o) {
  Vfx.stat.main++;
  var own = o.owner || F.own, c = o.pos, dur = Math.min(1600, CFG.MESH.MAX_TTL);
  for (var i = 0; i < Vfx.k(8); i++) {
    Vfx.anim(F, i % 2 ? 'shell' : 'debris', c, [0.4, 0.08, 0.16], [0, 0, 0], dur,
      { dur: dur, ease: 'lin', orb: { follow: own, off: [0, 0, 0], r0: 1.1, r1: 0.5, a0: i * 0.8, w: 7 * F.sp, y0: 0, y1: 2.4 }, spin: [0, -7, 0], kill: true }, i % 2 ? 1 : 0);
  }
  Vfx.pillar(F, c, 3.5, 0.5, 500, 'core');
  Vfx.ring(F, c, 0.4, 1.8, 400, 8, 0.1, 'shell');
  Vfx.snd(F, 'heal', c, 0.9, 1.1);
};

/* バリア: 六角の障壁板が体の周りを周回(追従) */
Vfx.shield = function (F, src, pos, dur) {
  Vfx.stat.main++;
  var n = 6, T = Math.min(dur, CFG.MESH.MAX_TTL);
  for (var i = 0; i < n; i++) {
    var a = i / n * Vfx.TAU;
    Vfx.anim(F, i % 2 ? 'shell' : 'core', pos, [0.9, 1.0, 0.08], [0, -a, 0], T,
      { dur: T, ease: 'lin', orb: { follow: src, off: [0, 0.2 + (i % 2) * 0.9, 0], r0: 1.6, a0: a, w: 1.3 * F.sp }, spin: [0, -1.3 * F.sp, 0], kill: true }, 2);
  }
  Vfx.ring(F, pos, 2.2, 0.6, 300, 8, 1, 'debris');
  Vfx.snd(F, F.type === 'steel' ? 'metal' : 'heal', pos, 0.9, 1);
};

/* --- 拘束: 足元に魔法陣 → 氷柱/ツタ/鎖などが下から一気にせり上がって囲い込む --- */
Vfx.bind = function (F, p, ms) {
  Vfx.stat.main++;
  var T = Math.min(ms, CFG.MESH.MAX_TTL), v = F.v, n = 6, i, a;
  Vfx.circle(F, p, 1.3, Math.min(T, 1200), 4, 0);
  for (i = 0; i < n; i++) {
    a = i / n * Vfx.TAU;
    var bp = [p[0] + Math.cos(a) * 1.05, p[1], p[2] + Math.sin(a) * 1.05];
    if (v === 'ice' || v === 'stone' || v === 'shadow') {   /* 内側へ傾いた結晶/岩/闇の柱 */
      (function (bp, a) {
        var tilt = v === 'ice' ? 0.28 : 0.12, lay = (i % 2 || v === 'shadow') ? 'shell' : 'core';
        var h = Vfx.part(F, lay, [bp[0], p[1] - 1, bp[2]], [0.45, 2.2, 0.45], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt], T, 2);
        if (h) Anim.add(h, { dur: 160, ease: 'back', p1: [bp[0], p[1] + 1, bp[2]] });
      })(bp, a);
    } else if (v === 'vine' || v === 'chain' || v === 'magnet') {   /* 螺旋に巻き付く */
      Vfx.anim(F, i % 2 ? 'shell' : 'core', bp, [0.35, 0.35, 0.35], [0, a, 0], T,
        { dur: Math.min(T, 2200), ease: 'out', orb: { c: p, r0: 1.0, r1: v === 'magnet' ? 1.2 : 0.8, a0: a, w: (v === 'magnet' ? 6 : 2.5) * F.sp, y0: 0.1, y1: 0.3 + (i % 3) * 0.7 }, spin: [0, 4, 0] }, 2);
    } else {   /* web: 交差する糸 */
      Vfx.bar(F, [p[0] + Math.cos(a) * 1.2, p[1] + 0.3 + (i % 3) * 0.6, p[2] + Math.sin(a) * 1.2],
        [p[0] - Math.cos(a) * 1.2, p[1] + 1.8 - (i % 3) * 0.6, p[2] - Math.sin(a) * 1.2], 0.08, i % 2 ? 'shell' : 'core', T, 3);
    }
  }
  Vfx.flash(F, [p[0], p[1] + 1, p[2]], 1.2, 200);
  Vfx.snd(F, F.type === 'ice' ? 'ice' : 'cast', p, 1, 0.9);
};

/* --- 召喚: 大きな魔法陣 → 光の柱が天へ → 収束と同時に出現、出現衝撃波 --- */
Vfx.summon = function (F, c) {
  Vfx.stat.main++;
  Vfx.circle(F, c, 2.6, 1400, 2.2 * F.sp, 6);
  Vfx.bar(F, [c[0], c[1] + 0.2, c[2]], [c[0], c[1] + 14, c[2]], 0.5, 'core', 600, 4, { s1: 0.08 });
  Vfx.converge(F, [c[0], c[1] + 1.5, c[2]], 8, 3, 380, 'shell');
  Sched.at(380, function () { Vfx.ring(F, c, 0.4, 3.4, 320, 12, 0.15, 'shell'); Vfx.burst(F, [c[0], c[1] + 1, c[2]], 2.2, F.bp, 8); }, F.own);
  Vfx.snd(F, 'cast', c, 1, 0.7);
};

/* 使い魔の体(2重キューブ。バリエーションで大きさ・形を変える) */
Vfx.famBody = function (F, pos, dur) {
  var big = F.v === 'golem' ? 1.4 : (F.v === 'swarm' ? 0.6 : 1), s = 0.6 * big;
  return {
    a: Vfx.part(F, 'core', pos, F.v === 'spirit' ? [s * 0.5, s, s * 0.5] : [s * 0.6, s * 0.6, s * 0.6], [0.6, 0, 0.6], dur, 2, true),
    b: Vfx.part(F, 'shell', pos, [s, s, s], [0, 0.78, 0], dur, 2, true), t0: U.now()
  };
};
Vfx.famStep = function (f) {
  var b = f.body;
  if (!b) return;
  var el = (U.now() - b.t0) / 1000, bob = Math.sin(el * 4) * 0.2, pos = [f.pos[0], f.pos[1] + bob, f.pos[2]];
  if (b.a) Mesh.xform(b.a, pos, [0.6 + el * 5, el * 7, 0.6], null);
  if (b.b) Mesh.xform(b.b, pos, [0, 0.78 - el * 4, el * 2], null);
};
Vfx.famEnd = function (f) {
  if (!f.body) return;
  if (f.body.a) Mesh.remove(f.body.a);
  if (f.body.b) Mesh.remove(f.body.b);
  f.body = null;
};

/* --- ワープ: 元の位置に縮む残像柱 → 光の軌跡 → 到着点で炸裂 --- */
Vfx.blink = function (F, a, b) {
  Vfx.stat.main++;
  Vfx.anim(F, 'shell', [a[0], a[1] + 1, a[2]], [0.7, 2, 0.7], [0, 0, 0], 360, { s1: [0.05, 2.6, 0.05], ease: 'in', kill: true });
  Vfx.bar(F, [a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.18, 'core', 200, 4, { s1: 0.02 });
  Vfx.motes(F, [a[0], a[1] + 1, a[2]], 3, 2);
  Vfx.ring(F, b, 1.6, 0.3, 220, 8, 0.1, 'shell');
  Vfx.flash(F, [b[0], b[1] + 1, b[2]], 1.1, 160);
  Vfx.snd(F, 'dash', b, 1, 1.3);
};

/* =====================================================================
 * SS アルティメット解放(一撃必殺4種は専用、他のSSは各モチーフを ULT_SCALE 倍で)
 * ===================================================================== */
Vfx.ult = function (F, c, tgt) {
  Vfx.stat.main++;
  var B = V.basis(V.hdir(c.dir)), p = tgt || V.add(c.pos, V.mul(B.f, 8)), g = [p[0], p[1], p[2]], X = F.big, i, a;
  switch (F.v) {
    case 'zero':    /* 巨大な氷晶の檻 + 極寒ドーム */
      for (i = 0; i < 10; i++) {
        a = i / 10 * Vfx.TAU;
        (function (a, i) {
          var bp = [g[0] + Math.cos(a) * 2.6, g[1] - 2, g[2] + Math.sin(a) * 2.6];
          var h = Vfx.part(F, i % 2 ? 'shell' : 'core', bp, [0.6, 1.6 * X, 0.6], [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35], 2400, 2);
          if (h) Anim.add(h, { dur: 220, ease: 'back', p1: [bp[0], g[1] + 1.6, bp[2]] });
        })(a, i);
      }
      for (i = 0; i < 3; i++) Vfx.ring(F, g, 3.4 - i * 0.9, 3.2 - i * 0.9, 2000, 10, 0.6 + i * 1.3, i ? 'debris' : 'shell');
      Vfx.motes(F, [g[0], g[1] + 2, g[2]], 12, 4);
      break;
    case 'meteor':  /* 超巨大隕石 */
      var top = [g[0] + B.f[0] * -6, g[1] + 24, g[2] + B.f[2] * -6];
      Vfx.anim(F, 'shell', top, [1.6 * X, 1.6 * X, 1.6 * X], [0.4, 0.4, 0], 700, { dur: 380, p1: g, ease: 'in', spin: [3, 2, 1] });
      Vfx.anim(F, 'core', top, [0.9 * X, 0.9 * X, 0.9 * X], [0, 0.7, 0.7], 700, { dur: 380, p1: g, ease: 'in', spin: [-4, 3, 0] });
      Sched.at(380, function () { Vfx.impact(F, g, 6, { big: X, ring2: true, ground: true }); Vfx.burst(F, [g[0], g[1] + 1, g[2]], 7, 'dome', 12); }, F.own);
      break;
    case 'sword':   /* 天を裂く黄金の巨大剣閃 */
      Vfx.bar(F, [g[0], g[1] + 18, g[2]], [g[0], g[1], g[2]], 0.5 * X, 'core', 700, 4, { s1: 0.1 });
      Vfx.blade(F, [c.pos[0], c.pos[1] + 3, c.pos[2]], c.dir, 6 * X, 1.5, -0.3, 260, Math.PI / 2, 0, 2.2);
      Sched.at(240, function () { Vfx.impact(F, g, 5, { big: X, ring2: true, ground: true }); Vfx.burst(F, [g[0], g[1] + 1, g[2]], 6, 'column', 6); }, F.own);
      break;
    default:        /* scythe: 紫黒の死神の鎌が周囲を薙ぐ */
      for (i = 0; i < 6; i++) {   /* 弧状に並んだ刃 = 鎌の形 */
        (function (i) {
          var ph = i * 0.22, rr = 2.2 + i * 0.5;
          Vfx.anim(F, i < 2 ? 'core' : 'shell', c.pos, [1.4, 0.16, 0.5], [0, 0, 0], 700, { dur: 520, ease: 'io', kill: true,
            fn: function (e) {
              var ang = -1.6 + e * 3.6 + ph, w = V.rot(B.f, [0, ang, 0]);
              return V.add([c.pos[0], c.pos[1] + 1.2 + i * 0.1, c.pos[2]], V.mul(w, rr));
            }, spin: [0, 6.9, 0] });
        })(i);
      }
      Vfx.motes(F, [g[0], g[1] + 1, g[2]], 10, 3);
      Sched.at(300, function () { Vfx.impact(F, g, 4.5, { big: X, ring2: true }); }, F.own);
  }
  A.sound('boom', g, 1, 0.4);
  Vfx.shake(g, 1.2);
};
