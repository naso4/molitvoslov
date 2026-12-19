import sys, json, glob, os, datetime, collections, re
sys.path.insert(0, '/tmp/tools'); import generic
def pascha(y):
    a,b,c=y%4,y%7,y%19; d=(19*c+15)%30; e=(2*a+4*b-d+34)%7
    m=(d+e+114)//31; dd=(d+e+114)%31+1
    return datetime.date(y,m,dd)+datetime.timedelta(days=13)
def parse_file(f):
    src = open(f, encoding='utf-8').read()
    m = generic.sections(src, 'male'); fm = generic.sections(src, 'female')
    m = re.sub(r'^\s*<br\s*/?>', '<p>', m); fm = re.sub(r'^\s*<br\s*/?>', '<p>', fm)
    return {'male': generic.parse_generic(m), 'female': generic.parse_generic(fm)}
def groups(d):
    g = collections.defaultdict(list); data = {}
    for f in sorted(glob.glob(d + '/*.html')):
        ds = os.path.basename(f)[:10]; dd = datetime.date.fromisoformat(ds)
        p = parse_file(f); data[ds] = p
        g[json.dumps(p, ensure_ascii=False)].append((dd - pascha(dd.year)).days)
    for k, v in g.items(): print('  ', len(v), sorted(v) if len(v) < 70 else (min(v), max(v)))
    return data
if __name__ == '__main__':
    groups(sys.argv[1])
