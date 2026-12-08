import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isRegisterMode && !/^\d{10}$/.test(phone.trim())) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isRegisterMode ? '/auth/register' : '/auth/login';
      const payload = isRegisterMode
        ? { name: name.trim(), email: email.trim(), password, phone: phone.trim() }
        : { email: email.trim(), password };

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Authentication failed. Please try again.');
        return;
      }

      if (isRegisterMode) {
        setSuccessMsg('Patient account created! You can now sign in.');
        setIsRegisterMode(false);
        setPassword('');
      } else {
        login(data.user, data.token);
        navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
      }
    } catch {
      setError('Unable to reach the server. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <span className="eyebrow">Multi-Speciality Clinic Portal</span>
        <h1>Book clinic visits without double-booked slots.</h1>
        <p className="lead-text">
          MediSlot gives patients real-time slot availability, transparent video and
          in-person pricing, and instant booking confirmations.
        </p>
        <div className="feature-list">
          <div className="feature-chip">8 Daily Clinic Slots (09:00 – 12:30)</div>
          <div className="feature-chip">20% Discount on Video Consultations</div>
          <div className="feature-chip">Instant Booking Number & Status Tracking</div>
        </div>
      </div>

      <div className="panel-card auth-card">
        <div className="tab-switch">
          <button
            type="button"
            className={!isRegisterMode ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setIsRegisterMode(false);
              setError('');
              setSuccessMsg('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={isRegisterMode ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setIsRegisterMode(true);
              setError('');
              setSuccessMsg('');
            }}
          >
            New Patient
          </button>
        </div>

        <h2 className="panel-title">
          {isRegisterMode ? 'Create Patient Account' : 'Welcome Back'}
        </h2>
        <p className="panel-subtitle">
          {isRegisterMode
            ? 'Register with your details to book appointments online.'
            : 'Sign in with your patient or doctor credentials.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {isRegisterMode && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">10-Digit Mobile Number</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
              minLength={6}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading
              ? 'Please wait…'
              : isRegisterMode
              ? 'Register as Patient'
              : 'Sign In'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
