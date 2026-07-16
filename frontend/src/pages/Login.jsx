import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf, Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSafeReturnTo } from '../utils/checkoutFlow';

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const checkoutRequested = Boolean(location.state?.checkout || location.state?.returnTo === '/checkout');
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
        return;
      }
      if (user.role === 'delivery') {
        navigate('/delivery', { replace: true });
        return;
      }

      if (checkoutRequested) {
        navigate('/checkout', { replace: true });
        return;
      }

      navigate(getSafeReturnTo(location.state?.returnTo), { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password. Please try again.');
    }
  }

  const registerState = {
    checkout: checkoutRequested,
    returnTo: checkoutRequested ? '/checkout' : getSafeReturnTo(location.state?.returnTo),
    email
  };

  return (
    <main className="auth-page-v2">
      <div className="auth-split">
        <div className="auth-hero-panel">
          <div className="auth-hero-content">
            <Leaf size={48} />
            <h1>NatureBloom</h1>
            <p>Sri Lanka's premium online plant nursery. Beautiful plants delivered to your door.</p>
            <div className="auth-hero-stats">
              <div><b>500+</b><span>Plants</span></div>
              <div><b>50+</b><span>Packages</span></div>
              <div><b>1000+</b><span>Happy Customers</span></div>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <form className="auth-form-v2" onSubmit={submit}>
            <div className="auth-form-logo"><Leaf size={22}/> NatureBloom</div>
            <h2>Welcome Back</h2>
            <p className="auth-form-sub">Sign in to your account to continue</p>

            {location.state?.registered && <div className="auth-success-msg">✅ Account created successfully! Please login with your new account.</div>}
            {checkoutRequested && (
              <div className="auth-info-msg">🛒 Your cart is waiting. Login to enter delivery details and continue checkout.</div>
            )}
            {error && <div className="auth-error-msg"><AlertCircle size={15}/> {error}</div>}

            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>

            <div className="auth-field">
              <label>Password</label>
              <div className="auth-pw-wrap">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                />
                <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>} 
                </button>
              </div>
            </div>

            <button className="auth-submit-btn" disabled={loading}>
              {loading ? 'Signing in...' : <><LogIn size={17}/> Sign In</>}
            </button>
            <div className="auth-divider"><span>Don't have an account?</span></div>
            <Link to="/register" state={registerState} className="auth-register-link">Create a free account →</Link>
          </form>
        </div>
      </div>
    </main>
  );
}
