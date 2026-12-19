// usage: node test_page.js PRAYER_ID SCAN_DIR_JSON
const fs = require('fs'); global.window = global;
for (const f of ['calendar.js','liturgics.js','prayers.js']) eval(fs.readFileSync('/home/user/molitvoslov/'+f,'utf8'));
const [id, jsonFile] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(jsonFile,'utf8'));
const p = PRAYERS.find(x => x.id === id);
let bad = 0, n = 0;
for (const [ds, o] of Object.entries(data)) for (const g of ['male','female']) {
  const r = Liturgics.resolve(p, g, new Date(ds+'T00:00:00Z'), 'old'); n++;
  if (JSON.stringify(r.blocks) !== JSON.stringify(o[g])) { bad++; if (bad < 8) console.log('MISMATCH', ds, g, r.mode, r.label); }
}
console.log(id, 'checked', n, 'mismatches', bad);
