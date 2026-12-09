import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { SkillCombobox } from '../components/common/SkillCombobox';
import { AVAILABILITY_OPTIONS, LEARNING_FORMATS, SKILL_LEVELS } from '../constants/domain';
import {
  User,
  ShieldCheck,
  BookOpen,
  Award,
  Calendar,
  Globe,
  Edit3,
  Save,
  X,
  Star,
  Plus,
  Trash2,
  Download,
  Bookmark
} from 'lucide-react';

const LEVEL_OPTIONS = Object.values(SKILL_LEVELS);

export const ProfilePage = () => {
  const {
    currentUser,
    skills,
    exchanges,
    updateCurrentUserProfile,
    addTeachSkill,
    removeTeachSkill,
    addLearnSkill,
    removeLearnSkill,
    getExchangeSlotInfo,
    addToast
  } = useApp();

  const [editMode, setEditMode] = useState(false);
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [university, setUniversity] = useState(currentUser?.university || '');
  const [major, setMajor] = useState(currentUser?.major || '');
  const [availability, setAvailability] = useState(currentUser?.availability || AVAILABILITY_OPTIONS[0]);
  const [preferredFormat, setPreferredFormat] = useState(currentUser?.preferredFormat || Object.values(LEARNING_FORMATS)[0]);
  const [hourlyRate, setHourlyRate] = useState(currentUser?.hourlyRate || 0);

  const [newTeachName, setNewTeachName] = useState('');
  const [newTeachLevel, setNewTeachLevel] = useState(LEVEL_OPTIONS[1]);
  const [newTeachNote, setNewTeachNote] = useState('');
  const [newLearnName, setNewLearnName] = useState('');
  const [newLearnLevel, setNewLearnLevel] = useState(LEVEL_OPTIONS[0]);
  const [newLearnGoal, setNewLearnGoal] = useState('');

  if (!currentUser) return null;

  const getSkillName = (id) => skills.find((s) => s.id === id || s.skillId === id)?.name || id;
  const activeUserId = currentUser?.userId || currentUser?.id;
  const slotInfo = getExchangeSlotInfo(activeUserId);

  const userExchanges = exchanges.filter(
    (ex) => ex.requesterId === activeUserId || ex.recipientId === activeUserId
  );

  const completedExchangesWithFeedback = userExchanges.filter(
    (ex) => ex.status === 'Completed' && ex.feedback
  );

  const cosignedMilestonesCount = userExchanges.reduce(
    (sum, ex) => sum + (ex.milestones?.filter((m) => m.completed && m.confirmedByPartner).length || 0),
    0
  );

  const pinnedTakeaways = userExchanges.flatMap((ex) =>
    (ex.sessionLogs || [])
      .filter((log) => log.pinnedHighlight)
      .map((log) => ({ ...log, exchangeId: ex.id }))
  );

  const traitEntries = Object.entries(currentUser.traitCounts || {});

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateCurrentUserProfile({
      bio,
      university,
      major,
      availability,
      preferredFormat,
      hourlyRate: Math.max(0, Math.min(200, Number(hourlyRate) || 0))
    });
    setEditMode(false);
  };

  const handleExportTranscript = () => {
    const lines = [
      `EDUSYNK VERIFIED SKILL TRANSCRIPT`,
      `Student: ${currentUser.name}`,
      `University: ${currentUser.university || 'N/A'}`,
      `Major: ${currentUser.major || 'N/A'}`,
      `Credibility Tier: ${currentUser.verifiedBadge || 'New Member'}`,
      `Reputation Score: ${currentUser.reputationScore ? `${currentUser.reputationScore}%` : 'Unrated'}`,
      `Completed Exchanges: ${slotInfo.completedCount}`,
      `Co-Signed Milestones: ${cosignedMilestonesCount}`,
      ``,
      `SKILLS OFFERED (WITH PEER ENDORSEMENTS):`,
      ...(currentUser.teachSkills || []).map((ts) => {
        const count = currentUser.endorsements?.[ts.skillId] || 0;
        return `- ${getSkillName(ts.skillId)} (${ts.level}) | ${count} peer endorsement(s)`;
      }),
      ``,
      `SKILLS IN PROGRESS:`,
      ...(currentUser.learnSkills || []).map(
        (ls) => `- ${getSkillName(ls.skillId)} (${ls.level})`
      ),
      ``,
      `PEER RECOGNITION TRAITS:`,
      ...(traitEntries.length > 0
        ? traitEntries.map(([trait, count]) => `- ${trait}: ${count}`)
        : ['- None recorded yet']),
      ``,
      `VERIFIED PEER REVIEWS:`,
      ...(completedExchangesWithFeedback.length > 0
        ? completedExchangesWithFeedback.map((ex) => {
            const isReq = ex.requesterId === activeUserId;
            const r = isReq ? ex.feedback.user2Rating : ex.feedback.user1Rating;
            const c = isReq ? ex.feedback.user2Comment : ex.feedback.user1Comment;
            return c ? `- [${r}/5] ${c}` : '';
          }).filter(Boolean)
        : ['- None recorded yet'])
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(currentUser.name || 'student').toLowerCase().replace(/\s+/g, '_')}_skill_transcript.txt`;
    link.click();
    URL.revokeObjectURL(url);
    addToast('Skill transcript exported.', 'success');
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <User size={22} color="var(--accent-primary)" /> Student Credibility Profile
          </h1>
          <p className="page-subtitle">
            Manage your skill credentials, peer endorsements, exchange capacity, and verified reviews.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={handleExportTranscript} className="btn btn-secondary btn-sm">
            <Download size={15} /> Export Transcript
          </button>
          <button type="button" onClick={() => setEditMode(!editMode)} className="btn btn-secondary btn-sm">
            {editMode ? <><X size={15} /> Cancel</> : <><Edit3 size={15} /> Edit Profile</>}
          </button>
        </div>
      </div>

      {/* Credibility Summary Row */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">Credibility Tier</div>
          <div className="stat-value" style={{ fontSize: '1.05rem' }}>
            {currentUser.verifiedBadge || 'New Member'}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Peer Rating</div>
          <div className="stat-value">
            {currentUser.reputationScore > 0 ? `${currentUser.reputationScore}%` : 'Unrated'}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Active Exchange Slots</div>
          <div className="stat-value">{slotInfo.activeCount} / {slotInfo.maxSlots}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Co-Signed Milestones</div>
          <div className="stat-value">{cosignedMilestonesCount}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Mentor Credits</div>
          <div className="stat-value">{currentUser.mentorCredits || 0}</div>
        </div>
      </div>

      {/* Main Profile Card */}
      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
          <UserAvatar name={currentUser.name} size={64} style={{ border: '2px solid var(--accent-primary)' }} />

          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{currentUser.name}</h2>
              {currentUser.verifiedBadge && (
                <span className="badge badge-synergy">
                  <ShieldCheck size={13} /> {currentUser.verifiedBadge}
                </span>
              )}
            </div>

            {!editMode ? (
              <>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: 4 }}>
                  {currentUser.university} · {currentUser.major}
                </p>
                {currentUser.bio && (
                  <p style={{ marginTop: 8, fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text-primary)' }}>
                    {currentUser.bio}
                  </p>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} color="var(--accent-primary)" /> Availability: <strong style={{ color: 'var(--text-primary)' }}>{currentUser.availability}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Globe size={14} color="var(--accent-primary)" /> Format: <strong style={{ color: 'var(--text-primary)' }}>{currentUser.preferredFormat}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    Paid 1-Way Rate: <strong style={{ color: 'var(--text-primary)' }}>{currentUser.hourlyRate > 0 ? `$${currentUser.hourlyRate}/hr` : 'Free Barter Only'}</strong>
                  </span>
                </div>

                {traitEntries.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                    {traitEntries.map(([trait, count]) => (
                      <span key={trait} className="badge badge-primary">
                        {trait} ({count})
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={handleSaveProfile} style={{ marginTop: 14 }}>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="input-group">
                    <label className="input-label">University</label>
                    <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="input-field" required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Major &amp; Year</label>
                    <input type="text" value={major} onChange={(e) => setMajor(e.target.value)} className="input-field" required />
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Short Bio</label>
                  <textarea rows="3" value={bio} onChange={(e) => setBio(e.target.value)} className="textarea-field" required />
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="input-group">
                    <label className="input-label">Availability</label>
                    <select value={availability} onChange={(e) => setAvailability(e.target.value)} className="select-field">
                      {AVAILABILITY_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Preferred Format</label>
                    <select value={preferredFormat} onChange={(e) => setPreferredFormat(e.target.value)} className="select-field">
                      {Object.values(LEARNING_FORMATS).map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Optional Paid 1-Way Rate (USD/hr, 0 = Free Barter Only)</label>
                  <input
                    type="number"
                    min="0"
                    max="200"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(Number(e.target.value))}
                    className="input-field"
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-sm">
                  <Save size={15} /> Save Changes
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Skills 2-Column Grid */}
      <div className="grid-2">
        <div className="card">
          <h3 className="section-title" style={{ marginBottom: 12, color: 'var(--accent-primary)' }}>
            <BookOpen size={17} /> Skills You Can Teach
          </h3>

          <div className="list-stack" style={{ marginBottom: 12 }}>
            {currentUser.teachSkills?.map((ts) => {
              const endorsementCount = currentUser.endorsements?.[ts.skillId] || 0;
              return (
                <div key={ts.skillId} style={{ background: 'var(--bg-tertiary)', padding: '10px 12px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{getSkillName(ts.skillId)}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {endorsementCount > 0 ? `${endorsementCount} peer endorsement(s)` : (ts.notes || 'Available for sessions')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="badge badge-synergy">{ts.level}</span>
                    <button
                      type="button"
                      onClick={() => removeTeachSkill(ts.skillId)}
                      className="btn-icon"
                      style={{ width: 28, height: 28, color: 'var(--text-muted)' }}
                      aria-label={`Remove ${getSkillName(ts.skillId)}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <SkillCombobox
                skills={skills}
                value={newTeachName}
                onChange={setNewTeachName}
                placeholder="Type any skill to teach (or pick suggestion)"
                ariaLabel="Skill to teach"
                inputStyle={{ padding: '6px 10px' }}
              />
              <select
                value={newTeachLevel}
                onChange={(e) => setNewTeachLevel(e.target.value)}
                className="select-field"
                style={{ width: 'auto', padding: '6px 10px' }}
                aria-label="Select teaching level"
              >
                {LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={newTeachNote}
                onChange={(e) => setNewTeachNote(e.target.value)}
                placeholder="What you can help with (optional)"
                className="input-field"
                style={{ flex: 1, padding: '6px 10px' }}
                aria-label="Teaching notes"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newTeachName.trim()) return;
                  addTeachSkill(newTeachName, newTeachLevel, newTeachNote);
                  setNewTeachName('');
                  setNewTeachNote('');
                }}
                className="btn btn-primary btn-sm"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="section-title" style={{ marginBottom: 12, color: 'var(--accent-primary)' }}>
            <Award size={17} /> Skills You Want to Learn
          </h3>

          <div className="list-stack" style={{ marginBottom: 12 }}>
            {currentUser.learnSkills?.map((ls) => (
              <div key={ls.skillId} style={{ background: 'var(--bg-tertiary)', padding: '10px 12px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{getSkillName(ls.skillId)}</div>
                  {ls.targetGoal && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Target: {ls.targetGoal}</div>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="badge badge-neutral">{ls.level}</span>
                  <button
                    type="button"
                    onClick={() => removeLearnSkill(ls.skillId)}
                    className="btn-icon"
                    style={{ width: 28, height: 28, color: 'var(--text-muted)' }}
                    aria-label={`Remove ${getSkillName(ls.skillId)}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <SkillCombobox
                skills={skills}
                value={newLearnName}
                onChange={setNewLearnName}
                placeholder="Type any skill to learn (or pick suggestion)"
                ariaLabel="Skill to learn"
                inputStyle={{ padding: '6px 10px' }}
              />
              <select
                value={newLearnLevel}
                onChange={(e) => setNewLearnLevel(e.target.value)}
                className="select-field"
                style={{ width: 'auto', padding: '6px 10px' }}
                aria-label="Select current level"
              >
                {LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={newLearnGoal}
                onChange={(e) => setNewLearnGoal(e.target.value)}
                placeholder="Your learning goal or expectation (optional)"
                className="input-field"
                style={{ flex: 1, padding: '6px 10px' }}
                aria-label="Learning goal"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newLearnName.trim()) return;
                  addLearnSkill(newLearnName, newLearnLevel, newLearnGoal);
                  setNewLearnName('');
                  setNewLearnGoal('');
                }}
                className="btn btn-primary btn-sm"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pinned Session Takeaways & Verified Reviews */}
      <div className="grid-2">
        <section className="card">
          <h3 className="section-title" style={{ marginBottom: 12 }}>
            <Bookmark size={17} color="var(--accent-primary)" /> Pinned Session Takeaways ({pinnedTakeaways.length})
          </h3>
          {pinnedTakeaways.length > 0 ? (
            <div className="list-stack">
              {pinnedTakeaways.map((log) => (
                <div key={log.id} style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{log.date}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}>{log.topic}</div>
                  {log.notes && <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>{log.notes}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
              No pinned takeaways yet. Pin standout session logs from any Exchange Workspace.
            </p>
          )}
        </section>

        <section className="card">
          <h3 className="section-title" style={{ marginBottom: 12 }}>
            <Star size={17} color="var(--accent-primary)" /> Verified Peer Reviews ({completedExchangesWithFeedback.length})
          </h3>

          {completedExchangesWithFeedback.length > 0 ? (
            <div className="list-stack">
              {completedExchangesWithFeedback.map((ex) => {
                const isUser1 = ex.requesterId === activeUserId;
                const r = isUser1 ? ex.feedback.user2Rating : ex.feedback.user1Rating;
                const c = isUser1 ? ex.feedback.user2Comment : ex.feedback.user1Comment;
                if (!c) return null;

                return (
                  <div key={ex.id} style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} size={13} color={s <= r ? 'var(--accent-primary)' : 'var(--text-muted)'} fill={s <= r ? 'var(--accent-primary)' : 'none'} />
                        ))}
                      </div>
                      <span className="badge badge-synergy">Verified Review</span>
                    </div>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{c}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
              No peer reviews submitted yet. Complete an exchange to receive verified feedback.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
