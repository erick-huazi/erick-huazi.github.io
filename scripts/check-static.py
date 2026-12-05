from pathlib import Path
from decimal import Decimal
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote, urljoin
from xml.etree import ElementTree
import csv, hashlib, json, re

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
class Document(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=[]; self.refs=[]; self.links=[]
        self.canonicals = []
        self.work_links = []
        self.work_articles = []
        self.sections = []
        self.guide_topics = {}
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'section':
            section_id = attrs.get('id')
            if 'case-guide' in self.sections and 'case-topic' in attrs.get('class', '').split():
                self.guide_topics[section_id] = []
            self.sections.append(section_id)
        if tag == 'a' and 'case-proof' in attrs.get('class', '').split():
            topic = next((section for section in reversed(self.sections) if section in self.guide_topics), None)
            assert topic, 'A topic proof must be inside a named interview topic'
            self.guide_topics[topic].append(attrs.get('href', ''))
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
    def handle_endtag(self, tag):
        if tag == 'section' and self.sections:
            self.sections.pop()
pages = {}
engineering_cases = json.loads((root / 'src/engineering-cases.json').read_text(encoding='utf-8'))
case_files = [f"cases/{case['slug']}/index.html" for case in engineering_cases]
archive_sample = 'archive/searateguide/index.html'
coupon_sample = 'archive/couponmega/index.html'
upscale_sample = 'archive/aimegapro/index.html'
for name in ['index.html','references.html','404.html','references/index.html','resume/index.html', archive_sample, coupon_sample, upscale_sample, *case_files]:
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

for sample, fragment in [(archive_sample, 'quotes'), (coupon_sample, 'review'), (upscale_sample, 'compare')]:
    path = sample.removesuffix('index.html')
    sample_url = 'https://erick-huazi.github.io/' + path
    assert pages[sample].canonicals == [sample_url] and listed_urls.count(sample_url) == 1, f'Sitemap and canonical must agree for {path}'
    assert path + '#' + fragment in pages['index.html'].links and fragment in pages[sample].ids, f'Missing portfolio sample link: {path}'

# Interview topics should cover all six projects once. The fragment checks
# below verify each selected section against its generated case document.
reader = pages['resume/index.html']
assert len(reader.guide_topics) == 3 and all(len(links) == 2 for links in reader.guide_topics.values()), \
    'Expected three interview topics with two case proofs each'
proof_paths = []
for topic, links in reader.guide_topics.items():
    assert '#' + topic in reader.links, 'Topic has no navigation link: ' + topic
    for href in links:
        url = urlsplit(urljoin('/resume/', href))
        assert not (url.scheme or url.netloc or url.query) and url.fragment, 'Expected a local case section: ' + href
        proof_paths.append(url.path)
assert sorted(proof_paths) == sorted(urlsplit(url).path for url in case_urls), 'Topic guide must cover every case once'

class RecoveryExample(HTMLParser):
    """Read the visible example ID and request paths rendered for each decision."""
    def __init__(self):
        super().__init__()
        self.fields = {}
        self.actions = {}
        self.state = None
        self.field = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'details' and 'data-recovery-state' in attrs:
            self.state = attrs['data-recovery-state']
            assert self.state not in self.actions, 'Duplicate video recovery decision'
            self.actions[self.state] = []
        if tag == 'code':
            self.field = next((key for key in ('data-task-id', 'data-poll-path', 'data-next-request') if key in attrs), None)
            self.value = ''

    def handle_data(self, text):
        if self.field:
            self.value += text

    def handle_endtag(self, tag):
        if tag == 'code' and self.field:
            if self.field == 'data-next-request':
                assert self.state in self.actions, 'Video recovery action is missing its decision'
                self.actions[self.state].append(self.value.strip())
            else:
                assert self.field not in self.fields, 'Duplicate creation receipt field'
                self.fields[self.field] = self.value.strip()
            self.field = None
        if tag == 'details':
            self.state = None

recovery = RecoveryExample()
recovery.feed((dist / 'cases/hyaloria-playground/index.html').read_text(encoding='utf-8'))
task_id = recovery.fields.get('data-task-id', '')
assert re.fullmatch(r'[a-zA-Z0-9_-]+', task_id), 'Missing example video task ID'
poll = 'GET /v1/videos/' + task_id
assert recovery.fields.get('data-poll-path') == poll, 'Status lookup must reuse the returned ID'
assert recovery.actions == {
    'active': [poll], 'backoff': [poll], 'completed': [poll + '/content'], 'failed': []
}, 'Video recovery must poll the same task, download only on completion and stop after failure'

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

def check_probability_table(markup, download):
    """Recompute the visible cells independently from the downloadable projection."""
    groups = [[] for _ in range(5)]
    for row in csv.DictReader(download.splitlines()):
        if 'NA' in [row[key] for key in ('team1_score', 'team2_score', 'win', 'draw', 'loss')]:
            continue
        win = row['win']
        value = Decimal(win.removesuffix('%')) / (100 if win.endswith('%') else 1)
        index = min(4, int(value * 5))
        groups[index].append((value, int(row['team1_score']) > int(row['team2_score'])))

    # The generated table is a self-contained XML-compatible fragment. Inspect
    # its displayed cells, not the data attributes used by browser assertions.
    fragments = re.findall(r'<table class="probability-bins">.*?</table>', markup, flags=re.S)
    assert len(fragments) == 1, 'Expected one published probability table'
    rows = ElementTree.fromstring(fragments[0]).findall('./tbody/tr')
    assert len(rows) == len(groups), 'Expected five published probability rows'
    for i, (tr, samples) in enumerate(zip(rows, groups)):
        wins = sum(won for _, won in samples)
        count = len(samples)
        separator = '–' if i == 4 else '–<'
        expected = [f'{i * 20}{separator}{(i + 1) * 20}%', f'{wins} / {count}',
                    f'{sum(p for p, _ in samples) / count:.1%}' if count else '—',
                    f'{Decimal(wins) / count:.1%}' if count else '—']
        actual = [''.join(cell.itertext()).strip() for cell in tr]
        assert actual == expected, f'Published probability row {i + 1} differs from CSV: {actual} vs {expected}'

probability_csv = dist / 'assets/worldcup-probability.csv'
assert probability_csv.read_bytes() == (root / 'src/worldcup-probability.csv').read_bytes(), 'Stale probability download'
check_probability_table((dist / 'cases/worldcup/index.html').read_text(encoding='utf-8'), probability_csv.read_text(encoding='utf-8-sig'))

# Compare the figures that a reader sees, including currency and rate direction.
def check_remittance_example(markup):
    def visible(fragment):
        return ' '.join(unescape(re.sub(r'<[^>]*>', '', fragment)).split())

    tables = re.findall(r'<table\b[^>]*\bid="quote-table"[^>]*>(.*?)</table>', markup, re.S)
    assert len(tables) == 1, 'Expected the published comparison table'
    fields = {}
    for field, row in re.findall(r'<tr\b[^>]*\bdata-field="([^"]+)"[^>]*>(.*?)</tr>', tables[0], re.S):
        cells = [visible(cell) for cell in re.findall(r'<td\b[^>]*>(.*?)</td>', row, re.S)]
        assert field not in fields and len(cells) == 2, f'Expected one value per offer in {field}'
        fields[field] = cells

    def amounts(field, unit):
        values = []
        for cell in fields[field]:
            parts = re.fullmatch(r'([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(\.\d+)?\s*' + unit, cell)
            assert parts, f'Expected {unit} in {field}: {cell}'
            values.append(Decimal(parts[1].replace(',', '') + (parts[2] or '')))
        return values

    budgets = amounts('budget', 'USD')
    fees = amounts('fee', 'USD')
    principals = amounts('principal', 'USD')
    rates = amounts('rate', r'MYR\s*/\s*USD')
    received = amounts('received', 'MYR')
    assert budgets == [Decimal(1000)] * 2, 'Compare quotes for the same total USD budget'
    assert fields['method'][0] == fields['method'][1] and '银行' in fields['method'][0], 'Both quotes must use the same payout method'
    assert all(fields['arrival']) and fields['arrival'][0] != fields['arrival'][1], 'Each quote must explain its delivery time'
    for budget, fee, principal, rate, credit in zip(budgets, fees, principals, rates, received):
        assert 0 < fee < budget and rate > 0 and budget - fee == principal, 'Check funds available after the fee'
        assert (principal * rate).quantize(Decimal('.01')) == credit, 'Check the credited MYR against the visible exchange rate'
    difference = re.search(r'<([a-z][a-z0-9]*)\b[^>]*\bid="difference"[^>]*>(.*?)</\1>', markup, re.S)
    assert difference, 'Missing comparison result'
    gap = re.findall(r'([\d,.]+)\s*MYR\b', visible(difference[2]))
    assert len(gap) == 1 and Decimal(gap[0].replace(',', '')) == received[0] - received[1], 'Displayed MYR difference must match the two amounts'
    calculation = re.search(r'<details\b[^>]*\bid="calculation"[^>]*>(.*?)</details>', markup, re.S)
    assert calculation, 'Missing worked calculations for the two offers'
    formulas = re.findall(r'<dd\b[^>]*>(.*?)</dd>', calculation[1], re.S)
    assert len(formulas) == 2, 'Explain both quotes'
    for index, formula in enumerate(formulas):
        values = [Decimal(value.replace(',', '')) for value in re.findall(r'\d[\d,]*(?:\.\d+)?', visible(formula))]
        assert values == [budgets[index], fees[index], rates[index], received[index]], 'Worked calculation differs from the quote table'
    measurement = re.search(r'<section\b[^>]*\bid="measurement"[^>]*>(.*?)</section>', markup, re.S)
    assert measurement and re.findall(r'<code>([^<]+)</code>', measurement[1]) == [
        'compare_start', 'compare_complete', 'provider_outbound_click'
    ], 'Measurement events must follow the documented comparison flow'

check_remittance_example((dist / archive_sample).read_text(encoding='utf-8'))

def check_coupon_review(markup, download):
    """Check the displayed figures and their machine-readable values against the downloadable rows."""
    records = list(csv.DictReader(download.splitlines()))
    by_id = {record['query_id']: record for record in records}
    assert len(by_id) == len(records) == 3, 'Expected three unique editorial examples'
    tables = re.findall(r'<table\b[^>]*\bid="query-table"[^>]*>.*?</table>', markup, re.S)
    assert len(tables) == 1, 'Expected one search review table'
    rows = ElementTree.fromstring(tables[0]).findall('./tbody/tr')
    assert sorted(row.get('data-query-id', '') for row in rows) == sorted(by_id), 'Review rows differ from the CSV'

    def check_cell(parent, metric, expected):
        cells = parent.findall(f'.//data[@data-metric="{metric}"]')
        assert len(cells) == 1, f'Missing or duplicated {metric}'
        value = cells[0].get('value')
        visible = ''.join(cells[0].itertext()).replace(',', '').replace('−', '-').strip()
        if expected is None:
            assert value == '' and visible in ('—', '无前期基准'), f'{metric} needs an unavailable marker for a zero denominator'
        else:
            numbers = re.findall(r'[+-]?\d+(?:\.\d+)?', visible)
            assert len(numbers) == 1 and Decimal(numbers[0]) == expected, f'Incorrect visible {metric}: {visible}'
            assert value and Decimal(value) == expected, f'Incorrect underlying {metric}: {value}'
            if metric == 'ctr':
                assert '%' in visible, f'Expected a percentage for {metric}'
            if metric == 'ctr-delta':
                assert '百分点' in visible, 'CTR difference must use percentage points'

    for row in rows:
        record = by_id[row.attrib['data-query-id']]
        name = row.find('.//*[@class="query-name"]')
        path = row.find('.//*[@class="page-path"]')
        assert name is not None and name.text == record['query'], 'Query differs from its CSV row'
        assert path is not None and path.text == record['page'], 'Landing page differs from its CSV row'
        rates = []
        for period in ('previous', 'current'):
            cell = row.find(f'td[@data-period="{period}"]')
            assert cell is not None, f'Missing {period} counts'
            impressions = int(record[period + '_impressions'])
            clicks = int(record[period + '_clicks'])
            assert 0 <= clicks <= impressions, f'Invalid {period} counts in CSV'
            rate = Decimal(100) * clicks / impressions if impressions else None
            rates.append(rate)
            check_cell(cell, 'impressions', impressions)
            check_cell(cell, 'clicks', clicks)
            check_cell(cell, 'ctr', None if rate is None else rate.quantize(Decimal('.01')))
        check_cell(row, 'click-delta', int(record['current_clicks']) - int(record['previous_clicks']))
        difference = None if None in rates else (rates[1] - rates[0]).quantize(Decimal('.01'))
        check_cell(row, 'ctr-delta', difference)

coupon_csv = dist / 'archive/couponmega/search-review.csv'
check_coupon_review((dist / coupon_sample).read_text(encoding='utf-8'), coupon_csv.read_text(encoding='utf-8-sig'))

# The browser regression also recalculates both scores from decoded RGB pixels.
upscale_assets = (dist / upscale_sample).parent / 'assets'
upscale_report = json.loads((upscale_assets / 'metrics.json').read_text(encoding='utf-8'))
images = upscale_report['images']
assert set(images) == {'input', 'reference', 'bicubic', 'learned'}
for key, record in images.items():
    assert record['file'] == key + '.png', f'Mismatched image record: {key}'
    raw = (upscale_assets / record['file']).read_bytes()
    assert raw.startswith(bytes.fromhex('89504e470d0a1a0a0000000d49484452')), f'Expected PNG IHDR: {key}'
    assert int.from_bytes(raw[16:20], 'big') == record['width'] and int.from_bytes(raw[20:24], 'big') == record['height']
    assert hashlib.sha256(raw).hexdigest() == record['sha256'], f'Image or report changed: {key}'
    if key != 'input':
        assert record['width'] == 2 * images['input']['width'] and record['height'] == 2 * images['input']['height']
assert len({item['sha256'] for item in images.values()}) == len(images), 'Comparison images must be distinct'
source_record = upscale_report['source']
assert source_record['path'] == 'dist/assets/amiweave-screen-1400.webp'
assert hashlib.sha256((root / source_record['path']).read_bytes()).hexdigest() == source_record['sha256']
table_html = re.search(r'<table id="score-table">.*?</table>', (dist / upscale_sample).read_text(encoding='utf-8'), re.S)
assert table_html, 'Missing image quality results'
score_rows = ElementTree.fromstring(table_html.group()).findall('tbody/tr')
assert [row.get('data-method') for row in score_rows] == ['bicubic', 'learned']
for row in score_rows:
    results = upscale_report['results'][row.get('data-method')]
    for metric, field in [('mae', 'mae'), ('psnr', 'psnr_db')]:
        cell = row.find(f'.//data[@data-metric="{metric}"]')
        expected = format(results[field], '.2f')
        assert cell is not None and cell.get('value') == cell.text == expected, f'Incorrect displayed {metric} score'


# Check proof links against the actual published pages, including cross-page fragments.
for name in ['resume/index.html', archive_sample, coupon_sample, upscale_sample, *case_files]:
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
