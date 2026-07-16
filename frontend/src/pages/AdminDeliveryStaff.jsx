import { useEffect, useState } from 'react';
import { Check, Plus, RefreshCw, Truck, UserRound } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const empty = { fullName: '', email: '', password: '', phone: '', address: '', city: '' };

export default function AdminDeliveryStaff() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  function load() {
    setLoading(true); setError('');
    api.get('/admin/delivery-users')
      .then(setStaff)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      await api.post('/admin/delivery-users', form);
      showToast('Delivery staff account created 🚚', 'success');
      setForm(empty);
      load();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout title="Delivery Staff" subtitle="Create delivery login accounts and monitor assigned delivery work.">
      {error && <div className="alert-error">{error}</div>}

      <div className="adm-form-card">
        <div className="adm-form-header"><Plus size={16}/> Add Delivery Staff Login</div>
        <form onSubmit={submit}>
          <div className="adm-fields-grid">
            <div className="adm-field"><label>Full Name *</label><input name="fullName" value={form.fullName} onChange={change} required placeholder="Delivery Person Name" /></div>
            <div className="adm-field"><label>Email *</label><input name="email" type="email" value={form.email} onChange={change} required placeholder="delivery@example.com" /></div>
            <div className="adm-field"><label>Password *</label><input name="password" type="password" value={form.password} onChange={change} required placeholder="delivery123" /></div>
            <div className="adm-field"><label>Phone</label><input name="phone" value={form.phone} onChange={change} placeholder="07X XXX XXXX" /></div>
            <div className="adm-field"><label>City</label><input name="city" value={form.city} onChange={change} placeholder="Kurunegala" /></div>
            <div className="adm-field"><label>Address</label><input name="address" value={form.address} onChange={change} placeholder="Delivery staff address" /></div>
          </div>
          <div className="adm-form-actions">
            <button type="submit" className="adm-save-btn" disabled={saving}><Check size={16}/> {saving ? 'Saving...' : 'Create Delivery Login'}</button>
          </div>
        </form>
      </div>

      <div className="adm-list-header">
        <span className="adm-list-title"><Truck size={16}/> Delivery Staff ({staff.length})</span>
        <button className="ord-refresh-btn" onClick={load} disabled={loading}><RefreshCw size={14} className={loading ? 'spinning' : ''}/> Refresh</button>
      </div>

      <div className="delivery-staff-grid">
        {!loading && staff.length === 0 && <div className="adm-empty">No delivery staff accounts yet.</div>}
        {staff.map(u => (
          <article className="delivery-staff-card" key={u.id}>
            <div className="delivery-staff-avatar"><UserRound size={22}/></div>
            <div>
              <b>{u.full_name}</b>
              <span>{u.email}</span>
              <small>{u.phone || 'No phone'} · {u.city || 'No city'}</small>
              <span className={`delivery-admin-status ${u.delivery_status || 'offline'}`}>{u.delivery_status || 'offline'}</span>
            </div>
            <div className="delivery-staff-stats">
              <span><b>{u.active_orders || 0}</b> active</span>
              <span><b>{u.delivered_orders || 0}</b> delivered</span>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  );
}
