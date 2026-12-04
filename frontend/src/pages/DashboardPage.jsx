import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Boxes, CircleDollarSign, Package, ShoppingBag } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { money } from '../utils/format.js';

const cards = [
  { key: 'totalProducts', label: 'Total products', note: 'Active catalog items', icon: Package },
  { key: 'totalSales', label: 'Total sales', note: 'Successful transactions', icon: ShoppingBag },
  { key: 'revenue', label: 'Lifetime revenue', note: 'Across all transactions', icon: CircleDollarSign, currency: true },
  { key: 'lowStockCount', label: 'Low stock items', note: 'At or below reorder level', icon: Boxes, warning: true },
];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [daily, setDaily] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/reports/dashboard'), api.get('/reports?period=daily')])
      .then(([dashboard, report]) => {
        setData(dashboard.data.data);
        setDaily(report.data.data);
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHeader eyebrow="YOUR STORE AT A GLANCE" title="Store overview" description="Here is what is happening at your store today." />
      {error && <div className="page-error">{error}</div>}
      {loading ? <Loading /> : data && (
        <>
          <section className="stat-grid">
            {cards.map(({ key, label, note, icon: Icon, currency, warning }) => (
              <article className="card stat-card" key={key}>
                <div className="stat-top"><span className="stat-label">{label}</span><span className="stat-icon" style={warning && data[key] ? { color: '#b17535', background: '#fff5e7' } : undefined}><Icon size={16} /></span></div>
                <div className="stat-value">{currency ? money(data[key]) : data[key]}</div>
                <div className="stat-note">{note}</div>
              </article>
            ))}
          </section>
          <section className="dashboard-grid">
            <article className="card">
              <div className="card-header">
                <div><h2 className="card-title">Today’s sales</h2><p className="card-subtitle">Sales completed today</p></div>
                <Link to="/reports" className="button button-secondary button-small">View reports <ArrowRight size={13} /></Link>
              </div>
              <div className="quick-actions">
                <Link to="/pos" className="quick-action"><ShoppingBag size={17} />Start a sale</Link>
                <Link to="/products" className="quick-action"><Package size={17} />Add a product</Link>
                <Link to="/inventory" className="quick-action"><Boxes size={17} />Adjust inventory</Link>
              </div>
              <div className="report-top-grid" style={{ padding: '0 15px 15px', margin: 0 }}>
                <div className="report-stat"><span>Revenue today</span><strong>{money(daily?.revenue)}</strong></div>
                <div className="report-stat"><span>Transactions</span><strong>{daily?.transactions || 0}</strong></div>
                <div className="report-stat"><span>Low stock alerts</span><strong>{data.lowStockCount}</strong></div>
              </div>
            </article>
            <article className="card">
              <div className="card-header">
                <div><h2 className="card-title">Low stock alerts</h2><p className="card-subtitle">Products to consider reordering</p></div>
                <span className={`badge ${data.lowStockCount ? 'badge-warning' : ''}`}><AlertTriangle size={12} />{data.lowStockCount} alerts</span>
              </div>
              {data.lowStockItems.length ? (
                <div className="low-stock-list">
                  {data.lowStockItems.slice(0, 5).map((product) => (
                    <div className="low-stock-row" key={product._id}>
                      <div><strong>{product.name}</strong><small>{product.category} · Reorder at {product.reorderLevel}</small></div>
                      <span className="badge badge-warning">{product.quantity} left</span>
                    </div>
                  ))}
                </div>
              ) : <div className="empty-state">All products are above their reorder levels.</div>}
              <div style={{ padding: '12px 18px', borderTop: '1px solid #f0f2f1' }}>
                <Link to="/inventory" className="button button-secondary button-small">Open inventory <ArrowRight size={13} /></Link>
              </div>
            </article>
          </section>
        </>
      )}
    </>
  );
}

