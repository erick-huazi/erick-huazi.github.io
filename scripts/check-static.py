from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote, urljoin
from xml.etree import ElementTree
import csv, hashlib, json

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
class Document(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=[]; self.refs=[]; self.links=[]
        self.canonicals = []
        self.work_links = []
        self.work_articles = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id'): self.ids.append(attrs['id'])
        if tag == 'a' and attrs.get('href'): self.links.append(attrs['href'])
        if tag == 'link' and 'canonical' in attrs.get('rel', '').split():
            self.canonicals.append(attrs.get('href'))
        if tag == 'a' and 'data-work-link' in attrs:
            self.work_links.append(attrs['href'])
        if tag == 'article' and {'case-row', 'archive-item'}.intersection(attrs.get('class', '').split()):
            self.work_articles.append('#' + attrs['id'])
        for name in ['href','src','data-quick-href']:
            if attrs.get(name): self.refs.append(attrs[name])
        for item in attrs.get('srcset','').split(','):
            if item.strip(): self.refs.append(item.strip().split()[0])
pages = {}
engineering_cases = json.loads((root / 'src/engineering-cases.json').read_text(encoding='utf-8'))
case_files = [f"cases/{case['slug']}/index.html" for case in engineering_cases]
for name in ['index.html','references.html','404.html','references/index.html','resume/index.html', *case_files]:
    source=(dist/name).read_text(encoding='utf-8')
    assert 'huazi-ai-studio.erickzhang09.chatgpt.site' not in source
    page=Document();page.feed(source)
    pages[name] = page
    assert len(page.ids)==len(set(page.ids)), 'Duplicate IDs in '+name
    if name == 'index.html':
        assert page.work_articles and page.work_links == page.work_articles, 'Work index and project articles must match in order'
    for ref in page.refs:
        url=urlsplit(ref)
        if url.scheme or url.netloc or not url.path: continue
        target = dist/unquote(url.path).lstrip('/') if url.path.startswith('/') else (dist/name).parent/unquote(url.path)
        if target.is_dir(): target = target/'index.html'
        assert target.resolve().is_relative_to(dist.resolve()), 'Local asset leaves dist: '+ref
        assert target.is_file(), 'Missing local asset: '+ref
# Each case must be reachable under exactly the URL advertised to search engines.
listed_urls = [item.text for item in ElementTree.parse(dist / 'sitemap.xml').findall('{*}url/{*}loc')]
case_urls = [f"https://erick-huazi.github.io/cases/{case['slug']}/" for case in engineering_cases]
assert sorted(url for url in listed_urls if url and '/cases/' in url) == sorted(case_urls), 'Case sitemap and content records disagree'
for name, url in zip(case_files, case_urls):
    assert pages[name].canonicals == [url], f'Canonical URL mismatch in {name}'

# Validate the published download without requesting the original product during deployment.
snapshot_file = 'amiweave-answer-check.json'
assert (dist / 'assets' / snapshot_file).read_bytes() == (root / 'src' / snapshot_file).read_bytes(), 'Amiweave answer download is stale'

# The public download is the same set of match records used to build the evaluation table.
snapshot = json.loads((root / 'src/worldcup-reviews.json').read_text(encoding='utf-8'))
with (dist / 'assets/worldcup-reviews.csv').open(encoding='utf-8-sig', newline='') as stream:
    published = list(csv.DictReader(stream))
assert len(published) == len(snapshot['reviews']) > 0, 'World Cup CSV row count has drifted'
for row, record in zip(published, snapshot['reviews']):
    assert [row['球队一'], row['球队二']] == [record['home'], record['away']]
    assert [int(row['球队一进球']), int(row['球队二进球'])] == record['score']
    assert row['方向判定'] == ('命中' if record['hit'] else '未命中')
    assert int(row['比分误差（球）']) == record['error'] and row['日期'] == record['match'][:10]
    assert row['单场复盘'] == urljoin(snapshot['source'], record['match'] + '.html')

# Check résumé proof links against the actual published pages, including cross-page fragments.
for name in ['resume/index.html', *case_files]:
    for href in pages[name].links:
        url = urlsplit(urljoin('/' + name, href))
        if url.scheme or url.netloc or not url.fragment:
            continue
        target = unquote(url.path).lstrip('/')
        if url.path.endswith('/'):
            target += 'index.html'
        assert target in pages and unquote(url.fragment) in pages[target].ids, f'Missing link target in {name}: {href}'
data=json.loads((root/'src/reference-library.json').read_text(encoding='utf-8'))
assert len(data['cases'])==9 and len(data['learning'])==3
template=(dist/'assets/fde-project-brief.txt').read_text(encoding='utf-8')
assert all(item['links'][0][1] in template for item in data['learning']+data['cases'])
assert 'https://erick-huazi.github.io/references.html' in template
assert hashlib.sha256((dist/'assets/wechat-qr.jpg').read_bytes()).hexdigest()=='b0d68c789121c3d57b8240a40096b801208ca391abd11a6adb02b3eb38cdfb2f'
assert not (root/'.openai').exists(), 'Platform settings must stay out of the public copy'
print('Static resources, attribution, GitHub URLs and original QR verified.')
