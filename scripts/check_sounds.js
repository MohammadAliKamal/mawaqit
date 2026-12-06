// Build guard: every muezzin key in app.js must resolve to its own audio files.
// Fails the build if any key has no matching clip (which would silently fall back
// to the default voice on device).
var fs = require('fs'), path = require('path');
var ROOT = path.join(__dirname, '..');
process.chdir(ROOT);
var src = fs.readFileSync('app.js', 'utf8');
function arr(name) {
  var m = src.match(new RegExp('var ' + name + ' = \\[([^\\]]*)\\]'));
  if (!m) { console.error('missing ' + name); process.exit(1); }
  return m[1].split(',').map(function (s) { return s.trim().replace(/^['"]|['"]$/g, ''); }).filter(Boolean);
}
var MZ = arr('MZ'), NO_T4 = arr('MZ_NO_T4');
var bad = [];
MZ.forEach(function (id) {
  ['t2'].concat(NO_T4.indexOf(id) >= 0 ? [] : ['t4']).forEach(function (kind) {
    [['audio/m/' + id + '_' + kind + '_v3.mp3'], ['ios/Sounds/' + id + '_' + kind + '_v3.caf']].forEach(function (p) {
      if (!fs.existsSync(p[0])) bad.push(id + ' -> ' + p[0]);
    });
  });
});
// distinctness: no two different muezzin ids may share the same t2 caf bytes
var crypto = require('crypto'), seen = {};
MZ.forEach(function (id) {
  var p = 'ios/Sounds/' + id + '_t2_v3.caf';
  if (!fs.existsSync(p)) return;
  var h = crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
  var fajrTwin = id.replace(/_fajr$/, '');
  if (seen[h] && seen[h] !== fajrTwin && seen[h] !== id) bad.push(id + ' shares audio bytes with ' + seen[h]);
  seen[h] = id;
});
if (bad.length) { console.error('SOUND CHECK FAILED:\n' + bad.join('\n')); process.exit(1); }
console.log('sound check ok: ' + MZ.length + ' muezzins, all keys resolve to distinct files');
