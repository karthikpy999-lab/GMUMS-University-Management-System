import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ShieldCheck,
  GraduationCap,
  Building,
  ArrowRight,
  Calendar,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import UniversityBrand from '../../components/layout/UniversityBrand';

const ROLE_CONFIG = {
  student: {
    label: 'Student',
    icon: GraduationCap,
    idLabel: 'USN',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
  },
  faculty: {
    label: 'Faculty',
    icon: Building,
    idLabel: 'Employee ID',
    color: 'bg-green-100 text-green-700 border-green-200',
  },
  admin: {
    label: 'Administrator',
    icon: ShieldCheck,
    idLabel: 'Admin ID',
    color: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  },
};

export default function Welcome() {
  const { user, isAuthenticated, setWelcomeShown } = useAuth();
  const navigate = useNavigate();
  const [animStage, setAnimStage] = useState('initial');
  const reduceMotion = useReducedMotion();

  const config = ROLE_CONFIG[user?.role || 'student'];
  const rise = (delay = 0) => ({
    initial: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: reduceMotion
      ? { duration: 0 }
      : { delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setAnimStage('animate');
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (animStage === 'animate') {
      const timer = setTimeout(() => {
        setWelcomeShown(false);
        navigate(`/${user?.role}`);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [animStage, user?.role, setWelcomeShown, navigate]);

  const idValue = user?.role === 'student' ? user.usn : user?.role === 'faculty' ? user.employeeId : 'ADM-001';

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="flex min-h-screen flex-col bg-gmu-cream">
      <header className="flex h-16 shrink-0 items-center border-b border-gmu-border bg-white px-4 md:px-6">
        <UniversityBrand />
      </header>
      <div className="flex flex-1 flex-col items-center justify-center p-4">
        <AnimatePresence>
          {animStage === 'animate' && (
            <motion.div
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.5 }}
              className="max-w-2xl w-full text-center relative"
            >
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl ${config.color}`}>
                <config.icon className="w-10 h-10" />
              </div>

              <motion.h1
                {...rise(0.1)}
                className="text-3xl font-bold text-gray-900 mb-2"
              >
                Welcome back, {user?.name}
              </motion.h1>

              <motion.p
                {...rise(0.2)}
                className="text-gray-500 mb-8"
              >
                You are successfully logged in as a <span className="font-medium text-gray-900">{config.label}</span>
              </motion.p>

              <Card className="mx-auto mb-8 max-w-md p-6">
                <div className="flex items-center gap-4 mb-6">
                  <Avatar src={user?.avatar} name={user?.name} size="lg" />
                  <div className="text-left">
                    <p className="font-semibold text-gray-900">{user?.name}</p>
                    <p className="text-sm text-gray-500">{config.label} &bull; {user?.department || 'Administration'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">{config.idLabel}</p>
                    <p className="font-mono text-sm font-semibold text-gray-800">{idValue}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Role</p>
                    <Badge variant={config.label === 'Student' ? 'info' : config.label === 'Faculty' ? 'success' : 'primary'}>
                      {config.label}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>{dateStr}</span>
                </div>
              </Card>

              <motion.div
                {...rise(0.3)}
                className="mt-8"
              >
                <p className="text-sm text-gray-500 mb-6">
                  Click below to open your personalized dashboard
                </p>
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full md:w-auto"
                  onClick={() => {
                    setWelcomeShown(false);
                    navigate(`/${user?.role}`);
                  }}
                >
                  Open Dashboard <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </motion.div>

              <motion.p
                initial={{ opacity: reduceMotion ? 0.5 : 0 }}
                animate={{ opacity: 0.5 }}
                transition={reduceMotion ? { duration: 0 } : { delay: 0.4 }}
                className="mt-8 text-xs text-gray-400"
              >
                Auto-redirecting to dashboard...
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
