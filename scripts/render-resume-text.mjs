// Use the generated reader so dates, project ownership and section order match the public résumé.
export async function renderResumeText(page, html) {
  return page.evaluate(markup => {
    const reader = new DOMParser().parseFromString(markup, 'text/html');
    const text = node => node.textContent.trim().replace(/\s+/gu, ' ');
    const all = (scope, selector) => Array.from(scope.querySelectorAll(selector));
    const read = (scope, selector) => text(scope.querySelector(selector));
    const canonical = reader.querySelector('link[rel="canonical"]').href;
    const phone = document.querySelector('#contact a[href^="tel:"]').getAttribute('href').slice(4);
    const wechat = read(document, '#contact .channel-wechat strong');

    const sections = [
      [
        read(reader, 'h1'),
        read(reader, '.profession'),
        [read(reader, '.city'), '电话 ' + phone, '邮箱 ' + read(reader, '.email'), '微信 ' + wechat].join('  |  '),
        '在线简历 ' + canonical
      ].join('\n'),
      '个人简介\n' + read(reader, '.profile')
    ];
    function section(id, items) {
      sections.push(read(reader, id + ' h2') + '\n' + items.join('\n\n'));
    }

    section('#experience', all(reader, '.jobs > li').map(job => [
      [read(job, '.dates'), read(job, 'h3'), read(job, '.job-role')].join('  |  '),
      ...all(job, '.job-description').map(text)
    ].join('\n')));
    section('#skills', all(reader, '.skills > div').map(skill => {
      const description = skill.querySelector('dd').cloneNode(true);
      description.querySelector('.proof-links')?.remove();
      return read(skill, 'dt') + '\n' + text(description);
    }));
    section('#education', all(reader, '.education > li').map(school =>
      [read(school, '.dates'), read(school, 'h3'), read(school, 'p')].join('  |  ')));

    section('#projects', all(reader, '.projects > li').map(project => {
      const title = project.querySelector('h3 a');
      const detail = project.querySelector('.project-detail');
      const lines = [text(title) + '  |  ' + read(project, '.project-role')];
      for (const entry of detail.children) {
        if (entry.matches('p')) lines.push(text(entry));
        if (entry.matches('dl.stages')) {
          for (const stage of entry.children) {
            lines.push(read(stage, 'dt') + ' — ' + read(stage, 'dd'));
          }
        }
      }
      lines.push('案例 ' + new URL(title.getAttribute('href'), canonical).href);
      return lines.join('\n');
    }));
    return sections.join('\n\n') + '\n';
  }, html);
}
