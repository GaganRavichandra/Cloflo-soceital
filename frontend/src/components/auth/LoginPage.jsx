import React, { useState } from 'react';
import { signIn, signUp, continueAsGuest } from '../../services/authPlaceholder';

export default function LoginPage({ onContinueAsGuest }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    const res = signIn(username, password);
    setNotice(res.message || '');
  };

  const handleSignUp = () => {
    const res = signUp(username, password);
    setNotice(res.message || '');
  };

  const handleGuest = () => {
    const res = continueAsGuest();
    if (res.ok) {
      onContinueAsGuest?.();
    }
  };

  return (
    <main className="login-page" aria-label="Sign in">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Bengaluru Urban Flood Digital Twin</h1>
          <p className="login-subtitle">3D Flood Simulation &amp; Flood-Aware Routing</p>
        </div>

        <form onSubmit={handleLogin} className="login-form" noValidate>
          <div className="login-field">
            <label htmlFor="login-username" className="login-label">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="login-input"
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password" className="login-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="login-input"
            />
          </div>

          <button type="submit" className="login-primary-btn">
            Log in
          </button>

          <div className="login-secondary-row">
            <button
              type="button"
              onClick={handleSignUp}
              className="login-secondary-btn"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={handleGuest}
              className="login-guest-btn"
            >
              Guest
            </button>
          </div>
        </form>

        <div className="login-notice" role="status" aria-live="polite">
          {notice || null}
        </div>
      </div>
    </main>
  );
}
