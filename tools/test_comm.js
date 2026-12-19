const fs = require('fs'); global.window = global;
for (const f of ['calendar.js','liturgics.js','prayers.js']) eval(fs.readFileSync('/home/user/molitvoslov/'+f,'utf8'));
const scan = JSON.parse(fs.readFileSync('/tmp/tools/scan.json','utf8'));
const p = PRAYERS.find(x => x.id === 'prychastia');
let bad = 0, n = 0;
for (const [ds, o] of Object.entries(scan)) {
  for (const g of ['male','female']) {
    const r = Liturgics.resolve(p, g, new Date(ds+'T00:00:00Z'), 'old');
    let exp;
    if (o[g].trop === null) exp = o[g].rest;
    else { exp = []; for (const b of o[g].rest) { if (b[0]==='SLOT') exp.push(...o[g].trop); else exp.push(b); } }
    // sunday troparion title is renamed in app
    const norm = a => JSON.stringify(a.map(b => b[0]==='h3' && b[1].startsWith('Тропарь воскресный') ? ['h3','TV'] : b));
    n++; if (norm(r.blocks) !== norm(exp)) { bad++; if (bad < 5) console.log('MISMATCH', ds, g, r.label); }
  }
}
console.log('checked', n, 'mismatches', bad);
for (const ds of ['2026-12-20','2027-01-07','2027-01-14','2027-04-29','2027-05-03','2027-06-20','2027-08-28','2027-03-20'])
  console.log(ds, '|', Liturgics.resolve(p,'male',new Date(ds+'T00:00:00Z'),'old').label, '|', Liturgics.resolve(p,'male',new Date(ds+'T00:00:00Z'),'new').label);
