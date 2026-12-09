import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { SkillCombobox } from '../components/common/SkillCombobox';
import { SKILL_LEVELS } from '../constants/domain';
import {
  Activity,
  Clock,
  Users,
  BookOpen,
  Award,
  ArrowRight,
  Repeat,
  MessageSquare,
  ShieldCheck,
  Plus
} from 'lucide-react';

export const Dashboard = () => {
  const {
    currentUser,
    students,
    skills,
    exchanges,
    calculateSynergyScore,
    setActiveTab,
    setActiveExchangeId,
    acceptExchangeRequest,
    declineExchangeRequest,
    addTeachSkill,
    addLearnSkill
  } = useApp();

  const [quickTeachName, setQuickTeachName] = useState('');
  const [quickTeachNote, setQuickTeachNote] = useState('');
  const [quickLearnName, setQuickLearnName] = useState('');
  const [quickLearnGoal, setQuickLearnGoal] = useState('');

  if (!currentUser) return null;

  const activeUserId = currentUser?.userId || currentUser?.id;

  const userExchanges = exchanges.filter(
    (ex) => ex.requesterId === activeUserId || ex.recipientId === activeUserId
  );
  const activeExchanges = userExchanges.filter((ex) => ex.status === 'Active');
  const completedExchanges = userExchanges.filter((ex) => ex.status === 'Completed');
  const pendingIncoming = userExchanges.filter(
    (ex) => ex.recipientId === activeUserId && ex.status === 'Pending'
  );
  const pendingOutgoing = userExchanges.filter(
    (ex) => ex.requesterId === activeUserId && ex.status === 'Pending'
  );

  const otherStudents = students.filter((s) => (s.userId || s.id) !== activeUserId);
  const synergyMatches = otherStudents
    .map((student) => ({
      student,
      synergy: calculateSynergyScore(currentUser, student)
    }))
    .sort((a, b) => b.synergy.score - a.synergy.score);

  const topMatch = synergyMatches[0];
  const getSkillName = (id) => skills.find((s) => s.id === id || s.skillId === id)?.name || id;
  const getStudent = (id) => students.find((s) => s.id === id || s.userId === id);

  const needsOnboarding =
    (currentUser.teachSkills?.length || 0) === 0 || (currentUser.learnSkills?.length || 0) === 0;

  return (
    <div className="page-stack">
      {/* Left-aligned User Summary Header */}
      <section className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <UserAvatar name={currentUser.name} size={48} style={{ border: '2px solid var(--accent-primary)' }} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{currentUser.name}</h1>
              {completedExchanges.length > 0 && currentUser.verifiedBadge && (
                <span className="badge badge-synergy">
                  <ShieldCheck size={12} /> {currentUser.verifiedBadge}
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', marginTop: 2 }}>
              {currentUser.university || 'Campus Network'} · {currentUser.major || 'Student'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setActiveTab('students')} className="btn btn-primary btn-sm">
            <Users size={15} /> Find Partners
          </button>
          <button type="button" onClick={() => setActiveTab('skills')} className="btn btn-secondary btn-sm">
            <BookOpen size={15} /> Skill Catalog
          </button>
        </div>
      </section>

      {/* Interactive Onboarding Checklist when user has not added skills yet */}
      {needsOnboarding && (
        <section className="card" style={{ borderColor: 'var(--border-glow)' }}>
          <div className="section-header" style={{ marginBottom: 8 }}>
            <h2 className="section-title">Complete your skill setup</h2>
            <span className="badge badge-primary">Required for matching</span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
            Enter any skill you can teach and any skill you want to learn (pick a suggestion or type your own), plus what you want to focus on.
          </p>

          <div className="grid-2" style={{ gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <SkillCombobox
                skills={skills}
                value={quickTeachName}
                onChange={setQuickTeachName}
                placeholder="Skill you can teach (e.g., Rust, Python, Guitar)"
                ariaLabel="Skill you can teach"
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={quickTeachNote}
                  onChange={(e) => setQuickTeachNote(e.target.value)}
                  placeholder="What you offer (e.g., Code reviews, basics)"
                  className="input-field"
                  style={{ flex: 1 }}
                  aria-label="Teaching scope"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!quickTeachName.trim()) return;
                    addTeachSkill(quickTeachName, SKILL_LEVELS.INTERMEDIATE, quickTeachNote);
                    setQuickTeachName('');
                    setQuickTeachNote('');
                  }}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> Add Teach
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <SkillCombobox
                skills={skills}
                value={quickLearnName}
                onChange={setQuickLearnName}
                placeholder="Skill you want to learn (e.g., Figma, Korean, SQL)"
                ariaLabel="Skill you want to learn"
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={quickLearnGoal}
                  onChange={(e) => setQuickLearnGoal(e.target.value)}
                  placeholder="Your goal (e.g., Build a portfolio project)"
                  className="input-field"
                  style={{ flex: 1 }}
                  aria-label="Learning goal"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!quickLearnName.trim()) return;
                    addLearnSkill(quickLearnName, SKILL_LEVELS.BEGINNER, quickLearnGoal);
                    setQuickLearnName('');
                    setQuickLearnGoal('');
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  <Plus size={14} /> Add Learn
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4-Column Aligned KPI Row (Typographic, no icon boxes) */}
      <section className="grid-4" aria-label="Account summary metrics">
        <div className="stat-tile">
          <div className="stat-label">Active Exchanges</div>
          <div className="stat-value">{activeExchanges.length}</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">Skills Offered</div>
          <div className="stat-value">{currentUser.teachSkills?.length || 0}</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">Pending Proposals</div>
          <div className="stat-value">{pendingIncoming.length + pendingOutgoing.length}</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            {completedExchanges.length > 0 && currentUser.reputationScore > 0 ? 'Peer Rating' : 'Completed Exchanges'}
          </div>
          <div className="stat-value">
            {completedExchanges.length > 0 && currentUser.reputationScore > 0
              ? `${currentUser.reputationScore}%`
              : `${completedExchanges.length}`}
          </div>
        </div>
      </section>

      {/* Main Asymmetric 2:1 Workspace Split */}
      <div className="split-2-1">
        {/* Left: Actionable Exchange Queue */}
        <section>
          <div className="section-header">
            <h2 className="section-title">
              <Clock size={17} color="var(--accent-primary)" /> Exchange Queue
            </h2>
            <button type="button" onClick={() => setActiveTab('exchanges')} className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </button>
          </div>

          {pendingIncoming.length > 0 ? (
            <div className="list-stack">
              {pendingIncoming.map((ex) => {
                const requester = getStudent(ex.requesterId);
                return (
                  <div
                    key={ex.id}
                    className="card"
                    style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <UserAvatar name={requester?.name} size={38} />
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                          {requester?.name} proposed a skill exchange
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                          Offers <strong>{getSkillName(ex.offeredSkillId)}</strong> · Wants <strong>{getSkillName(ex.requestedSkillId)}</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={() => acceptExchangeRequest(ex.id)} className="btn btn-primary btn-sm">
                        Accept
                      </button>
                      <button type="button" onClick={() => declineExchangeRequest(ex.id)} className="btn btn-secondary btn-sm">
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : activeExchanges.length > 0 ? (
            <div className="list-stack">
              {activeExchanges.map((ex) => {
                const partnerId = ex.requesterId === activeUserId ? ex.recipientId : ex.requesterId;
                const partner = getStudent(partnerId);
                const incompleteTask = ex.milestones?.find((m) => !m.completed);

                return (
                  <div key={ex.id} className="card">
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <UserAvatar name={partner?.name} size={34} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                            Active exchange with {partner?.name}
                          </div>
                          <span className="badge badge-Active" style={{ marginTop: 4 }}>Active</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExchangeId(ex.id);
                          setActiveTab('exchanges');
                        }}
                        className="btn btn-outline btn-sm"
                      >
                        <MessageSquare size={14} /> Open Workspace
                      </button>
                    </div>
                    {incompleteTask && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)', padding: '8px 12px', borderRadius: 'var(--radius-md)' }}>
                        Next milestone: <strong>{incompleteTask.title}</strong>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No active exchanges yet</p>
              <p style={{ fontSize: '0.84rem' }}>Find registered peers in Find Partners to propose a reciprocal skill swap.</p>
              <button type="button" onClick={() => setActiveTab('students')} className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
                <Users size={14} /> Browse Peers
              </button>
            </div>
          )}
        </section>

        {/* Right: Top Match & Skill Summary */}
        <aside className="list-stack">
          {topMatch && (
            <div className="card" style={{ borderColor: 'var(--border-glow)' }}>
              <div className="section-header" style={{ marginBottom: 12 }}>
                <h2 className="section-title" style={{ fontSize: '0.96rem' }}>
                  <Activity size={16} color="var(--accent-primary)" /> Top Mutual Match
                </h2>
                <span className="badge badge-synergy">{topMatch.synergy.score}% Fit</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <UserAvatar name={topMatch.student.name} size={40} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{topMatch.student.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {topMatch.student.university} · {topMatch.student.major}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('students')}
                className="btn btn-primary btn-sm"
                style={{ width: '100%' }}
              >
                View Match Details <ArrowRight size={14} />
              </button>
            </div>
          )}

          <div className="card">
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: '0.96rem' }}>Your Skill Profile</h2>
              <button type="button" onClick={() => setActiveTab('profile')} className="btn btn-ghost btn-sm">
                Manage
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.82rem' }}>
              <div>
                <div style={{ color: 'var(--text-muted)', marginBottom: 6 }}>Offering</div>
                {currentUser.teachSkills?.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {currentUser.teachSkills.map((ts) => (
                      <span key={ts.skillId} className="badge badge-synergy">{getSkillName(ts.skillId)}</span>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None added yet</span>
                )}
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', marginBottom: 6 }}>Learning</div>
                {currentUser.learnSkills?.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {currentUser.learnSkills.map((ls) => (
                      <span key={ls.skillId} className="badge badge-primary">{getSkillName(ls.skillId)}</span>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None added yet</span>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
