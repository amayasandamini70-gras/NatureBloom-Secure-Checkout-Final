import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LockKeyhole, LogIn, Minus, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Cart() {
  const { user, authReady } = useAuth();
  const { items, updateQty, removeItem, subtotal, deliveryFee, total } = useCart();
  const navigate = useNavigate();
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  function proceedToCheckout() {
    if (!authReady) return;
    if (user) {
      navigate('/checkout');
      return;
    }
    setShowAuthPrompt(true);
  }

  function openAuth(path) {
    setShowAuthPrompt(false);
    navigate(path, {
      state: {
        checkout: true,
        returnTo: '/checkout'
      }
    });
  }

  return (
    <main className="container page">
      <div className="page-hero small">
        <span>Your Cart</span>
        <h1>Order Summary</h1>
        <p>Customers can add plants or discount packages before checkout. You can continue shopping anytime before payment.</p>
        <div className="button-row">
          <Link className="outline-btn" to="/plants">Continue Plant Shopping</Link>
          <Link className="outline-btn" to="/packages">View Packages</Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty"><h2>Your cart is empty</h2></div>
      ) : (
        <div className="cart-grid">
          <div className="cart-list">
            {items.map((item) => (
              <div className="cart-item" key={`${item.type}-${item.id}`}>
                <img src={item.image_url} alt={item.name} />
                <div>
                  <span>{item.type}</span>
                  <h3>{item.name}</h3>
                  <p>Rs. {Number(item.price).toLocaleString()}</p>
                </div>
                <div className="qty">
                  <button onClick={() => updateQty(item.id, item.type, item.quantity - 1)} aria-label={`Decrease ${item.name} quantity`}><Minus /></button>
                  <b>{item.quantity}</b>
                  <button onClick={() => updateQty(item.id, item.type, item.quantity + 1)} aria-label={`Increase ${item.name} quantity`}><Plus /></button>
                </div>
                <button className="danger" onClick={() => removeItem(item.id, item.type)} aria-label={`Remove ${item.name}`}><Trash2 /></button>
              </div>
            ))}
          </div>

          <aside className="summary-card">
            <h2>Bill Details</h2>
            <p><span>Subtotal</span><b>Rs. {subtotal.toLocaleString()}</b></p>
            <p><span>Delivery</span><b>{deliveryFee === 0 ? 'Free' : `Rs. ${deliveryFee}`}</b></p>
            <hr />
            <p className="total"><span>Total</span><b>Rs. {total.toLocaleString()}</b></p>
            <button className="primary-btn wide" type="button" onClick={proceedToCheckout} disabled={!authReady}>
              {authReady ? 'Proceed to Checkout' : 'Checking session...'}
            </button>
            <small>Login or registration is required before entering delivery details.</small>
            <small>Free delivery for orders above Rs. 5,000</small>
          </aside>
        </div>
      )}

      {showAuthPrompt && (
        <div className="checkout-auth-overlay" role="dialog" aria-modal="true" aria-label="Login or register required">
          <div className="checkout-auth-modal">
            <button className="checkout-auth-close" onClick={() => setShowAuthPrompt(false)} aria-label="Close"><X size={18}/></button>
            <div className="checkout-auth-icon"><LockKeyhole size={30}/></div>
            <h2>Login required to continue</h2>
            <p>Your cart is safely saved. Login to your existing account or create a new account before entering delivery details and selecting a payment method.</p>
            <div className="checkout-auth-actions">
              <button className="checkout-login-btn" onClick={() => openAuth('/login')}><LogIn size={17}/> Login</button>
              <button className="checkout-register-btn" onClick={() => openAuth('/register')}><UserPlus size={17}/> Register</button>
            </div>
            <small>Your cart items will not be lost.</small>
          </div>
        </div>
      )}
    </main>
  );
}
