const formatCount = new Intl.NumberFormat('zh-CN');
const queryLabels = { brand: '品牌优惠码', seasonal: '季节指南', longtail: '细分问题' };

function readQuery(row) {
  const counts = {};
  for (const period of ['previous', 'current']) {
    const cell = row.querySelector('[data-period="' + period + '"]');
    if (!cell) return null;
    counts[period] = {};
    for (const metric of ['clicks', 'impressions']) {
      const raw = cell.querySelector('[data-metric="' + metric + '"]')?.getAttribute('value');
      if (!/^\d+$/.test(raw ?? '')) return null;
      counts[period][metric] = Number(raw);
    }
  }
  return { id: row.dataset.queryId, ...counts };
}

function summarize(selection, period) {
  let clicks = 0, impressions = 0;
  for (const row of selection) {
    clicks += row[period].clicks;
    impressions += row[period].impressions;
  }
  const rate = impressions ? clicks * 100 / impressions : null;
  return { clicks, impressions, rate };
}

function describePeriod(label, period) {
  const text = document.createElement('span');
  const value = document.createElement('strong');
  value.textContent = period.rate === null ? '无曝光' : period.rate.toFixed(2) + '%';
  const counts = document.createElement('small');
  const clicks = document.createElement('span');
  clicks.textContent = formatCount.format(period.clicks) + ' 次点击';
  const impressions = document.createElement('span');
  impressions.textContent = formatCount.format(period.impressions) + ' 次曝光';
  counts.append(clicks, ' / ', impressions);
  text.append(label, value, counts);
  return text;
}

function enableMix() {
  const panel = document.querySelector('#query-mix');
  const rows = Array.from(document.querySelectorAll('#query-table tbody tr[data-query-id]'), readQuery);
  if (!panel || !rows.length || rows.some(row => !row)) return;
  const controls = panel.querySelector('[data-mix-controls]');
  const result = panel.querySelector('[data-mix-result]');
  const fieldset = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = '选择查询，用总点击除以总曝光';
  fieldset.append(legend);
  const options = rows.map(row => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = true;
    input.value = row.id;
    label.append(input, queryLabels[row.id] || row.id);
    fieldset.append(label);
    return input;
  });
  controls.append(fieldset);

  function update() {
    const selection = rows.filter((_, i) => options[i].checked);
    if (!selection.length) {
      result.textContent = '选中至少一项查询，即可比较前后两个周期。';
      return;
    }
    const before = summarize(selection, 'previous');
    const after = summarize(selection, 'current');
    const verdict = document.createElement('span');
    verdict.className = 'mix-verdict';
    if (before.rate === null || after.rate === null) {
      verdict.textContent = '有一期没有曝光，无法计算点击率的百分点变化。';
    } else {
      const delta = after.rate - before.rate;
      verdict.textContent = delta === 0 ? '所选查询的合计点击率持平。' :
        '所选查询的合计点击率' + (delta > 0 ? '上升 ' : '下降 ') + Math.abs(delta).toFixed(2) + ' 个百分点。';
    }
    result.replaceChildren(describePeriod('前 28 天', before), describePeriod('后 28 天', after), verdict);
  }
  fieldset.addEventListener('change', update);
  update();
  panel.hidden = false;
}
enableMix();
