import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Shirt, Trash2, X } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useToast } from '../components/Toast.jsx';
import { money } from '../utils/format.js';

const emptyProduct = {
  name: '', barcode: '', category: '', fabricType: '',
  costPrice: '', sellingPrice: '', quantity: '', reorderLevel: '',
};
const fieldLabels = [
  ['name', 'Product name'], ['barcode', 'Barcode'], ['category', 'Category'], ['fabricType', 'Fabric type'],
  ['costPrice', 'Cost price ($)'], ['sellingPrice', 'Selling price ($)'], ['quantity', 'Quantity'], ['reorderLevel', 'Reorder level'],
];

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { notify } = useToast();

  const loadProducts = () => api.get('/products').then(({ data }) => setProducts(data.data));
  useEffect(() => {
    loadProducts().catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setLoading(false));
  }, []);
  const filtered = useMemo(() => products.filter((product) =>
    `${product.name} ${product.barcode} ${product.category}`.toLowerCase().includes(search.toLowerCase())), [products, search]);

  const openForm = (product) => setForm(product
    ? { ...Object.fromEntries(fieldLabels.map(([key]) => [key, String(product[key])])), id: product._id, mode: 'edit' }
    : { ...emptyProduct, mode: 'create' });
  const closeForm = () => setForm(null);

  async function submitProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const body = {
      ...Object.fromEntries(fieldLabels.map(([key]) => [key, form[key]])),
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      quantity: Number(form.quantity),
      reorderLevel: Number(form.reorderLevel),
    };
    try {
      if (form.mode === 'edit') {
        await api.patch(`/products/${form.id}`, body);
        notify('Product updated.');
      } else {
        await api.post('/products', body);
        notify('Product added to your catalog.');
      }
      await loadProducts();
      closeForm();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product) {
    setForm({ ...Object.fromEntries(fieldLabels.map(([key]) => [key, String(product[key])])), id: product._id, mode: 'edit' });
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}" from the catalog?`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((current) => current.filter((item) => item._id !== product._id));
      notify('Product deleted.');
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="CATALOG"
        title="Products"
        description="Manage product details, pricing, and stock levels."
        action={<button className="button button-primary" onClick={() => openForm()}><Plus size={16} />Add product</button>}
      />
      {error && !form && <div className="page-error">{error}</div>}
      <div className="toolbar">
        <div className="search-field"><Search size={15} /><input className="input" placeholder="Search products or barcode…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <span className="stat-label">{filtered.length} products</span>
      </div>
      <section className="card">
        {loading ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Product</th><th>Barcode</th><th>Category</th><th>Cost</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product._id}>
                    <td><div className="product-cell"><span className="product-thumb"><Shirt size={16} /></span><div><strong>{product.name}</strong><div className="field-hint">{product.fabricType}</div></div></div></td>
                    <td>{product.barcode}</td><td>{product.category}</td><td>{money(product.costPrice)}</td><td><strong>{money(product.sellingPrice)}</strong></td>
                    <td><span className={`badge ${product.quantity <= product.reorderLevel ? 'badge-warning' : ''}`}>{product.quantity} units</span></td>
                    <td><button className="icon-button" aria-label={`Edit ${product.name}`} onClick={() => editProduct(product)}><Pencil size={15} /></button><button className="icon-button danger" aria-label={`Delete ${product.name}`} onClick={() => deleteProduct(product)}><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <div className="empty-state">No products match your search.</div>}
          </div>
        )}
      </section>
      {form && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeForm()}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <div className="modal-head"><div><h2 id="product-form-title">{form.mode === 'edit' ? 'Edit product' : 'Add product'}</h2><p>Enter the product details for your store catalog.</p></div><button className="icon-button" aria-label="Close" onClick={closeForm}><X size={17} /></button></div>
            {error && <div className="page-error" style={{ marginBottom: 14 }}>{error}</div>}
            <form onSubmit={submitProduct}>
              <div className="form-grid">
                {fieldLabels.map(([key, label]) => (
                  <div className="field" key={key}>
                    <label htmlFor={`product-${key}`}>{label}</label>
                    <input
                      id={`product-${key}`} className="input" required
                      type={['costPrice', 'sellingPrice', 'quantity', 'reorderLevel'].includes(key) ? 'number' : 'text'}
                      min={['quantity', 'reorderLevel'].includes(key) ? 0 : ['costPrice', 'sellingPrice'].includes(key) ? 0 : undefined}
                      step={['costPrice', 'sellingPrice'].includes(key) ? '0.01' : '1'}
                      value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                    />
                  </div>
                ))}
              </div>
              <div className="modal-actions"><button type="button" className="button button-secondary" onClick={closeForm}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save product'}</button></div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

