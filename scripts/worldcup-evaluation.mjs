// Rebuild the table and downloadable evidence from the same reviewed match records.
export function evaluateReviews({ source, reviews }) {
  const totals = { matches: 0, hits: 0, misses: 0, hitExact: 0, hitOther: 0, missExact: 0, missOther: 0 };
  const seen = new Set();
  const lines = [['日期', '球队一', '球队二', '球队一进球', '球队二进球', '方向判定', '比分误差（球）', '单场复盘']];
  let errorSum = 0;
  for (const { match, home, away, score, hit, error } of reviews) {
    if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(match) || seen.has(match)
      || ![home, away].every(team => typeof team === 'string' && team.trim() && !/^[=+@-]/.test(team))
      || !Array.isArray(score) || score.length !== 2 || !score.every(n => Number.isInteger(n) && n >= 0)
      || typeof hit !== 'boolean' || !Number.isInteger(error) || error < 0) {
      throw new Error('Invalid or duplicate World Cup review: ' + match);
    }
    seen.add(match);
    totals.matches++;
    if (hit) {
      totals.hits++;
      if (error === 0) totals.hitExact++;
      else totals.hitOther++;
    } else {
      totals.misses++;
      if (error === 0) totals.missExact++;
      else totals.missOther++;
    }
    errorSum += error;
    lines.push([match.slice(0, 10), home, away, ...score, hit ? '命中' : '未命中', error,
      new URL(match + '.html', source).href]);
  }
  if (!totals.matches) throw new Error('Missing World Cup match reviews');
  totals.averageScoreError = errorSum / totals.matches;
  // Use a UTF-8 signature for spreadsheet readers, with separate numeric goal columns.
  const csv = '\uFEFF' + lines.map(row =>
    row.map(field => '"' + String(field).replaceAll('"', '""') + '"').join(',')
  ).join('\r\n') + '\r\n';
  return { totals, csv };
}
