import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/subscriptions';

const CURRENCIES = {
  USD: { symbol: '$', rate: 1, label: 'USD ($)' },
  INR: { symbol: '₹', rate: 84, label: 'INR (₹)' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' }
};

const initialForm = {
  name: '',
  category: 'Streaming',
  planType: 'subscription',
  monthlyCost: '',
  monthlyUses: 1,
  trialEndDate: '',
  lastUsedDate: new Date().toISOString().slice(0, 10),
  status: 'active',
  notes: ''
};

const RISK_STYLES = {
  High: { bg: '#fef2f2', border: '#fecaca', badgeBg: '#dc2626', badgeText: '#ffffff' },
  Medium: { bg: '#fffbeb', border: '#fde68a', badgeBg: '#d97706', badgeText: '#ffffff' },
  Low: { bg: '#f0fdf4', border: '#bbf7d0', badgeBg: '#16a34a', badgeText: '#ffffff' }
};

const SAMPLE_PLANS = [
  {
    name: 'Adobe Creative Cloud',
    category: 'Design',
    planType: 'trial',
    monthlyCost: 59.99,
    monthlyUses: 1,
    trialEndDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    lastUsedDate: new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10),
    status: 'active',
    notes: 'Trial ends in 2 days — decide before auto-charge'
  },
  {
    name: 'Netflix 4K',
    category: 'Streaming',
    planType: 'subscription',
    monthlyCost: 22.99,
    monthlyUses: 1,
    trialEndDate: null,
    lastUsedDate: new Date(Date.now() - 18 * 86400000).toISOString().slice(0, 10),
    status: 'active',
    notes: 'Barely watched this month'
  },
  {
    name: 'Disney+ Bundle',
    category: 'Streaming',
    planType: 'subscription',
    monthlyCost: 18.99,
    monthlyUses: 2,
    trialEndDate: null,
    lastUsedDate: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10),
    status: 'active',
    notes: 'Overlaps with Netflix streaming budget'
  },
  {
    name: 'Spotify Duo',
    category: 'Music',
    planType: 'subscription',
    monthlyCost: 14.99,
    monthlyUses: 22,
    trialEndDate: null,
    lastUsedDate: new Date().toISOString().slice(0, 10),
    status: 'active',
    notes: 'Used daily during commute'
  }
];

function getCancelStrategy(item, costPerUse) {
  const cat = (item.category || '').toLowerCase();
  if (item.planType === 'trial') {
    return 'Trial Action Plan: Cancel at least 24 hours before trial end. Many platforms (Adobe, LinkedIn, Amazon) still let you keep access until the trial period expires.';
  }
  if (costPerUse > 10) {
    return `High Cost-Per-Use Alert ($${costPerUse.toFixed(2)}/use): Pause membership for 30 days or switch to pay-as-you-go until your usage increases.`;
  }
  if (cat.includes('stream') || cat.includes('music')) {
    return 'Rotation Strategy: Cancel now and binge-watch/listen in 2 months—rotating 1 streaming service at a time saves up to 65% annually.';
  }
  if (cat.includes('design') || cat.includes('ai') || cat.includes('software')) {
    return 'Retention Discount Tip: Click "Cancel" in account settings—most SaaS tools automatically offer a 30–50% retention discount for 3 months.';
  }
  return 'Downgrade Audit: Check if a free tier or annual plan cuts your effective monthly cost by 20–40%.';
}

function downloadICSReminder(item) {
  const baseDate = item.trialEndDate ? new Date(item.trialEndDate) : new Date(Date.now() + 2 * 86400000);
  const reminderDate = new Date(baseDate.getTime() - 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  const formatICSDate = (d) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T090000Z`;

  const dtStart = formatICSDate(reminderDate);
  const dtEnd = formatICSDate(new Date(reminderDate.getTime() + 3600000));

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RegretRadar//SubscriptionAlert//EN',
    'BEGIN:VEVENT',
    `UID:${item._id || Date.now()}@regretradar`,
    `DTSTAMP:${formatICSDate(new Date())}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:Cancel or Review ${item.name} ($${item.monthlyCost}/mo)`,
    `DESCRIPTION:Regret Radar Reminder: Your ${item.planType} for ${item.name} (${item.category}) is coming up for renewal/expiration. Review usage before getting billed!`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${item.name.replace(/\s+/g, '_')}_Reminder.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [summary, setSummary] = useState({
    activeCount: 0,
    highRiskCount: 0,
    activeMonthlySpend: 0
  });
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('RISK');
  const [currency, setCurrency] = useState('USD');
  const [localUses, setLocalUses] = useState({});
  const [openTipId, setOpenTipId] = useState(null);
  const [simulateCutHighRisk, setSimulateCutHighRisk] = useState(false);
  const [loading, setLoading] = useState(true);
  const [slowWakeup, setSlowWakeup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const activeCurr = CURRENCIES[currency];

  function formatMoney(usdAmount) {
    const converted = Number(usdAmount || 0) * activeCurr.rate;
    return `${activeCurr.symbol}${converted.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  async function loadSubscriptions() {
    const wakeTimer = setTimeout(() => setSlowWakeup(true), 2500);
    try {
      setError('');
      const res = await fetch(API_URL);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load subscriptions');
      setSubscriptions(json.data || []);
      setSummary(
        json.summary || { activeCount: 0, highRiskCount: 0, activeMonthlySpend: 0 }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      clearTimeout(wakeTimer);
      setSlowWakeup(false);
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubscriptions();
  }, []);

  function getUses(item) {
    if (localUses[item._id] !== undefined) return localUses[item._id];
    if (item.monthlyUses !== undefined && item.monthlyUses !== null) return item.monthlyUses;
    return 1;
  }

  function startEdit(item) {
    setEditingId(item._id);
    setForm({
      name: item.name || '',
      category: item.category || 'Streaming',
      planType: item.planType || 'subscription',
      monthlyCost: item.monthlyCost ?? '',
      monthlyUses: getUses(item),
      trialEndDate: item.trialEndDate ? item.trialEndDate.slice(0, 10) : '',
      lastUsedDate: item.lastUsedDate
        ? item.lastUsedDate.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      status: item.status || 'active',
      notes: item.notes || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({
      ...initialForm,
      lastUsedDate: new Date().toISOString().slice(0, 10)
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setBusy(true);
      setError('');
      const payload = {
        ...form,
        monthlyCost: Number(form.monthlyCost),
        monthlyUses: Number(form.monthlyUses || 1),
        trialEndDate: form.planType === 'trial' && form.trialEndDate ? form.trialEndDate : null
      };

      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.details?.join(', ') || json.error || 'Save failed');
      }

      if (editingId) {
        setLocalUses((prev) => ({ ...prev, [editingId]: Number(form.monthlyUses || 1) }));
      }

      showToast(editingId ? `Updated "${form.name}"` : `Added "${form.name}" to Radar`);
      cancelEdit();
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickUpdate(id, updates, successMsg) {
    try {
      setError('');
      const res = await fetch(`${API_URL}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      if (successMsg) showToast(successMsg);
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleIncrementUse(item) {
    const nextUses = getUses(item) + 1;
    setLocalUses((prev) => ({ ...prev, [item._id]: nextUses }));
    await handleQuickUpdate(
      item._id,
      {
        lastUsedDate: new Date().toISOString().slice(0, 10),
        monthlyUses: nextUses,
        status: 'active'
      },
      `Logged use #${nextUses} for "${item.name}"`
    );
  }

  async function handleDelete(id, name) {
    try {
      setError('');
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Delete failed');
      if (editingId === id) cancelEdit();
      showToast(`Deleted "${name}"`);
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLoadSamples() {
    try {
      setBusy(true);
      setError('');
      for (const sample of SAMPLE_PLANS) {
        await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sample)
        });
      }
      showToast('Added 4 sample plans (including category overlap)');
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleExportCSV() {
    const headers = ['Name', 'Category', 'Type', 'Status', 'Monthly Cost (USD)', 'Uses/Mo', 'Cost/Use (USD)', 'Risk Level', 'Risk Reason', 'Notes'];
    const rows = subscriptions.map((item) => {
      const uses = getUses(item);
      const cpu = uses > 0 ? (Number(item.monthlyCost) / uses).toFixed(2) : item.monthlyCost;
      return [
        `"${(item.name || '').replace(/"/g, '""')}"`,
        `"${(item.category || '').replace(/"/g, '""')}"`,
        item.planType,
        item.status,
        item.monthlyCost,
        uses,
        cpu,
        item.regretRisk?.level || 'N/A',
        `"${(item.regretRisk?.reason || '').replace(/"/g, '""')}"`,
        `"${(item.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Regret_Radar_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported CSV Regret Report');
  }

  const activeItems = subscriptions.filter((item) => item.status === 'active');

  // 7-Day Trial Expiration Radar
  const nowMs = Date.now();
  const upcomingTrials = activeItems
    .filter((item) => item.planType === 'trial' && item.trialEndDate)
    .map((item) => {
      const daysLeft = Math.ceil((new Date(item.trialEndDate).getTime() - nowMs) / 86400000);
      return { ...item, daysLeft };
    })
    .filter((item) => item.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const upcomingTrialExposure = upcomingTrials.reduce(
    (sum, item) => sum + Number(item.monthlyCost || 0),
    0
  );

  // What-If Regret Simulator calculations
  const highRiskActiveItems = activeItems.filter((item) => item.regretRisk?.level === 'High');
  const highRiskMonthlyWaste = highRiskActiveItems.reduce(
    (sum, item) => sum + Number(item.monthlyCost || 0),
    0
  );

  const effectiveMonthlySpend = simulateCutHighRisk
    ? Math.max(0, Number(summary.activeMonthlySpend || 0) - highRiskMonthlyWaste)
    : Number(summary.activeMonthlySpend || 0);

  const cancelledMonthlyTotal = subscriptions
    .filter((item) => item.status === 'cancelled')
    .reduce((sum, item) => sum + Number(item.monthlyCost || 0), 0);
  const annualMoneySaved = (cancelledMonthlyTotal + (simulateCutHighRisk ? highRiskMonthlyWaste : 0)) * 12;

  // Category totals & overlap detection
  const categoryTotals = activeItems.reduce((acc, item) => {
    const cat = item.category || 'Other';
    acc[cat] = (acc[cat] || 0) + Number(item.monthlyCost || 0);
    return acc;
  }, {});

  const categoryCounts = activeItems.reduce((acc, item) => {
    const key = (item.category || 'Other').trim().toLowerCase();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const categoryEntries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const maxCategorySpend = categoryEntries.length > 0 ? categoryEntries[0][1] : 1;

  const riskRank = { High: 3, Medium: 2, Low: 1 };

  const visibleItems = subscriptions
    .filter((item) => (filterRisk === 'ALL' ? true : item.regretRisk?.level === filterRisk))
    .filter((item) => (filterStatus === 'ALL' ? true : item.status === filterStatus))
    .filter((item) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.name?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.notes?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'RISK') {
        return (riskRank[b.regretRisk?.level] || 0) - (riskRank[a.regretRisk?.level] || 0);
      }
      if (sortBy === 'COST') {
        return Number(b.monthlyCost || 0) - Number(a.monthlyCost || 0);
      }
      if (sortBy === 'CPU') {
        const cpuA = Number(a.monthlyCost || 0) / Math.max(1, getUses(a));
        const cpuB = Number(b.monthlyCost || 0) / Math.max(1, getUses(b));
        return cpuB - cpuA;
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  const yearlyProjection = effectiveMonthlySpend * 12;

  return (
    <main style={{ maxWidth: 1050, margin: '2rem auto', padding: '0 1rem', fontFamily: 'system-ui, -apple-system, sans-serif', color: '#18181b' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem' }}>Trial & Subscription Regret Radar</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#52525b' }}>
            Spot unused trials, track cost-per-use, and cancel subscriptions before regret sets in.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Currency Switcher"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            style={{ padding: '0.55rem 0.75rem', borderRadius: 8, border: '1px solid #d4d4d8', background: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            {Object.entries(CURRENCIES).map(([code, info]) => (
              <option key={code} value={code}>{info.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={subscriptions.length === 0}
            style={{ padding: '0.55rem 0.85rem', borderRadius: 8, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
          >
            ↓ Export CSV
          </button>

          <button
            type="button"
            onClick={handleLoadSamples}
            disabled={busy}
            style={{ padding: '0.55rem 0.9rem', borderRadius: 8, border: 'none', background: '#18181b', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
          >
            + Load Sample Plans
          </button>
        </div>
      </header>

      {toast && (
        <div style={{ background: '#18181b', color: '#fff', padding: '0.65rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.9rem' }}>
          ✓ {toast}
        </div>
      )}

      {/* Next 7 Days Urgent Trial Countdown Banner */}
      {upcomingTrials.length > 0 && (
        <section style={{ border: '1px solid #f59e0b', background: '#fffbeb', borderRadius: 12, padding: '0.95rem 1.1rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <strong style={{ color: '#92400e', fontSize: '0.96rem' }}>
              ⏰ Next 7 Days Auto-Charge Radar ({upcomingTrials.length} {upcomingTrials.length === 1 ? 'trial' : 'trials'} expiring soon)
            </strong>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#b45309' }}>
              At Risk This Week: {formatMoney(upcomingTrialExposure)}/mo
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {upcomingTrials.map((trial) => (
              <div
                key={trial._id}
                style={{ background: '#ffffff', border: '1px solid #fde68a', borderRadius: 8, padding: '0.45rem 0.75rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <strong>{trial.name}</strong>
                <span style={{ color: '#dc2626', fontWeight: 700 }}>
                  {trial.daysLeft <= 0 ? 'Expires today!' : `Ends in ${trial.daysLeft}d`}
                </span>
                <span style={{ color: '#52525b' }}>({formatMoney(trial.monthlyCost)}/mo)</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* What-If Regret Savings Simulator Bar */}
      {highRiskActiveItems.length > 0 && (
        <section style={{ border: '1px solid #dbeafe', background: '#eff6ff', borderRadius: 12, padding: '0.85rem 1.1rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.9rem', color: '#1e3a8a' }}>
            <strong>💡 Regret Simulator:</strong> Cutting your <strong>{highRiskActiveItems.length} High-Risk</strong> {highRiskActiveItems.length === 1 ? 'plan' : 'plans'} frees up{' '}
            <strong>{formatMoney(highRiskMonthlyWaste)}/mo</strong> (<strong>{formatMoney(highRiskMonthlyWaste * 12)}/yr</strong>).
          </div>
          <button
            type="button"
            onClick={() => setSimulateCutHighRisk((prev) => !prev)}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: 8,
              border: '1px solid #2563eb',
              background: simulateCutHighRisk ? '#2563eb' : '#ffffff',
              color: simulateCutHighRisk ? '#ffffff' : '#2563eb',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.85rem'
            }}
          >
            {simulateCutHighRisk ? '✓ Simulating Savings (Reset)' : 'Simulate Cancelling High-Risk'}
          </button>
        </section>
      )}

      {/* 5 KPI Summary Cards */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem', marginBottom: '1.5rem' }}>
        <div style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem', background: '#fff' }}>
          <div style={{ fontSize: '0.82rem', color: '#52525b' }}>Active Plans</div>
          <strong style={{ fontSize: '1.65rem' }}>
            {simulateCutHighRisk ? Math.max(0, summary.activeCount - highRiskActiveItems.length) : summary.activeCount}
          </strong>
        </div>

        <div style={{ border: '1px solid #fecaca', borderRadius: 12, padding: '1rem', background: '#fef2f2' }}>
          <div style={{ fontSize: '0.82rem', color: '#991b1b' }}>High Regret Risk</div>
          <strong style={{ fontSize: '1.65rem', color: '#dc2626' }}>
            {simulateCutHighRisk ? 0 : summary.highRiskCount}
          </strong>
        </div>

        <div style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem', background: '#fff' }}>
          <div style={{ fontSize: '0.82rem', color: '#52525b' }}>
            {simulateCutHighRisk ? 'Simulated Monthly Spend' : 'Active Monthly Spend'}
          </div>
          <strong style={{ fontSize: '1.65rem' }}>{formatMoney(effectiveMonthlySpend)}</strong>
        </div>

        <div style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem', background: '#fff' }}>
          <div style={{ fontSize: '0.82rem', color: '#52525b' }}>Projected Yearly Spend</div>
          <strong style={{ fontSize: '1.65rem', color: '#2563eb' }}>{formatMoney(yearlyProjection)}</strong>
        </div>

        <div style={{ border: '1px solid #bbf7d0', borderRadius: 12, padding: '1rem', background: '#f0fdf4' }}>
          <div style={{ fontSize: '0.82rem', color: '#166534' }}>
            {simulateCutHighRisk ? 'Simulated Annual Savings' : 'Annual Money Saved'}
          </div>
          <strong style={{ fontSize: '1.65rem', color: '#16a34a' }}>{formatMoney(annualMoneySaved)}</strong>
        </div>
      </section>

      {/* Category Spend Visual Breakdown */}
      {categoryEntries.length > 0 && (
        <section style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem 1.1rem', background: '#fff', marginBottom: '1.5rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '0.75rem' }}>
            Active Monthly Spend by Category
          </div>
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {categoryEntries.map(([cat, amount]) => {
              const pct = Math.max(6, Math.round((amount / maxCategorySpend) * 100));
              return (
                <div key={cat} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 110px', alignItems: 'center', gap: '0.75rem', fontSize: '0.86rem' }}>
                  <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cat}</span>
                  <div style={{ background: '#f4f4f5', borderRadius: 999, height: 10, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: '#2563eb', borderRadius: 999 }} />
                  </div>
                  <span style={{ textAlign: 'right', fontWeight: 600 }}>{formatMoney(amount)}/mo</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          marginBottom: '1.5rem',
          border: editingId ? '2px solid #2563eb' : '1px solid #e4e4e7',
          borderRadius: 12,
          padding: '1.1rem',
          background: '#fafafa'
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.95rem' }}>
          {editingId ? `Editing: ${form.name}` : 'Add New Trial or Subscription'}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.75rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Service Name *</label>
            <input
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              placeholder="e.g. Figma"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Category *</label>
            <input
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              placeholder="e.g. AI, Design, Streaming"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Plan Type</label>
            <select
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              value={form.planType}
              onChange={(e) => setForm({ ...form, planType: e.target.value })}
            >
              <option value="subscription">Subscription</option>
              <option value="trial">Free Trial</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Monthly Cost (USD) *</label>
            <input
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              type="number"
              min="0"
              step="0.01"
              placeholder="15.00"
              value={form.monthlyCost}
              onChange={(e) => setForm({ ...form, monthlyCost: e.target.value })}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Uses This Month</label>
            <input
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              type="number"
              min="0"
              value={form.monthlyUses}
              onChange={(e) => setForm({ ...form, monthlyUses: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Last Used Date *</label>
            <input
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              type="date"
              value={form.lastUsedDate}
              onChange={(e) => setForm({ ...form, lastUsedDate: e.target.value })}
              required
            />
          </div>

          {form.planType === 'trial' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Trial End Date</label>
              <input
                style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
                type="date"
                value={form.trialEndDate}
                onChange={(e) => setForm({ ...form, trialEndDate: e.target.value })}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Notes</label>
            <input
              style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #d4d4d8', boxSizing: 'border-box' }}
              placeholder="Optional reminder..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.9rem' }}>
          <button
            type="submit"
            disabled={busy}
            style={{ padding: '0.55rem 1.1rem', borderRadius: 6, border: 'none', background: '#18181b', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            {editingId ? 'Save Changes' : 'Add to Radar'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              style={{ padding: '0.55rem 1rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer' }}
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Filters, Search & Sort Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {['ALL', 'High', 'Medium', 'Low'].map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setFilterRisk(level)}
              style={{
                padding: '0.4rem 0.75rem',
                borderRadius: 999,
                border: '1px solid #d4d4d8',
                background: filterRisk === level ? '#18181b' : '#fff',
                color: filterRisk === level ? '#fff' : '#18181b',
                fontWeight: filterRisk === level ? 600 : 400,
                cursor: 'pointer'
              }}
            >
              {level === 'ALL' ? 'All Risks' : `${level} Risk`}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            placeholder="Search service or note..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8' }}
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ padding: '0.45rem 0.6rem', borderRadius: 6, border: '1px solid #d4d4d8' }}
          >
            <option value="ALL">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="cancelled">Cancelled Only</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{ padding: '0.45rem 0.6rem', borderRadius: 6, border: '1px solid #d4d4d8' }}
          >
            <option value="RISK">Sort: Highest Risk</option>
            <option value="COST">Sort: Highest Cost</option>
            <option value="CPU">Sort: Worst Cost/Use</option>
            <option value="NEWEST">Sort: Newest</option>
          </select>
        </div>
      </div>

      {error && (
        <p style={{ color: '#b91c1c', background: '#fef2f2', padding: '0.75rem', borderRadius: 8 }}>
          {error}
        </p>
      )}

      {/* Subscription Cards */}
      {loading ? (
        <div style={{ padding: '1.5rem', textAlign: 'center', border: '1px solid #e4e4e7', borderRadius: 12, background: '#fafafa', color: '#3f3f46' }}>
          <div>Loading subscriptions...</div>
          {slowWakeup && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#2563eb' }}>
              ⏳ Waking up cloud server on Render (free tier cold start takes ~20 seconds)...
            </div>
          )}
        </div>
      ) : visibleItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed #d4d4d8', borderRadius: 12, color: '#52525b' }}>
          No plans match this filter. Add one above or click <strong>+ Load Sample Plans</strong>.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {visibleItems.map((item) => {
            const level = item.regretRisk?.level || 'Low';
            const styleSet = RISK_STYLES[level] || RISK_STYLES.Low;
            const uses = getUses(item);
            const rawCostPerUse = uses > 0 ? Number(item.monthlyCost || 0) / uses : Number(item.monthlyCost || 0);
            const isTipOpen = openTipId === item._id;
            const catKey = (item.category || 'Other').trim().toLowerCase();
            const hasOverlap = item.status === 'active' && (categoryCounts[catKey] || 0) > 1;
            const dimmedBySimulation = simulateCutHighRisk && item.status === 'active' && level === 'High';

            return (
              <article
                key={item._id}
                style={{
                  border: `1px solid ${item.status === 'cancelled' || dimmedBySimulation ? '#e4e4e7' : styleSet.border}`,
                  background: item.status === 'cancelled' || dimmedBySimulation ? '#fafafa' : styleSet.bg,
                  borderRadius: 12,
                  padding: '1rem 1.1rem',
                  opacity: item.status === 'cancelled' || dimmedBySimulation ? 0.65 : 1
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 340px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '1.1rem', textDecoration: dimmedBySimulation ? 'line-through' : 'none' }}>
                        {item.name} · {formatMoney(item.monthlyCost)}/mo
                      </span>
                      <span
                        style={{
                          background: styleSet.badgeBg,
                          color: styleSet.badgeText,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.15rem 0.55rem',
                          borderRadius: 999
                        }}
                      >
                        {level} Risk
                      </span>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: 6,
                          background: '#e4e4e7',
                          textTransform: 'uppercase',
                          fontWeight: 600
                        }}
                      >
                        {dimmedBySimulation ? 'SIMULATED CUT' : item.status}
                      </span>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: 6,
                          background: rawCostPerUse > 10 ? '#fee2e2' : '#e0f2fe',
                          color: rawCostPerUse > 10 ? '#991b1b' : '#075985',
                          fontWeight: 600
                        }}
                      >
                        {formatMoney(rawCostPerUse)}/use ({uses} {uses === 1 ? 'use' : 'uses'})
                      </span>
                      {hasOverlap && (
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '0.15rem 0.5rem',
                            borderRadius: 6,
                            background: '#f3e8ff',
                            color: '#6b21a8',
                            fontWeight: 600
                          }}
                        >
                          Category Overlap ({categoryCounts[catKey]} in {item.category})
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '0.88rem', color: '#3f3f46', marginTop: '0.3rem' }}>
                      {item.planType === 'trial' ? 'Free Trial' : 'Subscription'} · {item.category}
                      {item.lastUsedDate && ` · Last used: ${item.lastUsedDate.slice(0, 10)}`}
                      {item.trialEndDate && ` · Trial ends: ${item.trialEndDate.slice(0, 10)}`}
                    </div>

                    <div style={{ marginTop: '0.35rem', fontSize: '0.92rem' }}>
                      {item.regretRisk?.reason}
                    </div>

                    {item.notes && (
                      <div style={{ marginTop: '0.25rem', fontSize: '0.85rem', color: '#52525b' }}>
                        Note: {item.notes}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleIncrementUse(item)}
                      style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #bae6fd', background: '#f0f9ff', color: '#0369a1', cursor: 'pointer', fontWeight: 600 }}
                    >
                      +1 Use Today
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        downloadICSReminder(item);
                        showToast(`Downloaded calendar reminder for "${item.name}"`);
                      }}
                      style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer' }}
                    >
                      📅 Remind (.ics)
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenTipId(isTipOpen ? null : item._id)}
                      style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #fde68a', background: '#fffbeb', color: '#92400e', cursor: 'pointer', fontWeight: 600 }}
                    >
                      {isTipOpen ? 'Hide Tip' : '💡 Smart Tip'}
                    </button>

                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Edit
                    </button>

                    {item.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickUpdate(
                            item._id,
                            { status: 'cancelled' },
                            `Cancelled "${item.name}" (+${formatMoney(Number(item.monthlyCost) * 12)}/yr saved!)`
                          )
                        }
                        style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer' }}
                      >
                        Cancel Plan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickUpdate(
                            item._id,
                            { status: 'active' },
                            `Reactivated "${item.name}"`
                          )
                        }
                        style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer' }}
                      >
                        Reactivate
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(item._id, item.name)}
                      style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer' }}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {isTipOpen && (
                  <div style={{ marginTop: '0.75rem', padding: '0.7rem 0.9rem', borderRadius: 8, background: '#ffffff', border: '1px solid #e4e4e7', fontSize: '0.88rem', color: '#27272a' }}>
                    <strong>Advisor Recommendation:</strong> {getCancelStrategy(item, rawCostPerUse)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}