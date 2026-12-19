import sys, os, re, json, glob, datetime, collections
sys.path.insert(0, '/tmp/tools')
import lib
def pascha(y):
    a,b,c=y%4,y%7,y%19; d=(19*c+15)%30; e=(2*a+4*b-d+34)%7
    m=(d+e+114)//31; dd=(d+e+114)%31+1
    return datetime.date(y,m,dd)+datetime.timedelta(days=13)
res={}
for f in sorted(glob.glob('/tmp/scan/*.html')):
    d=datetime.date.fromisoformat(os.path.basename(f)[:10])
    src=open(f,encoding='utf-8').read()
    if '<section class="type-male"' not in src: print('BAD',d); continue
    b=lib.both(src)
    out={}
    for g in ('male','female'):
        bl=b[g]
        i40=[k for k,x in enumerate(bl) if '40 ра́з' in x[1]]
        io=[k for k,x in enumerate(bl) if re.search(r'тче на.?ш, И', lib.plain(x[1]))]
        if i40:
            j=i40[0]; cand=[k for k in io if k<j]
            if not cand: print('NOOTCHE',d,g); trop=None; rest=bl; out[g]={'trop':trop,'rest':rest}; continue
            o=max(cand)
            trop=bl[o+1:j]; rest=bl[:o+1]+[['SLOT','']]+bl[j:]
        else:
            trop=None; rest=bl
        out[g]={'trop':trop,'rest':rest}
    res[d.isoformat()]=out
json.dump(res,open('/tmp/tools/scan.json','w',encoding='utf-8'),ensure_ascii=False)
# groups of rest
groups=collections.defaultdict(list)
for d,o in res.items():
    groups[json.dumps(o['male']['rest'],ensure_ascii=False)].append(d)
P=pascha(2027)
for k,v in groups.items():
    offs=[(datetime.date.fromisoformat(x)-P).days for x in v]
    print(len(v), min(v), max(v), 'offsets', min(offs), max(offs), (sorted(offs) if len(v)<60 else ''))
