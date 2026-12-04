import { useEffect, useState } from 'react';
import { BarChart3, CalendarRange, Download } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { money } from '../utils/format.js';

export default function ReportsPage() {
  const [period, setPeriod] = useState('daily');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get('/reports', { params: { period } })
      .then(({ data }) => setReport(data.data))
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [period]);

  function downloadCsv() {
    if (!report) return;
    const rows = [
      ['Product', 'Quantity sold', 'Revenue'],
      ...report.topSellingProducts.map((item) => [item.name, item.quantity, item.revenue]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = `top-selling-${period}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <PageHeader eyebrow="BUSINESS PERFORMANCE" title="Sales reports" description="Review revenue, transactions, and the most popular products." action={<div className="report-controls"><CalendarRange size={16} color="#849188" /><select className="select" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select><button className="button button-secondary" onClick={downloadCsv} disabled={!report}><Download size={14} />Export CSV</button></div>} />
      {error && <div className="page-error">{error}</div>}
      {loading ? <Loading /> : report && <>
        <div className="report-top-grid">
          <article className="card report-stat"><span>Revenue</span><strong>{money(report.revenue)}</strong><small className="card-subtitle">{period[0].toUpperCase() + period.slice(1)} period</small></article>
          <article className="card report-stat"><span>Transactions</span><strong>{report.transactions}</strong><small className="card-subtitle">Completed sales</small></article>
          <article className="card report-stat"><span>Top products</span><strong>{report.topSellingProducts.length}</strong><small className="card-subtitle">Products with sales this period</small></article>
        </div>
        <section className="card">
          <div className="card-header"><div><h2 className="card-title">Top selling products</h2><p className="card-subtitle">Ranked by units sold during this period</p></div><BarChart3 size={17} color="#688271" /></div>
          <div className="table-wrap"><table><thead><tr><th>Rank</th><th>Product</th><th>Units sold</th><th>Revenue</th></tr></thead><tbody>
            {report.topSellingProducts.map((product, index) => <tr key={product.productId}><td><span className="badge badge-neutral">#{index + 1}</span></td><td><strong>{product.name}</strong></td><td>{product.quantity}</td><td><strong>{money(product.revenue)}</strong></td></tr>)}
          </tbody></table>{!report.topSellingProducts.length && <div className="empty-state">No sales recorded in this period yet.</div>}</div>
          <div className="field-hint" style={{ padding: '12px 16px' }}>Report window: {new Date(report.start).toLocaleDateString()} – {new Date(new Date(report.end).getTime() - 1).toLocaleDateString()}</div>
        </section>
      </>}
    </>
  );
}

