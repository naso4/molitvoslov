import sys, re, json
sys.path.insert(0, '/tmp/tools')
from lib import clean_inline, plain

def sections(src, kind):
    out = []
    for m in re.finditer(r'<section class="type-%s">' % kind, src):
        end = src.find('</section>', m.end())
        out.append(src[m.end():end])
    return '\n'.join(out)

def parse_generic(body):
    body = re.sub(r'<p[^>]*>\s*(?=<(h[234]|p)[ >])', '', body)
    body = re.sub(r'(?=<(h[234]|p)[ >])', '</p>', body)
    body = re.sub(r'<p class="translate"[^>]*>.*?</p>', '', body, flags=re.S)
    body = re.sub(r'<style.*?</style>|<script.*?</script>', '', body, flags=re.S)
    body = re.sub(r'<a id="_ftnref\d+"[^>]*>.*?</a>', '', body, flags=re.S)
    body = re.sub(r'<span class=.bg_data_tooltip.></span>', '', body)
    hr = body.find('<hr')
    if hr > 0: body = body[:hr]
    # drop leading partial paragraph before first block tag
    blocks = []
    for m in re.finditer(r'<(h2|h3|h4|p)([^>]*)>(.*?)</\1>', body, flags=re.S):
        tag, attrs, inner = m.groups()
        h = clean_inline(inner)
        if not plain(h): continue
        if tag != 'p':
            blocks.append(['h2' if tag == 'h2' else 'h3', plain(h)]); continue
        if 'paint' in attrs:
            blocks.append(['p', h]); continue
        if 'center' in attrs and plain(h) in ('* * *', '***'):
            blocks.append(['sep', '* * *']); continue
        if re.match(r'(<[^>]+>)*\s*Примечани', h):
            break
        stripped = re.sub(r'</?(em|b)>', '', h)
        if re.fullmatch(r'\s*<(em|b)>.*</\1>\s*', h, flags=re.S) or 'r' not in h and h.startswith('<em>'):
            blocks.append(['rubric', stripped.strip()]); continue
        blocks.append(['p', h])
    return blocks

if __name__ == '__main__':
    src = open(sys.argv[1], encoding='utf-8').read()
    # first male section starts after a stray <br/> + em paragraph without opening <p>
    m = sections(src, 'male'); f = sections(src, 'female')
    m = re.sub(r'^\s*<br\s*/?>', '<p>', m); f = re.sub(r'^\s*<br\s*/?>', '<p>', f)
    out = {'male': parse_generic(m), 'female': parse_generic(f)}
    json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
    for k in out:
        print(k, len(out[k]))
    for b in out['male']:
        print(b[0].ljust(6), re.sub(r'\s+', ' ', b[1])[:110])
