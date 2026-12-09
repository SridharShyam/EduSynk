import React from 'react';
import { X, Shield, FileText } from 'lucide-react';

export const LegalModal = ({ type, onClose }) => {
  if (!type) return null;

  const isPrivacy = type === 'privacy';

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-content"
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isPrivacy ? (
              <Shield size={20} color="var(--accent-primary)" />
            ) : (
              <FileText size={20} color="var(--accent-primary)" />
            )}
            <h2 id="legal-modal-title" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
              {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            aria-label="Close legal dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {isPrivacy ? (
            <>
              <p>
                <strong>Effective Date:</strong> December 2026
              </p>
              <p>
                EduSynk collects only the information needed to match students for reciprocal peer skill exchanges: your name, university email, major, offered and requested skills, availability, and exchange session logs.
              </p>
              <p>
                <strong>Data Use &amp; Storage:</strong> Profile and exchange records are stored in the platform database and locally in your browser session for responsive offline fallback. Passwords are hashed using bcrypt before storage and are never returned by API endpoints.
              </p>
              <p>
                <strong>AI Assistant Context:</strong> When you use the EduSynk AI Assistant, only non-sensitive profile context (display name, skills, university, and major) is sent to generate learning guidance.
              </p>
              <p>
                <strong>Your Controls:</strong> You can update your skills and profile details at any time from the Profile view or request account deletion through your campus administrator.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>Effective Date:</strong> December 2026
              </p>
              <p>
                By using EduSynk, you agree to participate in peer-to-peer skill exchanges in good faith, uphold academic integrity, and treat fellow students respectfully.
              </p>
              <p>
                <strong>Reciprocal Exchanges:</strong> EduSynk facilitates non-monetary skill swaps between students. Both participants are expected to honor agreed session schedules and milestones.
              </p>
              <p>
                <strong>Acceptable Conduct:</strong> Harassment, spam, misrepresentation of credentials, or sharing unauthorized copyrighted material in exchange workspaces is prohibited and may result in account suspension.
              </p>
              <p>
                <strong>Platform Availability:</strong> EduSynk is provided on an as-is basis for educational collaboration. Always verify critical academic or technical advice independently.
              </p>
            </>
          )}
        </div>

        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
