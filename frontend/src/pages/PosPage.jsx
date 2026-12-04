import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Printer, Search, ShoppingBag, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useToast } from '../components/Toast.jsx';
import { dateTime, money } from '../utils/format.js';

export default function PosPage() {
  const [products, setProducts] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [cart, setCart] = useState({});
  const [search, setSearch] = useState('');
  const [discountId, setDiscountId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [simulateOutcome, setSimulateOutcome] = useState('success');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const { notify } = useToast();

  const loadCatalog = async () => {
    const [productResponse, discountResponse] = await Promise.all([api.get('/products'), api.get('/discounts')]);
    setProducts(productResponse.data.data);
    setDiscounts(discountResponse.data.data.filter((discount) => discount.active));
  };
  useEffect(() => { loadCatalog().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)); }, []);

  const activeDiscount = discounts.find((item) => item._id === discountId);
  const lines = useMemo(() => Object.entries(cart).map(([id, quantity]) => {
    const product = products.find((item) => item._id === id);
    return product ? { ...product, quantity, lineTotal: product.sellingPrice * quantity } : null;
  }).filter(Boolean), [cart, products]);
  const subtotal = lines.reduce((sum, item) => sum + item.lineTotal, 0);
  const discountAmount = subtotal * (activeDiscount?.percentage || 0) / 100;
  const total = subtotal - discountAmount;
  const filteredProducts = products.filter((item) => `${item.name} ${item.barcode}`.toLowerCase().includes(search.toLowerCase()));

  function addProduct(product) {
    setError('');
    setCart((current) => {
      const currentQty = current[product._id] || 0;
      if (currentQty >= product.quantity) {
        notify(`${product.name} has no more available stock.`, 'error');
        return current;
      }
      return { ...current, [product._id]: currentQty + 1 };
    });
  }

  function updateQuantity(product, change) {
    setCart((current) => {
      const next = (current[product._id] || 0) + change;
      if (next <= 0) {
        const updated = { ...current };
        delete updated[product._id];
        return updated;
      }
      if (next > product.quantity) {
        notify(`Only ${product.quantity} units of ${product.name} are in stock.`, 'error');
        return current;
      }
      return { ...current, [product._id]: next };
    });
  }

  async function checkout(event) {
    event.preventDefault();
    setError('');
    if (!lines.length) return setError('Add at least one product to the cart.');
    if (Boolean(customerName.trim()) !== Boolean(customerPhone.trim())) {
      return setError('Enter both customer name and phone number to track loyalty points.');
    }
    setCheckingOut(true);
    try {
      const { data } = await api.post('/sales/checkout', {
        items: lines.map((item) => ({ productId: item._id, quantity: item.quantity })),
        discountPercentage: activeDiscount?.percentage || 0,
        discountName: activeDiscount?.name || '',
        paymentMethod,
        simulateOutcome,
        ...(customerName.trim() ? { customer: { name: customerName.trim(), phone: customerPhone.trim() } } : {}),
      });
      setReceipt(data.data);
      setCart({});
      await loadCatalog();
      notify('Sale completed and receipt generated.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCheckingOut(false);
    }
  }

  if (receipt) {
    const sale = receipt.sale;
    return (
      <>
        <PageHeader eyebrow="SALE COMPLETE" title="Receipt" description={`Receipt ${sale.receiptNumber} · ${dateTime(sale.createdAt)}`} action={<button className="button button-primary no-print" onClick={() => window.print()}><Printer size={15} />Print receipt</button>} />
        <article className="receipt">
          <div className="receipt-brand"><h2>THREAD & CO.</h2><p>Thank you for shopping with us</p></div>
          <div className="receipt-meta">
            <div>Receipt: <strong>{sale.receiptNumber}</strong></div>
            <div>Date: {dateTime(sale.createdAt)}</div>
            <div>Customer: {sale.customerName}</div>
            <div>Payment: {sale.paymentMethod.toUpperCase()}</div>
          </div>
          <div className="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Total</th></tr></thead><tbody>
            {sale.items.map((item) => <tr key={item.barcode}><td>{item.name}</td><td>{item.quantity}</td><td>{money(item.lineTotal)}</td></tr>)}
          </tbody></table></div>
          <div className="cart-summary receipt-total">
            <div className="summary-row"><span>Subtotal</span><strong>{money(sale.subtotal)}</strong></div>
            <div className="summary-row"><span>Discount{sale.discountName ? ` · ${sale.discountName}` : ''}</span><strong>−{money(sale.discountAmount)}</strong></div>
            <div className="summary-row summary-total"><span>Total paid</span><strong>{money(sale.total)}</strong></div>
            <div className="summary-row"><span>Loyalty points earned</span><strong>{sale.pointsEarned}</strong></div>
          </div>
          <p className="thanks">We hope to see you again soon.</p>
        </article>
        <div className="no-print" style={{ textAlign: 'center' }}><button className="button button-secondary" onClick={() => setReceipt(null)}><Plus size={14} />Start next sale</button></div>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="CHECKOUT" title="Point of sale" description="Build a cart, apply a seasonal offer, and complete payment." />
      {error && <div className="page-error" style={{ marginBottom: 14 }}>{error}</div>}
      {loading ? <Loading /> : <div className="pos-layout">
        <section className="card">
          <div className="card-header"><div><h2 className="card-title">Select products</h2><p className="card-subtitle">Choose an item to add it to the sale</p></div><span className="badge">{products.length} products</span></div>
          <div className="toolbar" style={{ padding: '0 15px', margin: '13px 0' }}><div className="search-field"><Search size={14} /><input className="input" placeholder="Search name or barcode…" value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
          <div className="pos-product-grid">
            {filteredProducts.map((product) => <button className="pos-product" key={product._id} disabled={product.quantity < 1} onClick={() => addProduct(product)}>
              <span className={`badge ${product.quantity <= product.reorderLevel ? 'badge-warning' : ''}`}>{product.quantity < 1 ? 'Out of stock' : `${product.quantity} in stock`}</span>
              <strong>{product.name}</strong><span>{product.barcode} · {money(product.sellingPrice)}</span>
            </button>)}
            {!filteredProducts.length && <div className="empty-state">No products match your search.</div>}
          </div>
        </section>
        <aside className="card cart-panel">
          <div className="card-header"><div><h2 className="card-title">Current sale</h2><p className="card-subtitle">{lines.length} line items</p></div><ShoppingBag size={17} color="#688271" /></div>
          <div className="cart-lines">
            {lines.map((item) => <div className="cart-line" key={item._id}>
              <div><strong>{item.name}</strong><small>{money(item.sellingPrice)} each · {money(item.lineTotal)}</small></div>
              <div className="quantity-control"><button aria-label={`Decrease ${item.name}`} onClick={() => updateQuantity(item, -1)}><Minus size={12} /></button><strong>{item.quantity}</strong><button aria-label={`Increase ${item.name}`} onClick={() => updateQuantity(item, 1)}><Plus size={12} /></button><button className="icon-button danger" aria-label={`Remove ${item.name}`} onClick={() => updateQuantity(item, -item.quantity)}><Trash2 size={13} /></button></div>
            </div>)}
            {!lines.length && <div className="empty-state">Your cart is empty. Select products to begin.</div>}
          </div>
          <div className="cart-summary">
            <div className="summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <div className="summary-row"><span>Discount</span><strong>−{money(discountAmount)}</strong></div>
            <div className="summary-row summary-total"><span>Total</span><strong>{money(total)}</strong></div>
          </div>
          <form className="checkout-form" onSubmit={checkout}>
            <div className="field"><label htmlFor="sale-discount">Seasonal discount</label><select className="select" id="sale-discount" value={discountId} onChange={(e) => setDiscountId(e.target.value)}><option value="">No discount</option>{discounts.map((discount) => <option key={discount._id} value={discount._id}>{discount.name} — {discount.percentage}%</option>)}</select></div>
            <div className="field"><label htmlFor="sale-customer">Customer name (optional)</label><input id="sale-customer" className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Walk-in customer" /></div>
            {customerName && <div className="field"><label htmlFor="sale-phone">Customer phone</label><input id="sale-phone" className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone number" /></div>}
            <div className="field"><label htmlFor="sale-payment">Payment method</label><select id="sale-payment" className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}><option value="cash">Cash</option><option value="esewa">eSewa (simulation)</option><option value="khalti">Khalti (simulation)</option></select></div>
            {paymentMethod !== 'cash' && <div className="field"><label htmlFor="payment-outcome">Simulation result</label><select id="payment-outcome" className="select" value={simulateOutcome} onChange={(e) => setSimulateOutcome(e.target.value)}><option value="success">Successful payment</option><option value="failure">Failed payment</option></select></div>}
            <button className="button button-primary" disabled={checkingOut || !lines.length}>{checkingOut ? 'Processing…' : `Complete sale · ${money(total)}`}</button>
          </form>
        </aside>
      </div>}
    </>
  );
}

