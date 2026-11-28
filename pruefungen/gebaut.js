// index.html liegt nicht im Repository (baut seite.yml bzw. lokal bauen.js) und die lokale Fassung entspricht
// dem Bauergebnis aus quelle/ – sonst wurde direkt in index.html geändert oder nicht gebaut. Dazu: jeder JS-Teil für sich syntaktisch gültig
// (Teile beginnen an Deklarationsgrenzen), damit ein Syntaxfehler gleich seine Datei nennt.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const W = path.resolve(__dirname, '..');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info ? ' ' + info : '')); } };

const { bauen } = require(path.join(W, 'bauen.js'));
const neu = bauen();
const alt = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
let zeile = 0;
if (alt !== neu) { const a = alt.split('\n'), b = neu.split('\n'); while (zeile < a.length && a[zeile] === b[zeile]) zeile++; }
ok('index.html entspricht quelle/ (node bauen.js)', alt === neu, 'erste Abweichung in Zeile ' + (zeile + 1));
let verfolgt = '';
try { verfolgt = execFileSync('git', ['ls-files', 'index.html', '_site'], { cwd: W }).toString().trim(); } catch (e) { verfolgt = ''; }
const ign = fs.readFileSync(path.join(W, '.gitignore'), 'utf8').split('\n').map(z => z.trim());
ok('index.html und _site/ nicht im Repository, stehen in .gitignore', !verfolgt && ign.includes('/index.html') && ign.includes('_site/'), verfolgt);

const js = fs.readdirSync(path.join(W, 'quelle', 'js')).filter(f => f.endsWith('.js')).sort();
const kaputt = js.filter(f => { try { execFileSync(process.execPath, ['--check', path.join(W, 'quelle', 'js', f)], { stdio: 'pipe' }); return false; } catch (e) { return true; } });
ok(js.length + ' JS-Teile je für sich syntaktisch gültig', !kaputt.length, kaputt.join(', '));
ok('JS-Teile fortlaufend nummeriert', js.every((f, i) => f.startsWith(String(i + 1).padStart(2, '0') + '-')), js.join(' '));

console.log(n - fehler + ' von ' + n + ' bestanden');
process.exit(fehler ? 1 : 0);
