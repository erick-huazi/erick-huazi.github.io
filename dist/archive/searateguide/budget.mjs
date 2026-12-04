// Fees and rates come from the same cells a reader sees in the fixed example.
export function hundredths(text) {
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/.exec(text.normalize('NFKC').trim());
  if (!match) return null;
  return BigInt(match[1].replaceAll(',', '')) * 100n + BigInt((match[2] || '').padEnd(2, '0'));
}

const wholeNumber = new Intl.NumberFormat('en-US');
function formatAmount(cents) {
  return wholeNumber.format(cents / 100n) + '.' + String(cents % 100n).padStart(2, '0');
}

// Positive payouts are rounded half up to the nearest MYR sen.
export function payout(budget, fee, rate) {
  return ((budget - fee) * rate + 50n) / 100n;
}

function rowValues(field) {
  return Array.from(document.querySelectorAll('#quote-table tr[data-field="' + field + '"] td'),
    cell => hundredths(cell.firstChild.textContent));
}

function enableBudgetComparison() {
  const panel = document.querySelector('#budget-explorer');
  const fees = rowValues('fee');
  const rates = rowValues('rate');
  if (!panel || fees.length !== 2 || rates.length !== 2 || [...fees, ...rates].includes(null)) return;
  const minimum = fees[0] > fees[1] ? fees[0] : fees[1];
  const input = panel.querySelector('input');
  const result = panel.querySelector('output');
  input.addEventListener('input', () => {
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    result.textContent = '';
  });
  input.addEventListener('invalid', () => {
    input.setAttribute('aria-invalid', 'true');
    result.textContent = '';
  });
  panel.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const budget = hundredths(input.value);
    if (budget === null || budget <= minimum) {
      input.setCustomValidity('请输入大于 ' + formatAmount(minimum) + ' 美元的金额，最多两位小数。');
      input.reportValidity();
      return;
    }
    const [a, b] = fees.map((fee, i) => payout(budget, fee, rates[i]));
    const lead = a === b ? '两种方案的到账金额相同。' :
      '方案 ' + (a > b ? 'A' : 'B') + ' 多到账 ' + formatAmount(a > b ? a - b : b - a) + ' MYR。';
    result.textContent = '按 ' + formatAmount(budget) + ' USD 计算，方案 A 到账 ' +
      formatAmount(a) + ' MYR，方案 B 到账 ' + formatAmount(b) + ' MYR。' + lead;
  });
  panel.hidden = false;
}

if (typeof document !== 'undefined') enableBudgetComparison();
