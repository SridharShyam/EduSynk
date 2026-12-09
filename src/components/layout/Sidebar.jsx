import React from 'react';
import { useApp } from '../../context/AppContext';
import { UserAvatar } from '../common/UserAvatar';
import {
  Activity,
  Compass,
  Users,
  Repeat,
  ShieldAlert,
  LayoutDashboard,
  Zap,
  LogOut,
  User,
  CreditCard
} from 'lucide-react';

export const Sidebar = () => {
  const {
    currentUser,
    logout,
    exchanges,
    activeTab,
    setActiveTab,
    setActiveExchangeId
  } = useApp();

  const activeId = currentUser?.userId || currentUser?.id;
  const pendingRequestsCount = exchanges.filter(
    (ex) => ex.recipientId === activeId && ex.status === 'Pending'
  ).length;

  const navigate = (tabId) => {
    setActiveTab(tabId);
    if (tabId !== 'exchanges') {
      setActiveExchangeId(null);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'skills', label: 'Skill Catalog', icon: Compass },
    { id: 'students', label: 'Find Students', icon: Users },
    { id: 'matcher', label: 'Synergy Engine', icon: Activity },
    { id: 'exchanges', label: 'Exchanges', icon: Repeat, badge: pendingRequestsCount },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'billing', label: 'Billing & Escrow', icon: CreditCard }
  ];

  if (currentUser?.role === 'admin') {
    navItems.push({ id: 'admin', label: 'Safety Hub', icon: ShieldAlert });
  }

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="sidebar" aria-label="Primary navigation">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 6px', textAlign: 'left' }}
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Zap size={16} color="#ffffff" />
          </div>
          <div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.1 }}>EduSynk</div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Peer Skill Exchange</div>
          </div>
        </button>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`nav-link ${isActive ? 'active' : ''}`}
                style={{ width: '100%', justifyContent: 'flex-start' }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="badge badge-amber" style={{ marginLeft: 'auto', padding: '1px 6px', fontSize: '0.7rem' }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 6px' }}>
            <UserAvatar name={currentUser?.name} size={30} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentUser?.name}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentUser?.major || 'Student'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="btn btn-secondary btn-sm"
            style={{ width: '100%' }}
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (shown <= 1024px) */}
      <header className="mobile-topbar">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Zap size={17} color="var(--accent-primary)" />
          <span style={{ fontWeight: 800, fontSize: '1rem' }}>EduSynk</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" onClick={() => navigate('profile')} className="btn-icon" aria-label="Profile">
            <UserAvatar name={currentUser?.name} size={26} />
          </button>
          <button type="button" onClick={logout} className="btn-icon" aria-label="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </header>
    </>
  );
};
