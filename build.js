#!/usr/bin/env node
/* =====================================================================
 * build.js — src/*.js を結合して dist_world_code.js を出力する
 *
 *   node build.js            ビルド + 構文チェック + 静的チェック + スモークテスト
 *   node build.js --no-smoke スモークテストを省略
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

/* --- 2. 結合 --- */
var parts = FILES.map(function (f) {
  var body = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n');
  return '\n// ======================== ' + f + ' ========================\n' + body.replace(/\s+$/, '') + '\n';
});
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
  [/\?\./, 'オプショナルチェーン ?.'], [/\?\?/, 'Null合体 ??'],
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

/* --- 5. 出力 --- */
fs.writeFileSync(OUT, code, 'utf8');
var bytes = Buffer.byteLength(code, 'utf8');
ok('dist_world_code.js を出力 (' + (bytes / 1024).toFixed(1) + ' KB, ' + code.split('\n').length + ' 行)');
if (bytes > WORLD_CODE_SOFT_LIMIT) warn('サイズが大きめです。World Code の貼り付け上限に注意してください');

/* --- 6. スモークテスト --- */
if (process.argv.indexOf('--no-smoke') >= 0) { ok('スモークテストはスキップ'); process.exit(0); }
var smoke = require('./tools/smoke_test.js');
var res = smoke.run(code);
if (!res.ok) fail('スモークテスト失敗:\n  - ' + res.failures.join('\n  - '));
ok('スモークテスト OK (' + res.summary + ')');
console.log('\n完了: dist_world_code.js を World Code に貼り付けてください。');
