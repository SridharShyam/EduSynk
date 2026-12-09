import React, { useState } from 'react';
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Repeat,
  HandHelping,
  CreditCard,
  Play,
  Pause,
  RotateCcw,
  FileCode2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INITIAL_SKILLS } from '../constants/skillsCatalog';

const SCENARIOS = [
  {
    id: 'barter',
    label: '2-Way Skill Swap',
    badge: 'Free',
    icon: Repeat,
    headline: 'Trade what you know for what you need',
    summary:
      'Pair with a peer whose offered skills match your learning goals and whose learning goals match yours. No fees, balanced commitment.',
    points: [
      'Reciprocal agreement sets weekly hours and format upfront',
      'Shared milestone checklist with partner co-signing',
      'Both participants earn verified ratings on completion'
    ]
  },
  {
    id: 'bounty',
    label: 'Open Learning Request',
    badge: '1-Way + Credits',
    icon: HandHelping,
    headline: 'Never get stuck without a direct swap',
    summary:
      'When no 2-way match exists for a niche skill, post an open learning request. Any mentor can step in to teach 1-way and earn Mentor Credits.',
    points: [
      'Breaks strict barter deadlocks for specialized subjects',
      'Mentors earn +1 Mentor Credit per completed 1-way session',
      'Redeem earned credits to mark future requests as Priority'
    ]
  },
  {
    id: 'escrow',
    label: 'Paid Mentorship Escrow',
    badge: 'Optional',
    icon: CreditCard,
    headline: 'Escrow-backed 1-way tutoring when you want it',
    summary:
      'Mentors can set an optional hourly rate for 1-way tutoring. Payments are held in escrow and released only after session completion.',
    points: [
      '90% goes directly to the student mentor, 10% platform fee',
      'Idempotent Stripe-ready checkout and payer release control',
      'Pro membership unlocks 10 concurrent active workspaces'
    ]
  }
];

export const LandingPage = ({ onGetStarted, onSignIn }) => {
  // Interactive Hero Simulator state
  const [teachSkill, setTeachSkill] = useState(INITIAL_SKILLS[0].name);
  const [learnSkill, setLearnSkill] = useState(INITIAL_SKILLS[1].name);
  const [previewTab, setPreviewTab] = useState('milestones');
  const [demoMilestones, setDemoMilestones] = useState([
    { id: 1, title: 'Align on project scope and weekly schedule', done: true, cosigned: true },
    { id: 2, title: 'Complete first live 1-on-1 working session', done: false, cosigned: false }
  ]);
  const [demoNotes, setDemoNotes] = useState('Session 1 Agenda:\n- Review fundamentals\n- Share starter exercises');
  const [demoTimerSeconds, setDemoTimerSeconds] = useState(25 * 60);
  const [demoTimerRunning, setDemoTimerRunning] = useState(false);
  const [activeScenarioId, setActiveScenarioId] = useState('barter');

  React.useEffect(() => {
    if (!demoTimerRunning) return;
    const id = setInterval(() => {
      setDemoTimerSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [demoTimerRunning]);

  const formatDemoTimer = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const resetPreview = () => {
    setDemoMilestones([
      { id: 1, title: 'Align on project scope and weekly schedule', done: true, cosigned: true },
      { id: 2, title: 'Complete first live 1-on-1 working session', done: false, cosigned: false }
    ]);
    setDemoNotes(`Session 1 Agenda:\n- ${teachSkill} walkthrough\n- ${learnSkill} practice`);
    setDemoTimerRunning(false);
    setDemoTimerSeconds(25 * 60);
  };

  const activeScenario = SCENARIOS.find((s) => s.id === activeScenarioId) || SCENARIOS[0];
  const isDistinct = teachSkill !== learnSkill;

  const toggleDemoMilestone = (id) => {
    setDemoMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, done: !m.done, cosigned: !m.done } : m))
    );
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      {/* Header */}
      <header className="navbar-header">
        <div
          style={{
            width: '100%',
            height: 60,
            padding: '0 clamp(20px, 4vw, 56px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Zap size={17} color="#ffffff" />
            </div>
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, lineHeight: 1.1 }}>EduSynk</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Peer Skill Exchange</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" onClick={onSignIn} className="btn btn-ghost btn-sm">
              Sign In
            </button>
            <button type="button" onClick={onGetStarted} className="btn btn-primary btn-sm">
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, width: '100%', padding: '44px clamp(20px, 4vw, 56px) 64px' }}>
        <div className="page-stack" style={{ gap: 56 }}>
          {/* Hero: Editorial Copy + Interactive Workspace Simulator */}
          <section className="split-2-1" style={{ alignItems: 'start', gap: 40 }}>
            <div style={{ paddingTop: 4 }}>
              <h1
                style={{
                  fontSize: 'clamp(2.25rem, 4.4vw, 3.35rem)',
                  fontWeight: 800,
                  lineHeight: 1.07,
                  letterSpacing: '-0.025em',
                  maxWidth: 680
                }}
              >
                Teach what you know. Learn what you need, peer to peer.
              </h1>

              <p
                style={{
                  fontSize: '1.04rem',
                  color: 'var(--text-secondary)',
                  marginTop: 16,
                  maxWidth: 600,
                  lineHeight: 1.6
                }}
              >
                EduSynk pairs university students for direct 1-on-1 skill exchanges. Declare custom skills, inspect compatibility before reaching out, and run sessions inside a shared workspace with co-signed milestones.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 28, flexWrap: 'wrap' }}>
                <button type="button" onClick={onGetStarted} className="btn btn-primary">
                  Create Student Account <ArrowRight size={16} />
                </button>
                <button type="button" onClick={onSignIn} className="btn btn-ghost">
                  Sign in to existing account
                </button>
              </div>

              {/* Grounded architectural highlights (hairline row, no icon boxes) */}
              <div
                style={{
                  marginTop: 36,
                  paddingTop: 20,
                  borderTop: '1px solid var(--border-color)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: 20
                }}
              >
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Custom skills
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Type any topic and set your exact learning goal.
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Dual sign-off
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Both peers confirm milestones and completion.
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Earned trust
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Reputation starts at zero and grows from reviews.
                  </div>
                </div>
              </div>
            </div>

            {/* Live Interactive Exchange Simulator */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Interactive Swap Preview</span>
                <span className="badge badge-primary" style={{ fontFamily: 'var(--font-mono)' }}>
                  {isDistinct ? 'Reciprocal Fit' : 'Pick 2 Skills'}
                </span>
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <div>
                  <label htmlFor="sim-teach" className="input-label" style={{ display: 'block', marginBottom: 4 }}>
                    You teach
                  </label>
                  <select
                    id="sim-teach"
                    value={teachSkill}
                    onChange={(e) => setTeachSkill(e.target.value)}
                    className="select-field"
                    style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                  >
                    {INITIAL_SKILLS.slice(0, 6).map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sim-learn" className="input-label" style={{ display: 'block', marginBottom: 4 }}>
                    You learn
                  </label>
                  <select
                    id="sim-learn"
                    value={learnSkill}
                    onChange={(e) => setLearnSkill(e.target.value)}
                    className="select-field"
                    style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                  >
                    {INITIAL_SKILLS.slice(0, 6).map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Interactive Workspace Tabs inside Demo Card */}
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setPreviewTab('milestones')}
                  className={`btn btn-sm ${previewTab === 'milestones' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, fontSize: '0.76rem', padding: '5px 8px' }}
                >
                  <CheckCircle2 size={13} /> Milestones
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('pad')}
                  className={`btn btn-sm ${previewTab === 'pad' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, fontSize: '0.76rem', padding: '5px 8px' }}
                >
                  <FileCode2 size={13} /> Shared Pad
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('timer')}
                  className={`btn btn-sm ${previewTab === 'timer' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, fontSize: '0.76rem', padding: '5px 8px' }}
                >
                  <Clock size={13} /> Timer
                </button>
              </div>

              {previewTab === 'milestones' && (
                <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Workspace Milestones (click to toggle)</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-primary)' }}>
                      {demoMilestones.filter((m) => m.done).length}/{demoMilestones.length} done
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {demoMilestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleDemoMilestone(m.id)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '7px 10px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontSize: '0.8rem'
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: m.done ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: m.done ? 'line-through' : 'none' }}>
                          <CheckCircle2 size={14} color={m.done ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                          {m.title}
                        </span>
                        {m.cosigned && <span className="badge badge-synergy">Co-signed</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {previewTab === 'pad' && (
                <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                    Live Notes ({teachSkill} &amp; {learnSkill})
                  </div>
                  <textarea
                    rows={4}
                    value={demoNotes}
                    onChange={(e) => setDemoNotes(e.target.value)}
                    className="textarea-field"
                    style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', background: 'var(--bg-secondary)' }}
                  />
                </div>
              )}

              {previewTab === 'timer' && (
                <div style={{ background: 'var(--bg-tertiary)', padding: 16, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Session Focus Timer</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.6rem', fontWeight: 800 }}>
                      {formatDemoTimer(demoTimerSeconds)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setDemoTimerRunning((r) => !r)}
                      className="btn btn-primary btn-sm"
                    >
                      {demoTimerRunning ? <><Pause size={13} /> Pause</> : <><Play size={13} /> Start</>}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDemoTimerRunning(false);
                        setDemoTimerSeconds(25 * 60);
                      }}
                      className="btn btn-secondary btn-sm"
                      aria-label="Reset timer"
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span>Interactive workspace preview</span>
                <button
                  type="button"
                  onClick={resetPreview}
                  style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
                >
                  Reset preview
                </button>
              </div>
            </div>
          </section>

          {/* Interactive Scenario Explorer (Replaces static 3-column cards) */}
          <section style={{ borderTop: '1px solid var(--border-color)', paddingTop: 32 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Built for every exchange scenario</h2>
                <p className="page-subtitle">Select a mode to see how EduSynk handles matches, unmatched requests, and paid tutoring.</p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist">
                {SCENARIOS.map((sc) => {
                  const Icon = sc.icon;
                  const isActive = sc.id === activeScenarioId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveScenarioId(sc.id)}
                      className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <Icon size={14} /> {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card split-1-2" style={{ gap: 28, alignItems: 'center' }}>
              <div>
                <span className="badge badge-primary" style={{ marginBottom: 10 }}>{activeScenario.badge}</span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 8 }}>{activeScenario.headline}</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {activeScenario.summary}
                </p>
              </div>

              <div style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {activeScenario.points.map((pt, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem' }}>
                    <CheckCircle2 size={16} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Bottom Callout */}
          <section
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              padding: '18px 24px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <ShieldCheck size={20} color="var(--accent-primary)" />
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Ready to start?</strong> Create an account, list your skills, and export a verified transcript as you complete exchanges.
              </span>
            </div>
            <button type="button" onClick={onGetStarted} className="btn btn-primary btn-sm">
              Get Started <ArrowRight size={14} />
            </button>
          </section>
        </div>
      </main>
    </div>
  );
};
