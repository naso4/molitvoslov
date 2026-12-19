import sys, json; sys.path.insert(0, '/tmp/tools'); import hunks as H
MOVEABLE_FEAST_OFFS = {-7, 39, 49}
def build(dirn, base_ds, enc):
    out = {'base': {}, 'hunks': []}
    allData = None
    for g in ('male', 'female'):
        data, base, hk = H.analyze(dirn, base_ds, g, show=False)
        allData = data
        out['base'][g] = enc(base)
        for (i1, i2, c), dates in hk.items():
            blocks = json.loads(c)
            infos = [H.info(d) for d in dates]
            offs = sorted(set(i[0] for i in infos)); mds = sorted(set(i[1] for i in infos))
            is_md = any('Задостойник' in b[1] for b in blocks) and len(dates) == 1 and offs[0] not in MOVEABLE_FEAST_OFFS
            h = {'g': g, 'at': [i1, i2], 'ids': enc(blocks)}
            if is_md: h['md'] = mds
            else: h['off'] = offs
            out['hunks'].append(h)
    return out, allData
