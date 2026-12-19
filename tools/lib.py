import re, html
def section(src, name, nxt):
    a = src.find('<section class="%s"' % name); b = src.find('<section class="%s"' % nxt)
    return src[a:b]
def clean_inline(h):
    h = h.replace('\r', '')
    h = re.sub(r'<a [^>]*>|</a>', '', h)
    h = re.sub(r'<br\s*/?>\s*', '\n', h)
    h = re.sub(r'<span class="red">(.*?)</span>(\u0301?)', r'<span class="r">\1\2</span>', h, flags=re.S)
    h = re.sub(r'<strong class="red">(.*?)</strong>', r'<b class="r">\1</b>', h, flags=re.S)
    h = re.sub(r'<(/?)i>', r'<\1em>', h)
    h = re.sub(r'<(/?)strong>', r'<\1b>', h)
    h = re.sub(r'<(?!/?(span|b|em)\b)[^>]+>', '', h)
    h = re.sub(r'<span(?! class="r")[^>]*>', '<span>', h)
    h = html.unescape(h)
    h = re.sub(r'<em>\s*</em>', '', h)
    h = re.sub(r'<span>(.*?)</span>', r'\1', h, flags=re.S)
    h = re.sub(r'[ \t]+', ' ', h)
    h = re.sub(r' *\n *', '\n', h).strip()
    h = re.sub(r'\n</em>', '</em>\n', h)
    return h.strip()
def plain(h): return re.sub(r'<[^>]+>', '', h).strip()
def parse(sec):
    start = sec.find('<h2'); end = sec.find('<hr')
    body = sec[start:end]
    body = re.sub(r'<p[^>]*>\s*(?=<(h[234]|p)[ >])', '', body)
    body = re.sub(r'<p class="translate"[^>]*>.*?</p>', '', body, flags=re.S)
    body = re.sub(r'<style.*?</style>|<script.*?</script>', '', body, flags=re.S)
    # dynamic troparion block: "<p><h3>TITLE</h3> ... </p></p>" -> unwrap
    blocks = []
    for m in re.finditer(r'<(h2|h3|h4|p|div)([^>]*)>(.*?)</\1>', body, flags=re.S):
        tag, attrs, inner = m.groups()
        if tag == 'div': continue
        h = clean_inline(inner)
        if not plain(h): continue
        if tag in ('h2', 'h3', 'h4'):
            blocks.append(['h2' if tag=='h2' else 'h3', plain(h)]); continue
        if re.fullmatch(r'<b class="r">[^<]*</b>', h):
            blocks.append(['rubric', plain(h)]); continue
        blocks.append(['p', h])
    return blocks
def both(src):
    return {'male': parse(section(src,'type-male','type-female')),
            'female': parse(section(src,'type-female','related-posts by-acf'))}
