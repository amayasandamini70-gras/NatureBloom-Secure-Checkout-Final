import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf, Eye, EyeOff, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSafeReturnTo } from '../utils/checkoutFlow';

const FIELDS = [
  { key: 'fullName', label: 'Full Name', type: 'text', ph: 'Saman Perera', required: true },
  { key: 'email', label: 'Email Address', type: 'email', ph: 'saman@example.com', required: true },
  { key: 'password', label: 'Password', type: 'password', ph: 'Min 6 characters', required: true },
  { key: 'phone', label: 'Phone Number', type: 'text', ph: '07X XXX XXXX', required: false }
];

export default function Register() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const checkoutRequested = Boolean(location.state?.checkout || location.state?.returnTo === '/checkout');
  const [form, setForm] = useState({
    fullName: '',
    email: location.state?.email || '',
    password: '',
    phone: '',
    address: '',
    city: ''
  });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [pwStrength, setPwStrength] = useState(0);

  function change(key, val) {
    setForm(current => ({ ...current, [key]: val }));
    if (key === 'password') {
      let s = 0;
      if (val.length >= 6) s++;
      if (/[A-Z]/.test(val)) s++;
      if (/[0-9]/.test(val)) s++;
      if (/[^A-Za-z0-9]/.test(val)) s++;
      setPwStrength(s);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      const result = await register(form);
      const continueCheckout = checkoutRequested;
      navigate('/login', {
        replace: true,
        state: {
          registered: true,
          checkout: continueCheckout,
          returnTo: continueCheckout ? '/checkout' : getSafeReturnTo(location.state?.returnTo),
          email: result.registeredEmail || form.email.trim().toLowerCase()
        }
      });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    }
  }

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColor = ['', '#ef4444', '#f59e0b', '#3b82f6', '#22c55e'];
  const loginState = {
    checkout: checkoutRequested,
    returnTo: checkoutRequested ? '/checkout' : getSafeReturnTo(location.state?.returnTo),
    email: form.email
  };

  return (
    <main className="auth-page-v2">
      <div className="auth-split">
        <div className="auth-hero-panel">
          <div className="auth-hero-content">
            <Leaf size={48}/>
            <h1>Join NatureBloom</h1>
            <p>Create a secure account to order plants and manage your deliveries.</p>
            <div className="auth-hero-steps">
              <div><CheckCircle2 size={18}/><span>Create account, then login securely</span></div>
              <div><CheckCircle2 size={18}/><span>Continue to delivery details after secure login</span></div>
              <div><CheckCircle2 size={18}/><span>Order and track deliveries</span></div>
              <div><CheckCircle2 size={18}/><span>Get plant care guides</span></div>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <form className="auth-form-v2" onSubmit={submit}>
            <div className="auth-form-logo"><Leaf size={22}/> NatureBloom</div>
            <h2>Create Account</h2>
            <p className="auth-form-sub">Register first, then login with your new account</p>
            {checkoutRequested && <div className="auth-info-msg">🛒 Your cart is saved. Create your account, then login to enter delivery details and continue checkout.</div>}
            {error && <div className="auth-error-msg"><AlertCircle size={15}/> {error}</div>}

            <div className="auth-fields-grid">
              {FIELDS.map(f => (
                <div className="auth-field" key={f.key}>
                  <label>{f.label}{f.required && <span className="auth-req"> *</span>}</label>
                  {f.key === 'password' ? (
                    <>
                      <div className="auth-pw-wrap">
                        <input
                          type={showPw ? 'text' : 'password'}
                          value={form[f.key]}
                          onChange={e => change(f.key, e.target.value)}
                          placeholder={f.ph}
                          required={f.required}
                          autoComplete="new-password"
                        />
                        <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                          {showPw ? <EyeOff size={16}/> : <Eye size={16}/>} 
                        </button>
                      </div>
                      {form.password.length > 0 && (
                        <div className="auth-pw-strength">
                          <div className="auth-pw-bars">
                            {[1,2,3,4].map(i => <div key={i} className="auth-pw-bar" style={{ background: i <= pwStrength ? strengthColor[pwStrength] : '#e5e7eb' }} />)}
                          </div>
                          <span style={{ color: strengthColor[pwStrength] }}>{strengthLabel[pwStrength]}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <input
                      type={f.type}
                      value={form[f.key]}
                      onChange={e => change(f.key, e.target.value)}
                      placeholder={f.ph}
                      required={f.required}
                      autoComplete={f.key === 'email' ? 'email' : f.key === 'fullName' ? 'name' : 'tel'}
                    />
                  )}
                </div>
              ))}
            </div>

            <button className="auth-submit-btn" disabled={loading}>
              {loading ? 'Creating account...' : <><UserPlus size={17}/> Create Account & Go to Login</>}
            </button>
            <div className="auth-divider"><span>Already have an account?</span></div>
            <Link to="/login" state={loginState} className="auth-register-link">Sign in →</Link>
          </form>
        </div>
      </div>
    </main>
  );
}
