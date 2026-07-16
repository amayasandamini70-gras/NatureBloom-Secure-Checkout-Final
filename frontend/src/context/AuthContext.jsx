import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);
const TOKEN_KEY = 'naturebloom_token';
const USER_KEY = 'naturebloom_user';

function loadStoredUser() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    localStorage.removeItem(USER_KEY);
    return null;
  }

  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);
  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState(() => !localStorage.getItem(TOKEN_KEY));
  const { showToast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setAuthReady(true);
      return;
    }

    api.get('/auth/me')
      .then((data) => {
        setUser(data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  async function login(email, password) {
    setLoading(true);
    try {
      const data = await api.post('/auth/login', {
        email: normalizeEmail(email),
        password
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      setUser(data.user);
      showToast('Login successful', 'success');
      return data.user;
    } finally {
      setLoading(false);
    }
  }

  async function register(payload) {
    setLoading(true);
    try {
      const data = await api.post('/auth/register', {
        ...payload,
        fullName: String(payload.fullName || '').trim(),
        email: normalizeEmail(payload.email),
        phone: String(payload.phone || '').trim(),
        address: String(payload.address || '').trim(),
        city: String(payload.city || '').trim()
      });
      showToast(data.message || 'Registration successful', 'success');
      return data;
    } finally {
      setLoading(false);
    }
  }

  async function updateProfile(payload) {
    const data = await api.put('/auth/profile', payload);
    setUser(data.user);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    showToast('Profile updated successfully', 'success');
    return data;
  }

  async function changePassword(payload) {
    const data = await api.post('/auth/change-password', payload);
    showToast(data.message || 'Password updated successfully', 'success');
    return data;
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    showToast('Logged out', 'info');
  }

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      loading,
      authReady
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
