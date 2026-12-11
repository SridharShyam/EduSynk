import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import {
  CheckCircle2,
  Calendar,
  Video,
  Plus,
  Send,
  ShieldAlert,
  ArrowLeft,
  MessageSquare,
  FileCode2,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Copy,
  Wifi,
  WifiOff,
  Bookmark,
  X
} from 'lucide-react';

const WS_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/^http/, 'ws');

export const ExchangeWorkspace = () => {
  const {
    currentUser,
    students,
    skills,
    exchanges,
    messages,
    activeExchangeId,
    setActiveExchangeId,
    toggleMilestone,
    confirmMilestone,
    togglePinSessionLog,
    addMilestone,
    addSessionLog,
    sendMessage,
    submitSafetyReport,
    addToast
  } = useApp();

  const [workspaceTab, setWorkspaceTab] = useState('milestones');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');
  const [sessionVideo, setSessionVideo] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Unresponsive after scheduling session');
  const [reportDetails, setReportDetails] = useState('');

  // Live WebSocket state
  const [wsConnected, setWsConnected] = useState(false);
  const [livePeerNotice, setLivePeerNotice] = useState('');
  const wsRef = useRef(null);

  // Focus Session Timer (25 min default)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const exchange = exchanges.find((ex) => ex.id === activeExchangeId) || exchanges[0];
  const currentId = currentUser?.userId || currentUser?.id;

  // Shared Scratchpad persisted per exchange
  const padStorageKey = exchange ? `edusynk_pad_${exchange.id}` : 'edusynk_pad_default';
  const [sharedNotes, setSharedNotes] = useState(() => {
    try {
      return localStorage.getItem(padStorageKey) || '# Shared Session Notes & Code Pad\n\n- Agenda:\n- Key takeaways:\n';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(padStorageKey);
      if (saved !== null) setSharedNotes(saved);
    } catch {}
  }, [padStorageKey]);

  // Timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          addToast('Focus session timer completed!', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, addToast]);

  // WebSocket connection for real-time workspace sync
  useEffect(() => {
    if (!exchange?.id || !currentId) return;
    let socket;
    try {
      const token = localStorage.getItem('edusynk_jwt_token') || localStorage.getItem('skillnexus_jwt_token') || '';
      if (!token) return;
      socket = new WebSocket(`${WS_BASE_URL}/ws/exchange/${encodeURIComponent(exchange.id)}?token=${encodeURIComponent(token)}`);
      wsRef.current = socket;

      socket.onopen = () => setWsConnected(true);
      socket.onclose = () => setWsConnected(false);
      socket.onerror = () => setWsConnected(false);
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'USER_JOINED' && payload.userId !== currentId) {
            setLivePeerNotice(`${payload.userId} joined the workspace`);
          } else if (payload.type === 'USER_LEFT' && payload.userId !== currentId) {
            setLivePeerNotice(`${payload.userId} left the workspace`);
          }
        } catch {}
      };
    } catch {
      setWsConnected(false);
    }

    return () => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
      wsRef.current = null;
      setWsConnected(false);
    };
  }, [exchange?.id, currentId]);

  if (!exchange) {
    return (
      <div className="empty-state">
        <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No active exchange selected</p>
        <button type="button" onClick={() => setActiveExchangeId(null)} className="btn btn-primary btn-sm">
          Back to Exchanges
        </button>
      </div>
    );
  }

  const partnerId = exchange.requesterId === currentId ? exchange.recipientId : exchange.requesterId;
  const partner = students.find((s) => s.id === partnerId || s.userId === partnerId);
  const offeredSkill = skills.find((s) => s.id === exchange.offeredSkillId || s.skillId === exchange.offeredSkillId);
  const requestedSkill = skills.find((s) => s.id === exchange.requestedSkillId || s.skillId === exchange.requestedSkillId);

  const exchangeMessages = messages.filter(
    (m) => m.exchangeId === exchange.id || m.exchangeId === exchange.exchangeId
  );

  const formatTimer = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleNotesChange = (val) => {
    setSharedNotes(val);
    try {
      localStorage.setItem(padStorageKey, val);
    } catch {}
  };

  const handleCopyNotes = async () => {
    try {
      await navigator.clipboard.writeText(sharedNotes);
      addToast('Shared notes copied to clipboard.', 'success');
    } catch {
      addToast('Could not copy notes.', 'warning');
    }
  };

  const handleAddMilestoneSubmit = (e) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    addMilestone(exchange.id, newMilestoneTitle.trim());
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'MILESTONE_UPDATE', content: newMilestoneTitle.trim() }));
    }
    setNewMilestoneTitle('');
  };

  const handleAddSessionSubmit = (e) => {
    e.preventDefault();
    if (!sessionTopic.trim()) return;
    addSessionLog(exchange.id, {
      date: new Date().toISOString().split('T')[0],
      topic: sessionTopic.trim(),
      notes: sessionNotes.trim(),
      videoLink: sessionVideo.trim()
    });
    setSessionTopic('');
    setSessionNotes('');
    setSessionVideo('');
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    sendMessage(exchange.id, text);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'CHAT_MESSAGE', content: text, timestamp: new Date().toISOString() }));
    }
    setChatInput('');
  };

  const handleReportSubmit = (e) => {
    e.preventDefault();
    submitSafetyReport({
      reportedUserId: partner?.id,
      reason: reportReason,
      details: reportDetails
    });
    setReportModalOpen(false);
    setReportDetails('');
  };

  return (
    <div className="page-stack">
      {/* Top Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <button type="button" onClick={() => setActiveExchangeId(null)} className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to Exchanges
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className={`badge ${wsConnected ? 'badge-synergy' : 'badge-neutral'}`} title="WebSocket synchronization status">
            {wsConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {wsConnected ? 'Live Sync' : 'Local Sync'}
          </span>

          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--accent-rose)' }}
          >
            <ShieldAlert size={15} /> Report Issue
          </button>
        </div>
      </div>

      {/* Workspace Summary + Focus Timer */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <UserAvatar name={partner?.name} size={46} />
          <div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
              Workspace: {partner?.name} &amp; {currentUser.name}
            </h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Exchanging <strong style={{ color: 'var(--accent-emerald)' }}>{offeredSkill?.name}</strong> for{' '}
              <strong style={{ color: 'var(--accent-primary)' }}>{requestedSkill?.name}</strong>
              {livePeerNotice && <span style={{ marginLeft: 8, color: 'var(--accent-emerald)' }}>· {livePeerNotice}</span>}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {/* Focus Timer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-tertiary)', padding: '4px 10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <Timer size={14} color="var(--accent-primary)" />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', fontWeight: 700, minWidth: 46 }}>
              {formatTimer(timerSeconds)}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="btn-icon"
              style={{ width: 26, height: 26 }}
              aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
            >
              {timerRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(25 * 60);
              }}
              className="btn-icon"
              style={{ width: 26, height: 26 }}
              aria-label="Reset timer"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <a
            href={`https://meet.jit.si/edusynk-${exchange.id}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm"
          >
            <Video size={15} /> Video Session
          </a>
        </div>
      </div>

      {/* Workspace Tab Bar */}
      <div className="tab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === 'milestones'}
          onClick={() => setWorkspaceTab('milestones')}
          className={`btn btn-sm ${workspaceTab === 'milestones' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <CheckCircle2 size={15} /> Milestones ({exchange.milestones?.filter((m) => m.completed).length || 0}/{exchange.milestones?.length || 0})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === 'scratchpad'}
          onClick={() => setWorkspaceTab('scratchpad')}
          className={`btn btn-sm ${workspaceTab === 'scratchpad' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <FileCode2 size={15} /> Shared Pad
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === 'sessions'}
          onClick={() => setWorkspaceTab('sessions')}
          className={`btn btn-sm ${workspaceTab === 'sessions' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <Calendar size={15} /> Session Logs ({exchange.sessionLogs?.length || 0})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === 'chat'}
          onClick={() => setWorkspaceTab('chat')}
          className={`btn btn-sm ${workspaceTab === 'chat' ? 'btn-primary' : 'btn-ghost'}`}
        >
          <MessageSquare size={15} /> Peer Chat ({exchangeMessages.length})
        </button>
      </div>

      {/* Tab 1: Milestones */}
      {workspaceTab === 'milestones' && (
        <div className="card">
          <h2 className="section-title" style={{ marginBottom: 14 }}>Reciprocal Milestone Checklist</h2>

          <div className="list-stack" style={{ marginBottom: 18 }}>
            {exchange.milestones?.map((m) => (
              <div
                key={m.id}
                style={{
                  width: '100%',
                  background: m.completed ? 'var(--accent-primary-soft)' : 'var(--bg-tertiary)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  border: m.completed ? '1px solid var(--border-glow)' : '1px solid var(--border-color)'
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleMilestone(exchange.id, m.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, textAlign: 'left' }}
                >
                  <CheckCircle2 size={17} color={m.completed ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                  <span style={{ textDecoration: m.completed ? 'line-through' : 'none', color: m.completed ? 'var(--text-muted)' : 'var(--text-primary)', fontWeight: 600, fontSize: '0.88rem' }}>
                    {m.title}
                  </span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {m.date && <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{m.date}</span>}
                  {m.completed && m.confirmedByPartner && (
                    <span className="badge badge-synergy">Co-signed</span>
                  )}
                  {m.completed && !m.confirmedByPartner && (
                    <button
                      type="button"
                      onClick={() => confirmMilestone(exchange.id, m.id)}
                      className="btn btn-secondary btn-sm"
                    >
                      Co-sign
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddMilestoneSubmit} style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              placeholder="Add a new joint learning milestone..."
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              className="input-field"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} /> Add Goal
            </button>
          </form>
        </div>
      )}

      {/* Tab 2: Shared Scratchpad / Code Pad */}
      {workspaceTab === 'scratchpad' && (
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">
              <FileCode2 size={18} color="var(--accent-primary)" /> Shared Session Notes &amp; Code Pad
            </h2>
            <button type="button" onClick={handleCopyNotes} className="btn btn-secondary btn-sm">
              <Copy size={14} /> Copy Notes
            </button>
          </div>
          <textarea
            rows={12}
            value={sharedNotes}
            onChange={(e) => handleNotesChange(e.target.value)}
            className="textarea-field"
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem', lineHeight: 1.55 }}
            placeholder="Write code snippets, exercises, or session notes here..."
          />
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 8 }}>
            Auto-saved locally for this exchange workspace.
          </p>
        </div>
      )}

      {/* Tab 3: Session Logs */}
      {workspaceTab === 'sessions' && (
        <div className="grid-2">
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: 14 }}>Log Completed Session</h2>
            <form onSubmit={handleAddSessionSubmit}>
              <div className="input-group">
                <label className="input-label">Session Topic</label>
                <input
                  type="text"
                  placeholder="e.g., Figma Auto-Layout Fundamentals"
                  value={sessionTopic}
                  onChange={(e) => setSessionTopic(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Key Notes / Outcomes</label>
                <textarea
                  rows="3"
                  placeholder="Summary of what was covered..."
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  className="textarea-field"
                />
              </div>

              <button type="submit" className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                Save Session Log
              </button>
            </form>
          </div>

          <div className="card">
            <h2 className="section-title" style={{ marginBottom: 14 }}>Session History</h2>
            {exchange.sessionLogs && exchange.sessionLogs.length > 0 ? (
              <div className="list-stack">
                {exchange.sessionLogs.map((log) => (
                  <div key={log.id} style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <span>{log.date}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {log.videoLink && (
                          <a href={log.videoLink} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>
                            Video Link
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => togglePinSessionLog(exchange.id, log.id)}
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 8px', color: log.pinnedHighlight ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                          title="Pin takeaway to profile highlights"
                        >
                          <Bookmark size={13} /> {log.pinnedHighlight ? 'Pinned' : 'Pin'}
                        </button>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, marginTop: 4, fontSize: '0.9rem' }}>{log.topic}</div>
                    {log.notes && <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>{log.notes}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No sessions logged yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Peer Chat */}
      {workspaceTab === 'chat' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 420 }}>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 6 }}>
            {exchangeMessages.map((msg) => {
              const isMe = msg.senderId === currentId;
              const sender = students.find((s) => s.id === msg.senderId || s.userId === msg.senderId);

              return (
                <div key={msg.id} style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: '75%' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 3, textAlign: isMe ? 'right' : 'left' }}>
                    {sender?.name || 'Peer'} · {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div
                    style={{
                      background: isMe ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                      color: isMe ? '#ffffff' : 'var(--text-primary)',
                      padding: '10px 14px',
                      borderRadius: isMe ? '8px 8px 2px 8px' : '8px 8px 8px 2px',
                      fontSize: '0.88rem',
                      lineHeight: 1.45
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {exchangeMessages.length === 0 && (
              <div style={{ margin: 'auto', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                No messages yet. Send a message to coordinate your next session.
              </div>
            )}
          </div>

          <form onSubmit={handleSendChat} style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <input
              type="text"
              placeholder="Type a message to your exchange partner..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="input-field"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      )}

      {/* Safety Report Modal */}
      {reportModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setReportModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem', color: 'var(--accent-rose)' }}>Report Safety Issue</h2>
              <button type="button" onClick={() => setReportModalOpen(false)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReportSubmit}>
              <div className="input-group">
                <label className="input-label">Reason</label>
                <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="select-field">
                  <option value="Unresponsive after scheduling session">Unresponsive after scheduling session</option>
                  <option value="Inappropriate communication">Inappropriate communication</option>
                  <option value="False expertise claim">False expertise claim</option>
                  <option value="Commercial advertising or solicitation">Commercial advertising or solicitation</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Details</label>
                <textarea
                  rows="3"
                  placeholder="Provide brief context for platform moderators..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="textarea-field"
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setReportModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--accent-rose)' }}>
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
