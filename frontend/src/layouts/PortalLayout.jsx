import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Sidebar, { MobileSidebar } from '../components/layout/Sidebar';
import TopNav from '../components/layout/TopNav';
import { DemoBadge } from '../components/api/ApiState';
import { DEMO_MODE } from '../config/runtime';

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [role, setRole] = useState(user?.role || 'student');

  useEffect(() => {
    setRole(user?.role || 'student');
  }, [user]);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleItemClick = (key) => {
    if (key === 'logout') {
      handleLogout();
    }
    setMobileSidebarOpen(false);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gmu-cream font-body text-gmu-charcoal">
      <TopNav
        user={user}
        onLogout={handleLogout}
        onProfileClick={() => navigate(`/${role}/profile`)}
        onSettingsClick={() => navigate(`/${role}/settings`)}
      />

      <button
        onClick={() => setMobileSidebarOpen(true)}
        className="fixed left-4 top-20 z-30 inline-flex h-10 w-10 items-center justify-center rounded-md border border-gmu-border bg-white text-gmu-brown shadow-sm transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 md:hidden"
        aria-label="Open navigation menu"
        aria-expanded={mobileSidebarOpen}
        aria-controls="mobile-sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <MobileSidebar
        role={role}
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        onItemClick={handleItemClick}
      />

      <Sidebar role={role} onItemClick={handleItemClick} />

      <main className={`min-w-0 overflow-x-hidden px-4 pb-8 pt-20 sm:px-6 md:px-8 md:pt-20 ${role === 'admin' ? 'mx-auto max-w-7xl md:ml-64' : 'md:ml-64'}`}>
        {DEMO_MODE && (
          <div role="status" className="mb-4 flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 px-4 py-2 text-sm text-yellow-800">
            <DemoBadge />
            <span>Demo data mode is enabled. Live records are hidden.</span>
          </div>
        )}
        <Outlet context={{ role, user }} />
      </main>
    </div>
  );
}
