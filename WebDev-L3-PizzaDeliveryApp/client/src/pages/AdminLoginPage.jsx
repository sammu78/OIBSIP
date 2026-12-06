import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { saveSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await api.adminLogin({ email, password });
      saveSession(data.token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <section className="card auth-box">
        <span className="badge warning">Staff Only &middot; Separate Admin Login</span>
        <h1 style={{ marginTop: '0.6rem' }}>Admin Portal Sign In</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Authorized kitchen &amp; inventory managers only. Not accessible via customer registration.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="adminEmail">Admin Email</label>
            <input
              id="adminEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@pizzacraft.local"
            />
          </div>
          <div className="field">
            <label htmlFor="adminPassword">Password</label>
            <input
              id="adminPassword"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Verifying...' : 'Sign In as Admin'}
          </button>
        </form>
      </section>
    </div>
  );
}
