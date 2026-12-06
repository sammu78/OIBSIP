import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [devVerifyUrl, setDevVerifyUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevVerifyUrl('');
    setSubmitting(true);

    try {
      const data = await api.register({ name, email, password });
      setSuccessMsg(data.message);
      if (data.devVerificationUrl) {
        setDevVerifyUrl(data.devVerificationUrl);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <section className="card auth-box">
        <span className="badge">New Customer Account</span>
        <h1 style={{ marginTop: '0.6rem' }}>Register</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Email verification is required before placing orders.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="regName">Full Name</label>
            <input
              id="regName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sameer"
            />
          </div>
          <div className="field">
            <label htmlFor="regEmail">Email Address</label>
            <input
              id="regEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="field">
            <label htmlFor="regPassword">Password (min 8 chars + 1 number)</label>
            <input
              id="regPassword"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="e.g., PizzaLover1"
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}
          {devVerifyUrl && (
            <div className="alert alert-info">
              Dev Email Preview:{' '}
              <Link
                to={new URL(devVerifyUrl).pathname + new URL(devVerifyUrl).search}
                style={{ fontWeight: 700, textDecoration: 'underline' }}
              >
                Click here to verify email now
              </Link>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p style={{ marginTop: '1.2rem', fontSize: '0.9rem' }}>
          Already verified?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Back to Login
          </Link>
        </p>
      </section>
    </div>
  );
}
