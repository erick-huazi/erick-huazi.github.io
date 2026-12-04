// Render from the published homepage so career dates, project order and responsibilities
// stay identical across the portfolio, the standalone résumé and the downloadable PDF.
export async function renderResumePage(page) {
  const html = await page.evaluate(() => {
    const result = document.implementation.createHTMLDocument();
    result.documentElement.lang = 'zh-CN';
    const select = (selector, scope = document) => {
      const item = scope.querySelector(selector);
      if (!item) throw new Error(`Résumé source is missing "${selector}"`);
      return item;
    };
    const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
    const value = element => element.textContent.trim();
    const read = (selector, scope) => value(select(selector, scope));
    function element(tag, attributes = {}, ...children) {
      const item = result.createElement(tag);
      for (const [key, val] of Object.entries(attributes)) item.setAttribute(key, val);
      item.append(...children);
      return item;
    }
    const group = (tag, className, ...children) => element(tag, { class: className }, ...children);
    const link = (href, label, attributes) => element('a', { href, ...attributes }, label);
    function textWithout(source, selector) {
      const copy = source.cloneNode(true);
      all(selector, copy).forEach(child => child.remove());
      return value(copy);
    }
    function evidence(source) {
      const href = source.getAttribute('href');
      const target = document.getElementById(href.slice(1));
      if (!/^#[-\w]+$/.test(href) || !target) {
        throw new Error(`Résumé evidence link is missing its portfolio target: ${href}`);
      }
      const destination = target.matches('#work .case-showcase') ? href : `../${href}`;
      return link(destination, textWithout(source, '[aria-hidden="true"]'));
    }
    function section(id, title, content) {
      return element('section', { id, 'aria-labelledby': `${id}-title` },
        element('h2', { id: `${id}-title` }, title), content);
    }

    const nameBlock = select('.hero-title');
    const name = textWithout(nameBlock, 'span, small');
    const englishName = read('span[lang="en"]', nameBlock);
    const role = [...select('.hero-lead').childNodes]
      .map(node => node.nodeName === 'BR' ? ' ' : node.textContent).join('').trim();
    const city = read('.hero-facts > div:last-child b');
    const recruiter = select('.resume-recruit-mail');
    const address = read('.resume-print-contact a[href^="mailto:"]');
    const phone = select('#contact a[href^="tel:"]');
    const pdf = select('.hero-actions a[download]');
    const title = `${name} ${englishName}｜${role} · 在线简历`;
    const description = select('meta[name="description"]').content;
    const canonical = new URL('resume/', select('link[rel="canonical"]').href).href;
    result.title = title;
    result.head.prepend(element('meta', { charset: 'utf-8' }));
    result.head.append(
      element('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
      element('meta', { name: 'description', content: description }),
      element('meta', { name: 'theme-color', content: '#f9f8f3' }),
      element('link', { rel: 'canonical', href: canonical }),
      element('meta', { property: 'og:title', content: title }),
      element('meta', { property: 'og:description', content: description }),
      element('meta', { property: 'og:url', content: canonical }),
      element('meta', { name: 'twitter:title', content: title }),
      element('meta', { name: 'twitter:description', content: description }),
      element('link', { rel: 'icon', href: '../assets/favicon.ico' }),
      element('link', { rel: 'stylesheet', href: '../resume.css?v=106' }),
      element('script', { src: '../resume-share.js?v=93', defer: '' })
    );
    all('meta[property^="og:image"], meta[property="og:locale"], meta[property="og:type"], meta[name="twitter:card"], meta[name^="twitter:image"]')
      .forEach(source => result.head.append(source.cloneNode()));

    const jobs = all('#resume-experience .resume-jobs > li').map(job => {
      const meta = select('.resume-job-meta', job);
      const dates = all('time', meta).map(time =>
        element('time', { datetime: time.dateTime }, value(time)));
      const proofs = all('.resume-project-links a', job).map(evidence);
      return element('li', {},
        group('div', 'job-line',
          element('h3', {}, read('h4', job)),
          group('p', 'dates', dates[0], ' – ', dates[1])),
        group('p', 'job-role', read('span', meta)),
        ...all(':scope > p', job).map(p => group('p', 'job-description', value(p))),
        ...(proofs.length ? [group('div', 'proof-links', ...proofs)] : []));
    });
    const skills = all('#resume-skills .resume-skills > div').map(skill => {
      const detail = select('dd', skill);
      return element('div', {}, element('dt', {}, read('dt', skill)),
        element('dd', {}, textWithout(detail, 'a'),
          group('div', 'proof-links', ...all('a', detail).map(evidence))));
    });
    const schools = all('#resume-education li').map(school =>
      element('li', {}, element('h3', {}, read('strong', school)),
        element('p', {}, read('p', school)), group('small', 'dates', read('small', school))));
    function shareProject(id, projectName) {
      const url = new URL('#' + id, canonical).href;
      const subject = name + '的简历 · ' + projectName;
      const mail = 'mailto:?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(subject + '\r\n' + url);
      return element('details', { class: 'reader-share', name: 'share-project' },
        element('summary', { 'aria-label': '分享此项目，' + projectName }, '分享此项目'),
        group('div', 'share-panel',
          element('label', {}, '简历中的项目链接',
            element('input', { type: 'url', readonly: '', value: url, spellcheck: 'false' })),
          group('div', 'share-actions', element('button', { type: 'button', hidden: '' }, '复制链接'),
            link(mail, '用邮件转发')),
          element('span', { role: 'status' })));
    }
    const projects = all('#work .case-showcase').map(project => {
      const facts = all('.case-facts > div', project);
      const responsibilities = facts.filter(item => item.classList.contains('resume-project-role'));
      if (!responsibilities.length) throw new Error(`No résumé responsibility for ${project.id}`);
      const detail = responsibilities.length === 1
        ? element('p', {}, read('dd', responsibilities[0]))
        : group('dl', 'stages', ...responsibilities.map(fact => element('div', {},
          element('dt', {}, read('dt', fact)), element('dd', {}, read('dd', fact)))));
      const resultFact = facts.find(fact => read('dt', fact) === '模型与回测');
      const live = project.querySelector('.case-footer a.btn[href]');
      const sample = project.querySelector('a.evidence-sample[href]');
      const accessNote = project.querySelector('.case-access-note');
      const accessId = project.id + '-access';
      const links = [];
      for (const entry of all('.engineering-entry a', project)) {
        links.push(link('../' + entry.getAttribute('href'), textWithout(entry, '[aria-hidden="true"]')));
      }
      if (live) {
        links.push(link(live.getAttribute('href'), textWithout(live, '.sr-only, svg'),
          accessNote ? { 'aria-describedby': accessId } : {}));
        if (accessNote) links.push(element('span', { class: 'access-note', id: accessId }, value(accessNote)));
      }
      if (sample) links.push(link(sample.getAttribute('href'), read('strong', sample) + '（PDF）'));
      const name = read('h3', project);
      return element('li', { id: project.id, tabindex: '-1', 'aria-labelledby': project.id + '-title' },
        group('div', 'project-heading', element('h3', { id: project.id + '-title' },
          link(`../#${project.id}`, name, { 'aria-label': name + '，查看作品集案例' })),
        group('p', 'project-role', read('.live-badge', project))),
        group('div', 'project-detail', group('p', 'project-purpose', read('.case-deck', project)), detail,
          ...(resultFact ? [group('p', 'project-result',
            element('strong', {}, read('dt', resultFact)), ' ', read('dd', resultFact))] : []),
          ...(links.length ? [group('div', 'product-links', ...links)] : []),
          shareProject(project.id, name)));
    });

    const topics = [
      {
        id: 'topic-model-delivery', name: '模型接入与交付',
        cases: [
          ['hyaloria', 'chat-contract', '同一句回答，客户端怎样整句读取或逐段拼接？'],
          ['hyaloria-playground', 'task-recovery', '生成视频时断网了，怎样用原任务编号取回成片？']
        ]
      },
      {
        id: 'topic-agent-evaluation', name: '智能体协作与评估',
        cases: [
          ['jmsai', 'replay', '在六智能体的设计推演中，两个任务重试时怎样保留其余结果？'],
          ['worldcup', 'probability-check', '查看赛后分组，核对预测胜率接近五成的球队实际赢了几场。']
        ]
      },
      {
        id: 'topic-product-growth', name: '产品设计与增长',
        cases: [
          ['amiweave', 'source-check', '同一条中秋问答，网页、Markdown 和结构化数据各保留了哪些出处？'],
          ['astrrot', 'walkthrough', '历史版本的虚构示例里，群聊无人回复，怎样区分事实和自己的猜测？']
        ]
      }
    ];
    function caseProof([slug, fragment, question]) {
      const project = select('#work #project-' + slug);
      return element('li', {}, element('a', { class: 'case-proof', href: '../cases/' + slug + '/#' + fragment },
        group('span', 'case-proof-name', element('strong', {}, read('h3', project)),
          group('small', 'case-proof-role', read('.live-badge', project))),
        group('span', 'case-proof-question', question)));
    }
    const caseGuide = element('section', { id: 'case-guide', 'aria-labelledby': 'case-guide-title' },
      element('h2', { id: 'case-guide-title' }, '按面试主题看项目'),
      element('nav', { class: 'topic-menu', 'aria-label': '面试主题' },
        ...topics.map(topic => link('#' + topic.id, topic.name))),
      ...topics.map(topic => element('section', {
        id: topic.id, class: 'case-topic', tabindex: '-1', 'aria-labelledby': topic.id + '-title'
      }, element('h3', { id: topic.id + '-title' }, topic.name), element('ul', {}, ...topic.cases.map(caseProof)))));

    const navItems = [
      ['experience', read('#experience-heading')], ['skills', read('#skills-heading')],
      ['education', read('#education-heading')], ['projects', '项目经历']
    ];
    const masthead = element('header', { class: 'masthead' },
      group('div', 'utility', element('span', {}, '个人简历'),
        link('../#work', '查看作品集')),
      group('div', 'intro',
        group('div', 'identity', element('h1', {}, name + ' ', element('span', { lang: 'en' }, englishName)),
          group('p', 'profession', role),
          group('p', 'profile', read('.hero-description'))),
        group('address', 'contact',
          group('p', 'city', city), link(recruiter.getAttribute('href'), address, { class: 'email' }),
          element('span', { class: 'reader-print-contact', hidden: '' },
            link(phone.getAttribute('href'), '电话 ' + value(phone)), ' · ',
            link(canonical, canonical.replace(/^https?:\/\//, ''))),
          link('../assets/erick-zhang-resume.pdf', '下载简历 PDF',
            { class: 'download', download: pdf.getAttribute('download') }),
          link('../assets/erick-zhang-resume.txt', '下载纯文本简历（TXT）',
            { class: 'download-text', download: pdf.getAttribute('download').replace(/\.pdf$/i, '.txt') }))));
    const directory = element('nav', { 'aria-label': '简历目录', class: 'directory' },
      link('#case-guide', '面试主题'), ...navItems.map(([id, label]) => link(`#${id}`, label)));
    result.body.append(link('#main', '跳到简历正文', { class: 'skip' }),
      group('div', 'sheet', masthead, directory,
        element('main', { id: 'main', tabindex: '-1' },
          caseGuide,
          group('div', 'career-layout',
            section('experience', navItems[0][1], group('ol', 'jobs', ...jobs)),
            group('div', 'background',
              section('skills', navItems[1][1], group('dl', 'skills', ...skills)),
              section('education', navItems[2][1], group('ul', 'education', ...schools)))),
          section('projects', navItems[3][1], group('ol', 'projects', ...projects))),
        group('footer', 'footer',
          link(phone.getAttribute('href'), '电话 ' + value(phone)), link(recruiter.getAttribute('href'), '邮件联系'))));
    result.getElementById('projects').prepend(element('p', { class: 'reader-print-byline', hidden: '' },
      name + ' ' + englishName + ' · ' + role));
    return result.documentElement.outerHTML;
  });
  return `<!doctype html>\n${html}\n`;
}
