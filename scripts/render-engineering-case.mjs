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
      const illustration = record.illustration;
      const artwork = illustration && required('.case-shot img', project);
      const shot = illustration ? {
        path: assetPath(artwork.getAttribute('src')), width: artwork.getAttribute('width'),
        height: artwork.getAttribute('height'), alt: artwork.alt
      } : capture(project);
      const evidenceTitle = illustration ? '历史资料与插画' : '产品实屏';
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

      const searchEvidence = record.searchEvidence;
      let searchSection;
      if (searchEvidence) {
        const { seo, geo, editorialCheck, snapshot } = searchEvidence;
        const sourceList = items => el('ul', { class: 'search-sources' },
          ...items.map(item => el('li', {}, link(item.url, item.label))));
        const formats = [
          { id: 'html', label: '网页', url: snapshot.html.answerUrl, citations: snapshot.html.citations,
            description: '正文把节日日期与两份原始资料放在同一个问答段落里。' },
          { id: 'markdown', label: 'Markdown', url: snapshot.markdown.url, citations: snapshot.markdown.citations,
            description: '纯文本版保留了相同的问题、答案和来源，还能从段落链接返回网页原文。' },
          { id: 'jsonld', label: 'JSON-LD', citations: snapshot.jsonLd.citations,
            description: 'Article.hasPart 中的 WebPageElement 用 @id 指向问答段落，用 citation 列出两项出处。完整答案可从该段落读取。' }
        ];
        const evidenceFile = '/assets/amiweave-answer-check.json';
        function formatPanel(format) {
          const body = format.id === 'jsonld'
            ? el('dl', { class: 'format-values' },
                el('dt', {}, '@type'), el('dd', {}, snapshot.jsonLd.type),
                el('dt', {}, '@id'), el('dd', {}, link(snapshot.jsonLd.id, new URL(snapshot.jsonLd.id).hash)))
            : el('dl', { class: 'format-values' },
                el('dt', {}, '正文日期'), el('dd', {}, snapshot[format.id].answerDate),
                el('dt', {}, 'SHA-256'), el('dd', {}, el('code', { title: snapshot[format.id].answerSha256 }, snapshot[format.id].answerSha256.slice(0, 12) + '…')));
          return el('div', { id: 'format-' + format.id, class: 'format-panel' },
            body, el('p', {}, format.description),
            el('ul', { class: 'format-citations' }, ...format.citations.map(url => {
              const source = geo.sources.find(item => item.url === url);
              if (!source) throw new Error('Amiweave citation needs a matching source label: ' + url);
              return el('li', {}, link(url, source.label), el('small', {}, source.supports));
            })),
            ...(format.url ? [link(format.url, '打开' + format.label + '原文 ↗')] : []));
        }
        const inspector = el('section', { id: 'source-check', tabindex: '-1', 'aria-labelledby': 'source-check-heading' },
          el('h4', { id: 'source-check-heading' }, '核对 2027 年中秋日期的出处'),
          el('p', { class: 'checked-on' }, el('time', { datetime: snapshot.checkedOn }, snapshot.checkedOn), ' 复核'),
          el('fieldset', { class: 'format-picker' }, el('legend', {}, '对照原站的三种格式'),
            ...formats.map((format, i) => el('label', {}, el('input', {
              type: 'radio', name: 'evidence-format', value: format.id, 'aria-controls': 'format-' + format.id,
              ...(i === 0 ? { checked: '' } : {})
            }), format.label)), ...formats.map(formatPanel)),
          el('div', { class: 'print-source-summary' }, el('p', {}, '网页与 Markdown 的答案一致，结构化数据指向同一段落和两份出处。'), sourceList(geo.sources)),
          link(evidenceFile, '下载本次核验记录（JSON）', { class: 'snapshot-download', download: 'amiweave-answer-check.json' }));
        searchSection = el('section', { id: 'seo-geo', tabindex: '-1', 'aria-labelledby': 'seo-geo-heading' },
          el('h2', { id: 'seo-geo-heading' }, searchEvidence.heading),
          el('div', { class: 'search-evidence-grid' },
            el('article', {}, el('h3', {}, seo.title), el('p', {}, seo.pages), el('p', {}, seo.implementation), el('p', {}, seo.query),
              sourceList(seo.sources),
              el('aside', { class: 'title-correction', 'aria-labelledby': 'correction-heading' },
                el('h4', { id: 'correction-heading' }, editorialCheck.heading),
                el('p', {}, editorialCheck.beforeAfter),
                sourceList([editorialCheck.sample, editorialCheck.correction]))),
            el('article', {}, el('h3', {}, geo.title),
              el('div', { class: 'guide-answer' }, el('p', { lang: 'en' }, geo.question),
                el('time', { datetime: geo.date }, geo.answer), el('p', {}, geo.context)),
              inspector)),
          el('h3', { class: 'search-delivery-heading' }, '从一条短答到整站交付'),
          el('dl', { class: 'search-releases' }, ...searchEvidence.releases.map(item =>
            el('div', {}, el('dt', {}, item.label),
              el('dd', {}, item.text, ' ', link(item.url, item.source))))),
          el('p', { class: 'search-check' }, searchEvidence.extraction),
          el('p', { class: 'search-scope' }, searchEvidence.scope));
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

      function renderProbabilityCheck(evaluation) {
        const data = evaluation.probability;
        const percent = value => (value * 100).toFixed(1) + '%';
        const interval = bin => Math.round(bin.lower * 100) + (bin.upper === 1 ? '–' : '–<') + Math.round(bin.upper * 100) + '%';
        const middle = data.bins.find(bin => bin.lower === 0.4);
        const highest = data.bins.at(-1);
        const section = el('section', { id: 'probability-check', tabindex: '-1', 'aria-labelledby': 'probability-heading' },
          el('h2', { id: 'probability-heading' }, evaluation.probabilityHeading),
          el('p', { class: 'probability-intro' }, '把胜率相近的比赛分在一组，再用比分核对获胜的场数。下表看原表列在第一位的球队。即使点球晋级，表中比分为平仍算未胜。'));
        const table = el('table', { class: 'probability-bins' },
          el('caption', {}, '首列球队的预测胜率与实际胜率'),
          el('thead', {}, el('tr', {}, ...['预测区间', '胜场 / 场数', '平均预测', '实际胜率'].map(label => el('th', { scope: 'col' }, label)))),
          el('tbody', {}, ...data.bins.map(bin => el('tr', { 'data-bin-lower': bin.lower },
            el('th', { scope: 'row' }, interval(bin)), el('td', {}, bin.wins + ' / ' + bin.count),
            el('td', {}, bin.count ? percent(bin.meanProbability) : '—'), el('td', {}, bin.count ? percent(bin.observedRate) : '—')))));
        const grid = el('div', { class: 'probability-layout' }, table);
        section.append(grid);
        if (middle?.count) {
          function measure(label, rate, kind) {
            return el('div', { class: 'probability-measure ' + kind },
              el('span', {}, label), el('strong', {}, percent(rate)),
              el('span', { class: 'probability-track', 'aria-hidden': 'true' },
                el('span', { style: 'width:' + percent(rate) })));
          }
          grid.append(el('aside', { class: 'probability-reading', 'aria-labelledby': 'probability-reading-heading' },
            el('h3', { id: 'probability-reading-heading' }, '接近五成胜率的这一组'),
            el('p', {}, '预测胜率在 40% 到不足 60% 的 ' + middle.count + ' 场比赛里，首列球队赢了 ' + middle.wins + ' 场。'),
            measure('模型平均预测', middle.meanProbability, 'forecast'), measure('这组实际胜率', middle.observedRate, 'observed')));
          section.append(el('details', { class: 'probability-games' },
            el('summary', {}, '逐场核对这 ' + middle.count + ' 场比赛'),
            el('table', {}, el('caption', {}, '40–<60% 分组 · 按原表顺序'),
              el('thead', {}, el('tr', {}, ...['对阵（首列球队在前）', '比分 · 结果', '预测胜率'].map(label => el('th', { scope: 'col' }, label)))),
              el('tbody', {}, ...middle.matches.map(game => {
                const outcome = game.score1 === game.score2 ? '平' : game.score1 > game.score2 ? '胜' : '负';
                return el('tr', {},
                  el('th', { scope: 'row' }, el('time', { datetime: game.date }, game.date),
                    el('span', {}, game.team1 + ' · ' + game.team2)),
                  el('td', {}, game.score1 + '–' + game.score2 + ' ' + outcome),
                  el('td', { title: '原表 win = ' + game.probability }, percent(game.probability)));
              })))));
        }
        if (highest.count) {
          section.append(el('p', { class: 'probability-bin-note' }, interval(highest) + ' 这组有 ' +
            highest.count + ' 场，一场比赛就占这组的 ' + percent(1 / highest.count) + '。'));
        }
        section.append(el('p', { class: 'probability-scope' },
          el('time', { datetime: data.checked }, data.checked), ' 核对的快照共 ' + data.total + ' 行。' +
          data.missingScore + ' 行缺少比分，另有 ' + data.missingProbability + ' 行虽有比分但缺少完整概率，最终纳入 ' +
          data.included + ' 场。此处按赛后可读的原表统计，预测写入时间尚未核实。'),
        el('div', { class: 'evaluation-sources' },
          link(data.download, '下载 ' + data.total + ' 场的八项原始字段（CSV）', { download: 'worldcup-probability.csv' }),
          link(data.source, '核对原站预测表（CSV）')));
        return section;
      }

      function renderEvaluation(evaluation) {
        const { matches, hits, misses, hitExact, hitOther, missExact, missOther, averageScoreError } = evaluation.totals;
        const percent = (100 * hits / matches).toFixed(1) + '%';
        function countRow(label, exact, other, total) {
          return el('tr', {}, el('th', { scope: 'row' }, label),
            ...[exact, other, total].map(value => el('td', {}, String(value))));
        }
        return el('section', { id: 'evaluation', tabindex: '-1', 'aria-labelledby': 'evaluation-heading' },
          el('h2', { id: 'evaluation-heading' }, evaluation.heading),
          el('div', { class: 'evaluation-grid' },
            el('div', { class: 'evaluation-summary' },
              el('p', {}, '胜平负方向命中率'),
              el('strong', { class: 'evaluation-rate' }, percent),
              el('p', {}, '原站以胜、平、负中概率最高的一项作为模型方向。按复盘页逐场统计，' + matches + ' 场里有 ' + hits + ' 场标为方向命中。'),
              el('p', { class: 'evaluation-checked' }, '复核于 ', el('time', { datetime: evaluation.checked }, evaluation.checked))),
            el('div', { class: 'evaluation-counts' },
              el('table', {},
                el('caption', {}, '胜平负方向与比分的交叉结果（场）'),
                el('thead', {}, el('tr', {}, ...['判断结果', '比分全中', '比分有误', '合计'].map(label => el('th', { scope: 'col' }, label)))),
                el('tbody', {}, countRow('方向命中', hitExact, hitOther, hits), countRow('方向未中', missExact, missOther, misses)),
                el('tfoot', {}, countRow('合计', hitExact + missExact, hitOther + missOther, matches))),
              el('p', {}, '两队进球数都吻合才算比分全中。比分误差取两队进球预测与实际进球之差的绝对值之和，平均每场 ' + Number(averageScoreError).toFixed(2) + ' 球。'))),
          el('h3', { class: 'evaluation-subtitle' }, '两场比赛，两个不同的判断'),
          el('div', { class: 'evaluation-examples' }, ...evaluation.examples.map(game =>
            el('article', {}, el('h4', {}, link(game.url, game.match)),
              el('p', { class: 'score-line' }, '预测 ', el('strong', {}, game.projected), ' · 赛果 ', el('strong', {}, game.actual)),
              el('p', {}, game.reading)))),
          el('p', { class: 'evaluation-scope' }, '另看预测表，有比分的 ' + evaluation.probability.scored +
            ' 场中，' + evaluation.probability.included + ' 场填有完整概率，' + evaluation.probability.missingProbability +
            ' 场的胜平负概率为 NA。', link('#probability-check', '核对各组胜率')),
          el('div', { class: 'evaluation-sources' },
            link(evaluation.source.url, evaluation.source.label),
            link('/assets/worldcup-reviews.csv', '下载逐场复盘明细（CSV）', { download: 'worldcup-reviews.csv' }),
            link(evaluation.rawSource.url, evaluation.rawSource.label)));
      }
      const evaluation = record.evaluation && renderEvaluation(record.evaluation);

      function renderChatContract(contract) {
        const { heading, endpoint, model, prompt, parts, docs, chunkDocs } = contract;
        const answer = parts.join('');
        const message = { role: 'assistant', content: answer };
        const complete = { object: 'chat.completion', choices: [{ index: 0, message, finish_reason: 'stop' }] };
        function event(delta, finishReason = null) {
          return 'data: ' + JSON.stringify({
            object: 'chat.completion.chunk', choices: [{ index: 0, delta, finish_reason: finishReason }]
          });
        }
        const stream = [event({ role: 'assistant' }), ...parts.map(content => event({ content })),
          event({}, 'stop'), 'data: [DONE]'].join('\n\n') + '\n\n';
        const modes = [
          { id: 'complete', label: '整句返回', field: 'choices[0].message.content', result: JSON.stringify(complete, null, 2),
            reading: '收到完整响应后，应用从 message.content 取出正文，一次写入草稿。' },
          { id: 'stream', label: '逐段返回', field: 'choices[0].delta.content', result: stream,
            reading: '只把带有正文的增量依序追加到同一条消息。角色和结束原因不占正文，读到 [DONE] 就结束。' }
        ];
        function specimen(label, attr, text) {
          return el('div', { class: 'request-specimen' }, el('p', {}, label),
            el('pre', {}, el('code', { [attr]: '' }, text)));
        }
        function panel(mode) {
          const streaming = mode.id === 'stream';
          const request = { model, messages: [{ role: 'user', content: prompt }], stream: streaming };
          return el('section', { id: 'chat-' + mode.id, class: 'chat-panel', 'aria-labelledby': 'heading-' + mode.id },
            el('div', { class: 'chat-reading' },
              el('div', {}, el('h3', { id: 'heading-' + mode.id }, streaming ? '聊天窗口逐段显示' : '运营后台一次存稿'),
                el('p', {}, mode.reading), el('code', { class: 'chat-field' }, mode.field)),
              el('div', { class: 'chat-output' }, el('p', {}, streaming ? '按接收顺序拼接' : '读到的整段正文'),
                el('p', { class: 'chat-answer' }, ...(streaming ? parts : [answer]).map(piece => el('span', {}, piece))))),
            el('details', { class: 'chat-wire' }, el('summary', {}, streaming ? '展开请求 JSON 与 SSE 事件' : '展开请求与响应 JSON'),
              el('div', { class: 'chat-code' },
                specimen('请求体', 'data-chat-request', JSON.stringify(request, null, 2)),
                specimen(streaming ? '接收顺序 · SSE 字段节选' : '响应体 · JSON 字段节选', 'data-chat-response', mode.result))));
        }
        return el('section', { id: 'chat-contract', tabindex: '-1', 'aria-labelledby': 'chat-heading' },
          el('h2', { id: 'chat-heading' }, heading),
          el('p', { class: 'chat-prompt' }, '店员的请求', el('q', {}, prompt)),
          el('p', { class: 'chat-context' }, el('code', {}, endpoint), ' · 两次请求使用同一个模型和提示词，只切换 stream 参数。'),
          el('fieldset', { class: 'request-picker chat-picker' }, el('legend', {}, '选择应用读取回复的方式'),
            ...modes.map((mode, i) => el('label', {}, el('input', {
              type: 'radio', name: 'chat-mode', value: mode.id, 'aria-controls': 'chat-' + mode.id,
              ...(i === 0 ? { checked: '' } : {})
            }), mode.label)), ...modes.map(panel)),
          el('p', { class: 'request-note' }, '标语和回复分段均为手写的接口示例。'),
          el('div', { class: 'chat-sources' }, link(docs, 'HYALORIA 对话接口文档'), link(chunkDocs, 'OpenAI 兼容协议的增量字段')));
      }
      const chat = record.chatContract && renderChatContract(record.chatContract);

      const inputs = record.inputs;
      const recovery = record.recovery;
      function renderRecovery(example, video) {
        const task = video.endpoint.replace('POST ', 'GET ') + '/' + encodeURIComponent(example.taskId);
        const nextRequest = { poll: task, download: task + '/content' };
        return el('section', { id: 'task-recovery', tabindex: '-1', 'aria-labelledby': 'recovery-heading' },
          el('h2', { id: 'recovery-heading' }, example.heading),
          el('p', { class: 'request-brief' }, example.context),
          el('div', { class: 'recovery-layout' },
            el('div', { class: 'recovery-receipt' },
              el('h3', {}, '已保存的任务编号'),
              el('code', { 'data-task-id': '' }, example.taskId),
              el('p', {}, '恢复连接后的第一步'), el('code', { 'data-poll-path': '' }, task),
              el('p', { class: 'request-note' }, '编号与断线情境均为演示用例。')),
            el('div', { class: 'recovery-outcomes' },
              el('h3', {}, '根据查询结果选择下一步'),
              ...example.states.map((state, index) => el('details', {
                'data-recovery-state': state.id, ...(index === 0 ? { open: '' } : {})
              }, el('summary', {}, el('strong', {}, state.title), ' ', el('code', {}, state.signal)),
              el('div', { class: 'recovery-action' }, el('p', {}, state.detail),
                ...(state.next ? [el('code', { 'data-next-request': '' }, nextRequest[state.next])] : [])))))),
          el('p', { class: 'recovery-boundary' }, example.noId),
          el('div', { class: 'recovery-sources' }, link(video.docs, '视频任务与文件端点'), link(example.errors, '错误码与重试说明')));
      }
      const recoverySection = recovery && renderRecovery(recovery, inputs.modes.find(mode => mode.id === 'video'));
      const requestExamples = inputs && el('section', { id: 'inputs', tabindex: '-1', 'aria-labelledby': 'inputs-heading' },
        el('h2', { id: 'inputs-heading' }, inputs.heading),
        el('p', { class: 'request-brief' }, inputs.brief),
        el('fieldset', { class: 'request-picker' },
          el('legend', {}, '切换请求示例'),
          ...inputs.modes.map((mode, i) =>
            el('label', {}, el('input', {
              type: 'radio', name: 'request-mode', value: mode.id, 'aria-controls': 'request-' + mode.id,
              ...(i === 0 ? { checked: '' } : {})
            }), mode.label)),
          ...inputs.modes.map(mode =>
            el('article', { id: 'request-' + mode.id, 'aria-labelledby': mode.id + '-heading' },
              el('div', { class: 'request-reading' },
                el('h3', { id: mode.id + '-heading' }, mode.title),
                el('p', {}, mode.choices),
                el('h4', {}, '提交后怎样取得作品'), el('p', {}, mode.result),
                link(mode.docs, '核对' + mode.label + '接口文档'),
                ...(recovery && mode.id === 'video' ? [link('#task-recovery', '断线后怎样继续取片？')] : [])),
              el('div', { class: 'request-specimen' },
                el('p', {}, el('code', {}, mode.endpoint)),
                el('pre', {}, el('code', {}, JSON.stringify(mode.body, null, 2))))))),
        el('p', { class: 'request-note' }, '作品集静态示例，按公开文档编写。切换示例仅改变本页显示。'));

      const sample = record.walkthrough;
      const walkthrough = sample && el('section',
        { id: 'walkthrough', tabindex: '-1', 'aria-labelledby': 'walkthrough-heading' },
        el('h2', { id: 'walkthrough-heading' }, sample.heading),
        el('div', { class: 'journal-example' },
          el('div', { class: 'journal-prompt' },
            el('blockquote', {}, sample.context), el('p', {}, sample.note)),
          el('div', { class: 'journal-entries' }, ...sample.entries.map((entry, index) =>
            el('details', index === 0 ? { open: '' } : {},
              el('summary', {}, el('strong', {}, entry.label), ' ', entry.question),
              el('p', {}, entry.answer))))));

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
        el('h2', { id: 'evidence-heading' }, evidenceTitle));
      if (illustration) {
        evidence.append(el('figure', {},
          el('div', { class: 'screen' }, el('img',
            { src: shot.path, width: shot.width, height: shot.height, alt: shot.alt, loading: 'lazy', decoding: 'async' })),
          el('figcaption', {}, el('p', {}, caption),
            el('p', { class: 'capture-date' },
              el('time', { datetime: illustration.checked }, illustration.checked), ' ', illustration.availability),
            el('ul', { class: 'history-sources' }, ...illustration.sources.map(source =>
              el('li', {}, link(source.url, source.label)))))));
      } else {
        evidence.append(el('figure', {},
          el('a', { class: 'screen', href: shot.path, 'aria-label': '查看' + title + '实屏原图' },
            el('img', { src: shot.path, width: shot.width, height: shot.height, alt: shot.alt, decoding: 'async' })),
          el('figcaption', {},
            el('div', { class: 'capture-date' }, '截图于 ',
              el('time', { datetime: shot.date }, shot.dateLabel)),
            el('p', {}, caption))));
      }
      if (record.companion) {
        const companion = required('#' + CSS.escape(record.companion.projectId));
        const companionShot = capture(companion);
        evidence.append(el('div', { class: 'companion' },
          link(record.companion.url, record.companion.label),
          ...(record.companion.example ? [link(record.companion.example.url, record.companion.example.label)] : []),
          link(companionShot.path, '查看' + read('h3', companion) + '实屏原图')));
      }

      const intro = el('header', { class: 'intro' },
        el('h1', {}, title), el('p', { class: 'headline' }, headline), el('p', { class: 'scenario' }, scenario),
        el('nav', { class: 'case-nav', 'aria-label': '项目导航' },
          ...(searchEvidence ? [link('#seo-geo', 'SEO 与 GEO 实践')] : []),
          link('#implementation', '技术过程'),
          ...(chat ? [link('#chat-contract', '对照两种聊天返回')] : []),
          ...(inputs ? [link('#inputs', '对照图片与视频请求')] : []),
          ...(recovery ? [link('#task-recovery', '断线后的任务恢复')] : []),
          ...(delivery ? [link('#delivery', '查看教材交付')] : []),
          ...(evaluation ? [link('#evaluation', '查看回测结果'), link('#probability-check', '核对分组胜率')] : []),
          ...(walkthrough ? [link('#walkthrough', '展开思维记录')] : []),
          ...(coordination ? [link('#coordination', '协作问题'), link('#replay', '分步推演')] : []),
          link('#evidence', evidenceTitle),
          illustration ? link('/#' + projectId, '返回作品集') :
            link(required('.case-footer a.btn', project).href,
              project.querySelector('.case-access-note') ? '访问工作台（需登录）' : '访问产品原站')));
      doc.body.append(
        link('#main', '跳到案例正文', { class: 'skip' }),
        el('header', { class: 'masthead wrap' },
          el('span', { class: 'identity' }, fullName),
          link(resumeUrl, '返回个人简历')),
        el('main', { id: 'main', class: 'wrap', tabindex: '-1' }, intro,
          el('div', { class: ['case-body', coordination && 'has-coordination', delivery && 'has-delivery', searchEvidence && 'has-search-evidence', evaluation && 'has-evaluation', walkthrough && 'has-walkthrough', inputs && 'has-inputs', chat && 'has-chat'].filter(Boolean).join(' ') },
            ...(searchSection ? [searchSection] : []), duties, process, ...(chat ? [chat] : []), ...(materials ? [materials] : []), ...(coordination ? [coordinationSection] : []), ...(evaluation ? [evaluation, renderProbabilityCheck(record.evaluation)] : []), ...(walkthrough ? [walkthrough] : []), ...(inputs ? [requestExamples] : []), ...(recoverySection ? [recoverySection] : []), evidence)),
        el('footer', { class: 'wrap' }, link(resumeUrl, '返回简历中的' + title),
          ...(inputs ? [' · ', link('/#' + projectId, '返回作品集')] : [])));
      return { slug, html: '<!doctype html>\n' + doc.documentElement.outerHTML + '\n' };
    });
  }, cases);
}
