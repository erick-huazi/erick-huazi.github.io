// Build static case pages from confirmed narrative and the portfolio's public project records.
export async function renderEngineeringCases(page, cases) {
  return page.evaluate(records => {
    const required = (selector, root = document) => {
      const found = root.querySelector(selector);
      if (!found) throw new Error('Missing engineering case source: ' + selector);
      return found;
    };
    const read = (selector, root) => required(selector, root).textContent.trim();
    const site = new URL(required('link[rel="canonical"]').href);
    const chineseName = required('.hero-title').firstChild.textContent.trim();
    const fullName = chineseName + ' ' + read('.hero-title span[lang="en"]');

    function assetPath(href) {
      const url = new URL(href, site);
      if (url.origin !== site.origin || !url.pathname.startsWith('/assets/')) {
        throw new Error('Expected a published local case asset: ' + href);
      }
      return url.pathname + url.search;
    }

    function capture(project) {
      const image = required('.case-shot img', project);
      const date = required('.case-image-label time', project);
      return {
        path: assetPath(required('.case-image-label [data-open-project-viewer]', project).getAttribute('href')),
        width: image.getAttribute('width'),
        height: image.getAttribute('height'),
        alt: image.alt,
        date: date.dateTime,
        dateLabel: date.textContent.trim()
      };
    }

    return records.map(record => {
      const { slug, projectId, headline, scenario, steps, caption } = record;
      const project = required('#' + CSS.escape(projectId));
      const title = read('h3', project);
      const employerAnchor = project.querySelector('.resume-case-employer');
      const shot = capture(project);
      const caseUrl = new URL('cases/' + slug + '/', site).href;
      const resumeUrl = '/resume/#' + projectId;
      const pageTitle = title + ' · 工程案例｜' + fullName;
      const doc = document.implementation.createHTMLDocument(pageTitle);
      doc.documentElement.lang = 'zh-CN';
      function el(tag, attrs, ...children) {
        const node = doc.createElement(tag);
        for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
        node.append(...children);
        return node;
      }
      const link = (href, text, attrs = {}) => el('a', { href, ...attrs }, text);
      doc.head.prepend(el('meta', { charset: 'utf-8' }));
      doc.head.append(
        el('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
        el('meta', { name: 'theme-color', content: '#f9f8f3' }),
        el('meta', { name: 'description', content: scenario }),
        el('link', { rel: 'canonical', href: caseUrl }),
        el('link', { rel: 'icon', href: '/assets/favicon.ico' }),
        el('link', { rel: 'stylesheet', href: '/engineering-case.css' }),
        el('meta', { property: 'og:type', content: 'article' }),
        el('meta', { property: 'og:locale', content: 'zh_CN' }),
        el('meta', { property: 'og:title', content: pageTitle }),
        el('meta', { property: 'og:description', content: scenario }),
        el('meta', { property: 'og:url', content: caseUrl }),
        el('meta', { property: 'og:image', content: new URL(shot.path, site).href }),
        el('meta', { property: 'og:image:alt', content: shot.alt }),
        el('meta', { name: 'twitter:card', content: 'summary_large_image' })
      );

      const responsibilityRows = [...project.querySelectorAll('.resume-project-role')];
      if (!responsibilityRows.length) throw new Error('No responsibilities for ' + projectId);
      const role = el('p', { class: 'attribution' }, read('.live-badge', project));
      if (employerAnchor) role.append(' · ', link('/' + employerAnchor.hash, read(employerAnchor.hash)));
      const duties = el('section', { id: 'responsibility', 'aria-labelledby': 'duty-heading' },
        el('h2', { id: 'duty-heading' }, '我的职责'),
        responsibilityRows.length === 1
          ? el('p', {}, read('dd', responsibilityRows[0]))
          : el('dl', { class: 'duty-list' }, ...responsibilityRows.map(row =>
            el('div', {}, el('dt', {}, read('dt', row)), el('dd', {}, read('dd', row))))),
        role);
      const process = el('section', { id: 'implementation', 'aria-labelledby': 'steps-heading' },
        el('h2', { id: 'steps-heading' }, '技术过程'),
        el('ol', { class: 'steps' }, ...steps.map(step => {
          const item = el('li', {}, el('h3', {}, step.label), el('p', {}, step.text));
          if (step.source) item.append(link(step.source.url, step.source.label, { class: 'source' }));
          return item;
        })));
      if (record.relations?.length) {
        process.append(el('h3', { class: 'relations-title' }, '系统关系'),
          el('ul', { class: 'relations' }, ...record.relations.map(relation =>
            el('li', {}, el('strong', {}, relation.from), ' ', relation.verb, ' ', el('strong', {}, relation.to)))));
      }

      const delivery = record.delivery;
      const materials = delivery && el('section',
        { id: 'delivery', tabindex: '-1', 'aria-labelledby': 'delivery-heading' },
        el('h2', { id: 'delivery-heading' }, delivery.heading),
        el('p', { class: 'delivery-intro' }, delivery.intro),
        el('ol', { class: 'delivery-documents' }, ...delivery.documents.map(item => {
          const entry = el('a', { href: item.url },
            el('h3', {}, item.label), el('p', {}, item.description));
          if (item.sample) {
            const image = required('.evidence-sample img', project);
            entry.prepend(el('img', { src: assetPath(image.getAttribute('src')), alt: '',
              width: image.getAttribute('width'), height: image.getAttribute('height'),
              loading: 'lazy', decoding: 'async' }));
          }
          return el('li', item.sample ? { class: 'delivery-sample' } : {}, entry);
        })));

      const coordination = record.coordination;
      if (coordination) doc.head.append(el('script', { src: '/coordination-replay.js', defer: '' }));
      const coordinationSection = coordination && el('section',
        { id: 'coordination', 'aria-labelledby': 'coordination-heading', 'data-byline': title + ' · ' + fullName },
        el('h2', { id: 'coordination-heading' }, coordination.heading),
        el('p', { class: 'coordination-intro' }, coordination.intro),
        el('ol', { class: 'issues' }, ...coordination.issues.map(issue => el('li', {},
          el('h3', {}, issue.problem),
          el('dl', {}, el('dt', {}, '解决方法'), el('dd', {}, issue.solution),
            el('dt', {}, '验收'), el('dd', {}, issue.check))))),
        el('section', { id: 'replay', 'aria-labelledby': 'replay-title', tabindex: '-1' },
          el('div', { class: 'coordination-example' },
            el('h3', { id: 'replay-title' }, coordination.example.title), el('p', {}, coordination.example.text)),
          el('div', { class: 'replay-player', 'data-replay-player': '', hidden: '' },
            el('div', { class: 'replay-banner' },
              el('strong', {}, '六 Agent 联调推演'), el('span', {}, '模拟数据 · 快照 02')),
            el('div', { role: 'status', 'aria-atomic': 'true', class: 'replay-status' },
              el('span', { 'data-replay-step': '' }), el('strong', { 'data-replay-summary': '' }),
              el('p', { 'data-replay-notice': '' })),
            el('div', { role: 'group', 'aria-label': '推演步骤', class: 'replay-controls' },
              el('button', { type: 'button', 'data-action': 'previous' }, '上一步'),
              el('button', { type: 'button', 'data-action': 'next' }, '下一步'),
              el('button', { type: 'button', 'data-action': 'reset' }, '从头查看')),
            el('ul', { class: 'replay-agents', 'aria-label': '本步的六份结果' }))));

      const evidence = el('section', { id: 'evidence', 'aria-labelledby': 'evidence-heading' },
        el('h2', { id: 'evidence-heading' }, '产品实屏'),
        el('figure', {},
          el('a', { class: 'screen', href: shot.path, 'aria-label': '查看' + title + '实屏原图' },
            el('img', { src: shot.path, width: shot.width, height: shot.height, alt: shot.alt, decoding: 'async' })),
          el('figcaption', {},
            el('div', { class: 'capture-date' }, '截图于 ',
              el('time', { datetime: shot.date }, shot.dateLabel)),
            el('p', {}, caption))));
      if (record.companion) {
        const companion = required('#' + CSS.escape(record.companion.projectId));
        const companionShot = capture(companion);
        evidence.append(el('div', { class: 'companion' },
          link('/#' + companion.id, record.companion.label),
          link(companionShot.path, '查看' + read('h3', companion) + '实屏原图')));
      }

      const intro = el('header', { class: 'intro' },
        el('h1', {}, title), el('p', { class: 'headline' }, headline), el('p', { class: 'scenario' }, scenario),
        el('nav', { class: 'case-nav', 'aria-label': '项目导航' },
          link('#implementation', '技术过程'),
          ...(delivery ? [link('#delivery', '查看教材交付')] : []),
          ...(coordination ? [link('#coordination', '协作问题'), link('#replay', '分步推演')] : []),
          link('#evidence', '产品实屏'),
          link(required('.case-footer a.btn', project).href, '访问产品原站')));
      doc.body.append(
        link('#main', '跳到案例正文', { class: 'skip' }),
        el('header', { class: 'masthead wrap' },
          el('span', { class: 'identity' }, fullName),
          link(resumeUrl, '返回个人简历')),
        el('main', { id: 'main', class: 'wrap', tabindex: '-1' }, intro,
          el('div', { class: ['case-body', coordination && 'has-coordination', delivery && 'has-delivery'].filter(Boolean).join(' ') },
            duties, process, ...(materials ? [materials] : []), ...(coordination ? [coordinationSection] : []), evidence)),
        el('footer', { class: 'wrap' }, link(resumeUrl, '返回简历中的' + title)));
      return { slug, html: '<!doctype html>\n' + doc.documentElement.outerHTML + '\n' };
    });
  }, cases);
}
