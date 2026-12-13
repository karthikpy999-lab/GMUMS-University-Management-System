import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, AlertTriangle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import ContactAdminModal from '../../components/ui/ContactAdminModal';

const PANEL_STYLE = {
  backgroundColor: '#542522',
};

const INPUT_STYLE =
  '!rounded-xl !border-[#E3DCD5] !py-3 !text-[15px] !leading-6 placeholder:!text-[#766A64]/80 focus:!border-[#542522] focus:!ring-2 focus:!ring-[#E3B559]/30 sm:!py-3.5 motion-reduce:transition-none';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const contactTriggerRef = useRef(null);

  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const closeContact = useCallback(() => setContactOpen(false), []);

  const fadeUp = (delay = 0) => ({
    initial: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: reduceMotion
      ? { duration: 0 }
      : { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier || !password) {
      setError('Please enter both your identifier and password.');
      return;
    }

    setLoading(true);
    try {
      const result = await login(identifier, password);
      if (result.success) {
        addToast({
          message: `Welcome back, ${result.user.name}!`,
          type: 'success',
        });
        navigate('/welcome');
      } else {
        setError(result.error || 'Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gmu-login-page bg-[#F3EDE5]">
      <motion.section
        {...fadeUp(0)}
        style={PANEL_STYLE}
        className="relative flex flex-col justify-center overflow-hidden px-6 py-5 text-white sm:px-10 sm:py-6 md:px-10 md:py-8 lg:px-14 xl:px-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-[#E3B559]/[0.08]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 right-10 h-32 w-32 rotate-45 border border-white/[0.05]"
        />

        <motion.div {...fadeUp(0.06)} className="relative z-10 mx-auto w-full max-w-[36rem] py-3 sm:py-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E3B559]">
            University Portal
          </div>

          <div className="mt-5 h-px w-14 bg-[#E3B559]/80 sm:mt-6" />

          <motion.h1
            {...fadeUp(0.14)}
            className="gmu-login-heading mt-5 text-[2.25rem] leading-[1.02] tracking-[-0.03em] text-white sm:mt-6 sm:text-[3rem] lg:text-[4.25rem]"
          >
            GM University
          </motion.h1>

          <motion.p
            {...fadeUp(0.22)}
            className="mt-5 max-w-[27rem] text-pretty text-[16px] leading-[1.6] text-[#E8DAD3] sm:mt-6 sm:max-w-[32rem] sm:text-[17px] sm:leading-[1.7]"
          >
            Empowering academic excellence through innovative minds.
          </motion.p>
        </motion.div>
      </motion.section>

      <main className="flex justify-center bg-[#F3EDE5] px-5 py-6 sm:px-8 md:px-8 lg:px-12 xl:px-14">
        <motion.div {...fadeUp(0.18)} className="my-auto w-full max-w-[560px]">
          <motion.div {...fadeUp(0.24)} className="mb-7 sm:mb-8">
            <div className="mb-4 h-[3px] w-12 rounded-full bg-[#E3B559] sm:mb-5" />
            <h2 className="gmu-login-heading text-[2rem] leading-[1.08] tracking-[-0.025em] text-[#342723] sm:text-[2.5rem] lg:text-[3rem]">
              Welcome Back
            </h2>
            <p className="mt-2 text-[14px] text-[#766A64] sm:text-[15px]">
              Sign in to your GM University account
            </p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            {error && (
              <motion.div
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.24 }}
                className="flex items-start gap-3 rounded-xl border border-[#542522]/20 bg-white p-3 text-[14px] text-[#542522]"
                role="alert"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <motion.div {...fadeUp(0.3)}>
              <label
                htmlFor="identifier"
                className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.1em] text-[#766A64]"
              >
                Username
              </label>
              <Input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                className="mb-0"
                inputClassName={INPUT_STYLE}
                required
              />
            </motion.div>

            <motion.div {...fadeUp(0.36)}>
              <label
                htmlFor="password"
                className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.1em] text-[#766A64]"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="mb-0"
                  inputClassName={`${INPUT_STYLE} pr-14`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#766A64] transition-colors duration-200 hover:bg-[#542522]/5 hover:text-[#542522] focus:outline-none focus:ring-2 focus:ring-[#E3B559]/40 motion-reduce:transition-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </motion.div>

            <motion.div
              {...fadeUp(0.42)}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1"
            >
              <label className="flex cursor-pointer items-center gap-2 text-[14px] text-[#766A64]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 rounded border-[#E3DCD5] accent-[#542522] focus:ring-2 focus:ring-[#E3B559]/40"
                />
                Remember Me
              </label>
              <button
                type="button"
                onClick={() => addToast({ message: 'Password recovery is handled by the university administration. Please contact the help desk for assistance.', type: 'info' })}
                className="text-[14px] font-semibold text-[#542522] underline decoration-[#E3B559] underline-offset-4 transition-colors duration-200 hover:text-[#6A3A33] focus:outline-none focus:ring-2 focus:ring-[#E3B559]/40 motion-reduce:transition-none"
              >
                Forgot Password?
              </button>
            </motion.div>

            <motion.div {...fadeUp(0.48)}>
              <motion.div
                whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="group w-full !rounded-xl !border !border-[#E3B559]/50 !bg-[#542522] !py-3.5 !text-[15px] font-semibold tracking-tight shadow-[0_12px_26px_-16px_rgba(84,37,34,0.65)] hover:!bg-[#6A3A33] active:!bg-[#542522] focus:!ring-[#E3B559]/60 focus:ring-offset-[#F3EDE5] motion-reduce:transition-none"
                  disabled={loading}
                  loading={loading}
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                  {!loading && (
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
                  )}
                </Button>
              </motion.div>
            </motion.div>
          </form>

          <motion.div {...fadeUp(0.54)} className="mt-7 border-t border-[#E3DCD5] pt-5 sm:mt-9 sm:pt-6">
            <p className="text-center text-[14px] text-[#766A64]">
              Don&apos;t have an account?{' '}
              <button
                ref={contactTriggerRef}
                type="button"
                onClick={() => setContactOpen(true)}
                className="font-semibold text-[#542522] underline decoration-[#E3B559] underline-offset-4 transition-colors duration-200 hover:text-[#6A3A33] focus:outline-none focus:ring-2 focus:ring-[#E3B559]/40 motion-reduce:transition-none"
              >
                Contact Administration
              </button>
            </p>
          </motion.div>
        </motion.div>
      </main>

      <ContactAdminModal
        open={contactOpen}
        onClose={closeContact}
        returnFocusRef={contactTriggerRef}
      />
    </div>
  );
}
