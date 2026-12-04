import { useEffect, useState } from 'react';
import { Boxes, Minus, Plus, RefreshCw, Search } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useToast } from '../components/Toast.jsx';

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [amounts, setAmounts] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const { notify } = useToast();

  const load = () => api.get('/inventory').then(({ data }) => setProducts(data.data));
  useEffect(() => { load().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)); }, []);

  async function changeStock(product, direction) {
    const amount = Number(amounts[product._id] || 1);
    if (!Number.isInteger(amount) || amount <= 0) {
      notify('Adjustment must be a positive whole number.', 'error');
      return;
    }
    if (direction < 0 && amount > product.quantity) {
      notify(`Cannot deduct ${amount}; only ${product.quantity} units are available.`, 'error');
      return;
    }
    setBusy(product._id);
    try {
      const { data } = await api.patch(`/inventory/${product._id}`, { change: amount * direction });
      await load();
      const updatedProduct = data.data;
      notify(
        `${updatedProduct.name}: ${direction > 0 ? 'stock increased' : 'stock deducted'} to ${updatedProduct.quantity}. ${
          updatedProduct.status === 'low'
            ? `Low stock — reorder level is ${updatedProduct.reorderLevel}.`
            : 'Stock is above the reorder level.'
        }`
      );
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setBusy('');
    }
  }

  const filtered = products.filter((item) => `${item.name} ${item.barcode} ${item.category}`.toLowerCase().includes(search.toLowerCase()));
  const lowCount = products.filter((item) => item.status === 'low').length;

  return (
    <>
      <PageHeader eyebrow="STOCK CONTROL" title="Inventory" description="Monitor stock on hand and adjust quantities as deliveries arrive or items are removed." action={<button className="button button-secondary" onClick={() => load()}><RefreshCw size={14} />Refresh</button>} />
      {error && <div className="page-error">{error}</div>}
      <div className="inventory-guidance">
        <strong>Stock quantity and reorder level are separate.</strong>
        <span>Plus/minus changes quantity on hand. Edit the reorder level from Products → Edit. Low stock is recalculated when quantity is at or below that threshold.</span>
      </div>
      <section className="card" style={{ marginBottom: 15, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="product-cell"><span className="stat-icon"><Boxes size={17} /></span><div><strong>{products.length} items tracked</strong><div className="field-hint" style={{ marginTop: 4 }}>{lowCount} at or below reorder level</div></div></div>
        <span className={`badge ${lowCount ? 'badge-warning' : ''}`}>{lowCount} low stock</span>
      </section>
      <div className="toolbar"><div className="search-field"><Search size={15} /><input className="input" placeholder="Search inventory…" value={search} onChange={(event) => setSearch(event.target.value)} /></div></div>
      <section className="card">
        {loading ? <Loading /> : <div className="table-wrap"><table>
          <thead><tr><th>Product</th><th>Barcode</th><th>On hand</th><th>Reorder level</th><th>Status</th><th>Adjustment</th></tr></thead>
          <tbody>{filtered.map((product) => (
            <tr key={product._id}>
              <td><strong>{product.name}</strong></td><td>{product.barcode}</td><td><strong>{product.quantity}</strong></td><td>{product.reorderLevel}</td>
              <td><span className={`badge ${product.status === 'low' ? 'badge-warning' : ''}`}>{product.status === 'low' ? 'Low stock' : 'In stock'}</span></td>
              <td><div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <input aria-label={`Adjustment amount for ${product.name}`} className="input" type="number" min="1" step="1" value={amounts[product._id] ?? '1'} onChange={(event) => setAmounts({ ...amounts, [product._id]: event.target.value })} style={{ width: 64, height: 30, padding: '0 6px' }} />
                <button className="icon-button" disabled={busy === product._id} aria-label={`Deduct stock for ${product.name}`} onClick={() => changeStock(product, -1)}><Minus size={15} /></button>
                <button className="icon-button" disabled={busy === product._id} aria-label={`Increase stock for ${product.name}`} onClick={() => changeStock(product, 1)}><Plus size={15} /></button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>{!filtered.length && <div className="empty-state">No inventory items match your search.</div>}</div>}
      </section>
    </>
  );
}

