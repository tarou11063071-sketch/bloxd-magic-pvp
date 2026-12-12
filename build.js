#!/usr/bin/env node
/* =====================================================================
 * build.js — src/*.js を結合して dist_world_code.js を出力する
 *
 *   node build.js            ビルド + 構文チェック + 静的チェック + スモークテスト
 *   node build.js --no-smoke スモークテストを省略
 *   node build.js --no-min   圧縮しない(技表の圧縮もしない。読める形のまま出力。デバッグ用)
 *
 * 圧縮(既定): ①技表(src/moves/*.js の M({...}) 500行)を名前表+配列の形に詰め直し、MP() で展開する形にする
 *             (ビルド時に展開結果が元の定義と完全一致することを検証) ②terser でコメント・空白・ローカル変数名を圧縮。
 *             トップレベルの名前とプロパティ名は変えない(コールバック名・保存形式・テストがそのまま動く)。
 *             terser が無い環境では ①だけ行い警告を出す(npm i で入る)。
 *
 * 出力 dist_world_code.js は Bloxd.io の World Code にそのまま貼り付けられる。
 * ===================================================================== */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = __dirname;
var SRC = path.join(ROOT, 'src');
var OUT = path.join(ROOT, 'dist_world_code.js');

/* 結合順（依存順）。ここに無い src/*.js があればエラーにする */
var FILES = [
  '01_config.js', '02_types.js', '03_mesh_mgr.js', '04_move_engine.js', '04b_vfx.js',
  '05_moves_init.js',
  'moves/01_normal.js', 'moves/02_fire.js', 'moves/03_water.js', 'moves/04_grass.js', 'moves/05_electric.js',
  'moves/06_ice.js', 'moves/07_rock.js', 'moves/08_steel.js', 'moves/09_dark.js', 'moves/10_ghost.js',
  '06_progress.js', '07_modes.js', '08_ui.js', '09_main.js'
];

var WORLD_CODE_SOFT_LIMIT = 200 * 1024; // 目安(バイト)。超えたら警告のみ

function fail(msg) { console.error('\x1b[31m[build] ERROR: ' + msg + '\x1b[0m'); process.exit(1); }
function ok(msg) { console.log('\x1b[32m[build]\x1b[0m ' + msg); }
function warn(msg) { console.log('\x1b[33m[build] WARN: ' + msg + '\x1b[0m'); }

/* --- 1. ファイル構成チェック --- */
var present = [];
fs.readdirSync(SRC).forEach(function (f) {
  if (/\.js$/.test(f)) present.push(f);
  else if (fs.statSync(path.join(SRC, f)).isDirectory()) {
    fs.readdirSync(path.join(SRC, f)).forEach(function (g) { if (/\.js$/.test(g)) present.push(f + '/' + g); });
  }
});
present.sort();
FILES.forEach(function (f) { if (present.indexOf(f) < 0) fail('src/' + f + ' がありません'); });
present.forEach(function (f) { if (FILES.indexOf(f) < 0) fail('src/' + f + ' が build.js の FILES に未登録です'); });

var NO_MIN = process.argv.indexOf('--no-min') >= 0;

/* --- 2. 結合 --- */
function readSrc(f) { return fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n'); }

/* 技表の圧縮: src/moves の M({...}) を集めて MP(type, 略称, 名前表, 行[]) に詰め直す */
function lit(v) {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) {
    var a = v.slice();
    while (a.length && (a[a.length - 1] === null || a[a.length - 1] === undefined)) a.pop();   // 末尾の省略
    return '[' + a.map(lit).join(',') + ']';
  }
  if (typeof v === 'object') {
    return '{' + Object.keys(v).map(function (k) { return (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ':' + lit(v[k]); }).join(',') + '}';
  }
  if (typeof v === 'number') return String(v).replace(/^0\./, '.').replace(/^-0\./, '-.');
  return JSON.stringify(v);
}
function packMoves(files) {
  var all = [];
  var ctx = { M: function (d) { all.push(d); } };
  vm.createContext(ctx);
  files.forEach(function (f) { vm.runInContext(readSrc(f), ctx, { filename: f }); });
  var T = { c: [], k: [], m: [], b: [], f: [] };
  var ix = function (tab, v) { var i = T[tab].indexOf(v); if (i < 0) { i = T[tab].length; T[tab].push(v); } return i; };
  var BASE = ['id', 'name', 'type', 'cat', 'rank', 'kind', 'power', 'range', 'ct', 'fx', 'animStyle', 'desc'];
  var FXK = ['ch', 't', 'v', 'n', 's'], AK = ['v', 'sp', 'sc', 'n', 'tn', 'sh', 'bp', 'u'];
  var groups = [], cur = null;
  all.forEach(function (d) {
    var pre = d.id.split('_')[0];
    if (!cur || cur.type !== d.type) { cur = { type: d.type, pre: pre, rows: [] }; groups.push(cur); }
    var n = cur.rows.length + 1;
    if (d.id !== pre + '_' + (n < 10 ? '0' : '') + n || pre !== cur.pre) fail('技表の圧縮: id が通し番号になっていません: ' + d.id);
    var ex = {};
    Object.keys(d).forEach(function (k) { if (BASE.indexOf(k) < 0) ex[k] = d[k]; });
    var fx = d.fx ? d.fx.map(function (e) {
      Object.keys(e).forEach(function (k) { if (k !== 'k' && FXK.indexOf(k) < 0) fail('技表の圧縮: 未知の追加効果キー ' + k + ' (' + d.id + ')'); });
      return [ix('f', e.k)].concat(FXK.map(function (k) { return e[k]; }));
    }) : 0;
    var a = d.animStyle;
    Object.keys(a).forEach(function (k) { if (k !== 'm' && AK.indexOf(k) < 0) fail('技表の圧縮: 未知の animStyle キー ' + k + ' (' + d.id + ')'); });
    var an = [ix('m', a.m)].concat(AK.map(function (k) { return k === 'bp' ? (a.bp === undefined ? null : ix('b', a.bp)) : a[k]; }));
    cur.rows.push([d.name, ix('c', d.cat), d.rank, ix('k', d.kind), d.power, d.range, d.ct, ex, fx, an, d.desc]);
  });
  var src = 'var MPT=' + lit(T) + ';\n' + groups.map(function (g) {
    return 'MP(' + lit(g.type) + ',' + lit(g.pre) + ',MPT,[\n' + g.rows.map(lit).join(',\n') + ']);';
  }).join('\n');
  /* 検証: 展開すると元と完全に同じ */
  var mpSrc = /function MP\([\s\S]*?\n}\n/.exec(readSrc('05_moves_init.js'));
  if (!mpSrc) fail('05_moves_init.js に MP() がありません');
  var out = [], c2 = { M: function (d) { out.push(d); } };
  vm.createContext(c2);
  vm.runInContext(mpSrc[0] + src, c2);
  var norm = function (o) { return JSON.stringify(o, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (r, q) { r[q] = v[q]; return r; }, {}) : v; }); };
  if (out.length !== all.length) fail('技表の圧縮: 展開後の技数が違う ' + out.length);
  for (var i = 0; i < all.length; i++) if (norm(out[i]) !== norm(all[i])) fail('技表の圧縮: 展開結果が一致しない ' + all[i].id + '\n ' + norm(all[i]) + '\n ' + norm(out[i]));
  return { src: src, n: all.length };
}

var MOVE_FILES = FILES.filter(function (f) { return /^moves\//.test(f); });
var packed = NO_MIN ? null : packMoves(MOVE_FILES);
var parts = [];
FILES.forEach(function (f) {
  if (packed && MOVE_FILES.indexOf(f) >= 0) {
    if (f === MOVE_FILES[0]) parts.push('\n// ======================== moves (packed: ' + packed.n + ') ========================\n' + packed.src + '\n');
    return;
  }
  parts.push('\n// ======================== ' + f + ' ========================\n' + readSrc(f).replace(/\s+$/, '') + '\n');
});
if (packed) ok('技表を圧縮 (' + packed.n + '技、展開結果が元の定義と一致)');
var pkgVer = (/VERSION:\s*'([^']+)'/.exec(parts[0]) || [0, '?'])[1];
var banner =
  '// 特殊・魔法PvP — Bloxd.io World Code (v' + pkgVer + ')\n' +
  '// このファイルは build.js が src/ から自動生成しています。直接編集せず src/ を編集してください。\n' +
  '// 使い方: 内容を丸ごと World Code に貼り付けるだけ。\n';
var code = banner + parts.join('');

/* --- 3. 構文チェック --- */
try { new vm.Script(code, { filename: 'dist_world_code.js' }); }
catch (e) { fail('構文エラー: ' + e.message + (e.stack ? '\n' + e.stack.split('\n').slice(0, 4).join('\n') : '')); }
ok('構文チェック OK');

/* --- 4. 静的チェック(Bloxd World Code で使えない/危険な構文) --- */
function stripNoise(s) {
  return s
    .replace(/\/\*[\s\S]*?\*\//g, function (m) { return m.replace(/[^\n]/g, ' '); })
    .replace(/\/\/[^\n]*/g, '')
    .replace(/'(?:\\.|[^'\\\n])*'/g, "''")
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""');
}
var stripped = stripNoise(code);
var banned = [
  [/\?\.(?!\d)/, 'オプショナルチェーン ?.'], [/\?\?/, 'Null合体 ??'],
  [/\bimport\s*[\w{*(]/, 'import'], [/\bexport\s+(default|const|function|var|let|class)/, 'export'],
  [/\brequire\s*\(/, 'require()'], [/\bsetTimeout\s*\(/, 'setTimeout'], [/\bsetInterval\s*\(/, 'setInterval'],
  [/\bprocess\./, 'process'], [/\beval\s*\(/, 'eval'], [/\basync\s+function|\bawait\s/, 'async/await'],
  [/\bdocument\.|\bwindow\./, 'DOM(document/window)']
];
banned.forEach(function (b) { if (b[0].test(stripped)) fail('World Codeで使えない構文を検出: ' + b[1]); });

/* トップレベルの var/function 名の重複(ファイルを跨いだ衝突) */
var seen = {};
stripped.split('\n').forEach(function (line, i) {
  var m = /^(?:var|function)\s+([A-Za-z_$][\w$]*)/.exec(line);
  if (!m) { m = /^(tick|on[A-Z]\w*)\s*=\s*function/.exec(line); if (m) { if (seen[m[1]] !== undefined) fail('コールバック ' + m[1] + ' が重複定義されています'); seen[m[1]] = i; } return; }
  if (seen[m[1]] !== undefined && m[1] !== 'M') fail('トップレベル名 "' + m[1] + '" が重複しています (行 ' + (seen[m[1]] + 1) + ' と ' + (i + 1) + ')');
  seen[m[1]] = i;
});
['tick', 'onPlayerJoin', 'onPlayerLeave', 'onPlayerClick'].forEach(function (cb) {
  if (seen[cb] === undefined) fail('必須コールバック ' + cb + ' が定義されていません');
});
ok('静的チェック OK (Bloxd非対応構文なし / 名前衝突なし / コールバック定義あり)');

/* --- 5. 圧縮(terser) と出力 --- */
var terser = null;
if (!NO_MIN) { try { terser = require('terser'); } catch (e) { warn('terser が見つからないため空白・コメントの圧縮を省略 (npm i で入ります)'); } }
var rawBytes = Buffer.byteLength(code, 'utf8');
if (terser) {
  terser.minify(code, {
    ecma: 5, toplevel: false,
    compress: { passes: 2, ecma: 5, toplevel: false, unused: true, keep_fargs: true, drop_debugger: false },
    mangle: { toplevel: false },
    format: { ecma: 5, comments: false, ascii_only: false, preamble: banner.replace(/\n$/, '') }
  }).then(function (r) {
    var min = r.code + '\n';
    try { new vm.Script(min, { filename: 'dist_world_code.js' }); } catch (e) { fail('圧縮後の構文エラー: ' + e.message); }
    var st2 = stripNoise(min);
    banned.forEach(function (b) { if (b[0].test(st2)) fail('圧縮後に World Codeで使えない構文: ' + b[1]); });
    ['tick', 'onPlayerJoin', 'onPlayerLeave', 'onPlayerClick'].forEach(function (cb) {
      if (min.indexOf(cb + '=function') < 0 && min.indexOf(cb + ' = function') < 0) fail('圧縮後にコールバック ' + cb + ' が見つからない');
    });
    finish(min);
  }, function (e) { fail('terser: ' + e.message); });
} else finish(code);

function finish(code) {
fs.writeFileSync(OUT, code, 'utf8');
var bytes = Buffer.byteLength(code, 'utf8');
ok('dist_world_code.js を出力 (' + (bytes / 1024).toFixed(1) + ' KB / ' + code.length + ' 文字, ' + code.split('\n').length + ' 行' +
   (bytes < rawBytes ? '。圧縮前 ' + (rawBytes / 1024).toFixed(1) + ' KB' : '') + ')');
if (bytes > WORLD_CODE_SOFT_LIMIT) warn('サイズが大きめです。World Code の貼り付け上限に注意してください');

/* --- 6. スモークテスト --- */
if (process.argv.indexOf('--no-smoke') >= 0) { ok('スモークテストはスキップ'); return; }
var smoke = require('./tools/smoke_test.js');
var res = smoke.run(code);
if (!res.ok) fail('スモークテスト失敗:\n  - ' + res.failures.join('\n  - '));
ok('スモークテスト OK (' + res.summary + ')');
console.log('\n完了: dist_world_code.js を World Code に貼り付けてください。');
}
