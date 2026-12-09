import React from 'react';
import { useApp } from '../context/AppContext';
import { CreditCard, CheckCircle2, ShieldCheck, ArrowUpRight } from 'lucide-react';

export const BillingPage = () => {
  const { currentUser, payments, upgradeToPro, releaseEscrow, getExchangeSlotInfo } = useApp();

  if (!currentUser) return null;

  const activeUserId = currentUser.userId || currentUser.id;
  const slotInfo = getExchangeSlotInfo(activeUserId);
  const myPayments = (payments || []).filter(
    (p) => p.payerId === activeUserId || p.mentorId === activeUserId
  );

  const totalPlatformFeesCents = myPayments.reduce((sum, p) => sum + (p.platformFeeCents || 0), 0);
  const heldEscrowCount = myPayments.filter((p) => p.escrowStatus === 'held').length;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <CreditCard size={22} color="var(--accent-primary)" /> Billing &amp; Mentorship Escrow
          </h1>
          <p className="page-subtitle">
            Reciprocal skill swaps are always free. Manage your Pro plan and 1-way paid mentorship escrow here.
          </p>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">Current Plan</div>
          <div className="stat-value" style={{ fontSize: '1.1rem' }}>
            {slotInfo.isPro ? 'EduSynk Pro' : 'Free Barter'}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Active Exchange Slots</div>
          <div className="stat-value">{slotInfo.activeCount} / {slotInfo.maxSlots}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Held Escrow Sessions</div>
          <div className="stat-value">{heldEscrowCount}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Total Platform Fees</div>
          <div className="stat-value">${(totalPlatformFeesCents / 100).toFixed(2)}</div>
        </div>
      </div>

      {/* 2-Option Membership Comparison (Free vs Pro) */}
      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Free Campus Barter</h2>
              <span className="badge badge-neutral">$0 / month</span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
              Standard peer-to-peer skill exchange for students.
            </p>
            <ul style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>Unlimited 2-way reciprocal skill swaps</li>
              <li>2 to 5 concurrent active workspaces (unlocked via completions)</li>
              <li>Live WebSocket chat, shared pad, and focus timer</li>
              <li>10% platform service fee on optional paid 1-way tutoring</li>
            </ul>
          </div>
          {!slotInfo.isPro && (
            <span className="badge badge-synergy" style={{ alignSelf: 'flex-start' }}>Current Plan</span>
          )}
        </div>

        <div className="card" style={{ borderColor: 'var(--border-glow)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800 }}>EduSynk Pro</h2>
              <span className="badge badge-primary">$5 / month</span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
              For high-volume campus mentors and multi-subject learners.
            </p>
            <ul style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>10 concurrent active exchange workspaces</li>
              <li>Priority placement on Open Learning Requests</li>
              <li>Stripe-ready checkout &amp; verified transcript export</li>
            </ul>
          </div>

          {slotInfo.isPro ? (
            <span className="badge badge-synergy" style={{ alignSelf: 'flex-start' }}>
              <CheckCircle2 size={13} /> Active Pro Member
            </span>
          ) : (
            <button type="button" onClick={upgradeToPro} className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              Upgrade to Pro ($5/mo) <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Escrow & Transaction Ledger */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title">
            <ShieldCheck size={18} color="var(--accent-primary)" /> Payment &amp; Escrow Ledger ({myPayments.length})
          </h2>
        </div>

        {myPayments.length > 0 ? (
          <div className="list-stack">
            {myPayments.map((p) => {
              const isPayer = p.payerId === activeUserId;
              return (
                <div
                  key={p.paymentId}
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.description}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Total: ${(p.amountCents / 100).toFixed(2)} · Platform Fee: ${(p.platformFeeCents / 100).toFixed(2)}
                      {p.mentorPayoutCents > 0 && ` · Mentor Payout: $${(p.mentorPayoutCents / 100).toFixed(2)}`}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`badge ${p.escrowStatus === 'released' || p.escrowStatus === 'settled' ? 'badge-synergy' : 'badge-neutral'}`}>
                      {p.escrowStatus}
                    </span>
                    {p.escrowStatus === 'held' && isPayer && (
                      <button type="button" onClick={() => releaseEscrow(p.paymentId)} className="btn btn-primary btn-sm">
                        Release Escrow
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            No payment or escrow transactions yet. Set an optional hourly rate on your Profile to accept paid 1-way mentorship bookings.
          </p>
        )}
      </section>
    </div>
  );
};
