import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [needsVerify, setNeedsVerify] = useState(false);
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { saveSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setNeedsVerify(false);
    setSubmitting(true);

    try {
      const data = await api.login({ email, password });
      saveSession(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.message);
      if (err.data?.needsVerification) {
        setNeedsVerify(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    try {
      const res = await api.resendVerification(email);
      setInfo(res.devVerificationUrl ? `Verification link: ${res.devVerificationUrl}` : res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <section className="card auth-box">
        <span className="badge">Customer Sign In</span>
        <h1 style={{ marginTop: '0.6rem' }}>Welcome Back</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Sign in to customize pizzas, complete checkout, and track live delivery status.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="loginEmail">Email Address</label>
            <input
              id="loginEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="field">
            <label htmlFor="loginPassword">Password</label>
            <input
              id="loginPassword"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {info && <div className="alert alert-info">{info}</div>}

          {needsVerify && (
            <button type="button" className="btn btn-outline" onClick={handleResend}>
              Resend Verification Email
            </button>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing In...' : 'Login'}
          </button>
        </form>

        <div style={{ marginTop: '1.2rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
          <Link to="/forgot-password" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Forgot Password?
          </Link>
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create Account
          </Link>
        </div>
      </section>
    </div>
  );
}
