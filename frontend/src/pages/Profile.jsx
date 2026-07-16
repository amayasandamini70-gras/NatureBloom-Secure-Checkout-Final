import { useCallback, useEffect, useState } from 'react';
import { Clock3, ShoppingBag, UserRound, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';

function formatCountdown(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds || 0));
  const minutesPart = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secondsPart = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutesPart}:${secondsPart}`;
}

export default function Profile() {
  const { user, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    fullName: user?.full_name || '',
    phone: user?.phone || ''
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [orders, setOrders] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [cancellingId, setCancellingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    setForm({
      fullName: user?.full_name || '',
      phone: user?.phone || ''
    });
  }, [user]);

  const loadOrders = useCallback(async () => {
    const loadedAt = Date.now();
    const data = await api.get('/orders/my');
    setOrders(data.map(order => ({
      ...order,
      cancel_expires_at: loadedAt + Number(order.cancel_seconds_remaining || 0) * 1000
    })));
  }, []);

  useEffect(() => {
    loadOrders().catch(error => setOrderError(error.message || 'Unable to load orders'));
  }, [loadOrders]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function save(e) {
    e.preventDefault();
    const data = await updateProfile({
      fullName: form.fullName,
      phone: form.phone
    });
    setMsg(data.message || 'Profile updated successfully');
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordMsg('Please fill in all password fields');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordMsg('New password must be at least 6 characters long');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg('New passwords do not match');
      return;
    }

    try {
      const data = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordMsg(data.message || 'Password updated successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setPasswordMsg(error.message || 'Unable to update password');
    }
  }

  function getSecondsLeft(order) {
    if (!order.cancel_expires_at) return 0;
    return Math.max(0, Math.ceil((order.cancel_expires_at - now) / 1000));
  }

  async function cancelOrder(order) {
    const confirmed = window.confirm(`Cancel order ${order.order_code}? Reserved plant stock will be restored.`);
    if (!confirmed) return;

    setCancellingId(order.id);
    setOrderError('');
    try {
      const result = await api.post(`/orders/${order.id}/cancel`, {});
      showToast(result.message || 'Order cancelled successfully', 'success');
      await loadOrders();
    } catch (error) {
      setOrderError(error.message || 'Unable to cancel this order');
      showToast(error.message || 'Unable to cancel this order', 'error');
      await loadOrders().catch(() => {});
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="container page">
      <div className="page-hero small">
        <span>My Account</span>
        <h1>Customer Profile</h1>
        <p>Update your details, manage your password and track or cancel recent orders.</p>
      </div>
      <div className="profile-grid">
        <div>
          <form className="form-card" onSubmit={save}>
            <h2><UserRound /> Profile Details</h2>
            <label>
              Full Name
              <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </label>
            <label>
              Phone
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </label>
            {msg && <p className="success">{msg}</p>}
            <button className="primary-btn wide">Save Changes</button>
          </form>

          <form className="form-card" onSubmit={handlePasswordChange}>
            <h2><UserRound /> Change Password</h2>
            <label>
              Current Password
              <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} />
            </label>
            <label>
              New Password
              <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
            </label>
            <label>
              Confirm New Password
              <input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
            </label>
            {passwordMsg && <p className="success">{passwordMsg}</p>}
            <button className="primary-btn wide">Update Password</button>
          </form>
        </div>

        <div className="form-card">
          <h2><ShoppingBag /> My Orders</h2>
          {orderError && <div className="alert-error profile-order-error">{orderError}</div>}
          {orders.length === 0 ? <p>No orders yet.</p> : orders.map((order) => {
            const secondsLeft = getSecondsLeft(order);
            const canCancel = Boolean(order.can_cancel) && secondsLeft > 0 && order.status !== 'Cancelled';

            return (
              <div className="order-card" key={order.id}>
                <div className="profile-order-head">
                  <b>{order.order_code}</b>
                  <span className={order.status === 'Cancelled' ? 'cancelled' : ''}>{order.status}</span>
                </div>
                <div className="profile-order-meta">
                  <small>Payment: <b>{order.payment_status || 'Pending'}</b> · {order.payment_method}</small>
                  <small>Total: <b>Rs. {Number(order.total).toLocaleString()}</b></small>
                  <small>Placed: {new Date(order.created_at).toLocaleString()}</small>
                </div>

                {canCancel && (
                  <div className="profile-cancel-box">
                    <div>
                      <b><Clock3 size={15}/> Cancel available for {formatCountdown(secondsLeft)}</b>
                      <small>You can cancel only during this countdown. Stock will be restored automatically.</small>
                    </div>
                    <button
                      type="button"
                      className="order-cancel-btn"
                      onClick={() => cancelOrder(order)}
                      disabled={cancellingId === order.id}
                    >
                      <XCircle size={16}/>
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  </div>
                )}

                {!canCancel && order.status !== 'Cancelled' && Number(order.cancel_window_seconds || 0) > 0 && (
                  <small className="profile-cancel-ended">The customer cancellation period has ended.</small>
                )}

                {order.status === 'Cancelled' && (
                  <div className="profile-cancelled-note"><XCircle size={15}/> This order was cancelled and its reserved stock was restored.</div>
                )}

                {Array.isArray(order.history) && order.history.length > 0 && (
                  <div className="profile-order-history">
                    <strong>Email & Delivery Timeline</strong>
                    {order.history.map((history, index) => (
                      <div className="profile-history-row" key={`${order.id}-${index}`}>
                        <i />
                        <div>
                          <b>{history.status}</b>
                          {history.note && <p>{history.note}</p>}
                          <small>{new Date(history.created_at).toLocaleString()}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
