#!/usr/bin/env node
/* Która aplikacja ma którą wersję CappyRoom i podmiana kopii na bieżącą.
   node tools/aktualizuj.js [folder…]            tylko pokazuje (domyślnie folder nad CappyRoom)
   node tools/aktualizuj.js --zapisz [folder…]   podmienia starsze kopie; pliki w dist/ trzeba potem zbudować na nowo */
'use strict';
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '..', 'kapi-room.js'), ROOT = path.dirname(SRC), save = process.argv.includes('--zapisz'), dirs = process.argv.slice(2).filter(x => !x.startsWith('--'));
const info = t => ({ v: (/const VERSION = '([\d.]+)'/.exec(t) || [])[1] || '?', p: (/const PROTO = (\d+);/.exec(t) || [])[1] || '?' }), cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; }, norm = t => t.replace(/\r\n/g, '\n');
const src = fs.readFileSync(SRC, 'utf8'), me = info(src); console.log(`Bieżąca: ${me.v} (protokół ${me.p})\n`); let n = 0, old = 0;
const see = (f, bundle) => {
  const t = fs.readFileSync(f, 'utf8'); if (!t.includes('CappyRoom') || !/const VERSION = '[\d.]+'/.test(t) || (bundle && !t.includes('class HostDoc') && !t.includes('class Host extends Emitter'))) return; n++; const i = info(t), same = bundle ? cmp(i.v, me.v) === 0 : norm(t) === norm(src); let s = same ? 'aktualna' : cmp(i.v, me.v) > 0 ? 'NOWSZA niż tu – nie ruszam' : cmp(i.v, me.v) === 0 ? 'ten sam numer, INNA treść – porównaj ręcznie' : 'starsza'; if (i.p !== me.p && !same) s += `, inny protokół (${i.p}): nie połączy się z bieżącą`;
  if (!same) { old++; if (bundle) s += '; zbuduj ponownie (tools/bundle.js)'; else if (save && cmp(i.v, me.v) < 0) { fs.writeFileSync(f, src); s = `podmieniona ${i.v} → ${me.v}`; } } console.log(`${i.v.padEnd(8)} ${s.padEnd(44)} ${path.relative(process.cwd(), f)}`);
};
const walk = (d, deep) => { let L; try { L = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; } for (const e of L) { const f = path.join(d, e.name); if (e.isDirectory()) { if (deep < 7 && !/^(\.|node_modules)/.test(e.name)) walk(f, deep + 1); } else if (e.name === 'kapi-room.js') { if (path.resolve(f) !== SRC) see(f, false); } else if (/\.html$/.test(e.name) && path.basename(d) === 'dist') see(f, true); } };
for (const d of dirs.length ? dirs : [path.dirname(ROOT)]) walk(path.resolve(d), 0); if (!n) console.log('Nie znaleziono żadnej kopii.'); else if (old && !save) console.log('\nPodmiana starszych kopii: node tools/aktualizuj.js --zapisz <folder aplikacji>');
