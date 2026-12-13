import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Search, Settings, User } from 'lucide-react';
import Avatar from '../ui/Avatar';
import UniversityBrand from './UniversityBrand';
import { useApiData } from '../../api/useApiData';
import { mapAnnouncement } from '../../api/adapters';
import { MOCK_ANNOUNCEMENTS } from '../../data/mockData';

const QUICK_LINKS = {
  student: [
    { label: 'Overview', path: '/student' },
    { label: 'Attendance', path: '/student/attendance' },
    { label: 'My Courses', path: '/student/courses' },
    { label: 'Assignments', path: '/student/assignments' },
    { label: 'Results', path: '/student/results' },
    { label: 'Announcements', path: '/student/announcements' },
    { label: 'Student ID', path: '/student/id' },
    { label: 'Feedback', path: '/student/feedback' },
    { label: 'Settings', path: '/student/settings' },
  ],
  faculty: [
    { label: 'Overview', path: '/faculty' },
    { label: 'My Classes', path: '/faculty/classes' },
    { label: 'Attendance Management', path: '/faculty/attendance' },
    { label: 'Assignments', path: '/faculty/assignments' },
    { label: 'Marks Management', path: '/faculty/marks' },
    { label: 'Students', path: '/faculty/students' },
    { label: 'Announcements', path: '/faculty/announcements' },
    { label: 'Feedback', path: '/faculty/feedback' },
    { label: 'Settings', path: '/faculty/settings' },
  ],
  admin: [
    { label: 'Overview', path: '/admin' },
    { label: 'Student Management', path: '/admin/students' },
    { label: 'Faculty Management', path: '/admin/faculty' },
    { label: 'Department Management', path: '/admin/departments' },
    { label: 'Course Management', path: '/admin/courses' },
    { label: 'Reports & Analytics', path: '/admin/reports' },
    { label: 'Feedback Management', path: '/admin/feedback' },
    { label: 'Admin Accounts', path: '/admin/accounts' },
    { label: 'Settings', path: '/admin/settings' },
  ],
};

export default function TopNav({ user, onLogout, onProfileClick, onSettingsClick }) {
  const { data: announcements } = useApiData(
    '/api/announcements/active',
    MOCK_ANNOUNCEMENTS,
    mapAnnouncement
  );
  const latestAnnouncements = Array.isArray(announcements) ? announcements : [];
  const notificationCount = latestAnnouncements.length;
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const profileRef = useRef(null);
  const notificationsRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const notificationsId = useId();
  const profileId = useId();
  const searchId = useId();

  const role = user?.role || 'student';
  const quickLinks = QUICK_LINKS[role] || QUICK_LINKS.student;
  const visibleLinks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return quickLinks.slice(0, 5);
    return quickLinks.filter((link) => link.label.toLowerCase().includes(query));
  }, [quickLinks, searchQuery]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setProfileOpen(false);
      setNotificationsOpen(false);
      setSearchOpen(false);
      if (document.activeElement === searchInputRef.current) searchInputRef.current.blur();
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Enter' && visibleLinks.length) {
      event.preventDefault();
      navigate(visibleLinks[0].path);
      setSearchOpen(false);
      setSearchQuery('');
      searchInputRef.current.blur();
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 h-16 border-b border-gmu-border bg-white">
      <div className="flex h-full items-center justify-between gap-4 px-4 md:px-6">
        <UniversityBrand />

        <div className="flex items-center gap-2 md:gap-4">
          <div className="relative hidden sm:block" ref={searchRef}>
            <label htmlFor={searchId} className="sr-only">Quick search</label>
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-4 w-4 text-gmu-muted" />
              </div>
              <input
                id={searchId}
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Quick search..."
                aria-expanded={searchOpen}
                aria-controls={`${searchId}-results`}
                aria-autocomplete="list"
                className="w-44 rounded-md border border-gmu-border bg-gmu-cream/60 py-2 pl-10 pr-3 text-sm text-gmu-charcoal placeholder:text-gmu-muted focus:border-gmu-brown focus:bg-white focus:outline-none focus:ring-2 focus:ring-gmu-gold/40 lg:w-64"
              />
            {searchOpen && (
              <div
                id={`${searchId}-results`}
                className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-gmu-border bg-white p-1 shadow-lg"
                aria-label="Quick search results"
              >
                {visibleLinks.length ? (
                  visibleLinks.map((link) => (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        searchInputRef.current.blur();
                      }}
                      className="block rounded-md px-3 py-2 text-sm text-gmu-charcoal transition-colors hover:bg-gmu-cream hover:text-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
                    >
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <p className="px-3 py-2 text-sm text-gmu-muted">No matching pages.</p>
                )}
              </div>
            )}
          </div>

          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((open) => !open);
                setProfileOpen(false);
                setSearchOpen(false);
              }}
              className="relative rounded-md p-2 text-gmu-muted transition-colors hover:bg-gmu-cream hover:text-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
              aria-label={notificationCount > 0 ? `Notifications, ${notificationCount} unread` : 'Notifications'}
              aria-expanded={notificationsOpen}
              aria-controls={notificationsId}
            >
              <Bell className="h-5 w-5" />
              {notificationCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
              )}
            </button>
            {notificationsOpen && (
              <div
                id={notificationsId}
                className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-gmu-border bg-white p-2 shadow-lg"
              >
                <p className="border-b border-gmu-border px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gmu-muted">
                  Latest announcements
                </p>
                {latestAnnouncements.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-gmu-muted">No announcements available.</p>
                ) : (
                  <ul className="mt-1 space-y-1">
                    {latestAnnouncements.slice(0, 3).map((announcement) => (
                      <li key={announcement.id}>
                        <Link
                          to={`/${role}/announcements`}
                          onClick={() => setNotificationsOpen(false)}
                          className="block rounded-md px-2 py-2 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
                        >
                          <span className="block text-sm font-medium text-gmu-charcoal">{announcement.title}</span>
                          <span className="mt-0.5 block text-xs text-gmu-muted">{announcement.date}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((open) => !open);
                setNotificationsOpen(false);
                setSearchOpen(false);
              }}
              className="flex items-center gap-3 rounded-md p-1.5 text-gmu-charcoal transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
              aria-label="User profile"
              aria-expanded={profileOpen}
              aria-controls={profileId}
            >
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-gmu-charcoal">{user?.name}</p>
                <p className="text-xs capitalize text-gmu-muted">{user?.role}</p>
              </div>
              <Avatar src={user?.avatar} name={user?.name} size="sm" />
            </button>
            {profileOpen && (
              <div
                id={profileId}
                className="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-gmu-border bg-white py-1 shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onProfileClick();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gmu-charcoal transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
                >
                  <User className="h-4 w-4 text-gmu-muted" />
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    (onSettingsClick || onProfileClick)();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gmu-charcoal transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
                >
                  <Settings className="h-4 w-4 text-gmu-muted" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500/40"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
