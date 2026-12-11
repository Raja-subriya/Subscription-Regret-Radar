const DAY_IN_MS = 1000 * 60 * 60 * 24;

function diffDaysFromNow(dateValue, now = new Date()) {
  if (!dateValue) return null;
  const target = new Date(dateValue);
  if (Number.isNaN(target.getTime())) return null;
  return Math.floor((target.getTime() - now.getTime()) / DAY_IN_MS);
}

function daysSince(dateValue, now = new Date()) {
  if (!dateValue) return null;
  const past = new Date(dateValue);
  if (Number.isNaN(past.getTime())) return null;
  return Math.max(0, Math.floor((now.getTime() - past.getTime()) / DAY_IN_MS));
}

function calculateRegretRisk(subscription, now = new Date()) {
  if (subscription.status !== 'active') {
    return {
      level: 'Low',
      score: 10,
      reason: `Status is ${subscription.status}`
    };
  }

  const unusedDays = daysSince(subscription.lastUsedDate, now) ?? 0;
  const cost = Number(subscription.monthlyCost) || 0;
  const daysToTrialEnd =
    subscription.planType === 'trial'
      ? diffDaysFromNow(subscription.trialEndDate, now)
      : null;

  if (daysToTrialEnd !== null && daysToTrialEnd <= 3) {
    return {
      level: 'High',
      score: 90,
      reason:
        daysToTrialEnd < 0
          ? 'Free trial has already passed its end date'
          : `Free trial ends in ${daysToTrialEnd} day(s)`
    };
  }

  if (cost >= 15 && unusedDays >= 14) {
    return {
      level: 'High',
      score: 85,
      reason: `$${cost}/mo item unused for ${unusedDays} days`
    };
  }

  if (unusedDays >= 21 || (cost > 0 && unusedDays >= 7)) {
    return {
      level: 'Medium',
      score: 55,
      reason: `Unused for ${unusedDays} days`
    };
  }

  return {
    level: 'Low',
    score: 20,
    reason: `Used recently (${unusedDays} day(s) ago)`
  };
}

module.exports = {
  calculateRegretRisk,
  daysSince,
  diffDaysFromNow
};