import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import ApiClient from '../services/apiClient';
import { AVAILABILITY_OPTIONS, LEARNING_FORMATS } from '../constants/domain';
import { ArrowLeft, LogIn, UserPlus, AlertCircle, CheckCircle, KeyRound, Zap } from 'lucide-react';

export const AuthPage = ({ initialMode = 'login', onBack }) => {
  const { login, register } = useApp();

  const [mode, setMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const isSignup = mode === 'register';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [availability, setAvailability] = useState(AVAILABILITY_OPTIONS[0]);
  const [preferredFormat, setPreferredFormat] = useState(Object.values(LEARNING_FORMATS)[0]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'register') {
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters long.');
        }
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          university: university.trim() || 'Campus University',
          major: major.trim() || 'General Studies',
          availability,
          preferredFormat
        });
      } else if (mode === 'forgot') {
        await ApiClient.forgotPassword(email.trim());
        setNotice('If an account exists for that email, a reset token has been generated. Enter your token below.');
        setMode('reset');
      } else if (mode === 'reset') {
        if (password.length < 8) {
          throw new Error('New password must be at least 8 characters long.');
        }
        await ApiClient.resetPassword(resetToken.trim(), password);
        setNotice('Password updated. You can now sign in with your new password.');
        setPassword('');
        setResetToken('');
        setMode('login');
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="navbar-header">
        <div
          style={{
            width: '100%',
            height: 60,
            padding: '0 clamp(20px, 4vw, 56px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <button type="button" onClick={onBack} className="btn btn-ghost btn-sm">
            <ArrowLeft size={16} /> Back to Home
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Zap size={17} color="var(--accent-primary)" />
            <span style={{ fontWeight: 800, fontSize: '1rem' }}>EduSynk</span>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 20px' }}>
        <div className="card" style={{ width: '100%', maxWidth: 440, padding: 24 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 18, borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setNotice(''); }}
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setNotice(''); }}
              className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
            >
              <UserPlus size={15} /> Create Account
            </button>
          </div>

          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 4 }}>
            {mode === 'register'
              ? 'Create your student account'
              : mode === 'forgot'
                ? 'Reset your password'
                : mode === 'reset'
                  ? 'Set a new password'
                  : 'Sign in to EduSynk'}
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
            {mode === 'register'
              ? 'Register to set up your skills and start matching with peers.'
              : mode === 'forgot'
                ? 'Enter your university email to generate a password reset token.'
                : mode === 'reset'
                  ? 'Paste your reset token and choose a new password (8+ characters).'
                  : 'Enter your university email and password to open your workspace.'}
          </p>

          {notice && (
            <div
              role="status"
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(29, 78, 216, 0.08)',
                border: '1px solid rgba(29, 78, 216, 0.25)',
                color: 'var(--accent-primary)',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 14
              }}
            >
              <CheckCircle size={15} />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(220, 38, 38, 0.12)',
                border: '1px solid rgba(220, 38, 38, 0.35)',
                color: 'var(--accent-rose)',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 14
              }}
            >
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <div className="input-group" style={{ marginBottom: 12 }}>
                  <label htmlFor="auth-name" className="input-label">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    placeholder="e.g., Priya Nair"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group" style={{ marginBottom: 12 }}>
                    <label htmlFor="auth-uni" className="input-label">University</label>
                    <input
                      id="auth-uni"
                      type="text"
                      placeholder="University name"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                  <div className="input-group" style={{ marginBottom: 12 }}>
                    <label htmlFor="auth-major" className="input-label">Major</label>
                    <input
                      id="auth-major"
                      type="text"
                      placeholder="e.g., Computer Science"
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group" style={{ marginBottom: 12 }}>
                    <label htmlFor="auth-avail" className="input-label">Availability</label>
                    <select
                      id="auth-avail"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      className="select-field"
                    >
                      {AVAILABILITY_OPTIONS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group" style={{ marginBottom: 12 }}>
                    <label htmlFor="auth-fmt" className="input-label">Format</label>
                    <select
                      id="auth-fmt"
                      value={preferredFormat}
                      onChange={(e) => setPreferredFormat(e.target.value)}
                      className="select-field"
                    >
                      {Object.values(LEARNING_FORMATS).map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {mode !== 'reset' && (
              <div className="input-group" style={{ marginBottom: 12 }}>
                <label htmlFor="auth-email" className="input-label">University Email</label>
                <input
                  id="auth-email"
                  type="email"
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
            )}

            {mode === 'reset' && (
              <div className="input-group" style={{ marginBottom: 12 }}>
                <label htmlFor="auth-reset-token" className="input-label">Reset Token</label>
                <input
                  id="auth-reset-token"
                  type="text"
                  placeholder="Paste reset token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="input-group" style={{ marginBottom: 16 }}>
                <label htmlFor="auth-password" className="input-label">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  placeholder={isSignup || mode === 'reset' ? 'Minimum 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  minLength={isSignup || mode === 'reset' ? 8 : 1}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {mode === 'register' ? (
                <UserPlus size={16} />
              ) : mode === 'forgot' || mode === 'reset' ? (
                <KeyRound size={16} />
              ) : (
                <LogIn size={16} />
              )}
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'register'
                    ? 'Create Account'
                    : mode === 'forgot'
                      ? 'Send Reset Instructions'
                      : mode === 'reset'
                        ? 'Update Password'
                        : 'Sign In'}
              </span>
            </button>

            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 4px', color: 'var(--text-secondary)' }}
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 4px', color: 'var(--text-secondary)' }}
                >
                  Back to Sign In
                </button>
              )}
              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => { setMode('reset'); setError(''); setNotice(''); }}
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 4px', color: 'var(--accent-primary)' }}
                >
                  Have a token?
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
