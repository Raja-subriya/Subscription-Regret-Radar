const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateRegretRisk } = require('../utils/riskCalculator');

test('marks cancelled subscription as Low risk', () => {
  const result = calculateRegretRisk({
    status: 'cancelled',
    planType: 'subscription',
    monthlyCost: 49.99,
    lastUsedDate: new Date(Date.now() - 30 * 86400000)
  });
  assert.equal(result.level, 'Low');
});

test('marks trial expiring within 2 days as High risk', () => {
  const result = calculateRegretRisk({
    status: 'active',
    planType: 'trial',
    monthlyCost: 59.99,
    trialEndDate: new Date(Date.now() + 2 * 86400000),
    lastUsedDate: new Date()
  });
  assert.equal(result.level, 'High');
});

test('marks subscription unused for 20+ days as High risk', () => {
  const result = calculateRegretRisk({
    status: 'active',
    planType: 'subscription',
    monthlyCost: 22.99,
    lastUsedDate: new Date(Date.now() - 25 * 86400000)
  });
  assert.equal(result.level, 'High');
});

test('marks recently used low-cost subscription as Low risk', () => {
  const result = calculateRegretRisk({
    status: 'active',
    planType: 'subscription',
    monthlyCost: 9.99,
    lastUsedDate: new Date()
  });
  assert.equal(result.level, 'Low');
});