import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/admin/customers').then((rows) => active && setCustomers(rows)).catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, []);

  return (
    <AdminLayout title="Customer Details" subtitle="View registered customer accounts and contact details.">
      {error && <div className="alert-error">{error}</div>}
      <div className="admin-panel glass-card">
        <table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Registered</th></tr></thead><tbody>
          {customers.map(c => <tr key={c.id}><td>{c.full_name}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.city}</td><td>{new Date(c.created_at).toLocaleDateString()}</td></tr>)}
        </tbody></table>
        {!customers.length && <div className="empty-mini">No customers found.</div>}
      </div>
    </AdminLayout>
  );
}
