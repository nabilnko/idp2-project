import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';

const API_URL = 'http://localhost:8080/api';

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loadingRequest, setLoadingRequest] = useState(false);
  const [loadingReset, setLoadingReset] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSendCode = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoadingRequest(true);

    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(typeof payload === 'string' ? payload : payload?.message || 'Could not send reset code.');
        return;
      }

      setMessage(payload?.message || 'If the email is registered, a reset code has been sent.');
    } catch (err) {
      setError('Unable to send reset code. Please try again.');
    } finally {
      setLoadingRequest(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim() || !code.trim() || !newPassword || !confirmPassword) {
      setError('Please complete all fields.');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoadingReset(true);

    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          newPassword
        })
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(typeof payload === 'string' ? payload : payload?.message || 'Password reset failed.');
        return;
      }

      setMessage(payload?.message || 'Password reset successful. Redirecting to login...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError('Password reset failed. Please try again.');
    } finally {
      setLoadingReset(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Forgot Password</h1>
          <p>Get a reset code by email and set a new password</p>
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

        <form onSubmit={handleSendCode} className="auth-form" style={{ marginBottom: '20px' }}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
              disabled={loadingRequest || loadingReset}
            />
          </div>

          <button type="submit" className="auth-button" disabled={loadingRequest || loadingReset}>
            {loadingRequest ? 'Sending code...' : 'Send Reset Code'}
          </button>
        </form>

        <form onSubmit={handleResetPassword} className="auth-form">
          <div className="form-group">
            <label>Reset Code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter 6-digit code"
              required
              disabled={loadingRequest || loadingReset}
            />
          </div>

          <div className="form-group">
            <label>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              required
              disabled={loadingRequest || loadingReset}
            />
          </div>

          <div className="form-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              required
              disabled={loadingRequest || loadingReset}
            />
          </div>

          <button type="submit" className="auth-button" disabled={loadingRequest || loadingReset}>
            {loadingReset ? 'Resetting password...' : 'Reset Password'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Remember your password? <Link to="/login">Sign in</Link>
          </p>
          <Link to="/" className="auth-home-link">Go to Homepage</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
