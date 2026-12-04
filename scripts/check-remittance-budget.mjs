import test from 'node:test';
import assert from 'node:assert/strict';
import { hundredths, payout } from '../dist/archive/searateguide/budget.mjs';

test('read budgets in cents and permit conventional grouped and fullwidth input', () => {
  for (const text of ['1,000.50', '１０００．５０', ' 1000.5 ']) assert.equal(hundredths(text), 100050n);
  for (const text of ['', '1,00', '1e3', '12.345', '-15', '3,4.00']) assert.equal(hundredths(text), null);
  assert.equal(hundredths('9007199254740993.01'), 900719925474099301n);
});

test('fixed fees and different rates change which recipient gets more', () => {
  for (const [budget, expectedA, expectedB] of [
    [100000n, 447750n, 446576n], [158700n, 711900n, 711900n],
    [200000n, 897750n, 898576n], [1201n, 3155n, 5n]
  ]) {
    assert.equal(payout(budget, 500n, 450n), expectedA);
    assert.equal(payout(budget, 1200n, 452n), expectedB);
  }
});

test('round both positive amounts to a sen before comparing', () => {
  assert.equal(payout(1201n, 1200n, 449n), 4n);
  assert.equal(payout(1201n, 1200n, 450n), 5n);
  assert.equal(payout(1201n, 1200n, 451n), 5n);
});
