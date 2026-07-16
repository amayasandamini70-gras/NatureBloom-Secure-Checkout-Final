import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Truck, Clock, CheckCircle2, XCircle, Package, Search, ChevronDown, ChevronUp, RefreshCw, UserCheck, Radio } from 'lucide-react';

const STATUSES = ['Pending', 'Payment Confirmed', 'Processing', 'Ready for Delivery', 'Out for Delivery', 'Delivered', 'Cancelled'];

const STATUS_META = {
  'Pending':            { color: '#f59e0b', bg: '#fffbeb', icon: Clock },
  'Payment Confirmed':  { color: '#3b82f6', bg: '#eff6ff', icon: CheckCircle2 },
  'Processing':         { color: '#8b5cf6', bg: '#faf5ff', icon: Package },
  'Ready for Delivery': { color: '#06b6d4', bg: '#ecfeff', icon: UserCheck },
  'Out for Delivery':   { color: '#f97316', bg: '#fff7ed', icon: Truck },
  'Delivered':          { color: '#22c55e', bg: '#f0fdf4', icon: CheckCircle2 },
  'Cancelled':          { color: '#ef4444', bg: '#fef2f2', icon: XCircle },
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [expanded, setExpanded] = useState(null);
  const { showToast } = useToast();

  function load() {
    setLoading(true); setError('');
    api.get('/admin/orders')
      .then(setOrders)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(id, status) {
    try {
      const result = await api.put(`/admin/orders/${id}/status`, { status });
      const emailNote = result.email?.status === 'sent' ? ' Customer email sent.' : result.email?.status === 'demo_saved' ? ' Email saved in demo log.' : '';
      showToast(`Order updated to "${status}".${emailNote}`, 'success');
      load();
    } catch (err) { showToast(err.message, 'error'); }
  }

  const filtered = orders.filter(o => {
    const s = search.toLowerCase();
    const matchSearch = !search ||
      o.order_code?.toLowerCase().includes(s) ||
      o.customer_name?.toLowerCase().includes(s) ||
      o.delivery_person_name?.toLowerCase().includes(s) ||
      o.phone?.includes(search);
    const matchStatus = filterStatus === 'All' || o.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const counts = {};
  STATUSES.forEach(s => counts[s] = orders.filter(o => o.status === s).length);

  return (
    <AdminLayout title="Delivery & Orders" subtitle="Monitor the live self-assignment delivery flow and update customer order status.">
      {error && <div className="alert-error">{error}</div>}

      <div className="ord-summary-row">
        {STATUSES.map(s => {
          const meta = STATUS_META[s];
          const Icon = meta.icon;
          return (
            <button
              key={s}
              className={`ord-summary-card ${filterStatus === s ? 'active' : ''}`}
              style={{ '--os-color': meta.color, '--os-bg': meta.bg }}
              onClick={() => setFilterStatus(filterStatus === s ? 'All' : s)}
            >
              <Icon size={18}/>
              <span>{s}</span>
              <b>{counts[s]}</b>
            </button>
          );
        })}
        <button
          className={`ord-summary-card ${filterStatus === 'All' ? 'active' : ''}`}
          style={{ '--os-color': '#64748b', '--os-bg': '#f8fafc' }}
          onClick={() => setFilterStatus('All')}
        >
          <Package size={18}/>
          <span>All</span>
          <b>{orders.length}</b>
        </button>
      </div>

      <div className="ord-controls">
        <div className="ord-search">
          <Search size={15}/>
          <input
            placeholder="Search by order code, customer, phone or delivery person..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="ord-refresh-btn" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spinning' : ''}/>
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {loading && <div className="ord-loading">Loading orders...</div>}
      {!loading && filtered.length === 0 && <div className="ord-empty">No orders found.</div>}

      <div className="ord-list">
        {filtered.map(o => {
          const meta = STATUS_META[o.status] || STATUS_META['Pending'];
          const Icon = meta.icon;
          const isOpen = expanded === o.id;

          return (
            <div className={`ord-card ${isOpen ? 'open' : ''}`} key={o.id}>
              <div className="ord-card-header" onClick={() => setExpanded(isOpen ? null : o.id)}>
                <div className="ord-card-left">
                  <div className="ord-status-dot" style={{ background: meta.color }}/>
                  <div>
                    <b className="ord-code">{o.order_code}</b>
                    <small>{new Date(o.created_at).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })}</small>
                  </div>
                </div>
                <div className="ord-card-mid">
                  <span className="ord-customer">{o.customer_name}</span>
                  <small>{o.phone}</small>
                </div>
                <div className="ord-card-mid ord-delivery-person">
                  <span>{o.delivery_person_name || 'Not assigned'}</span>
                  <small>Delivery person</small>
                </div>
                <div className="ord-card-right">
                  <strong className="ord-total">Rs. {Number(o.total).toLocaleString()}</strong>
                  <span className="ord-status-badge" style={{ background: meta.bg, color: meta.color }}>
                    <Icon size={12}/> {o.status}
                  </span>
                </div>
                <div className="ord-expand-icon">
                  {isOpen ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}
                </div>
              </div>

              {isOpen && (
                <div className="ord-card-body">
                  <div className="ord-detail-grid">
                    <div className="ord-detail-section">
                      <h4>📦 Order Items</h4>
                      <div className="ord-items-list">
                        {(o.items || []).map((item, i) => (
                          <div className="ord-item-row" key={i}>
                            <span className="ord-item-type">{item.item_type === 'package' ? '📦' : '🌿'}</span>
                            <span>{item.name}</span>
                            <span>×{item.quantity}</span>
                            <span>Rs. {Number(item.price * item.quantity).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                      <div className="ord-totals">
                        <div><span>Subtotal</span><span>Rs. {Number(o.subtotal).toLocaleString()}</span></div>
                        <div><span>Delivery Fee</span><span>Rs. {Number(o.delivery_fee).toLocaleString()}</span></div>
                        <div className="ord-total-row"><span>Total</span><strong>Rs. {Number(o.total).toLocaleString()}</strong></div>
                      </div>
                    </div>
                    <div className="ord-detail-section">
                      <h4>🚚 Delivery Info</h4>
                      <div className="ord-delivery-info">
                        <div><label>Customer</label><span>{o.customer_name}</span></div>
                        <div><label>Email</label><span>{o.email}</span></div>
                        <div><label>Phone</label><span>{o.phone}</span></div>
                        <div><label>Address</label><span>{o.address}</span></div>
                        <div><label>City</label><span>{o.city}</span></div>
                        <div><label>Payment</label><span>{o.payment_method}</span></div>
                        <div><label>Assigned To</label><span>{o.delivery_person_name || 'Not assigned'}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="ord-assignment-box ord-self-claim-info">
                    <div>
                      <h4><Radio size={15}/> Automatic Delivery Pool</h4>
                      <p>{o.delivery_person_name
                        ? `${o.delivery_person_name} accepted this order from the delivery dashboard.`
                        : 'This order is waiting in the live pool. The first available delivery person can accept it.'}</p>
                    </div>
                    <span className={`ord-pool-state ${o.delivery_person_name ? 'claimed' : 'waiting'}`}>
                      {o.delivery_person_name ? 'Claimed' : 'Waiting for rider'}
                    </span>
                  </div>

                  <div className="ord-update-status">
                    <h4>Update Delivery Status</h4>
                    <div className="ord-status-btns">
                      {STATUSES.map(s => {
                        const sm = STATUS_META[s];
                        return (
                          <button
                            key={s}
                            className={`ord-status-btn ${o.status === s ? 'current' : ''}`}
                            style={o.status === s
                              ? { background: sm.color, color: '#fff', borderColor: sm.color }
                              : { borderColor: sm.color + '66', color: sm.color }
                            }
                            onClick={() => updateStatus(o.id, s)}
                            disabled={o.status === s}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AdminLayout>
  );
}
