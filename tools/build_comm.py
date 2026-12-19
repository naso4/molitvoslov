import sys, json, datetime, re, collections, glob, os
sys.path.insert(0, '/tmp/tools'); import lib
r = json.load(open('/tmp/tools/scan.json'))
def pascha(y):
    a,b,c=y%4,y%7,y%19; d=(19*c+15)%30; e=(2*a+4*b-d+34)%7
    m=(d+e+114)//31; dd=(d+e+114)%31+1
    return datetime.date(y,m,dd)+datetime.timedelta(days=13)
def info(d):
    P = pascha(d.year); off = (d-P).days
    base = P if off >= 7 else pascha(d.year-1)
    ft = (d - (base + datetime.timedelta(days=7))).days
    tone = (ft//7) % 8 + 1 if ft >= 0 else None
    if 0 <= off < 7: tone = None
    j = d - datetime.timedelta(days=13)
    return off, tone, '%02d-%02d' % (j.month, j.day), d.isoweekday() % 7  # 0=Sunday
MOVE = {-57,-27,-15,-8,-7,-3,39,48,49,50}
GREAT = {'01-01','01-06','02-02','03-25','06-24','06-29','08-06','08-15','08-29','09-08','09-14','10-01','11-21','12-25'}
pen=None; sunday_extra={}; sunday={}; fixed={}; move={}
def key(t): return json.dumps(t, ensure_ascii=False)
for ds, o in r.items():
    d = datetime.date.fromisoformat(ds); t = o['male']['trop']
    if t is None: continue
    if o['female']['trop'] != t: print('gender diff trop', ds)
    off, tone, md, wd = info(d)
    title = t[0][1]
    if 'покаянные' in title:
        pen = t; continue
    if off in MOVE: move[off] = t; continue
    if 'воскресный' in title:
        if wd != 0: print('sunday trop on weekday', ds)
        if len(t) == 2:
            if tone in sunday and key(sunday[tone]) != key(t): print('tone mismatch', ds, tone)
            sunday[tone] = t
        elif off in (56, 63): sunday_extra[off] = t[2:]
        else: fixed[md] = t[2:]
        continue
    fixed[md] = t
for f in sorted(glob.glob('/tmp/scan2/*.html')):
    d = datetime.date.fromisoformat(os.path.basename(f)[:10])
    bl = lib.both(open(f, encoding='utf-8').read())['male']
    i40 = [k for k,x in enumerate(bl) if '40 ра́з' in x[1]]
    io = [k for k,x in enumerate(bl) if re.search(r'тче на.?ш, И', lib.plain(x[1])) and i40 and k < i40[0]]
    if not io: continue
    t = bl[io[-1]+1:i40[0]]; title = t[0][1]
    off, tone, md, wd = info(d)
    if 'покаянные' in title or 'воскресный' in title or off in MOVE: continue
    fixed[md] = t
print('sunday tones', sorted(sunday), 'fixed', len(fixed), 'move', sorted(move))
# verify
def choose(d):
    off, tone, md, wd = info(d)
    if off in move: return move[off]
    if md in fixed and (wd != 0 or md in GREAT): return fixed[md]
    if wd == 0 and tone:
        out = list(sunday[tone])
        if md in fixed: out += fixed[md]
        if off in sunday_extra: out += sunday_extra[off]
        return out
    return pen
bad = 0
for ds, o in r.items():
    t = o['male']['trop']
    if t is None: continue
    if key(choose(datetime.date.fromisoformat(ds))) != key(t): bad += 1; print('MISMATCH', ds, t[0][1][:50])
print('mismatches', bad)
json.dump({'pen': pen, 'sunday': sunday, 'fixed': fixed, 'move': {str(k): v for k,v in move.items()}, 'sundayExtra': {str(k): v for k,v in sunday_extra.items()}, 'great': sorted(GREAT)},
          open('/tmp/tools/troparia.json', 'w', encoding='utf-8'), ensure_ascii=False)
for md in sorted(fixed): print(md, fixed[md][0][1][:70])
