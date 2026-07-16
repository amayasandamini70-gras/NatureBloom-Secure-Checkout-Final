import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Boxes, Leaf, Package, ShoppingBag, UsersRound, TrendingUp, Clock, Truck, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';

const STATUS_COLORS = {
  'Pending': '#f59e0b',
  'Payment Confirmed': '#3b82f6',
  'Processing': '#8b5cf6',
  'Ready for Delivery': '#06b6d4',
  'Out for Delivery': '#f97316',
  'Delivered': '#22c55e',
  'Cancelled': '#ef4444',
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api.get('/admin/dashboard')
      .then(res => { setData(res); setError(''); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  const cards = data?.cards || {};
  const statCards = [
    { label: 'Total Plants', value: cards.plants || 0, icon: Leaf, color: '#22c55e', bg: '#f0fdf4' },
    { label: 'Packages', value: cards.packages || 0, icon: Package, color: '#8b5cf6', bg: '#faf5ff' },
    { label: 'Total Orders', value: cards.orders || 0, icon: ShoppingBag, color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Total Revenue', value: `Rs. ${Number(cards.revenue || 0).toLocaleString()}`, icon: TrendingUp, color: '#f59e0b', bg: '#fffbeb' },
    { label: 'Customers', value: cards.customers || 0, icon: UsersRound, color: '#ef4444', bg: '#fef2f2' },
    { label: 'Delivery Staff', value: cards.deliveryStaff || 0, icon: Truck, color: '#06b6d4', bg: '#ecfeff' },
  ];

  const maxSales = Math.max(...(data?.monthly || []).map(m => Number(m.sales || 0)), 1);

  return (
    <AdminLayout title="Dashboard" subtitle="NatureBloom plant nursery management overview">
      {error && <div className="alert-error">{error}</div>}

      {/* Welcome */}
      <div className="dash-welcome">
        <div className="dash-welcome-text">
          <h2>Welcome back, Admin 🌿</h2>
          <p>Monitor plant sales, delivery assignments, delivery staff and customer activity from this panel.</p>
        </div>
        <button className="dash-refresh-btn" onClick={load} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spinning' : ''}/> {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* Stat Cards */}
      <div className="dash-stat-grid">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div className="dash-stat-card" key={label} style={{ '--stat-color': color, '--stat-bg': bg }}>
            <div className="dash-stat-icon"><Icon size={22}/></div>
            <div className="dash-stat-info">
              <span>{label}</span>
              <b>{value}</b>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="dash-quick-actions">
        <Link to="/admin/plants"><Leaf size={16}/> Manage Plants</Link>
        <Link to="/admin/packages"><Package size={16}/> Manage Packages</Link>
        <Link to="/admin/orders"><Truck size={16}/> Delivery Orders</Link>
        <Link to="/admin/delivery-staff"><UsersRound size={16}/> Delivery Staff</Link>
        <Link to="/admin/customers"><UsersRound size={16}/> Customers</Link>
      </div>

      <div className="dash-two-col">
        {/* Latest Orders */}
        <section className="dash-panel">
          <div className="dash-panel-header">
            <h3><ShoppingBag size={16}/> Latest Orders</h3>
            <Link to="/admin/orders">View all →</Link>
          </div>
          <div className="dash-order-list">
            {(data?.latestOrders || []).length === 0 && <p className="dash-empty">No orders yet.</p>}
            {(data?.latestOrders || []).map(o => (
              <div className="dash-order-row" key={o.id}>
                <div className="dash-order-code">
                  <b>{o.order_code}</b>
                  <small>{new Date(o.created_at).toLocaleDateString('en-GB')}</small>
                </div>
                <div className="dash-order-customer">{o.customer_name}</div>
                <div className="dash-order-total">Rs. {Number(o.total).toLocaleString()}</div>
                <span
                  className="dash-status-pill"
                  style={{ background: STATUS_COLORS[o.status] + '22', color: STATUS_COLORS[o.status] }}
                >
                  {o.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Monthly Sales Chart */}
        <section className="dash-panel">
          <div className="dash-panel-header">
            <h3><BarChart3 size={16}/> Monthly Sales</h3>
          </div>
          <div className="dash-chart">
            {(data?.monthly || []).length === 0 && <p className="dash-empty">No sales data yet.</p>}
            {[...(data?.monthly || [])].reverse().map(m => (
              <div className="dash-bar-row" key={m.month}>
                <span className="dash-bar-label">{m.month}</span>
                <div className="dash-bar-wrap">
                  <div
                    className="dash-bar-fill"
                    style={{ width: `${Math.round((Number(m.sales || 0) / maxSales) * 100)}%` }}
                  />
                </div>
                <span className="dash-bar-val">Rs. {Number(m.sales || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
