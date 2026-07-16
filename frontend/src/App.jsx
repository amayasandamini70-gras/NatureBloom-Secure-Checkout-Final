import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Plants from './pages/Plants';
import PlantDetails from './pages/PlantDetails';
import Packages from './pages/Packages';
import PackageDetails from './pages/PackageDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Blog from './pages/Blog';
import BlogDetails from './pages/BlogDetails';
import CareGuides from './pages/CareGuides';
import AdminDashboard from './pages/AdminDashboard';
import AdminPlants from './pages/AdminPlants';
import AdminPackages from './pages/AdminPackages';
import AdminOrders from './pages/AdminOrders';
import AdminBlog from './pages/AdminBlog';
import AdminCareGuides from './pages/AdminCareGuides';
import AdminCustomers from './pages/AdminCustomers';
import AdminDeliveryStaff from './pages/AdminDeliveryStaff';
import DeliveryDashboard from './pages/DeliveryDashboard';
import { useAuth } from './context/AuthContext';

function Protected({ children, admin = false, delivery = false, checkout = false, registerFirst = false }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <main className="container page"><div className="empty"><h2>Checking your session...</h2></div></main>;
  if (!user) {
    const destination = registerFirst ? '/register' : '/login';
    const state = checkout
      ? { checkout: true, returnTo: '/checkout' }
      : registerFirst
        ? { checkout: true }
        : null;
    return <Navigate to={destination} replace state={state} />;
  }
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  if (delivery && user.role !== 'delivery') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const location = useLocation();
  const isPanel = location.pathname.startsWith('/admin') || location.pathname.startsWith('/delivery');
  return (
    <>
      {!isPanel && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/plants" element={<Plants />} />
        <Route path="/plants/:slug" element={<PlantDetails />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/packages/:id" element={<PackageDetails />} />
        <Route path="/care-guides" element={<CareGuides />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Protected checkout><Checkout /></Protected>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/order-success" element={<Protected><OrderSuccess /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/admin" element={<Protected admin><AdminDashboard /></Protected>} />
        <Route path="/admin/plants" element={<Protected admin><AdminPlants /></Protected>} />
        <Route path="/admin/packages" element={<Protected admin><AdminPackages /></Protected>} />
        <Route path="/admin/orders" element={<Protected admin><AdminOrders /></Protected>} />
        <Route path="/admin/delivery-staff" element={<Protected admin><AdminDeliveryStaff /></Protected>} />
        <Route path="/admin/blog" element={<Protected admin><AdminBlog /></Protected>} />
        <Route path="/admin/care-guides" element={<Protected admin><AdminCareGuides /></Protected>} />
        <Route path="/admin/customers" element={<Protected admin><AdminCustomers /></Protected>} />
        <Route path="/delivery" element={<Protected delivery><DeliveryDashboard /></Protected>} />
      </Routes>
      {!isPanel && <Footer />}
    </>
  );
}
