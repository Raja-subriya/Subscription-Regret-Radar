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

export default function App() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [summary, setSummary] = useState({
    activeCount: 0,
    highRiskCount: 0,
    activeMonthlySpend: 0
  });
  const [form, setForm] = useState(initialForm);
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  async function handleCreate(e) {
    e.preventDefault();
    try {
      setError('');
      const payload = {
        ...form,
        monthlyCost: Number(form.monthlyCost),
        trialEndDate: form.planType === 'trial' && form.trialEndDate ? form.trialEndDate : null
      };
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.details?.join(', ') || json.error || 'Create failed');
      }
      setForm({
        ...initialForm,
        lastUsedDate: new Date().toISOString().slice(0, 10)
      });
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdate(id, updates) {
    try {
      setError('');
      const res = await fetch(`${API_URL}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      setError('');
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Delete failed');
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    }
  }

  const visibleItems =
    filterRisk === 'ALL'
      ? subscriptions
      : subscriptions.filter((item) => item.regretRisk?.level === filterRisk);

  return (
    <main style={{ maxWidth: 960, margin: '2rem auto', padding: '0 1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Trial & Subscription Regret Radar</h1>
      <p style={{ color: '#555' }}>
        Spot unused trials and recurring subscriptions before regret sets in.
      </p>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ border: '1px solid #d4d4d8', borderRadius: 10, padding: '1rem' }}>
          <div style={{ fontSize: '0.875rem', color: '#52525b' }}>Active Plans</div>
          <strong style={{ fontSize: '1.6rem' }}>{summary.activeCount}</strong>
        </div>
        <div style={{ border: '1px solid #d4d4d8', borderRadius: 10, padding: '1rem' }}>
          <div style={{ fontSize: '0.875rem', color: '#52525b' }}>High Regret Risk</div>
          <strong style={{ fontSize: '1.6rem', color: '#b91c1c' }}>{summary.highRiskCount}</strong>
        </div>
        <div style={{ border: '1px solid #d4d4d8', borderRadius: 10, padding: '1rem' }}>
          <div style={{ fontSize: '0.875rem', color: '#52525b' }}>Active Monthly Spend</div>
          <strong style={{ fontSize: '1.6rem' }}>${summary.activeMonthlySpend}</strong>
        </div>
      </section>

      <form
        onSubmit={handleCreate}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1.5rem',
          border: '1px solid #d4d4d8',
          borderRadius: 10,
          padding: '1rem'
        }}
      >
        <input
          placeholder="Service name (e.g. Figma)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Category (e.g. AI, Design)"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          required
        />
        <select
          value={form.planType}
          onChange={(e) => setForm({ ...form, planType: e.target.value })}
        >
          <option value="subscription">Subscription</option>
          <option value="trial">Trial</option>
        </select>
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Monthly cost ($)"
          value={form.monthlyCost}
          onChange={(e) => setForm({ ...form, monthlyCost: e.target.value })}
          required
        />
        <input
          type="date"
          title="Last used date"
          value={form.lastUsedDate}
          onChange={(e) => setForm({ ...form, lastUsedDate: e.target.value })}
          required
        />
        {form.planType === 'trial' && (
          <input
            type="date"
            title="Trial end date"
            value={form.trialEndDate}
            onChange={(e) => setForm({ ...form, trialEndDate: e.target.value })}
          />
        )}
        <input
          placeholder="Notes (optional)"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        <button type="submit">Add to Radar</button>
      </form>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {['ALL', 'High', 'Medium', 'Low'].map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setFilterRisk(level)}
            style={{ fontWeight: filterRisk === level ? '700' : '400' }}
          >
            {level === 'ALL' ? 'All Risks' : `${level} Risk`}
          </button>
        ))}
      </div>

      {error && (
        <p style={{ color: '#b91c1c', background: '#fef2f2', padding: '0.75rem', borderRadius: 8 }}>
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading subscriptions...</p>
      ) : visibleItems.length === 0 ? (
        <p>No subscriptions match this view. Add one above to evaluate regret risk.</p>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {visibleItems.map((item) => (
            <article
              key={item._id}
              style={{
                border: '1px solid #d4d4d8',
                borderRadius: 10,
                padding: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>
                  {item.name} · ${item.monthlyCost}/mo
                </div>
                <div style={{ fontSize: '0.9rem', color: '#3f3f46' }}>
                  {item.planType} · {item.category} · Status: <strong>{item.status}</strong>
                </div>
                <div style={{ marginTop: '0.25rem' }}>
                  Risk: <strong>{item.regretRisk?.level || 'N/A'}</strong> — {item.regretRisk?.reason}
                </div>
                {item.notes && (
                  <small style={{ color: '#52525b' }}>Note: {item.notes}</small>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdate(item._id, {
                      lastUsedDate: new Date().toISOString().slice(0, 10),
                      status: 'active'
                    })
                  }
                >
                  Mark Used Today
                </button>
                {item.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => handleUpdate(item._id, { status: 'cancelled' })}
                  >
                    Cancel Plan
                  </button>
                )}
                <button type="button" onClick={() => handleDelete(item._id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}