import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Auth.css';

const API_URL = 'http://localhost:8080/api';

const VerifyEmail = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [loadingResend, setLoadingResend] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim() || !code.trim()) {
      setError('Please enter email and verification code.');
      return;
    }

    setLoadingVerify(true);

    try {
      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: code.trim() })
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(typeof payload === 'string' ? payload : payload?.message || 'Verification failed.');
        return;
      }

      setMessage(payload?.message || 'Email verified successfully. Redirecting to login...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError('Verification failed. Please try again.');
    } finally {
      setLoadingVerify(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Please enter your email to resend the code.');
      return;
    }

    setLoadingResend(true);

    try {
      const response = await fetch(`${API_URL}/auth/resend-verification-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(typeof payload === 'string' ? payload : payload?.message || 'Could not resend code.');
        return;
      }

      setMessage(payload?.message || 'If the email is registered, a verification code has been sent.');
    } catch (err) {
      setError('Could not resend code. Please try again.');
    } finally {
      setLoadingResend(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Verify Email</h1>
          <p>Activate your account using the verification code sent to your email</p>
        </div>

        {error && (
          <div className="auth-error">
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div style={{
            background: '#dcfce7',
            border: '1px solid #bbf7d0',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '16px',
            color: '#166534',
            fontSize: '14px',
            fontWeight: 500
          }}>
            {message}
          </div>
        )}

        <form onSubmit={handleVerify} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
              disabled={loadingVerify || loadingResend}
            />
          </div>

          <div className="form-group">
            <label>Verification Code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter 6-digit code"
              required
              disabled={loadingVerify || loadingResend}
            />
          </div>

          <button type="submit" className="auth-button" disabled={loadingVerify || loadingResend}>
            {loadingVerify ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <button
          type="button"
          className="auth-button"
          onClick={handleResend}
          disabled={loadingVerify || loadingResend}
          style={{ marginTop: '12px', background: '#1f2937', boxShadow: 'none' }}
        >
          {loadingResend ? 'Sending...' : 'Resend Verification Code'}
        </button>

        <div className="auth-footer">
          <p>
            Already verified? <Link to="/login">Sign in</Link>
          </p>
          <Link to="/register">Back to Register</Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
