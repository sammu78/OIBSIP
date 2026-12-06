import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    async function runVerify() {
      if (!token) {
        setStatus('error');
        setMessage('Missing verification token.');
        return;
      }
      try {
        const res = await api.verifyEmail(token);
        setStatus('success');
        setMessage(res.message);
      } catch (err) {
        setStatus('error');
        setMessage(err.message);
      }
    }
    runVerify();
  }, [token]);

  return (
    <div className="container">
      <section className="card auth-box">
        <h1>Email Verification</h1>
        <div className={`alert ${status === 'success' ? 'alert-success' : status === 'error' ? 'alert-error' : 'alert-info'}`}>
          {message}
        </div>
        <div style={{ marginTop: '1.25rem' }}>
          <Link to="/login" className="btn btn-primary">
            Go to Login
          </Link>
        </div>
      </section>
    </div>
  );
}
