import sys, json, glob, os, datetime, collections, difflib
sys.path.insert(0, '/tmp/tools'); import modes as M
def info(ds):
    d = datetime.date.fromisoformat(ds); P = M.pascha(d.year)
    j = d - datetime.timedelta(days=13)
    return (d - P).days, '%02d-%02d' % (j.month, j.day), d.isoweekday() % 7
def analyze(dirn, base_ds, gender='male', show=True):
    data = {}
    for f in sorted(glob.glob(dirn + '/*.html')):
        ds = os.path.basename(f)[:10]
        try: data[ds] = M.parse_file(f)
        except Exception as e: print('ERR', ds, e)
    base = data[base_ds][gender]
    B = [json.dumps(b, ensure_ascii=False) for b in base]
    hunks = collections.defaultdict(list)
    for ds, p in data.items():
        X = [json.dumps(b, ensure_ascii=False) for b in p[gender]]
        sm = difflib.SequenceMatcher(None, B, X, autojunk=False)
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == 'equal': continue
            hunks[(i1, i2, json.dumps(p[gender][j1:j2], ensure_ascii=False))].append(ds)
    if show:
        for (i1, i2, c), dates in sorted(hunks.items(), key=lambda kv: (kv[0][0], kv[1][0])):
            cc = json.loads(c)
            offs = [info(d)[0] for d in dates]; mds = [info(d)[1] for d in dates]
            print('@%d-%d n=%d' % (i1, i2, len(dates)), 'off', (sorted(offs) if len(offs) < 25 else (min(offs), max(offs))),
                  'md', (sorted(mds)[:12] if len(mds) < 25 else ''), '| del:', ' / '.join(b[1][:25] for b in base[i1:i2]),
                  '| ins:', ' / '.join(b[1][:40].replace('\n', ' ') for b in cc))
    return data, base, hunks
if __name__ == '__main__':
    analyze(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'male')
