import React from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldAlert,
  CheckCircle2,
  Users,
  Repeat,
  ThumbsUp,
  AlertTriangle,
  BookOpen
} from 'lucide-react';

export const AdminPanel = () => {
  const {
    students,
    exchanges,
    skillRequests,
    safetyReports,
    resolveSafetyReport,
    approveSkillRequest,
    rejectSkillRequest
  } = useApp();

  const openReports = safetyReports.filter((r) => r.status === 'Open');
  const pendingSkillRequests = skillRequests.filter((sr) => sr.status === 'Under Review');

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ShieldAlert size={24} color="var(--accent-primary)" /> Safety &amp; Moderation Hub
          </h1>
          <p className="page-subtitle">
            Least-privilege administrative tools for platform safety reports and skill topic approvals.
          </p>
        </div>
      </div>

      {/* 4-Column KPI Row (Typographic, no icon boxes) */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">Open Safety Reports</div>
          <div className="stat-value" style={{ color: openReports.length > 0 ? 'var(--accent-rose)' : 'var(--text-primary)' }}>
            {openReports.length}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">Pending Skill Requests</div>
          <div className="stat-value">{pendingSkillRequests.length}</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">Total Exchanges</div>
          <div className="stat-value">{exchanges.length}</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">Registered Students</div>
          <div className="stat-value">{students.length}</div>
        </div>
      </div>

      {/* Moderation Split */}
      <div className="split-2-1">
        <section className="card">
          <h2 className="section-title" style={{ marginBottom: 14, color: 'var(--accent-rose)' }}>
            <AlertTriangle size={18} /> Open Safety &amp; Incident Reports
          </h2>

          {openReports.length > 0 ? (
            <div className="list-stack">
              {openReports.map((rep) => {
                const reportedUser = students.find((s) => s.id === rep.reportedUserId);
                const reportingUser = students.find((s) => s.id === rep.reportedByUserId);

                return (
                  <div key={rep.id} style={{ background: 'var(--bg-tertiary)', padding: 14, borderRadius: 'var(--radius-md)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        Report against {reportedUser?.name || rep.reportedUserId} by {reportingUser?.name || 'Student'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent-rose)', marginTop: 2 }}>
                        Reason: {rep.reason}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {rep.details}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={() => resolveSafetyReport(rep.id, 'Resolved')} className="btn btn-primary btn-sm">
                        <CheckCircle2 size={14} /> Resolve
                      </button>
                      <button type="button" onClick={() => resolveSafetyReport(rep.id, 'Dismissed')} className="btn btn-secondary btn-sm">
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No open safety reports.
            </p>
          )}
        </section>

        <section className="card">
          <h2 className="section-title" style={{ marginBottom: 14 }}>
            <BookOpen size={18} color="var(--accent-amber)" /> Skill Approval Queue
          </h2>

          {pendingSkillRequests.length > 0 ? (
            <div className="list-stack">
              {pendingSkillRequests.map((req) => (
                <div key={req.id} style={{ background: 'var(--bg-tertiary)', padding: 14, borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{req.skillName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {req.category} · By {req.requestedBy} ({req.upvotes} upvotes)
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => approveSkillRequest(req.id)} className="btn btn-primary btn-sm">
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button type="button" onClick={() => rejectSkillRequest(req.id)} className="btn btn-secondary btn-sm">
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              All skill requests have been reviewed.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
