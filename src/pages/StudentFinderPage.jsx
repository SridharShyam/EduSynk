import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { AVAILABILITY_OPTIONS, LEARNING_FORMATS } from '../constants/domain';
import {
  Search,
  Activity,
  ShieldCheck,
  Repeat,
  Clock,
  Globe,
  Star,
  X,
  Users,
  CheckCircle2,
  Loader2
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const StudentFinder = () => {
  const {
    currentUser,
    students,
    skills,
    calculateSynergyScore,
    sendExchangeRequest,
    bookPaidMentorship,
    postOpenBounty,
    setActiveTab
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [selectedAvailability, setSelectedAvailability] = useState('All');
  const [onlyMutualMatches, setOnlyMutualMatches] = useState(false);
  const [isSearchingBackend, setIsSearchingBackend] = useState(false);
  const [backendSearchResults, setBackendSearchResults] = useState(null);

  const [proposalModalStudent, setProposalModalStudent] = useState(null);
  const [rationaleModalStudent, setRationaleModalStudent] = useState(null);

  const [offeredSkillId, setOfferedSkillId] = useState('');
  const [requestedSkillId, setRequestedSkillId] = useState('');
  const [proposedFormat, setProposedFormat] = useState('');
  const [proposedHours, setProposedHours] = useState(2);
  const [agreementText, setAgreementText] = useState('');

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setBackendSearchResults(null);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const triggerBackendSearch = async () => {
      setIsSearchingBackend(true);
      try {
        const res = await fetch(
          `${API_BASE_URL}/search?q=${encodeURIComponent(debouncedQuery)}&format=${encodeURIComponent(selectedFormat)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        setBackendSearchResults(json.data?.results || null);
      } catch {
        setBackendSearchResults(null);
      } finally {
        clearTimeout(timeoutId);
        setIsSearchingBackend(false);
      }
    };

    triggerBackendSearch();
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [debouncedQuery, selectedFormat]);

  const getSkillObject = (id) => skills.find((s) => s.id === id || s.skillId === id);
  const getSkillName = (id) => getSkillObject(id)?.name || id;
  const activeUserId = currentUser?.userId || currentUser?.id;
  const sourceStudents = backendSearchResults || students;

  const filteredStudents = sourceStudents.filter((student) => {
    const sId = student.userId || student.id;
    if (sId === activeUserId) return false;

    const q = searchQuery.toLowerCase().trim();
    let matchesSearch = true;
    if (!backendSearchResults) {
      const matchesName = student.name?.toLowerCase().includes(q);
      const matchesUni = student.university?.toLowerCase().includes(q);
      const matchesMajor = student.major?.toLowerCase().includes(q);
      const matchesBio = student.bio?.toLowerCase().includes(q);

      const matchesTeach = student.teachSkills?.some((ts) => {
        const sObj = getSkillObject(ts.skillId);
        return (
          sObj?.name?.toLowerCase().includes(q) ||
          ts.skillId?.toLowerCase().includes(q) ||
          sObj?.category?.toLowerCase().includes(q) ||
          sObj?.tags?.some((t) => t.toLowerCase().includes(q))
        );
      });

      const matchesLearn = student.learnSkills?.some((ls) => {
        const sObj = getSkillObject(ls.skillId);
        return (
          sObj?.name?.toLowerCase().includes(q) ||
          ls.skillId?.toLowerCase().includes(q) ||
          sObj?.category?.toLowerCase().includes(q) ||
          sObj?.tags?.some((t) => t.toLowerCase().includes(q))
        );
      });

      matchesSearch = !q || matchesName || matchesUni || matchesMajor || matchesBio || matchesTeach || matchesLearn;
    }

    const matchesFormat = selectedFormat === 'All' || student.preferredFormat === selectedFormat;
    const matchesAvailability = selectedAvailability === 'All' || student.availability === selectedAvailability;
    const synergy = calculateSynergyScore(currentUser, student);
    const matchesMutual = !onlyMutualMatches || synergy.isMutual;

    return matchesSearch && matchesFormat && matchesAvailability && matchesMutual;
  });

  const openProposalModal = (student) => {
    setProposalModalStudent(student);
    const defaultOffer = currentUser.teachSkills?.[0]?.skillId || '';
    const defaultRequest = student.teachSkills?.[0]?.skillId || '';
    setOfferedSkillId(defaultOffer);
    setRequestedSkillId(defaultRequest);
    setProposedFormat(student.preferredFormat || currentUser.preferredFormat);
    setProposedHours(2);
    setAgreementText(`I will teach 2 hours of ${getSkillName(defaultOffer)} in exchange for 2 hours of ${getSkillName(defaultRequest)}.`);
  };

  const handleProposalSubmit = (e) => {
    e.preventDefault();
    if (!proposalModalStudent || !offeredSkillId || !requestedSkillId) return;

    const success = sendExchangeRequest({
      recipientId: proposalModalStudent.id || proposalModalStudent.userId,
      offeredSkillId,
      requestedSkillId,
      format: proposedFormat,
      proposedHoursPerWeek: proposedHours,
      reciprocalAgreement: agreementText
    });

    if (success) {
      setProposalModalStudent(null);
      setActiveTab('exchanges');
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Users size={24} color="var(--accent-primary)" /> Find Skill Exchange Partners
          </h1>
          <p className="page-subtitle">
            Discover peers who want to learn what you teach and teach what you want to learn.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="toolbar">
        <div style={{ position: 'relative' }}>
          {isSearchingBackend ? (
            <Loader2 size={16} className="spin-anim" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-primary)' }} />
          ) : (
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          )}
          <input
            type="text"
            placeholder="Search skills, names, universities, or majors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field"
            style={{ paddingLeft: 38 }}
          />
        </div>

        <div className="toolbar-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="format-filter" className="input-label">Format:</label>
            <select
              id="format-filter"
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="select-field"
              style={{ width: 'auto', padding: '6px 10px' }}
            >
              <option value="All">All Formats</option>
              {Object.values(LEARNING_FORMATS).map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="availability-filter" className="input-label">Availability:</label>
            <select
              id="availability-filter"
              value={selectedAvailability}
              onChange={(e) => setSelectedAvailability(e.target.value)}
              className="select-field"
              style={{ width: 'auto', padding: '6px 10px' }}
            >
              <option value="All">All Schedules</option>
              {AVAILABILITY_OPTIONS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600, marginLeft: 'auto' }}>
            <input
              type="checkbox"
              checked={onlyMutualMatches}
              onChange={(e) => setOnlyMutualMatches(e.target.checked)}
              style={{ accentColor: 'var(--accent-emerald)' }}
            />
            <span style={{ color: 'var(--accent-emerald)' }}>Reciprocal Matches Only</span>
          </label>
        </div>
      </div>

      {/* Student Grid */}
      {filteredStudents.length > 0 ? (
        <div className="grid-2">
          {filteredStudents.map((student) => {
            const synergy = calculateSynergyScore(currentUser, student);

            return (
              <div key={student.id || student.userId} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <UserAvatar name={student.name} size={44} />
                      <div>
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{student.name}</h3>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {student.university} · {student.major}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setRationaleModalStudent(student)}
                      className="badge badge-synergy"
                      title="View Synergy Score breakdown"
                    >
                      <Activity size={12} /> {synergy.score}% Synergy
                    </button>
                  </div>

                  {student.bio && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: 14 }}>
                      {student.bio}
                    </p>
                  )}

                  <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.82rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Teaches: </span>
                      <span style={{ fontWeight: 600 }}>
                        {student.teachSkills?.map((ts) => `${getSkillName(ts.skillId)} (${ts.level})`).join(', ')}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Wants to learn: </span>
                      <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                        {student.learnSkills?.map((ls) => getSkillName(ls.skillId)).join(', ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.78rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} /> {student.availability}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Globe size={13} /> {student.preferredFormat}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--accent-amber)', fontWeight: 600 }}>
                      <Star size={13} /> {student.reputationScore}%
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {student.hourlyRate > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const firstSkill = student.teachSkills?.[0]?.skillId || '';
                          const ok = await bookPaidMentorship({
                            mentorId: student.id || student.userId,
                            skillId: firstSkill,
                            hours: 1,
                            format: student.preferredFormat
                          });
                          if (ok) setActiveTab('exchanges');
                        }}
                        className="btn btn-secondary btn-sm"
                        title="Book a paid 1-way session (held in escrow)"
                      >
                        ${student.hourlyRate}/hr
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openProposalModal(student)}
                      className="btn btn-primary btn-sm"
                    >
                      <Repeat size={14} /> Propose
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No matching students found</p>
          <p style={{ fontSize: '0.86rem' }}>
            Try clearing filters, or post an open learning request so available mentors can step in 1-way.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {(searchQuery.trim() || currentUser?.learnSkills?.[0]?.skillId) && (
              <button
                type="button"
                onClick={() => {
                  const targetSkill = searchQuery.trim() || getSkillName(currentUser.learnSkills[0].skillId);
                  postOpenBounty(targetSkill, `Looking for a peer mentor in ${targetSkill}`);
                }}
                className="btn btn-primary btn-sm"
              >
                Post Open Learning Request
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedFormat('All');
                setSelectedAvailability('All');
                setOnlyMutualMatches(false);
              }}
              className="btn btn-secondary btn-sm"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Synergy Rationale Modal */}
      {rationaleModalStudent && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setRationaleModalStudent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Synergy Breakdown: {rationaleModalStudent.name}</h2>
              <button type="button" onClick={() => setRationaleModalStudent(null)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {(() => {
              const synergy = calculateSynergyScore(currentUser, rationaleModalStudent);
              return (
                <div className="list-stack" style={{ gap: 16 }}>
                  <div style={{ padding: 16, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Overall Compatibility</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: 2 }}>
                        {synergy.isMutual ? '2-Way Reciprocal Skill Swap' : 'High Synergy Match'}
                      </div>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>
                      {synergy.score}%
                    </div>
                  </div>

                  <div className="list-stack" style={{ gap: 8 }}>
                    {synergy.breakdown.map((b, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
                          <CheckCircle2 size={16} color={b.points > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)'} />
                          <span>{b.label}</span>
                        </div>
                        <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '0.84rem', color: b.points > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                          +{b.points}/{b.max}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button type="button" onClick={() => setRationaleModalStudent(null)} className="btn btn-secondary btn-sm">
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = rationaleModalStudent;
                        setRationaleModalStudent(null);
                        openProposalModal(target);
                      }}
                      className="btn btn-primary btn-sm"
                    >
                      Propose Exchange
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Proposal Modal */}
      {proposalModalStudent && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setProposalModalStudent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Propose Skill Exchange</h2>
              <button type="button" onClick={() => setProposalModalStudent(null)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProposalSubmit}>
              <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                <UserAvatar name={proposalModalStudent.name} size={40} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>To: {proposalModalStudent.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{proposalModalStudent.university}</div>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Skill You Will Teach</label>
                <select value={offeredSkillId} onChange={(e) => setOfferedSkillId(e.target.value)} className="select-field" required>
                  {currentUser.teachSkills?.map((ts) => (
                    <option key={ts.skillId} value={ts.skillId}>{getSkillName(ts.skillId)} ({ts.level})</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Skill You Want to Learn from {proposalModalStudent.name}</label>
                <select value={requestedSkillId} onChange={(e) => setRequestedSkillId(e.target.value)} className="select-field" required>
                  {proposalModalStudent.teachSkills?.map((ts) => (
                    <option key={ts.skillId} value={ts.skillId}>{getSkillName(ts.skillId)} ({ts.level})</option>
                  ))}
                </select>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="input-group">
                  <label className="input-label">Format</label>
                  <select value={proposedFormat} onChange={(e) => setProposedFormat(e.target.value)} className="select-field">
                    {Object.values(LEARNING_FORMATS).map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label">Hours / Week</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={proposedHours}
                    onChange={(e) => setProposedHours(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Reciprocal Agreement Note</label>
                <textarea
                  rows="3"
                  value={agreementText}
                  onChange={(e) => setAgreementText(e.target.value)}
                  className="textarea-field"
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setProposalModalStudent(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Send Proposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
