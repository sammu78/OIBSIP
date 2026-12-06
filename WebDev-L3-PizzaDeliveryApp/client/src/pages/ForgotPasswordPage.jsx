import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setDevResetUrl('');
    setSubmitting(true);

    try {
      const data = await api.forgotPassword(email);
      setMessage(data.message);
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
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
        <h1>Forgot Password</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Enter your registered email to receive a password reset link.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="fpEmail">Email Address</label>
            <input
              id="fpEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}
          {devResetUrl && (
            <div className="alert alert-info">
              Dev Email Preview:{' '}
              <Link
                to={new URL(devResetUrl).pathname + new URL(devResetUrl).search}
                style={{ fontWeight: 700, textDecoration: 'underline' }}
              >
                Open Password Reset Link
              </Link>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Sending Link...' : 'Send Reset Link'}
          </button>
        </form>

        <p style={{ marginTop: '1.2rem', fontSize: '0.9rem' }}>
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            &larr; Back to Login
          </Link>
        </p>
      </section>
    </div>
  );
}
