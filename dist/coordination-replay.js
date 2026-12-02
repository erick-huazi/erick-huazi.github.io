// Fictional responses to one analysis task, shown only on the JMSAI case page.
(() => {
  const player = document.querySelector('[data-replay-player]');
  if (!player) return;

  const snapshot = '02';
  const agents = ['A', 'B', 'C', 'D', 'E', 'F'];
  const labels = { valid: '有效', stale: '过期', timeout: '超时', pending: '等待响应', unverified: '待核实' };
  const result = (agent, attempt, version, finding, source) =>
    ({ type: 'result', agent, attempt, version, finding, source });
  const responseF = result('F', 2, snapshot, '回撤记录已补齐', '回撤表第 4 行');
  const stages = [
    { title: '汇总首次响应', notice: 'A 和 B 的判断相反。两份都保留，可在各自的结果下查看依据。', events: [
      result('A', 1, snapshot, '判断趋势延续', '成交量连续上升'),
      result('B', 1, snapshot, '判断趋势转弱', '连续三期涨幅收窄'),
      result('C', 1, snapshot, '收盘价已核对', '收盘价表第 3 行'),
      result('D', 1, snapshot, '成交额已核对', '成交额表第 2 行'),
      result('E', 1, '01', '波动区间已核对', '区间表第 1 行'),
      { type: 'timeout', agent: 'F', attempt: 1 }
    ] },
    { title: '重试两项', notice: '只重试 E 和 F。A 至 D 继续沿用第一次的结果。', events: [
      { type: 'retry', agent: 'E', attempt: 2 }, { type: 'retry', agent: 'F', attempt: 2 }
    ] },
    { title: '接收更正快照', notice: 'E 已按快照 ' + snapshot + ' 返回。F 仍在等待第二次响应。', events: [
      result('E', 2, snapshot, '波动区间已核对', '区间表第 2 行')
    ] },
    { title: '补齐超时结果', notice: '六份结果都已通过校验，A 和 B 仍保留各自的判断。', events: [responseF] },
    { title: '处理迟到与重复响应', events: [
      result('F', 1, snapshot, '早先请求的初步记录', '回撤表第 1 行'), responseF
    ] }
  ];

  function applyEvent(slots, event) {
    const slot = slots.get(event.agent);
    if (event.type === 'retry') {
      if (event.attempt !== slot.attempt + 1 || !['stale', 'timeout'].includes(slot.state)) {
        throw new Error('Invalid retry in the six-agent example');
      }
      slot.attempt = event.attempt;
      slot.state = 'pending';
      slot.detail = '等待第 ' + slot.attempt + ' 次响应';
      return;
    }
    if (event.attempt < slot.attempt) return '迟到';
    if (event.attempt !== slot.attempt) throw new Error('Unexpected attempt number');
    if (slot.state !== 'pending') return '重复';
    if (event.type === 'timeout') {
      slot.state = 'timeout';
      slot.detail = '截止时仍未返回';
    } else if (event.version !== snapshot) {
      slot.state = 'stale';
      slot.detail = '收到快照 ' + event.version + '，本轮使用 ' + snapshot;
    } else if (!event.finding || !event.source) {
      slot.state = 'unverified';
      slot.detail = '缺少结论或依据';
    } else {
      slot.state = 'valid';
      slot.detail = event.finding;
      slot.source = event.source;
    }
  }

  function stateAt(index) {
    const slots = new Map(agents.map(agent => [agent, { attempt: 1, state: 'pending' }]));
    const ignored = [];
    for (let step = 0; step <= index; step++) {
      for (const event of stages[step].events) {
        const reason = applyEvent(slots, event);
        if (reason && step === index) ignored.push(event.agent + ' 的第 ' + event.attempt + ' 次响应' + reason);
      }
    }
    return { slots, ignored };
  }

  const agentList = player.querySelector('.replay-agents');
  const controls = player.querySelector('.replay-controls');
  let current = 0;

  function textNode(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  function render() {
    const { slots, ignored } = stateAt(current);
    const stage = stages[current];
    const activeAgents = new Set(stage.events.map(event => event.agent));
    const counts = Object.fromEntries(Object.keys(labels).map(key => [key, 0]));
    const rows = [];
    for (const [agent, slot] of slots) {
      counts[slot.state]++;
      const row = document.createElement('li');
      row.dataset.agent = agent;
      row.dataset.attempt = slot.attempt;
      row.dataset.state = slot.state;
      if (current > 0 && activeAgents.has(agent)) row.classList.add('replay-active');
      const header = document.createElement('div');
      header.append(textNode('b', 'Agent ' + agent), textNode('span', labels[slot.state]));
      row.append(header, textNode('small', '第 ' + slot.attempt + ' 次请求'), textNode('p', slot.detail));
      if (slot.source) row.append(textNode('small', '依据 · ' + slot.source));
      rows.push(row);
    }
    const summary = ['有效 ' + counts.valid + '/' + agents.length];
    for (const key of ['stale', 'timeout', 'pending', 'unverified']) {
      if (counts[key]) summary.push(labels[key] + ' ' + counts[key]);
    }
    player.querySelector('[data-replay-notice]').textContent = ignored.length
      ? ignored.join('，') + '。均已忽略，保留首次接收的有效结果。'
      : stage.notice;
    player.querySelector('[data-replay-step]').textContent =
      '第 ' + (current + 1) + ' / ' + stages.length + ' 步 · ' + stage.title;
    player.querySelector('[data-replay-summary]').textContent = summary.join(' · ');
    agentList.replaceChildren(...rows);
    for (const button of controls.querySelectorAll('button')) {
      const unavailable = button.dataset.action === 'next' ? current === stages.length - 1 : current === 0;
      button.setAttribute('aria-disabled', String(unavailable));
    }
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const action = button.dataset.action;
    current = action === 'reset' ? 0 : current + (action === 'next' ? 1 : -1);
    render();
  });
  render();
  player.hidden = false;
})();
