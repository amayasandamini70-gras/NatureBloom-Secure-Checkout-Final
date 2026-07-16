import { NavLink, Link, useNavigate } from 'react-router-dom';
import { BarChart3, Boxes, Leaf, Newspaper, Package, ShoppingCart, LogOut, UsersRound, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout({ title, subtitle, children }) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const links = [
    ['/admin', 'Dashboard', BarChart3],
    ['/admin/plants', 'Plants', Leaf],
    ['/admin/packages', 'Packages', Package],
    ['/admin/orders', 'Orders & Delivery', ShoppingCart],
    ['/admin/delivery-staff', 'Delivery Staff', Truck],
    ['/admin/blog', 'Blog', Newspaper],
    ['/admin/care-guides', 'Care Guides', Boxes],
    ['/admin/customers', 'Customers', UsersRound]
  ];
  function logoutAdmin() {
    logout();
    navigate('/login');
  }
  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link to="/" className="admin-brand"><Leaf /> NatureBloom</Link>
        <div className="admin-user"><b>{user?.full_name || 'Admin'}</b><span>{user?.email}</span></div>
        {links.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/admin'}><Icon size={18} />{label}</NavLink>)}
        <button onClick={logoutAdmin}><LogOut size={18} />Logout</button>
      </aside>
      <main className="admin-main">
        <div className="admin-top">
          <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
          <Link to="/" className="ghost-btn">View Website</Link>
        </div>
        {children}
      </main>
    </div>
  );
}
