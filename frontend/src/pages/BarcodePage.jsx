import { useState } from 'react';
import { ScanLine, Search, Shirt } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import { money } from '../utils/format.js';

export default function BarcodePage() {
  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function lookup(event) {
    event.preventDefault();
    setProduct(null);
    setError('');
    setLoading(true);
    try {
      const { data } = await api.get(`/products/barcode/${encodeURIComponent(barcode.trim())}`);
      setProduct(data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="FAST PRODUCT SEARCH" title="Barcode lookup" description="Find a product by scanning or entering its barcode." />
      <form className="barcode-search" onSubmit={lookup}>
        <div className="search-field" style={{ flex: 1 }}><ScanLine size={17} /><input autoFocus className="input" value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Enter barcode, e.g. TSH-1001" /></div>
        <button className="button button-primary" disabled={loading || !barcode.trim()}><Search size={15} />{loading ? 'Searching…' : 'Find product'}</button>
      </form>
      {error && <div className="page-error" style={{ maxWidth: 600, marginTop: 15 }}>{error}</div>}
      {product && <section className="card lookup-card">
        <div className="product-cell"><span className="product-thumb" style={{ width: 48, height: 52 }}><Shirt size={22} /></span><div><h2 className="card-title">{product.name}</h2><p className="card-subtitle">{product.category} · {product.fabricType}</p></div></div>
        <div className="lookup-detail-grid">
          <div><div className="detail-label">Barcode</div><div className="detail-value">{product.barcode}</div></div>
          <div><div className="detail-label">Selling price</div><div className="lookup-price">{money(product.sellingPrice)}</div></div>
          <div><div className="detail-label">Available stock</div><div className="detail-value">{product.quantity} units</div></div>
          <div><div className="detail-label">Availability</div><div style={{ marginTop: 5 }}><span className={`badge ${product.quantity <= product.reorderLevel ? 'badge-warning' : ''}`}>{product.quantity < 1 ? 'Out of stock' : product.quantity <= product.reorderLevel ? 'Low stock' : 'In stock'}</span></div></div>
        </div>
      </section>}
    </>
  );
}

