import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Banknote, CheckCircle2, Clock3, Leaf, PackageCheck, Truck, XCircle } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const CANCELLABLE_STATUSES = new Set(['Pending', 'Payment Confirmed', 'Processing']);

function formatCountdown(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds || 0));
  const minutesPart = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secondsPart = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutesPart}:${secondsPart}`;
}

export default function OrderSuccess() {
  const { state } = useLocation();
  const { showToast } = useToast();
  const [order, setOrder] = useState(state?.order || null);
  const [secondsLeft, setSecondsLeft] = useState(() => Number(state?.order?.cancelSecondsRemaining || state?.order?.cancelWindowSeconds || 0));
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    if (!order || secondsLeft <= 0 || order.status === 'Cancelled') return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft(current => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [order, secondsLeft]);

  if (!order) {
    return (
      <main className="container page">
        <div className="empty">
          <PackageCheck size={54} style={{color:'var(--green)'}}/>
          <h2>No order details here</h2>
          <p>View your orders in your profile or continue shopping.</p>
          <div style={{display:'flex',gap:'12px',justifyContent:'center',marginTop:'16px'}}>
            <Link className="primary-btn" to="/plants">Shop Plants</Link>
            <Link className="outline-btn" to="/profile">My Orders</Link>
          </div>
        </div>
      </main>
    );
  }

  async function cancelOrder() {
    const confirmed = window.confirm(`Cancel order ${order.orderCode}? Reserved plant stock will be restored.`);
    if (!confirmed) return;

    setCancelling(true);
    setCancelError('');
    try {
      const result = await api.post(`/orders/${order.orderId}/cancel`, {});
      setOrder(current => ({
        ...current,
        ...result.order,
        orderCode: result.order?.order_code || current.orderCode,
        paymentStatus: result.order?.payment_status || current.paymentStatus,
        status: 'Cancelled'
      }));
      setSecondsLeft(0);
      showToast(result.message || 'Order cancelled successfully', 'success');
    } catch (error) {
      setCancelError(error.message || 'Unable to cancel this order');
      showToast(error.message || 'Unable to cancel this order', 'error');
    } finally {
      setCancelling(false);
    }
  }

  const paymentStatus = order.paymentStatus || order.payment_status || 'Pending';
  const isPaid = paymentStatus === 'Paid';
  const isCod = paymentStatus === 'Pay on Delivery';
  const isCancelled = order.status === 'Cancelled';
  const emailSent = order.email?.status === 'sent';
  const emailSaved = order.email?.status === 'demo_saved';
  const badgeText = isCancelled ? 'Order Cancelled' : isPaid ? 'Payment Successful ✓' : isCod ? 'Cash on Delivery Selected' : 'Order Confirmed';
  const totalLabel = isPaid ? 'Total Paid' : isCod ? 'Amount Due on Delivery' : 'Order Total';
  const canCancel = !isCancelled && secondsLeft > 0 && CANCELLABLE_STATUSES.has(order.status);

  return (
    <main className="container page">
      <section className={`os-hero ${isCancelled ? 'cancelled' : ''}`}>
        <div className="os-hero-icon">
          {isCancelled ? <XCircle size={72}/> : isPaid ? <CheckCircle2 size={72}/> : isCod ? <Banknote size={72}/> : <Clock3 size={72}/>} 
        </div>
        <span className="os-badge">{badgeText}</span>
        <h1>{isCancelled ? 'Order Cancelled Successfully' : 'Order Placed Successfully!'}</h1>
        <p>
          {isCancelled
            ? 'The order was cancelled within the allowed time and reserved stock was restored.'
            : isPaid
              ? 'Your demo card payment was completed successfully and your plants are now being prepared.'
              : isCod
                ? 'Your order is confirmed. Pay the delivery person when your plants arrive.'
                : 'Your order has been confirmed and is being prepared.'}
          {!isCancelled && <> A confirmation email has been {emailSent ? 'sent to your inbox' : emailSaved ? 'saved in the system email log' : 'processed by the system'}.</>}
        </p>
        <div className="os-code-pill">Order ID: <b>{order.orderCode || order.order_code}</b></div>
        {order.paymentReference && <div className="os-code-pill">Payment Ref: <b>{order.paymentReference}</b></div>}

        {canCancel && (
          <div className="os-cancel-panel">
            <div>
              <b><Clock3 size={17}/> Cancellation closes in {formatCountdown(secondsLeft)}</b>
              <small>After this countdown, the customer cancel button will be disabled.</small>
            </div>
            <button type="button" onClick={cancelOrder} disabled={cancelling}>
              <XCircle size={17}/>{cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          </div>
        )}
        {cancelError && <div className="alert-error os-cancel-error">{cancelError}</div>}
      </section>

      <div className="os-grid">
        <div className="os-card">
          <h2><PackageCheck size={18}/> Your Order</h2>
          <div className="os-items">
            {(order.items || []).map((item, i) => (
              <div className="os-item" key={i}>
                <img
                  src={item.image_url}
                  alt={item.name}
                  onError={e => { e.currentTarget.src = '/images/categories/indoor-plants.svg'; }}
                />
                <div className="os-item-info">
                  <b>{item.name}</b>
                  <span>{(item.type || item.item_type) === 'package' ? '📦 Package' : '🌿 Plant'} · Qty {item.quantity}</span>
                </div>
                <strong>Rs. {Number(item.price * item.quantity).toLocaleString()}</strong>
              </div>
            ))}
          </div>
          <div className="os-totals">
            <div><span>{totalLabel}</span><strong>Rs. {Number(order.total).toLocaleString()}</strong></div>
            <div><span>Payment Method</span><span>{order.payment_method || 'Not available'}</span></div>
            <div><span>Payment Status</span><span>{paymentStatus}</span></div>
            <div><span>Order Status</span><span>{order.status || 'Processing'}</span></div>
          </div>
        </div>

        <div className="os-card">
          <h2><Truck size={18}/> Delivery Email Timeline</h2>
          <div className="os-delivery-timeline">
            <div className="os-tl-item done">
              <div className="os-tl-dot"><CheckCircle2 size={14}/></div>
              <div><b>Order Placed</b><small>Confirmation email processed</small></div>
            </div>
            {isCancelled ? (
              <div className="os-tl-item cancelled active">
                <div className="os-tl-dot"><XCircle size={14}/></div>
                <div><b>Cancelled</b><small>Cancellation email processed and stock restored</small></div>
              </div>
            ) : (
              <>
                <div className="os-tl-item active">
                  <div className="os-tl-dot"></div>
                  <div><b>Processing</b><small>Email when preparation starts</small></div>
                </div>
                <div className="os-tl-item">
                  <div className="os-tl-dot"></div>
                  <div><b>Ready / Out for Delivery</b><small>Email when the rider updates the order</small></div>
                </div>
                <div className="os-tl-item">
                  <div className="os-tl-dot"></div>
                  <div><b>Delivered</b><small>Final successful-delivery email</small></div>
                </div>
              </>
            )}
          </div>

          <div className="os-actions">
            <Link to="/profile" className="primary-btn">
              <PackageCheck size={16}/> View My Orders
            </Link>
            <Link to="/plants" className="outline-btn">
              <Leaf size={16}/> Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
