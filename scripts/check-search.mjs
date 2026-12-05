import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Fuse from 'fuse.js/basic';
import { createQuickSearch } from '../src/quick-search.mjs';
// Read the shipped navigation entries, so aliases and destinations cannot drift
// away from a separate test fixture. This parser is scoped to our static buttons.
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const cases = JSON.parse(await readFile(new URL('../src/engineering-cases.json', import.meta.url), 'utf8'));
const destinationPages = new Map(await Promise.all(
  ['references.html', 'resume/', 'archive/searateguide/', 'archive/couponmega/', 'archive/aimegapro/', ...cases.map(item => 'cases/' + item.slug + '/')].map(async path => {
    const file = path.endsWith('/') ? path + 'index.html' : path;
    return [path, await readFile(new URL('../dist/' + file, import.meta.url), 'utf8')];
  })
));
const dialog = html.match(/<dialog\b[^>]*\bid="quick-dialog"[^>]*>([\s\S]*?)<\/dialog>/)?.[1];
assert.ok(dialog, 'The homepage must include its quick-navigation dialog.');
const text = value => value.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replaceAll('&nbsp;', ' ').trim();
const records = [...dialog.matchAll(/<button\b([^>]*\bclass="quick-item"[^>]*)>([\s\S]*?)<\/button>/g)].map(([, rawAttributes, content]) => {
  const attributes = Object.fromEntries([...rawAttributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]));
  const label = content.match(/<span\b[^>]*>([\s\S]*?)<small\b[^>]*>([\s\S]*?)<\/small>/);
  assert.ok(label, 'Each result needs a visible title and description.');
  const target = attributes['data-quick-target'];
  const href = attributes['data-quick-href'];
  assert.ok(Boolean(target) !== Boolean(href), 'Each result needs exactly one destination.');
  if (target) assert.ok(html.includes(`id="${target}"`), `Missing homepage destination: ${target}`);
  else {
    const [path, fragment] = href.split('#');
    assert.ok(fragment && destinationPages.get(path)?.includes(`id="${fragment}"`), `Missing search destination: ${href}`);
  }
  return { id: target || href, title: text(label[1]), description: text(label[2]), aliases: attributes['data-search-alias'] || '' };
});
assert.equal(records.length, 37, 'Keep all six projects, résumé sections, learning links and technical case paths.');
assert.equal(new Set(records.map(record => record.id)).size, records.length, 'Quick destinations must be unique.');
const search = createQuickSearch(records, Fuse);
const ids = query => search(query).map(result => result.id);
for (const [query, id] of [
  ['工作经历', 'resume-experience'], ['上海筑魂', 'resume-experience'],
  ['上海知渔信息技术有限公司', 'resume-experience'], ['技术栈', 'resume-skills'],
  ['Ｐｙｔｈｏｎ', 'resume-skills'], ['Docker PostgreSQL', 'resume-skills'],
  ['MBA 在读', 'resume-education'], ['苏州科技大学', 'resume-education'],
  ['天津渤海', 'resume-education'], ['Erick Zhang', 'about']
]) assert.equal(search(query)[0]?.id, id, query);
assert.deepEqual(ids('世界杯'), ['project-worldcup', 'cases/worldcup/#evaluation']);
for (const query of ['图片放大', '超分辨率', 'upscale']) assert.equal(ids(query)[0], 'archive/aimegapro/#compare', query);
for (const query of ['搜索复盘', '选题复盘', 'CTR']) assert.equal(ids(query)[0], 'archive/couponmega/#review', query);
for (const query of ['汇款比价', '到账金额', 'MYR', 'remittance']) assert.equal(ids(query)[0], 'archive/searateguide/#quotes', query);
for (const query of ['面试导航', '招聘', 'interview']) assert.equal(ids(query)[0], 'resume/#case-guide', query);
for (const query of ['概率校准', '胜率分组', 'calibration']) assert.equal(ids(query)[0], 'cases/worldcup/#probability-check', query);
for (const query of ['回测口径', '方向命中', '比分误差', 'World Cup backtest']) {
  assert.equal(ids(query)[0], 'cases/worldcup/#evaluation', query);
}
assert.deepEqual(ids('Amiweave'), ['project-amiweave', 'cases/amiweave/#delivery', 'cases/amiweave/#seo-geo']);
for (const query of ['找回下载', 'Creem 回调', '月饼样张', '商品结构化数据']) {
  assert.equal(ids(query)[0], 'cases/amiweave/#delivery', query);
}
for (const q of ['Amiweave SEO', 'Amiweave GEO', '中秋日期']) assert.equal(ids(q)[0], 'cases/amiweave/#seo-geo', q);
assert.deepEqual(ids('JMSAI'), ['project-jmsai', 'cases/jmsai/#replay']);
for (const query of ['选股', '股票', '策略']) assert.deepEqual(ids(query), ['project-jmsai']);
for (const query of ['超时重试', '六个智能体', '迟到响应', '快照过期', 'JMSAI replay']) {
  assert.equal(ids(query)[0], 'cases/jmsai/#replay', query);
}
assert.deepEqual(ids('hyaloria'), ['project-hyaloria', 'project-hyaloria-playground']);
for (const query of ['HYALORIA API', 'api', 'gateway', '多模型', '网关']) assert.deepEqual(ids(query), ['project-hyaloria'], `HYALORIA API query: ${query}`);
for (const query of ['HYALORIA Playground', 'playground', '创作', '工作台', '多模态', '视频', '音乐', '素材']) assert.deepEqual(ids(query), ['project-hyaloria-playground'], `Playground query: ${query}`);
assert.deepEqual(ids('图片'), ['project-hyaloria-playground', 'archive/aimegapro/#compare']);
assert.deepEqual(ids('电话'), ['contact']);
assert.deepEqual(ids(' ＡＩ  赛事 '), ['project-worldcup']);
assert.equal(search('worlcup')[0].id, 'project-worldcup');
assert.equal(search('worlcup')[0].approximate, true);
for (const query of ['思维记录', '事实与猜测', '本机保存']) {
  assert.equal(ids(query)[0], 'cases/astrrot/#walkthrough', query);
}
for (const query of ['GEO', '生成式引擎优化', '引用跟踪']) assert.equal(ids(query)[0], 'geo', query);
for (const query of ['流式响应', 'SSE', 'delta']) assert.equal(ids(query)[0], 'cases/hyaloria/#chat-contract', query);
for (const query of ['断线续查', '找回成片', '429']) assert.equal(ids(query)[0], 'cases/hyaloria-playground/#task-recovery', query);
for (const query of ['请求对照', '任务轮询']) assert.equal(ids(query)[0], 'cases/hyaloria-playground/#inputs', query);
assert.equal(search('astrrt')[0].id, 'project-astrrot');
assert.equal(search('workflw')[0].id, 'service-workflow-details');
for (const [query, first] of [
  ['知识库', 'service-ai-details'], ['文档问答', 'service-ai-details'],
  ['工具调用', 'service-ai-details'], ['人工审核', 'service-workflow-details'],
  ['流程自动化', 'service-workflow-details'], ['周报', 'service-content-details'],
  ['ＳＥＯ', 'service-content-details'], ['指标口径', 'service-content-details']
]) {
  assert.equal(search(query)[0].id, first, query);
  assert.equal(search(query)[0].approximate, false, query);
}
assert.ok(ids('知识库').includes('references.html#all-in-rag'), 'Keep the tutorial available alongside the service.');
assert.equal(search('没有这个项目').length, 0);
assert.equal(search('xyzq').length, 0);
assert.deepEqual(ids('世'), ['project-worldcup', 'cases/worldcup/#evaluation']);
assert.deepEqual(search('').slice(0, 6).map(item => item.id), [
  'project-hyaloria', 'project-hyaloria-playground', 'project-amiweave', 'project-jmsai', 'project-worldcup', 'project-astrrot'
]);
assert.deepEqual(ids('AI'), ['project-worldcup','project-aimegapro','archive/aimegapro/#compare','service-ai-details','services']);
assert.deepEqual(ids('需求'), ['inquiry-details']);
assert.deepEqual(ids('整理'), ['inquiry-details']);
for (const query of ['email', 'phone', 'wechat', 'contact']) assert.deepEqual(ids(query), ['contact'], `Actual contact aliases: ${query}`);
assert.deepEqual(ids('FDE 路线'), ['references.html#datawhale-fde']);
assert.deepEqual(ids('hello agents'), ['references.html#hello-agents']);
assert.deepEqual(ids('all-in-rag'), ['references.html#all-in-rag']);
for (const id of ['datawhale-fde', 'hello-agents', 'all-in-rag']) assert.ok(ids('Datawhale').includes(`references.html#${id}`));
console.log(`Search checks passed against ${records.length} actual homepage entries: destinations, Chinese, fullwidth, multiword, typo, inquiry, contact aliases and learning paths.`);
