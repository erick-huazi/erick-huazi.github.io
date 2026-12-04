// Snapshot of the product CSV's eight evaluation fields, in their original units.
const columns = 'date,team1,team2,team1_score,team2_score,win,draw,loss';
export const probabilitySource = 'https://worldcupaiforecast.com/predictions/game_predictions.csv';
export const probabilityDownload = '/assets/worldcup-probability.csv';
const snapshotDate = '2026-12-04';

// Each record in this eight-column projection occupies one line. Handle quoted
// team names and escaped quotes; reject unfinished fields and stray delimiters.
function fields(line) {
  const token = /(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/gy;
  const result = [];
  do {
    const match = token.exec(line);
    if (!match) throw new Error('Malformed World Cup probability CSV record');
    result.push(match[1] === undefined ? match[2] : match[1].replaceAll('""', '"'));
    if (match[3] !== ',') break;
  } while (true);
  if (result.length !== 8) throw new Error('Expected eight World Cup probability columns');
  return result;
}

function parseProbability(raw) {
  if (raw === 'NA') return null;
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i.test(raw)) throw new Error('Invalid World Cup probability');
  const value = raw.endsWith('%') ? Number(raw.slice(0, -1)) / 100 : Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('World Cup probability outside [0,1]');
  return value;
}

function parseScore(raw) {
  if (raw === 'NA') return null;
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) throw new Error('Invalid World Cup score');
  return Number(raw);
}

export function evaluateProbabilities(csv) {
  const lines = csv.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  if (lines.shift() !== columns || !lines.length) throw new Error('Missing World Cup probability snapshot');
  const seen = new Set();
  const bins = Array.from({ length: 5 }, (_, index) => ({
    lower: index / 5, upper: (index + 1) / 5, matches: []
  }));
  let missingScore = 0;
  let missingProbability = 0;
  for (const line of lines) {
    const [date, team1, team2, rawScore1, rawScore2, ...rawProbabilities] = fields(line);
    const parsedDate = new Date(date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date || team1 === team2 ||
        ![team1, team2].every(team => team && team === team.trim() && !/^[=+@-]|[\x00-\x1f]/.test(team))) {
      throw new Error('Invalid World Cup fixture: ' + line);
    }
    const key = JSON.stringify([date, ...[team1, team2].sort()]);
    if (seen.has(key)) throw new Error('Duplicate World Cup fixture: ' + key);
    seen.add(key);
    const score1 = parseScore(rawScore1);
    const score2 = parseScore(rawScore2);
    const probabilities = rawProbabilities.map(parseProbability);
    const missing = probabilities.filter(value => value === null).length;
    if ((score1 === null) !== (score2 === null) || (missing !== 0 && missing !== 3)) {
      throw new Error('Partial World Cup score or probability triplet: ' + key);
    }
    // The original three outcomes can sum to 0.99874. Tolerate 0.2 percentage
    // points of drift; the win probability used for binning is never rescaled.
    if (missing === 0 && Math.abs(probabilities.reduce((sum, value) => sum + value, 0) - 1) > 0.002) {
      throw new Error('World Cup probability triplet does not add up: ' + key);
    }
    if (score1 === null) {
      missingScore++;
      continue;
    }
    if (missing === 3) {
      missingProbability++;
      continue;
    }
    const probability = probabilities[0];
    const bin = bins[Math.min(4, Math.floor(probability * 5))];
    bin.matches.push({ date, team1, team2, score1, score2, probability });
  }
  const scored = lines.length - missingScore;
  return {
    source: probabilitySource, download: probabilityDownload, checked: snapshotDate,
    total: lines.length, scored, included: scored - missingProbability, missingProbability, missingScore,
    bins: bins.map(bin => {
      const count = bin.matches.length;
      const wins = bin.matches.filter(match => match.score1 > match.score2).length;
      const sum = bin.matches.reduce((total, match) => total + match.probability, 0);
      return { ...bin, count, wins, meanProbability: count ? sum / count : null, observedRate: count ? wins / count : null };
    })
  };
}
