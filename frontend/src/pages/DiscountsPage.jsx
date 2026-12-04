import { useEffect, useState } from 'react';
import { CalendarDays, CirclePercent, Plus, Tag } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useToast } from '../components/Toast.jsx';

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState([]);
  const [form, setForm] = useState({ name: '', percentage: '', active: true });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { notify } = useToast();
  const load = () => api.get('/discounts').then(({ data }) => setDiscounts(data.data));

  useEffect(() => { load().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)); }, []);

  async function createDiscount(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/discounts', { ...form, percentage: Number(form.percentage) });
      setForm({ name: '', percentage: '', active: true });
      await load();
      notify('Seasonal discount created.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="PROMOTIONS" title="Seasonal discounts" description="Create percentage-based offers and make them available at checkout." />
      {error && <div className="page-error" style={{ marginBottom: 14 }}>{error}</div>}
      <section className="card" style={{ maxWidth: 620 }}>
        <div className="card-header"><div><h2 className="card-title">Create a discount</h2><p className="card-subtitle">Discounts cannot be below 0% or above 100%.</p></div><CirclePercent size={18} color="#688271" /></div>
        <form onSubmit={createDiscount} style={{ padding: 18 }}>
          <div className="form-grid">
            <div className="field"><label htmlFor="discount-name">Campaign name</label><input id="discount-name" className="input" required maxLength="80" placeholder="e.g. Dashain Sale" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="discount-percent">Discount (%)</label><input id="discount-percent" className="input" type="number" min="0" max="100" step="0.01" required value={form.percentage} onChange={(e) => setForm({ ...form, percentage: e.target.value })} /></div>
          </div>
          <div className="modal-actions"><button className="button button-primary" disabled={saving}><Plus size={14} />{saving ? 'Saving…' : 'Create campaign'}</button></div>
        </form>
      </section>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, margin: '24px 0 3px', color: '#536259', fontSize: 12, fontWeight: 700 }}><Tag size={15} />Available campaigns</div>
      {loading ? <Loading /> : <div className="discount-grid">
        {discounts.map((discount) => <article className="card discount-card" key={discount._id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span className={`badge ${discount.active ? '' : 'badge-neutral'}`}>{discount.active ? 'Active' : 'Inactive'}</span><CalendarDays size={16} color="#89958e" /></div>
          <div className="discount-percent">{discount.percentage}%</div>
          <strong style={{ fontSize: 13, color: '#34433b' }}>{discount.name}</strong>
          <p className="card-subtitle" style={{ marginTop: 7 }}>Can be selected by the cashier during checkout.</p>
        </article>)}
        {!discounts.length && <div className="empty-state">No discounts yet. Create your first seasonal promotion above.</div>}
      </div>}
    </>
  );
}

