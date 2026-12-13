import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  BarChart3,
  FileText,
  ClipboardList,
  Activity,
  Users,
  User,
  Settings,
  LogOut,
  Award,
  Building2,
  Megaphone,
  CalendarClock,
  FileCheck,
  AlertTriangle,
  GraduationCap,
  BookOpen,
  Link as LinkIcon,
  MessageSquare,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

const NAV_ITEMS = {
  student: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/student' },
    { key: 'timetable', label: 'My Timetable', icon: CalendarClock, path: '/student/timetable' },
    { key: 'attendance', label: 'Attendance', icon: Activity, path: '/student/attendance' },
    { key: 'courses', label: 'My Courses', icon: BookOpen, path: '/student/courses' },
    { key: 'assignments', label: 'Assignments', icon: FileText, path: '/student/assignments' },
    { key: 'examinations', label: 'Examinations', icon: Award, path: '/student/examinations' },
    { key: 'results', label: 'Results', icon: BarChart3, path: '/student/results' },
    { key: 'announcements', label: 'Announcements', icon: Megaphone, path: '/student/announcements' },
    { key: 'events', label: 'Campus Events', icon: Calendar, path: '/student/events' },
    { key: 'resources', label: 'Campus Resources', icon: LinkIcon, path: '/student/resources' },
    { key: 'id', label: 'Student ID', icon: User, path: '/student/id' },
    { key: 'profile', label: 'Profile', icon: GraduationCap, path: '/student/profile' },
    { key: 'settings', label: 'Settings', icon: Settings, path: '/student/settings' },
    { key: 'feedback', label: 'Feedback', icon: MessageSquare, path: '/student/feedback' },
  ],
  faculty: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/faculty' },
    { key: 'classes', label: 'My Classes', icon: Building2, path: '/faculty/classes' },
    { key: 'timetable', label: 'Timetable', icon: CalendarClock, path: '/faculty/timetable' },
    { key: 'attendance', label: 'Attendance Management', icon: Activity, path: '/faculty/attendance' },
    { key: 'assignments', label: 'Assignments', icon: ClipboardList, path: '/faculty/assignments' },
    { key: 'marks', label: 'Marks Management', icon: FileCheck, path: '/faculty/marks' },
    { key: 'students', label: 'Students', icon: Users, path: '/faculty/students' },
    { key: 'announcements', label: 'Announcements', icon: Megaphone, path: '/faculty/announcements' },
    { key: 'profile', label: 'Profile', icon: GraduationCap, path: '/faculty/profile' },
    { key: 'settings', label: 'Settings', icon: Settings, path: '/faculty/settings' },
    { key: 'feedback', label: 'Feedback', icon: MessageSquare, path: '/faculty/feedback' },
  ],
  admin: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/admin' },
    { key: 'profile', label: 'Profile', icon: User, path: '/admin/profile' },
    { key: 'students', label: 'Student Management', icon: Users, path: '/admin/students' },
    { key: 'faculty', label: 'Faculty Management', icon: GraduationCap, path: '/admin/faculty' },
    { key: 'departments', label: 'Department Management', icon: Building2, path: '/admin/departments' },
    { key: 'courses', label: 'Course Management', icon: BookOpen, path: '/admin/courses' },
    { key: 'academic', label: 'Academic Management', icon: CalendarClock, path: '/admin/academic' },
    { key: 'timetable', label: 'Timetable Management', icon: Calendar, path: '/admin/timetable' },
    { key: 'requests', label: 'Requests & Approvals', icon: AlertTriangle, path: '/admin/requests' },
    { key: 'announcements', label: 'Announcements', icon: Megaphone, path: '/admin/announcements' },
    { key: 'events', label: 'Events Management', icon: Calendar, path: '/admin/events' },
    { key: 'accounts', label: 'Admin Accounts', icon: Award, path: '/admin/accounts' },
    { key: 'reports', label: 'Reports & Analytics', icon: BarChart3, path: '/admin/reports' },
    { key: 'feedback', label: 'Feedback Management', icon: MessageSquare, path: '/admin/feedback' },
    { key: 'settings', label: 'Settings', icon: Settings, path: '/admin/settings' },
  ],
};

function isActive(pathname, path) {
  const normalize = (value) => (value.length > 1 ? value.replace(/\/+$/, '') : value);
  return normalize(pathname) === normalize(path);
}

function NavLinkItem({ item, active, onClick }) {
  return (
    <Link
      to={item.path}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 ${
        active
          ? 'border-l-2 border-gmu-gold bg-gmu-cream text-gmu-brown'
          : 'text-gmu-muted hover:bg-gmu-cream hover:text-gmu-brown'
      }`}
    >
      <item.icon className="w-5 h-5 shrink-0" />
      {item.label}
    </Link>
  );
}

export default function Sidebar({ role, onItemClick }) {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const items = NAV_ITEMS[role] || NAV_ITEMS.student;

  return (
    <aside className="hidden md:flex fixed left-0 top-16 bottom-0 z-30 w-64 flex-col overflow-y-auto border-r border-gmu-border bg-white">
      <div className="border-b border-gmu-border p-6">
        <h2 className="font-heading text-sm font-bold uppercase tracking-tight text-gmu-charcoal">
          GM University
        </h2>
        <p className="mt-0.5 text-xs capitalize text-gmu-muted">{role} Portal</p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Portal navigation">
        {items.map((item, index) => (
          <motion.div
            key={item.key}
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={reduceMotion ? { duration: 0 } : { delay: index * 0.05 }}
          >
            <NavLinkItem
              item={item}
              active={isActive(location.pathname, item.path)}
              onClick={() => onItemClick && onItemClick(item.key)}
            />
          </motion.div>
        ))}
      </nav>

      <div className="border-t border-gmu-border p-4">
        <button
          type="button"
          onClick={() => onItemClick && onItemClick('logout')}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500/40"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}

export function MobileSidebar({ role, isOpen, onClose, onItemClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const items = NAV_ITEMS[role] || NAV_ITEMS.student;
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus?.();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = panelRef.current?.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNavigate = (item) => {
    navigate(item.path);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <div className="fixed inset-0 bg-gmu-charcoal/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        id="mobile-sidebar"
        ref={panelRef}
        className="fixed bottom-0 left-0 top-16 z-50 flex w-[min(20rem,calc(100vw-1rem))] max-w-full flex-col overflow-y-auto border-r border-gmu-border bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gmu-border px-5 py-4">
          <div className="min-w-0">
            <p className="font-heading text-sm font-bold uppercase tracking-tight text-gmu-charcoal">GM University</p>
            <p className="text-xs capitalize text-gmu-muted">{role} Portal</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gmu-muted transition-colors hover:bg-gmu-cream hover:text-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="space-y-1 overflow-y-auto px-4 py-4" aria-label="Mobile navigation">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavigate(item)}
              aria-current={isActive(location.pathname, item.path) ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 ${
                isActive(location.pathname, item.path)
                  ? 'bg-gmu-cream text-gmu-brown'
                  : 'text-gmu-muted hover:bg-gmu-cream hover:text-gmu-brown'
              }`}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="min-w-0 truncate">{item.label}</span>
            </button>
          ))}
          <div className="border-t border-gmu-border pt-3">
            <button
              type="button"
              onClick={() => {
                onItemClick && onItemClick('logout');
                onClose();
              }}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500/40"
            >
              <LogOut className="h-5 w-5" />
              Logout
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
