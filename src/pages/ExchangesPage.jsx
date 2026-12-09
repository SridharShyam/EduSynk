import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { EXCHANGE_STATUS, LEARNING_FORMATS, PEER_TRAIT_OPTIONS } from '../constants/domain';
import {
  Repeat,
  CheckCircle2,
  XCircle,
  Play,
  Pause,
  MessageSquare,
  Star,
  Calendar,
  X
} from 'lucide-react';

export const ExchangeManager = () => {
  const {
    currentUser,
    students,
    skills,
    exchanges,
    acceptExchangeRequest,
    declineExchangeRequest,
    counterExchangeRequest,
    cancelExchange,
    pauseExchange,
    completeExchange,
    submitFeedback,
    postOpenBounty,
    setActiveTab,
    setActiveExchangeId
  } = useApp();

  const [filterStatus, setFilterStatus] = useState('All');
  const [feedbackModalExchange, setFeedbackModalExchange] = useState(null);
  const [counterModalExchange, setCounterModalExchange] = useState(null);
  const [counterFormat, setCounterFormat] = useState(Object.values(LEARNING_FORMATS)[0]);
  const [counterHours, setCounterHours] = useState(2);
  const [counterAgreement, setCounterAgreement] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [endorseSkill, setEndorseSkill] = useState(true);
  const [selectedTraits, setSelectedTraits] = useState([]);

  const getSkillName = (id) => skills.find((s) => s.id === id || s.skillId === id)?.name || id;
  const getStudent = (id) => students.find((s) => s.id === id || s.userId === id);

  const activeUserId = currentUser?.userId || currentUser?.id;

  const userExchanges = exchanges.filter(
    (ex) => ex.requesterId === activeUserId || ex.recipientId === activeUserId
  );

  const filteredExchanges = userExchanges.filter((ex) =>
    filterStatus === 'All' ? true : ex.status === filterStatus
  );

  const toggleTrait = (trait) => {
    setSelectedTraits((prev) =>
      prev.includes(trait) ? prev.filter((t) => t !== trait) : [...prev, trait]
    );
  };

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    if (!feedbackModalExchange) return;
    const isRequester = feedbackModalExchange.requesterId === activeUserId;
    const partnerTaughtSkillId = isRequester
      ? feedbackModalExchange.requestedSkillId
      : feedbackModalExchange.offeredSkillId;
    submitFeedback(
      feedbackModalExchange.id,
      rating,
      comment,
      endorseSkill ? partnerTaughtSkillId : null,
      selectedTraits
    );
    setFeedbackModalExchange(null);
    setComment('');
    setSelectedTraits([]);
    setEndorseSkill(true);
  };

  const openCounterModal = (ex) => {
    setCounterModalExchange(ex);
    setCounterFormat(ex.format || Object.values(LEARNING_FORMATS)[0]);
    setCounterHours(ex.proposedHoursPerWeek || 2);
    setCounterAgreement(ex.reciprocalAgreement || '');
  };

  const handleCounterSubmit = (e) => {
    e.preventDefault();
    if (!counterModalExchange) return;
    counterExchangeRequest(counterModalExchange.id, {
      format: counterFormat,
      proposedHoursPerWeek: counterHours,
      reciprocalAgreement: counterAgreement
    });
    setCounterModalExchange(null);
  };

  const tabs = ['All', ...Object.values(EXCHANGE_STATUS)];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Repeat size={24} color="var(--accent-primary)" /> My Skill Exchanges
          </h1>
          <p className="page-subtitle">
            Manage pending proposals, active learning workspaces, and completed peer reviews.
          </p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="tab-bar" role="tablist">
        {tabs.map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={filterStatus === status}
            onClick={() => setFilterStatus(status)}
            className={`btn btn-sm ${filterStatus === status ? 'btn-primary' : 'btn-ghost'}`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Exchanges List */}
      {filteredExchanges.length > 0 ? (
        <div className="list-stack" style={{ gap: 16 }}>
          {filteredExchanges.map((ex) => {
            const isRequester = ex.requesterId === activeUserId;
            const partnerId = isRequester ? ex.recipientId : ex.requesterId;
            const partner = getStudent(partnerId);

            return (
              <div key={ex.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <UserAvatar name={partner?.name} size={44} />
                    <div>
                      <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                        Skill Exchange with {partner?.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {partner?.university} · {partner?.major}
                      </div>
                    </div>
                  </div>

                  <span className={`badge badge-${ex.status}`}>{ex.status}</span>
                </div>

                {/* Reciprocal Terms */}
                <div style={{ background: 'var(--bg-tertiary)', padding: 14, borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                  <div className="grid-2" style={{ gap: 12, marginBottom: 8 }}>
                    <div>
                      <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>Offered: </span>
                      <strong>{getSkillName(ex.offeredSkillId)}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>Requested: </span>
                      <strong>{getSkillName(ex.requestedSkillId)}</strong>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <strong>Agreement:</strong> {ex.reciprocalAgreement}
                  </div>
                </div>

                {/* Footer & Actions */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} /> Created {new Date(ex.createdAt).toLocaleDateString()} · {ex.format}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {ex.status === EXCHANGE_STATUS.PENDING && (
                      !isRequester ? (
                        <>
                          <button type="button" onClick={() => acceptExchangeRequest(ex.id)} className="btn btn-primary btn-sm">
                            <CheckCircle2 size={15} /> Accept
                          </button>
                          <button type="button" onClick={() => openCounterModal(ex)} className="btn btn-secondary btn-sm">
                            Counter-Offer
                          </button>
                          <button type="button" onClick={() => declineExchangeRequest(ex.id)} className="btn btn-ghost btn-sm">
                            <XCircle size={15} /> Decline
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => cancelExchange(ex.id)} className="btn btn-secondary btn-sm">
                          Cancel Request
                        </button>
                      )
                    )}

                    {ex.status === EXCHANGE_STATUS.ACTIVE && (() => {
                      const confirmations = ex.completionConfirmations || [];
                      const iConfirmed = confirmations.includes(activeUserId);
                      const partnerConfirmed = confirmations.length > 0 && !iConfirmed;
                      return (
                        <>
                          <button type="button" onClick={() => setActiveExchangeId(ex.id)} className="btn btn-primary btn-sm">
                            <MessageSquare size={15} /> Open Workspace
                          </button>
                          <button type="button" onClick={() => pauseExchange(ex.id)} className="btn btn-secondary btn-sm">
                            <Pause size={15} /> Pause
                          </button>
                          {iConfirmed ? (
                            <span className="badge badge-neutral">Awaiting Partner Sign-Off</span>
                          ) : (
                            <button type="button" onClick={() => completeExchange(ex.id)} className="btn btn-outline btn-sm">
                              <CheckCircle2 size={15} /> {partnerConfirmed ? 'Confirm Completion' : 'Mark Completed'}
                            </button>
                          )}
                        </>
                      );
                    })()}

                    {ex.status === EXCHANGE_STATUS.PAUSED && (
                      <button type="button" onClick={() => pauseExchange(ex.id)} className="btn btn-primary btn-sm">
                        <Play size={15} /> Resume Exchange
                      </button>
                    )}

                    {ex.status === EXCHANGE_STATUS.COMPLETED && (
                      <button type="button" onClick={() => setFeedbackModalExchange(ex)} className="btn btn-primary btn-sm">
                        <Star size={15} /> Leave Peer Feedback
                      </button>
                    )}

                    {(ex.status === EXCHANGE_STATUS.DECLINED || ex.status === EXCHANGE_STATUS.CANCELLED) && isRequester && (
                      <>
                        <button
                          type="button"
                          onClick={() => postOpenBounty(getSkillName(ex.requestedSkillId), ex.reciprocalAgreement)}
                          className="btn btn-primary btn-sm"
                        >
                          Post as Open Request
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('students')}
                          className="btn btn-secondary btn-sm"
                        >
                          Find Another Partner
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No exchanges in "{filterStatus}"</p>
          <p style={{ fontSize: '0.86rem' }}>Propose a skill exchange from Find Students to get started.</p>
        </div>
      )}

      {/* Counter-Offer Modal */}
      {counterModalExchange && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setCounterModalExchange(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Propose Counter-Offer</h2>
              <button type="button" onClick={() => setCounterModalExchange(null)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCounterSubmit}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="input-group">
                  <label className="input-label">Session Format</label>
                  <select value={counterFormat} onChange={(e) => setCounterFormat(e.target.value)} className="select-field">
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
                    value={counterHours}
                    onChange={(e) => setCounterHours(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Updated Agreement Note</label>
                <textarea
                  rows="3"
                  value={counterAgreement}
                  onChange={(e) => setCounterAgreement(e.target.value)}
                  className="textarea-field"
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setCounterModalExchange(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Send Counter-Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackModalExchange && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setFeedbackModalExchange(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Submit Peer Feedback</h2>
              <button type="button" onClick={() => setFeedbackModalExchange(null)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleFeedbackSubmit}>
              <div className="input-group">
                <label className="input-label">Rating (1 to 5)</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      className="btn-icon"
                      aria-label={`Rate ${s} stars`}
                    >
                      <Star size={20} color={s <= rating ? 'var(--accent-amber)' : 'var(--text-muted)'} fill={s <= rating ? 'var(--accent-amber)' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.86rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={endorseSkill}
                    onChange={(e) => setEndorseSkill(e.target.checked)}
                    style={{ accentColor: 'var(--accent-primary)' }}
                  />
                  <span>
                    Endorse{' '}
                    {getSkillName(
                      feedbackModalExchange.requesterId === activeUserId
                        ? feedbackModalExchange.requestedSkillId
                        : feedbackModalExchange.offeredSkillId
                    )}
                  </span>
                </label>
              </div>

              <div className="input-group">
                <label className="input-label">Recognition Traits (optional)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {PEER_TRAIT_OPTIONS.map((trait) => {
                    const active = selectedTraits.includes(trait);
                    return (
                      <button
                        key={trait}
                        type="button"
                        onClick={() => toggleTrait(trait)}
                        className={`badge ${active ? 'badge-primary' : 'badge-neutral'}`}
                        style={{ padding: '5px 10px', cursor: 'pointer' }}
                      >
                        {trait}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Feedback Comment</label>
                <textarea
                  rows="3"
                  placeholder="Share how this skill exchange helped you..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="textarea-field"
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setFeedbackModalExchange(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
