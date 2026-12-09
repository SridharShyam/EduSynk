import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AVAILABILITY_OPTIONS, LEARNING_FORMATS } from '../constants/domain';
import { ArrowLeft, LogIn, UserPlus, AlertCircle, Zap } from 'lucide-react';

export const AuthPage = ({ initialMode = 'login', onBack }) => {
  const { login, register } = useApp();

  const [isSignup, setIsSignup] = useState(initialMode === 'register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [availability, setAvailability] = useState(AVAILABILITY_OPTIONS[0]);
  const [preferredFormat, setPreferredFormat] = useState(Object.values(LEARNING_FORMATS)[0]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignup) {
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
              onClick={() => { setIsSignup(false); setError(''); }}
              className={`btn btn-sm ${!isSignup ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsSignup(true); setError(''); }}
              className={`btn btn-sm ${isSignup ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
            >
              <UserPlus size={15} /> Create Account
            </button>
          </div>

          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 4 }}>
            {isSignup ? 'Create your student account' : 'Sign in to EduSynk'}
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
            {isSignup
              ? 'Register to set up your skills and start matching with peers.'
              : 'Enter your university email and password to open your workspace.'}
          </p>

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

            <div className="input-group" style={{ marginBottom: 16 }}>
              <label htmlFor="auth-password" className="input-label">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder={isSignup ? 'Minimum 8 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                minLength={isSignup ? 8 : 1}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {isSignup ? <UserPlus size={16} /> : <LogIn size={16} />}
              <span>{loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Sign In'}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
