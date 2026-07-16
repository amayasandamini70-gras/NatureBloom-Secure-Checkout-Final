import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2, Clock, Leaf, LogOut, MapPin, Package, Phone,
  RefreshCw, Truck, UserRound, Wifi, WifiOff, Inbox, Hand
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DELIVERY_STATUSES = ['Processing', 'Ready for Delivery', 'Out for Delivery', 'Delivered'];
const STATUS_META = {
  'Pending':            { color: '#f59e0b', bg: '#fffbeb', icon: Clock },
  'Payment Confirmed':  { color: '#3b82f6', bg: '#eff6ff', icon: CheckCircle2 },
  'Processing':         { color: '#8b5cf6', bg: '#faf5ff', icon: Package },
  'Ready for Delivery': { color: '#06b6d4', bg: '#ecfeff', icon: CheckCircle2 },
  'Out for Delivery':   { color: '#f97316', bg: '#fff7ed', icon: Truck },
  'Delivered':          { color: '#22c55e', bg: '#f0fdf4', icon: CheckCircle2 },
  'Cancelled':          { color: '#ef4444', bg: '#fef2f2', icon: Clock },
};

export default function DeliveryDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [availableOrders, setAvailableOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});
  const [expanded, setExpanded] = useState(null);
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function load(silent = false) {
    if (!silent) setLoading(true);
    setError('');
    Promise.all([
      api.get('/delivery/dashboard'),
      api.get('/delivery/orders'),
      api.get('/delivery/available-orders')
    ])
      .then(([dash, mine, open]) => {
        setDashboard(dash);
        setOrders(mine);
        setAvailableOrders(open);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    const timer = window.setInterval(() => load(true), 15000);
    return () => window.clearInterval(timer);
  }, []);

  async function setAvailability(status) {
    setActionId('availability');
    try {
      const result = await api.put('/delivery/availability', { status });
      showToast(result.message, 'success');
      load(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionId(null);
    }
  }

  async function claimOrder(orderId) {
    setActionId(orderId);
    try {
      const result = await api.post(`/delivery/available-orders/${orderId}/claim`, {});
      const emailNote = result.email?.status === 'sent' ? ' Customer email sent.' : result.email?.status === 'demo_saved' ? ' Email saved in demo log.' : '';
      showToast(`${result.message}${emailNote}`, 'success');
      setExpanded(orderId);
      load(true);
    } catch (err) {
      showToast(err.message, 'error');
      load(true);
    } finally {
      setActionId(null);
    }
  }

  async function updateStatus(orderId, status) {
    setActionId(orderId);
    try {
      const result = await api.put(`/delivery/orders/${orderId}/status`, { status, delivery_notes: notes[orderId] || '' });
      const emailNote = result.email?.status === 'sent' ? ' Customer email sent.' : result.email?.status === 'demo_saved' ? ' Email saved in demo log.' : '';
      showToast(`Order marked as ${status}.${emailNote}`, 'success');
      setNotes(current => ({ ...current, [orderId]: '' }));
      load(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionId(null);
    }
  }

  function doLogout() {
    logout();
    navigate('/login');
  }

  const cards = dashboard?.cards || {};
  const availability = dashboard?.availability || 'offline';
  const canClaim = availability === 'available' && Number(cards.active || 0) === 0;
  const statCards = [
    { label: 'Open Orders', value: cards.availableOrders || 0, icon: Inbox },
    { label: 'My Active Delivery', value: cards.active || 0, icon: Truck },
    { label: 'Out for Delivery', value: cards.outForDelivery || 0, icon: MapPin },
    { label: 'Delivered', value: cards.delivered || 0, icon: CheckCircle2 },
  ];

  return (
    <div className="delivery-shell">
      <aside className="delivery-side">
        <Link to="/" className="delivery-brand"><Leaf /> NatureBloom</Link>
        <div className="delivery-user-card">
          <UserRound size={22}/>
          <div><b>{user?.full_name}</b><span>{user?.email}</span></div>
        </div>
        <button className="delivery-side-link active"><Truck size={18}/> Delivery Dashboard</button>
        <button className="delivery-logout" onClick={doLogout}><LogOut size={18}/> Logout</button>
      </aside>

      <main className="delivery-main">
        <div className="delivery-top">
          <div>
            <span className="delivery-kicker">Delivery Staff Panel</span>
            <h1>Available Orders & My Deliveries</h1>
            <p>Go available, accept one open order, deliver it, then become available for the next order.</p>
          </div>
          <button className="ord-refresh-btn" onClick={() => load()} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spinning' : ''}/> {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <section className={`delivery-availability-card ${availability}`}>
          <div className="delivery-availability-main">
            <div className="delivery-availability-icon">
              {availability === 'available' ? <Wifi size={25}/> : availability === 'busy' ? <Truck size={25}/> : <WifiOff size={25}/>} 
            </div>
            <div>
              <span>Your availability</span>
              <h3>{availability === 'available' ? 'Available for a new order' : availability === 'busy' ? 'Busy with an active delivery' : 'Offline'}</h3>
              <p>{availability === 'busy' ? 'Complete your current delivery to become available automatically.' : 'Only available riders can accept an order.'}</p>
            </div>
          </div>
          <div className="delivery-availability-actions">
            {availability === 'offline' && (
              <button onClick={() => setAvailability('available')} disabled={actionId === 'availability'}><Wifi size={16}/> Go Available</button>
            )}
            {availability === 'available' && (
              <button className="offline" onClick={() => setAvailability('offline')} disabled={actionId === 'availability'}><WifiOff size={16}/> Go Offline</button>
            )}
            {availability === 'busy' && <span className="delivery-busy-label"><Truck size={15}/> Active job in progress</span>}
          </div>
        </section>

        <div className="delivery-stat-grid">
          {statCards.map(({ label, value, icon: Icon }) => (
            <div className="delivery-stat-card" key={label}><Icon size={22}/><span>{label}</span><b>{value}</b></div>
          ))}
        </div>

        <section className="delivery-open-section">
          <div className="delivery-section-heading">
            <div><span className="delivery-kicker">First come, first accepted</span><h2>Available Orders</h2></div>
            <span className="delivery-live-badge">● Live pool · refreshes every 15s</span>
          </div>

          {!loading && availableOrders.length === 0 && <div className="ord-empty">No unassigned delivery orders are available right now.</div>}
          <div className="delivery-open-grid">
            {availableOrders.map(order => (
              <article className="delivery-open-card" key={order.id}>
                <div className="delivery-open-top">
                  <div><span>Order</span><b>{order.order_code}</b></div>
                  <strong>Rs. {Number(order.total).toLocaleString()}</strong>
                </div>
                <div className="delivery-open-address"><MapPin size={16}/><span><b>{order.city}</b>{order.address}</span></div>
                <div className="delivery-open-meta">
                  <span><Package size={14}/> {(order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)} items</span>
                  <span><Clock size={14}/> {new Date(order.created_at).toLocaleString()}</span>
                </div>
                <div className="delivery-open-items">
                  {(order.items || []).slice(0, 3).map(item => <span key={item.id}>{item.item_type === 'package' ? '📦' : '🌿'} {item.name} ×{item.quantity}</span>)}
                </div>
                <button className="delivery-claim-btn" onClick={() => claimOrder(order.id)} disabled={!canClaim || actionId === order.id}>
                  <Hand size={17}/> {actionId === order.id ? 'Accepting...' : canClaim ? 'Accept This Order' : availability === 'offline' ? 'Go Available to Accept' : 'Complete Current Delivery'}
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="delivery-mine-section">
          <div className="delivery-section-heading"><div><span className="delivery-kicker">Accepted by you</span><h2>My Deliveries</h2></div></div>
          {loading && <div className="ord-loading">Loading delivery orders...</div>}
          {!loading && orders.length === 0 && <div className="ord-empty">You have not accepted a delivery yet.</div>}

          <div className="delivery-order-list">
            {orders.map(o => {
              const meta = STATUS_META[o.status] || STATUS_META.Pending;
              const Icon = meta.icon;
              const isOpen = expanded === o.id;
              return (
                <article className={`delivery-order-card ${isOpen ? 'open' : ''}`} key={o.id}>
                  <button className="delivery-order-head" onClick={() => setExpanded(isOpen ? null : o.id)}>
                    <div><b>{o.order_code}</b><span>{o.customer_name} · {o.city}</span></div>
                    <div className="delivery-order-head-right">
                      <strong>Rs. {Number(o.total).toLocaleString()}</strong>
                      <span style={{ background: meta.bg, color: meta.color }}><Icon size={13}/> {o.status}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="delivery-order-body">
                      <div className="delivery-info-grid">
                        <div><label>Customer</label><span>{o.customer_name}</span></div>
                        <div><label>Phone</label><span><Phone size={13}/> {o.phone}</span></div>
                        <div><label>Email</label><span>{o.email}</span></div>
                        <div><label>Address</label><span><MapPin size={13}/> {o.address}, {o.city}</span></div>
                        <div><label>Payment</label><span>{o.payment_method}</span></div>
                        <div><label>Customer Note</label><span>{o.customer_notes || 'No customer note'}</span></div>
                      </div>

                      <div className="delivery-items">
                        <h4>Order Items</h4>
                        {(o.items || []).map(item => <div className="delivery-item-row" key={item.id}><span>{item.item_type === 'package' ? '📦' : '🌿'} {item.name}</span><b>×{item.quantity}</b></div>)}
                      </div>

                      <div className="delivery-note-box">
                        <label>Delivery update / note</label>
                        <textarea value={notes[o.id] || ''} onChange={e => setNotes(current => ({ ...current, [o.id]: e.target.value }))} placeholder="Example: Customer called. Delivery will arrive before 5 PM." />
                      </div>

                      <div className="delivery-status-actions">
                        {DELIVERY_STATUSES.map(status => {
                          const current = o.status === status;
                          return <button key={status} onClick={() => updateStatus(o.id, status)} disabled={current || o.status === 'Delivered' || actionId === o.id}>{current ? '✓ ' : ''}{status}</button>;
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
