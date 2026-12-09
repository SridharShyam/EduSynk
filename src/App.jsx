import React, { Suspense, lazy, useState } from 'react';
import { useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ToastContainer } from './components/common/ToastContainer';
import { LegalModal } from './components/common/LegalModal';
import { Dashboard } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';

// Code-split secondary views for faster initial load
const SkillCatalog = lazy(() => import('./pages/SkillCatalogPage').then((m) => ({ default: m.SkillCatalog })));
const StudentFinder = lazy(() => import('./pages/StudentFinderPage').then((m) => ({ default: m.StudentFinder })));
const MatchEngineView = lazy(() => import('./pages/SynergyEnginePage').then((m) => ({ default: m.MatchEngineView })));
const ExchangeManager = lazy(() => import('./pages/ExchangesPage').then((m) => ({ default: m.ExchangeManager })));
const ExchangeWorkspace = lazy(() => import('./pages/ExchangeWorkspacePage').then((m) => ({ default: m.ExchangeWorkspace })));
const ProfileView = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const BillingView = lazy(() => import('./pages/BillingPage').then((m) => ({ default: m.BillingPage })));
const AdminPanel = lazy(() => import('./pages/AdminModerationPage').then((m) => ({ default: m.AdminPanel })));

const PageSkeleton = () => (
  <div className="page-stack" aria-busy="true" aria-label="Loading view">
    <div className="skeleton" style={{ height: 56, width: '100%' }} />
    <div className="grid-2">
      <div className="skeleton" style={{ height: 150 }} />
      <div className="skeleton" style={{ height: 150 }} />
    </div>
  </div>
);

export const AppContent = () => {
  const { isAuthenticated, currentUser, activeTab, activeExchangeId } = useApp();
  const [publicView, setPublicView] = useState('landing');
  const [authMode, setAuthMode] = useState('login');
  const [legalModalType, setLegalModalType] = useState(null);

  const openAuth = (mode) => {
    setAuthMode(mode);
    setPublicView('auth');
  };

  if (!isAuthenticated || !currentUser) {
    return (
      <>
        {publicView === 'auth' ? (
          <AuthPage initialMode={authMode} onBack={() => setPublicView('landing')} />
        ) : (
          <LandingPage
            onGetStarted={() => openAuth('register')}
            onSignIn={() => openAuth('login')}
          />
        )}
        <ToastContainer />
      </>
    );
  }

  const renderActiveTab = () => {
    if (activeExchangeId && activeTab === 'exchanges') {
      return <ExchangeWorkspace />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'skills':
        return <SkillCatalog />;
      case 'students':
        return <StudentFinder />;
      case 'matcher':
        return <MatchEngineView />;
      case 'exchanges':
        return <ExchangeManager />;
      case 'profile':
        return <ProfileView />;
      case 'billing':
        return <BillingView />;
      case 'admin':
        return <AdminPanel />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar />

      <div className="workspace-main">
        <main className="main-content">
          <Suspense fallback={<PageSkeleton />}>
            {renderActiveTab()}
          </Suspense>
        </main>

        <footer style={{ borderTop: '1px solid var(--border-color)', padding: '14px 24px', background: 'var(--bg-secondary)', marginTop: 'auto' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <span>
              <strong style={{ color: 'var(--text-primary)' }}>EduSynk</strong>: Peer-to-Peer Student Skill Exchange
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button
                type="button"
                onClick={() => setLegalModalType('terms')}
                style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => setLegalModalType('privacy')}
                style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                Privacy Policy
              </button>
            </div>
          </div>
        </footer>
      </div>

      <ToastContainer />
      <MobileBottomNav />
      <LegalModal type={legalModalType} onClose={() => setLegalModalType(null)} />
    </div>
  );
};
