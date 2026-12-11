import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api/subscriptions';

const initialForm = {
  name: '',
  category: 'Streaming',
  planType: 'subscription',
  monthlyCost: '',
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
    trialEndDate: null,
    lastUsedDate: new Date(Date.now() - 18 * 86400000).toISOString().slice(0, 10),
    status: 'active',
    notes: 'Barely watched this month'
  },
  {
    name: 'Spotify Duo',
    category: 'Music',
    planType: 'subscription',
    monthlyCost: 14.99,
    trialEndDate: null,
    lastUsedDate: new Date().toISOString().slice(0, 10),
    status: 'active',
    notes: 'Used daily during commute'
  }
];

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
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  async function loadSubscriptions() {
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
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubscriptions();
  }, []);

  function startEdit(item) {
    setEditingId(item._id);
    setForm({
      name: item.name || '',
      category: item.category || 'Streaming',
      planType: item.planType || 'subscription',
      monthlyCost: item.monthlyCost ?? '',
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
      showToast('Added 3 sample plans');
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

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
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  const yearlyProjection = (Number(summary.activeMonthlySpend || 0) * 12).toFixed(2);

  return (
    <main style={{ maxWidth: 1000, margin: '2rem auto', padding: '0 1rem', fontFamily: 'system-ui, -apple-system, sans-serif', color: '#18181b' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem' }}>Trial & Subscription Regret Radar</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#52525b' }}>
            Spot unused trials and recurring subscriptions before regret sets in.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadSamples}
          disabled={busy}
          style={{ padding: '0.55rem 0.9rem', borderRadius: 8, border: '1px solid #d4d4d8', background: '#fafafa', cursor: 'pointer', fontWeight: 600 }}
        >
          + Load Sample Plans
        </button>
      </header>

      {toast && (
        <div style={{ background: '#18181b', color: '#fff', padding: '0.65rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.9rem' }}>
          ✓ {toast}
        </div>
      )}

      {/* Summary Cards */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem', background: '#fff' }}>
          <div style={{ fontSize: '0.85rem', color: '#52525b' }}>Active Plans</div>
          <strong style={{ fontSize: '1.75rem' }}>{summary.activeCount}</strong>
        </div>
        <div style={{ border: '1px solid #fecaca', borderRadius: 12, padding: '1rem', background: '#fef2f2' }}>
          <div style={{ fontSize: '0.85rem', color: '#991b1b' }}>High Regret Risk</div>
          <strong style={{ fontSize: '1.75rem', color: '#dc2626' }}>{summary.highRiskCount}</strong>
        </div>
        <div style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem', background: '#fff' }}>
          <div style={{ fontSize: '0.85rem', color: '#52525b' }}>Active Monthly Spend</div>
          <strong style={{ fontSize: '1.75rem' }}>${Number(summary.activeMonthlySpend).toFixed(2)}</strong>
        </div>
        <div style={{ border: '1px solid #e4e4e7', borderRadius: 12, padding: '1rem', background: '#fff' }}>
          <div style={{ fontSize: '0.85rem', color: '#52525b' }}>Projected Yearly Spend</div>
          <strong style={{ fontSize: '1.75rem', color: '#2563eb' }}>${yearlyProjection}</strong>
        </div>
      </section>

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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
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
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#52525b', marginBottom: 4 }}>Monthly Cost ($) *</label>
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
        <p>Loading subscriptions...</p>
      ) : visibleItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed #d4d4d8', borderRadius: 12, color: '#52525b' }}>
          No plans match this filter. Add one above or click <strong>+ Load Sample Plans</strong>.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {visibleItems.map((item) => {
            const level = item.regretRisk?.level || 'Low';
            const styleSet = RISK_STYLES[level] || RISK_STYLES.Low;
            return (
              <article
                key={item._id}
                style={{
                  border: `1px solid ${item.status === 'cancelled' ? '#e4e4e7' : styleSet.border}`,
                  background: item.status === 'cancelled' ? '#fafafa' : styleSet.bg,
                  borderRadius: 12,
                  padding: '1rem 1.1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  opacity: item.status === 'cancelled' ? 0.75 : 1
                }}
              >
                <div style={{ flex: '1 1 320px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                      {item.name} · ${Number(item.monthlyCost).toFixed(2)}/mo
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
                      {item.status}
                    </span>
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
                    onClick={() => startEdit(item)}
                    style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickUpdate(
                        item._id,
                        {
                          lastUsedDate: new Date().toISOString().slice(0, 10),
                          status: 'active'
                        },
                        `Marked "${item.name}" as used today`
                      )
                    }
                    style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #d4d4d8', background: '#fff', cursor: 'pointer' }}
                  >
                    Mark Used Today
                  </button>
                  {item.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickUpdate(
                          item._id,
                          { status: 'cancelled' },
                          `Cancelled "${item.name}"`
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
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}