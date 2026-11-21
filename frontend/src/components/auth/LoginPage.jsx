import React, { useState } from 'react';
import { Droplets, Mail, User, Lock, Eye, EyeOff } from 'lucide-react';
import { signIn, signUp, continueAsGuest } from '../../services/authPlaceholder';

export default function LoginPage({
  onContinueAsGuest,
  onAuthSuccess,
  initialMode = 'login',
}) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignUpMode = mode === 'signup';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setNotice('');
    try {
      const res = isSignUpMode
        ? await signUp(email, password, username)
        : await signIn(email, password);

      if (res.ok && res.status === 'signed_in') {
        onAuthSuccess?.(res.session ?? null);
        return;
      }

      setNotice(res.message || '');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleMode = () => {
    if (isSubmitting) return;
    setMode((prev) => (prev === 'signup' ? 'login' : 'signup'));
    setNotice('');
  };

  const handleGuest = () => {
    if (isSubmitting) return;
    const res = continueAsGuest();
    if (res.ok) {
      onContinueAsGuest?.();
    }
  };

  return (
    <main className="login-page" aria-label={isSignUpMode ? 'Create account' : 'Sign in'}>
      <div className="login-card">
        <div className="login-header">
          <div className="login-brand">
            <span className="login-brand-icon" aria-hidden="true">
              <Droplets size={18} />
            </span>
            <h1 className="login-title">Bengaluru Urban Flood Digital Twin</h1>
          </div>
          <p className="login-subtitle">
            Real-time flood simulation and flood-aware routing for Bengaluru
          </p>
        </div>

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="login-field">
            <label htmlFor="login-email" className="login-label">
              Email
            </label>
            <div className="login-input-wrap">
              <Mail size={15} className="login-input-icon" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
                disabled={isSubmitting}
                className="login-input login-input-has-left"
              />
            </div>
          </div>

          {isSignUpMode && (
            <div className="login-field">
              <label htmlFor="login-username" className="login-label">
                Username (optional)
              </label>
              <div className="login-input-wrap">
                <User size={15} className="login-input-icon" aria-hidden="true" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  disabled={isSubmitting}
                  className="login-input login-input-has-left"
                />
              </div>
            </div>
          )}

          <div className="login-field">
            <label htmlFor="login-password" className="login-label">
              Password
            </label>
            <div className="login-input-wrap">
              <Lock size={15} className="login-input-icon" aria-hidden="true" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignUpMode ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                disabled={isSubmitting}
                className="login-input login-input-has-left login-input-has-right"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="login-pw-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                title={showPassword ? 'Hide password' : 'Show password'}
                disabled={isSubmitting}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button type="submit" className="login-primary-btn" disabled={isSubmitting}>
            {isSignUpMode
              ? isSubmitting
                ? 'Signing up…'
                : 'Create account'
              : isSubmitting
                ? 'Logging in…'
                : 'Log in'}
          </button>

          <div className="login-secondary-row">
            <button
              type="button"
              onClick={handleToggleMode}
              className="login-secondary-btn"
              disabled={isSubmitting}
            >
              {isSignUpMode ? 'Back to log in' : 'Sign up'}
            </button>
            <button
              type="button"
              onClick={handleGuest}
              className="login-guest-btn"
              disabled={isSubmitting}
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
