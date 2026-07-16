import { Link, NavLink, useLocation } from 'react-router-dom';
import { Leaf, ShoppingBag, UserRound, LayoutDashboard, LogOut, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const nav = [
    ['/', 'Home'], ['/plants', 'Plants'], ['/packages', 'Packages'], ['/care-guides', 'Care Guides'], ['/blog', 'Blog']
  ];
  return (
    <header className="nav-wrap">
      <div className="container navbar">
        <Link to="/" className="brand"><span><Leaf size={24} /></span>NatureBloom</Link>
        <nav className="navlinks">
          {nav.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="nav-actions">
          <Link to="/cart" className="cart-link"><ShoppingBag size={18} /> <b>{count}</b></Link>
          {user ? (
            <>
              {user.role === 'admin' && <Link className="icon-btn" to="/admin"><LayoutDashboard size={18} />Admin</Link>}
              {user.role === 'delivery' && <Link className="icon-btn" to="/delivery"><Truck size={18} />Delivery</Link>}
              <Link className="icon-btn" to="/profile"><UserRound size={18} />{user.full_name?.split(' ')[0]}</Link>
              <button className="ghost-btn" onClick={logout}><LogOut size={17} />Logout</button>
            </>
          ) : (
            <>
              <Link className="ghost-btn" to="/register" state={{ returnTo: location.pathname }}>Register</Link>
              <Link className="primary-small" to="/login" state={{ returnTo: location.pathname }}>Login</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
