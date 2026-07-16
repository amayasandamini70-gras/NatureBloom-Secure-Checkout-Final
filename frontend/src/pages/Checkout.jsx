import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard, MapPin, ShieldCheck, Truck,
  ChevronRight, CheckCircle2, Leaf, Package, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import {
  clearCheckoutDraft,
  readCheckoutDraft,
  saveCheckoutDraft
} from '../utils/checkoutFlow';

const CITIES = [
  'Colombo','Kandy','Galle','Negombo','Jaffna','Trincomalee',
  'Batticaloa','Anuradhapura','Polonnaruwa','Nuwara Eliya',
  'Matara','Kurunegala','Ratnapura','Badulla','Hambantota',
  'Kalutara','Kegalle','Matale','Puttalam','Vavuniya','Other'
];

const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', desc: 'Pay when your plants arrive at your door.', icon: Truck, value: 'Cash on Delivery' },
  { id: 'card', label: 'Credit / Debit Card', desc: 'Visa, Mastercard and AMEX (demo payment).', icon: CreditCard, value: 'Card Payment' }
];

function normalizeStep(value, fallback = 1) {
  const step = Number(value);
  return Number.isInteger(step) && step >= 1 && step <= 3 ? step : fallback;
}

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, deliveryFee, total, clearCart } = useCart();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const initialDraft = readCheckoutDraft({ requireCartMatch: true });
  const usableDraft = initialDraft?.pendingAuth ? null : initialDraft;

  const [step, setStep] = useState(() => normalizeStep(usableDraft?.step, 1));
  const [form, setForm] = useState(() => ({
    fullName: usableDraft?.form?.fullName || user?.full_name || '',
    email: usableDraft?.form?.email || user?.email || '',
    phone: usableDraft?.form?.phone || user?.phone || '',
    address: usableDraft?.form?.address || user?.address || '',
    city: usableDraft?.form?.city || user?.city || '',
    notes: usableDraft?.form?.notes || ''
  }));
  const [paymentMethod, setPaymentMethod] = useState(usableDraft?.paymentMethod === 'card' ? 'card' : 'cod');
  const [cardForm, setCardForm] = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [restored, setRestored] = useState(Boolean(usableDraft && normalizeStep(usableDraft.step, 1) > 1));

  const selectedPayment = PAYMENT_METHODS.find(p => p.id === paymentMethod);

  useEffect(() => {
    if (!user) return;
    setForm(current => ({
      ...current,
      fullName: current.fullName || user.full_name || '',
      email: current.email || user.email || '',
      phone: current.phone || user.phone || '',
      address: current.address || user.address || '',
      city: current.city || user.city || ''
    }));
  }, [user]);

  useEffect(() => {
    saveCheckoutDraft({
      form,
      paymentMethod,
      step,
      pendingAuth: false,
      resumeStep: null
    }, items);
  }, [form, paymentMethod, step, items]);

  function fieldChange(e) {
    setForm(current => ({ ...current, [e.target.name]: e.target.value }));
  }

  function cardChange(e) {
    let val = e.target.value;
    if (e.target.name === 'number') val = val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    if (e.target.name === 'expiry') val = val.replace(/\D/g, '').slice(0, 4).replace(/^(.{2})(.+)/, '$1/$2');
    if (e.target.name === 'cvv') val = val.replace(/\D/g, '').slice(0, 4);
    setCardForm(current => ({ ...current, [e.target.name]: val }));
  }

  function validateDelivery() {
    if (!form.fullName.trim()) return 'Full name is required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Enter a valid email address.';
    if (!form.phone.trim()) return 'Phone number is required.';
    if (!form.address.trim()) return 'Address is required.';
    if (!form.city) return 'Please select your city.';
    return '';
  }

  function validateCard() {
    if (paymentMethod !== 'card') return '';
    if (cardForm.number.replace(/\s/g,'').length < 16) return 'Enter a valid 16-digit card number.';
    if (!cardForm.name.trim()) return 'Cardholder name is required.';
    if (cardForm.expiry.length < 5) return 'Enter expiry as MM/YY.';
    if (cardForm.cvv.length < 3) return 'Enter a valid CVV.';
    return '';
  }

  function goStep2() {
    const err = validateDelivery();
    if (err) { setError(err); return; }
    setError('');

    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goStep3() {
    const err = validateCard();
    if (err) { setError(err); return; }
    setError('');
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function placeOrder() {
    if (!user) {
      navigate('/login', { replace: true, state: { checkout: true, returnTo: '/checkout', email: form.email } });
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const order = await api.post('/orders', {
        items,
        customer: form,
        paymentMethod: selectedPayment.value,
        paymentCompleted: paymentMethod === 'card'
      });
      clearCart();
      clearCheckoutDraft();
      showToast(order.message || 'Order placed successfully! 🌿', 'success');
      navigate('/order-success', { state: { order } });
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!items.length) {
    return (
      <main className="container page">
        <div className="empty">
          <Leaf size={48} style={{color:'var(--green)'}}/>
          <h2>Your cart is empty</h2>
          <p>Add some plants or packages before checkout.</p>
          <Link className="primary-btn" to="/plants">Browse Plants</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container page">
      <div className="chk-steps">
        {['Delivery Info','Payment','Review & Place'].map((label, i) => (
          <div key={label} className={`chk-step ${step === i+1 ? 'active' : step > i+1 ? 'done' : ''}`}>
            <div className="chk-step-num">{step > i+1 ? <CheckCircle2 size={16}/> : i+1}</div>
            <span>{label}</span>
            {i < 2 && <ChevronRight size={16} className="chk-step-arrow"/>}
          </div>
        ))}
      </div>

      {restored && user && (
        <div className="checkout-restored-banner">
          <CheckCircle2 size={17}/>
          Your saved order details were restored. Continue from where you stopped.
          <button onClick={() => setRestored(false)}><X size={14}/></button>
        </div>
      )}
      {error && <div className="alert-error">{error}</div>}

      <div className="chk-grid">
        {step === 1 && (
          <div className="chk-card">
            <h2 className="chk-card-title"><MapPin size={20}/> Delivery Details</h2>
            <div className="chk-fields">
              <div className="chk-field-group"><label>Full Name *</label><input name="fullName" value={form.fullName} onChange={fieldChange} placeholder="Saman Perera" required /></div>
              <div className="chk-field-group"><label>Email Address *</label><input name="email" type="email" value={form.email} onChange={fieldChange} placeholder="saman@example.com" required /></div>
              <div className="chk-field-group"><label>Phone Number *</label><input name="phone" value={form.phone} onChange={fieldChange} placeholder="07X XXX XXXX" required /></div>
              <div className="chk-field-group chk-full"><label>Delivery Address *</label><input name="address" value={form.address} onChange={fieldChange} placeholder="No 25, Temple Road, Nugegoda" required /></div>
              <div className="chk-field-group">
                <label>City *</label>
                <select name="city" value={form.city} onChange={fieldChange} required>
                  <option value="">Select your city</option>
                  {CITIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="chk-field-group"><label>Delivery Note (optional)</label><input name="notes" value={form.notes} onChange={fieldChange} placeholder="e.g. Call before delivery" /></div>
            </div>
            <button className="chk-next-btn" onClick={goStep2}>Continue to Payment <ChevronRight size={16}/></button>
          </div>
        )}

        {step === 2 && (
          <div className="chk-card">
            <h2 className="chk-card-title"><CreditCard size={20}/> Payment Method</h2>
            <div className="chk-payment-options">
              {PAYMENT_METHODS.map(pm => (
                <label key={pm.id} className={`chk-payment-option ${paymentMethod === pm.id ? 'selected' : ''}`}>
                  <input type="radio" name="payment" value={pm.id} checked={paymentMethod === pm.id} onChange={() => setPaymentMethod(pm.id)} />
                  <div className="chk-po-icon"><pm.icon size={22}/></div>
                  <div className="chk-po-info"><b>{pm.label}</b><span>{pm.desc}</span></div>
                  {paymentMethod === pm.id && <CheckCircle2 size={18} className="chk-po-check"/>}
                </label>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div className="chk-card-form">
                <h3>Card Details</h3>
                <div className="chk-fields">
                  <div className="chk-field-group chk-full"><label>Card Number</label><input name="number" value={cardForm.number} onChange={cardChange} placeholder="1234 5678 9012 3456" maxLength={19}/></div>
                  <div className="chk-field-group chk-full"><label>Cardholder Name</label><input name="name" value={cardForm.name} onChange={cardChange} placeholder="SAMAN PERERA"/></div>
                  <div className="chk-field-group"><label>Expiry (MM/YY)</label><input name="expiry" value={cardForm.expiry} onChange={cardChange} placeholder="12/27" maxLength={5}/></div>
                  <div className="chk-field-group"><label>CVV</label><input name="cvv" value={cardForm.cvv} onChange={cardChange} placeholder="123" maxLength={4} type="password"/></div>
                </div>
                <div className="chk-secure-note"><ShieldCheck size={14}/> Card details are not saved in the browser. Demo mode — no real charge.</div>
              </div>
            )}



            <div className="chk-step-btns">
              <button className="chk-back-btn" onClick={() => { setStep(1); setError(''); }}>← Back</button>
              <button className="chk-next-btn" onClick={goStep3}>Review Order <ChevronRight size={16}/></button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="chk-card">
            <h2 className="chk-card-title"><ShieldCheck size={20}/> Review & Confirm</h2>
            <div className="chk-review-section">
              <div className="chk-review-label"><MapPin size={14}/> Delivery To <button className="chk-edit-link" onClick={() => { setStep(1); setError(''); }}>Edit</button></div>
              <div className="chk-review-info"><b>{form.fullName}</b> · {form.phone}<br/>{form.address}, {form.city}<br/>{form.email}{form.notes && <><br/><em>Note: {form.notes}</em></>}</div>
            </div>
            <div className="chk-review-section">
              <div className="chk-review-label"><CreditCard size={14}/> Payment <button className="chk-edit-link" onClick={() => { setStep(2); setError(''); }}>Edit</button></div>
              <div className="chk-review-info"><b>{selectedPayment?.label}</b>{paymentMethod === 'card' && cardForm.number && <> · Card ending {cardForm.number.replace(/\s/g,'').slice(-4)}</>}</div>
            </div>
            <div className="chk-review-section">
              <div className="chk-review-label"><Package size={14}/> Order Items ({items.length})</div>
              <div className="chk-review-items">
                {items.map(item => (
                  <div className="chk-review-item" key={`${item.type}-${item.id}`}>
                    <img src={item.image_url} alt={item.name} onError={e => { e.currentTarget.src = '/images/categories/indoor-plants.svg'; }} />
                    <div><b>{item.name}</b><span>{item.type === 'package' ? '📦 Package' : '🌿 Plant'} · Qty {item.quantity}</span></div>
                    <strong>Rs. {(item.price * item.quantity).toLocaleString()}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="chk-step-btns">
              <button className="chk-back-btn" onClick={() => { setStep(2); setError(''); }}>← Back</button>
              <button className="chk-place-btn" onClick={placeOrder} disabled={submitting}>{submitting ? (paymentMethod === 'card' ? 'Processing Payment...' : 'Placing Order...') : paymentMethod === 'card' ? '✅ Pay & Place Order' : '✅ Confirm & Place Order'}</button>
            </div>
          </div>
        )}

        <aside className="chk-summary">
          <h3><ShieldCheck size={16}/> Order Summary</h3>
          <div className="chk-summary-items">
            {items.map(i => (
              <div className="chk-sum-item" key={`${i.type}-${i.id}`}>
                <img src={i.image_url} alt={i.name} onError={e => { e.currentTarget.src = '/images/categories/indoor-plants.svg'; }} />
                <div><b>{i.name}</b><small>×{i.quantity}</small></div>
                <span>Rs. {(i.price * i.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="chk-summary-totals">
            <div><span>Subtotal</span><span>Rs. {subtotal.toLocaleString()}</span></div>
            <div><span>Delivery</span><span>{deliveryFee === 0 ? <span className="free-delivery">FREE</span> : `Rs. ${deliveryFee}`}</span></div>
            {deliveryFee === 0 && <div className="chk-free-msg">🎉 Free delivery on orders over Rs. 5,000!</div>}
            <div className="chk-total-row"><span>Total</span><strong>Rs. {total.toLocaleString()}</strong></div>
          </div>
          <div className="chk-trust-badges"><div><ShieldCheck size={14}/> Secure & Encrypted</div><div><Truck size={14}/> Island-wide Delivery</div><div><Leaf size={14}/> Fresh Guaranteed</div></div>
        </aside>
      </div>

    </main>
  );
}
