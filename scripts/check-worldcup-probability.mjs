import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { evaluateProbabilities } from './worldcup-probability.mjs';

const columns = 'date,team1,team2,team1_score,team2_score,win,draw,loss';
function snapshot(...rows) {
  return [columns, ...rows.map(row => row.join(','))].join('\n');
}
function match(team, probabilities, scores = [1, 0]) {
  return ['2026-06-11', team, 'Mexico', ...scores, ...probabilities];
}

test('uses left-closed bins and includes 100% in the last bin', () => {
  const values = [0, 0.199999, '20%', 0.4, 0.6, 0.8, 1];
  const rows = values.map((value, i) => {
    const raw = value === '20%' ? [value, '30%', '50%'] : [value, 1 - value, 0];
    return match('Team ' + i, raw);
  });
  const { bins } = evaluateProbabilities(snapshot(...rows));
  assert.deepEqual(bins.map(bin => bin.count), [2, 1, 1, 1, 2]);
  assert.deepEqual(bins[1].matches.map(row => row.probability), [0.2]);
  assert.deepEqual(bins[4].matches.map(row => row.probability), [0.8, 1]);
});

test('partitions missing scores and missing probabilities; a draw is not a first-team win', () => {
  const complete = [0.49, 0.3, 0.21];
  const rows = [match('Alpha', complete, [1, 1]), match('Beta', complete), match('Gamma', ['NA', 'NA', 'NA']),
    match('Delta', complete, ['NA', 'NA']), match('Epsilon', ['NA', 'NA', 'NA'], ['NA', 'NA'])];
  const r = evaluateProbabilities(snapshot(...rows));
  assert.deepEqual([r.total, r.scored, r.missingScore, r.missingProbability, r.included], [5, 3, 2, 1, 2]);
  assert.deepEqual([r.bins[2].wins, r.bins[2].meanProbability, r.bins[2].observedRate], [1, 0.49, 0.5]);
  assert.deepEqual([r.bins[0].meanProbability, r.bins[0].observedRate], [null, null]);
});

test('rejects incomplete, duplicate and invalid inputs; preserves the raw win probability', () => {
  const rows = [match('Algeria', [0.3999, 0.3, 0.299]), match('Egypt', [0.6, 0.2, 0.2])];
  assert.deepEqual(evaluateProbabilities(snapshot(...rows)).bins[1].matches.map(m => m.probability), [0.3999]);
  assert.throws(() => evaluateProbabilities(snapshot(rows[0], rows[0])), /Duplicate/);
  for (const invalid of [
    match('Algeria', ['NA', 0.5, 0.5]), match('Algeria', [0.4, 0.3, 0.3], ['NA', 0]),
    match('Algeria', [1.1, 0, 0]), match('Algeria', [0.4, 0.4, 0.4]), match('Algeria', [40, 30, 30])
  ]) assert.throws(() => evaluateProbabilities(snapshot(invalid)), /World Cup/);
});

test('checked-in match lists reproduce the December 4 source snapshot', async () => {
  const csv = await readFile(new URL('../src/worldcup-probability.csv', import.meta.url), 'utf8');
  const r = evaluateProbabilities(csv);
  assert.deepEqual([r.total, r.scored, r.included, r.missingProbability, r.missingScore], [104, 103, 85, 18, 1]);
  assert.deepEqual(r.bins.map(bin => [bin.count, bin.wins]), [[16, 0], [25, 11], [21, 15], [20, 14], [3, 2]]);
  for (const bin of r.bins) {
    assert.equal(bin.matches.length, bin.count);
    assert.equal(bin.matches.filter(m => m.score1 > m.score2).length, bin.wins);
    assert.ok(bin.matches.every(m => m.probability >= bin.lower &&
      (m.probability < bin.upper || (bin.upper === 1 && m.probability === 1))));
  }
});
