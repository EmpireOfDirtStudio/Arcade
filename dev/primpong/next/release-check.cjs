'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '../../..');
const baseline = '39736725f6d876521c28c8cbf6fa21d480e3fbe4';

function read(file) { return fs.readFileSync(path.join(root, file), 'utf8'); }
function git(...args) {
  const out = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (out.status !== 0) throw new Error(out.stderr || 'git ' + args.join(' ') + ' failed');
  return out.stdout.trim();
}
function policy(html) {
  const csp = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
  assert.ok(csp, 'CSP meta tag must be present before the inline code');
  return csp[1];
}
function checkCsp(file, html) {
  const csp = policy(html);
  for (const [directive, tag] of [['script-src','script'], ['style-src','style']]) {
    const policies = csp.split(';').map(s => s.trim()).filter(s => s.startsWith(directive + ' '));
    assert.equal(policies.length, 1, file + ': missing or duplicated ' + directive);
    const tokens = policies[0].split(/\s+/).slice(1);
    assert.ok(tokens.length && tokens.every(t => /^'sha256-[\w+/=]+'$/.test(t)),
      file + ': inline policy must contain only SHA-256 hashes');
    const blocks = [...html.matchAll(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'gi'))]
      .map(m => m[1]);
    const expected = new Set(blocks.map(code => "'sha256-" + createHash('sha256').update(code).digest('base64') + "'"));
    assert.ok(expected.size, file + ': no ' + tag + ' blocks found');
    assert.deepEqual(new Set(tokens), expected, file + ': stale or missing ' + directive + ' hash');
  }
}
const introPath = 'games/prim-pong/index.html';
const playPath = 'games/prim-pong/play.html';
const intro = read(introPath), game = read(playPath);
assert.match(intro, /(?:href=\s*["'](?:\.\/)?play\.html|["'](?:\.\/)?play\.html["'])/i,
  'Separate game intro no longer points to play.html');
assert.doesNotMatch(intro, /<script id="rules">/, 'Introduction has been replaced with legacy gameplay');
for (const id of ['harmonic-rules','rules','catalog-rules','app','orbit-ui','orbit-polish']) {
  assert.ok(game.includes('<script id="' + id + '">'), 'Missing gameplay script ' + id);
}
for (const [file, html] of [[introPath,intro],[playPath,game]]) {
  checkCsp(file, html);
  const normalize = csp => csp.replace(/'(?:sha256)-[\w+/=]+'/g, '')
    .split(';').map(s => s.trim().replace(/\s+/g,' ')).filter(Boolean).sort();
  assert.deepEqual(normalize(policy(html)), normalize(policy(git('show', baseline + ':' + file))),
    'CSP changed beyond approved script/style digest replacements: ' + file);
}
console.log('PASS separate intro, gameplay entry, inline hashes and baseline CSP sources');

if (process.argv.includes('--audit-branches')) {
  for (const name of ['precision', 'records', 'campaign']) {
    const ref = 'origin/dev/primpong-' + name;
    const [behind, ahead] = git('rev-list', '--left-right', '--count', baseline + '...' + ref).split(/\s+/);
    const mergeBase = git('merge-base', baseline, ref);
    const changed = git('diff','--name-only', mergeBase + '..' + ref).split('\n');
    console.log(name + ': ' + behind + ' behind/' + ahead + ' ahead of baseline; ' +
      (changed.includes(introPath) ? 'legacy changes target index.html (port/select, do not merge)' : 'no index change'));
  }
}

const jobs = [
  ['events', ['--test','dev/primpong/next/events-regression.cjs']],
  ...['spectral','grief','strike','records','collision','impact','audio-integrity']
    .map(x => [x,['dev/primpong/' + x + '-regression.cjs', playPath]]),
  ['arcade', ['tools/test-arcade.cjs']],
  ...['combat-regression','media-clock-regression'].flatMap(x => {
    const file = 'dev/primpong/next/' + x + '.cjs';
    return fs.existsSync(path.join(root, file)) ? [[x,[file,playPath]]] : [];
  }),
];
let failed = false;
for (const [name, args] of jobs) {
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', timeout: 120000 });
  if (result.status === 0) console.log('PASS ' + name);
  else {
    failed = true;
    console.error('FAIL ' + name + '\n' + (result.stderr || result.stdout || result.error));
  }
}
if (failed) process.exitCode = 1;
