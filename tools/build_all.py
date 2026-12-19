import sys, json, datetime, re, glob, os
sys.path.insert(0, '/tmp/tools'); import lib, generic

class Pool:
    def __init__(self): self.items = []; self.idx = {}
    def add(self, b):
        k = json.dumps(b, ensure_ascii=False)
        if k not in self.idx: self.idx[k] = len(self.items); self.items.append(b)
        return self.idx[k]
pool = Pool()
def enc(blocks): return [pool.add(b) for b in blocks]

def pascha(y):
    a,b,c=y%4,y%7,y%19; d=(19*c+15)%30; e=(2*a+4*b-d+34)%7
    m=(d+e+114)//31; dd=(d+e+114)%31+1
    return datetime.date(y,m,dd)+datetime.timedelta(days=13)

prayers = []

# ---------- Communion ----------
scan = json.load(open('/tmp/tools/scan.json'))
def comm_mode(ds):
    o = scan[ds]
    return {g: enc(o[g]['rest']) for g in ('male', 'female')}
comm = {
  'id': 'prychastia', 'title': 'Последова́ние ко Свято́му Прича́щению', 'short': 'Ко Святому Причащению',
  'subtitle': 'Правило перед Святим Причастям',
  'source': 'https://azbyka.ru/molitvoslov/posledovanie-ko-svyatomu-prichashheniyu.html',
  'modes': {'normal': comm_mode('2027-01-20'), 'lent': comm_mode('2027-03-20'), 'bright': comm_mode('2027-05-05'),
            'pascha': comm_mode('2027-05-16'), 'ascension': comm_mode('2027-06-12')},
  'ranges': [[-48, -1, 'lent'], [0, 6, 'bright'], [7, 38, 'pascha'], [39, 48, 'ascension']],
  'slot': 'troparion'
}
# sanity: every scanned date's rest equals the mode chosen by ranges
P = pascha(2027)
def mode_for(ranges, off):
    for a, b, m in ranges:
        if a <= off <= b: return m
    return 'normal'
bad = 0
for ds, o in scan.items():
    off = (datetime.date.fromisoformat(ds) - pascha(int(ds[:4]))).days
    m = mode_for(comm['ranges'], off)
    for g in ('male', 'female'):
        if [pool.items[i] for i in comm['modes'][m][g]] != o[g]['rest']: bad += 1; print('mode mismatch', ds, g, m)
print('communion mode mismatches', bad)

tr = json.load(open('/tmp/tools/troparia.json'))
for t, bl in tr['sunday'].items():
    bl[0] = ['h3', 'Тропарь воскресный, глас ' + t]
troparia = {
  'pen': enc(tr['pen']),
  'sunday': {k: enc(v) for k, v in tr['sunday'].items()},
  'sundayExtra': {k: enc(v) for k, v in tr['sundayExtra'].items()},
  'fixed': {k: enc(v) for k, v in tr['fixed'].items()},
  'move': {k: enc(v) for k, v in tr['move'].items()},
  'great': tr['great'],
}
json.dump({'comm': comm, 'troparia': troparia}, open('/tmp/tools/comm_built.json', 'w'), ensure_ascii=False)
pickle_state = {'pool': pool.items}
json.dump(pickle_state, open('/tmp/tools/pool_partial.json', 'w'), ensure_ascii=False)

# ---------- Other prayers ----------
import importlib
sys.path.insert(0, '/tmp/tools'); import modes as M
def static_prayer(pid, slug, title, short, subtitle, html_file):
    p = M.parse_file(html_file)
    return {'id': pid, 'title': title, 'short': short, 'subtitle': subtitle,
            'source': 'https://azbyka.ru/molitvoslov/%s.html' % slug, 'autoInitials': True,
            'modes': {'normal': {g: enc(p[g]) for g in ('male', 'female')}}, 'ranges': []}
OTHER = [
  ('utrennie', 'molitvy-utrennie-bez-tolkovanij', 'Моли́твы у́тренние', 'Молитви ранкові', 'Ранкове правило'),
  ('vechernie', 'molitvy-na-son-gryadushhim-bez-tolkovanij', 'Моли́твы на сон гряду́щим', 'Молитви на сон', 'Вечірнє правило'),
]
import hunkbuild
built = {}
SCANS = {'utrennie': '/tmp/scan_m', 'vechernie': '/tmp/scan_e'}
for pid, slug, title, short, sub in OTHER:
    hb, data = hunkbuild.build(SCANS[pid], '2027-01-20', enc)
    json.dump(data, open('/tmp/tools/scan_%s.json' % pid, 'w'), ensure_ascii=False)
    built[pid] = {'id': pid, 'title': title, 'short': short, 'subtitle': sub,
                  'source': 'https://azbyka.ru/molitvoslov/%s.html' % slug, 'autoInitials': True,
                  'base': hb['base'], 'hunks': hb['hunks']}
tdata = {}
for ds in ['2027-01-20', '2027-03-21', '2027-03-17', '2027-05-16', '2027-06-10']:
    tdata[ds] = M.parse_file('/tmp/scan_t/%s.html' % ds)
def tm(ds): return {g: enc(tdata[ds][g]) for g in ('male', 'female')}
thanks = {'id': 'blagodarstvennye', 'title': 'Благода́рственныя моли́твы по Святе́м Прича́щении', 'short': 'Подяка по Причасті',
  'subtitle': 'Подячні молитви після Святого Причастя',
  'source': 'https://azbyka.ru/molitvoslov/blagodarstvennye-molitvy-po-svyatom-prichashhenii.html', 'autoInitials': True,
  'modes': {'normal': tm('2027-01-20'), 'basil': tm('2027-03-21'), 'presanctified': tm('2027-03-17'),
            'pascha': tm('2027-05-16'), 'ascension': tm('2027-06-10')},
  'ranges': [[0, 38, 'pascha'], [39, 39, 'ascension']], 'modeRule': 'liturgy'}
order = [built['utrennie'], built['vechernie'], comm, thanks]
out = ('// Згенеровано з azbyka.ru (церковнослов\u2019янською, без перекладу). Не редагувати вручну.\n'
       'window.POOL = ' + json.dumps(pool.items, ensure_ascii=False, separators=(',', ':')) + ';\n'
       'window.TROPARIA = ' + json.dumps(troparia, ensure_ascii=False, separators=(',', ':')) + ';\n'
       'window.PRAYERS = ' + json.dumps(order, ensure_ascii=False, separators=(',', ':')) + ';\n')
open('/home/user/molitvoslov/prayers.js', 'w', encoding='utf-8').write(out)
print('prayers.js', len(out.encode()), 'bytes, pool', len(pool.items))
