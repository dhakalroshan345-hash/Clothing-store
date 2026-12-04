import { useEffect, useState } from 'react';
import { Clock3, Search, UserRound } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { money, dateTime } from '../utils/format.js';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/customers').then(({ data }) => setCustomers(data.data))
      .catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, []);

  async function viewHistory(customer) {
    setError('');
    try {
      const { data } = await api.get(`/customers/${customer._id}/history`);
      setHistory(data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  const filtered = customers.filter((customer) => `${customer.name} ${customer.phone}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader eyebrow="CUSTOMER RELATIONSHIPS" title="Customers" description="View loyalty balances and each customer's purchase history." />
      {error && <div className="page-error" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="toolbar"><div className="search-field"><Search size={15} /><input className="input" placeholder="Search customers…" value={search} onChange={(e) => setSearch(e.target.value)} /></div><span className="stat-label">{customers.length} customers</span></div>
      <section className="card">
        {loading ? <Loading /> : <div className="table-wrap"><table>
          <thead><tr><th>Customer</th><th>Phone</th><th>Loyalty points</th><th>Member since</th><th>History</th></tr></thead>
          <tbody>{filtered.map((customer) => <tr key={customer._id}>
            <td><div className="product-cell"><span className="avatar"><UserRound size={15} /></span><strong>{customer.name}</strong></div></td>
            <td>{customer.phone}</td><td><span className="badge">{customer.loyaltyPoints} points</span></td><td>{dateTime(customer.createdAt)}</td>
            <td><button className="button button-secondary button-small" onClick={() => viewHistory(customer)}><Clock3 size={13} />View purchases</button></td>
          </tr>)}</tbody>
        </table>{!filtered.length && <div className="empty-state">Customer records appear here after a customer checkout.</div>}</div>}
        {history && <div className="customer-history">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}><strong style={{ color: '#33443a', fontSize: 12 }}>{history.customer.name} · Purchase history</strong><button className="button button-secondary button-small" onClick={() => setHistory(null)}>Close</button></div>
          {history.sales.length ? history.sales.map((sale) => <div className="history-item" key={sale._id}><span>{dateTime(sale.createdAt)} · {sale.items.length} item(s) · {sale.receiptNumber}</span><strong>{money(sale.total)}</strong></div>) : <div className="empty-state">No purchases recorded yet.</div>}
        </div>}
      </section>
    </>
  );
}

