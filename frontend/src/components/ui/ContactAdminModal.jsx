import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mail, Phone, X } from 'lucide-react';

const configuredEmail = import.meta.env.VITE_GMU_CONTACT_EMAIL;
const configuredPhone = import.meta.env.VITE_GMU_CONTACT_PHONE;
const EMAIL = typeof configuredEmail === 'string' ? configuredEmail.trim() : '';
const PHONE = typeof configuredPhone === 'string' ? configuredPhone.trim() : '';

function ContactRow({ icon: Icon, label, value, href }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#E3DCD5] bg-white/80 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#542522]/[0.06] text-[#542522]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#766A64]">{label}</p>
        {href ? (
          <a
            href={href}
            className="mt-1 block truncate text-[15px] font-semibold text-[#542522] underline decoration-[#E3B559] underline-offset-4 transition-colors hover:text-[#6A3A33] focus:outline-none focus:ring-2 focus:ring-[#E3B559]/40 motion-reduce:transition-none"
          >
            {value}
          </a>
        ) : (
          <p className="mt-1 text-[15px] font-semibold text-[#766A64]">{value}</p>
        )}
      </div>
    </div>
  );
}

export default function ContactAdminModal({ open, onClose, returnFocusRef }) {
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const titleId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = returnFocusRef?.current || document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;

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

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose, returnFocusRef]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <div
            className="absolute inset-0 bg-[#342723]/45 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={onClose}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
            }
            className="relative w-full max-w-md rounded-2xl border border-[#E3DCD5] bg-[#F3EDE5] p-6 shadow-[0_24px_60px_-30px_rgba(52,39,35,0.45)] sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg text-[#766A64] transition-colors hover:bg-white hover:text-[#542522] focus:outline-none focus:ring-2 focus:ring-[#E3B559]/50 motion-reduce:transition-none"
              aria-label="Close contact administration"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="mb-5 h-[3px] w-12 rounded-full bg-[#E3B559]" />

            <h2
              id={titleId}
              className="gmu-login-heading pr-12 text-[1.75rem] leading-[1.15] tracking-[-0.02em] text-[#342723]"
            >
              Contact Administration
            </h2>
            <p className="mt-2 text-[14px] leading-[1.6] text-[#766A64]">
              For account access, contact the university administration using the official details below.
            </p>

            <div className="mt-6 space-y-3">
              <ContactRow
                icon={Mail}
                label="Official university email"
                value={EMAIL || 'Official email not configured'}
                href={EMAIL ? `mailto:${EMAIL}` : undefined}
              />
              <ContactRow
                icon={Phone}
                label="Official contact / mobile"
                value={PHONE || 'Official number not configured'}
                href={PHONE ? `tel:${PHONE.replace(/[^\d+]/g, '')}` : undefined}
              />
            </div>

            {(!EMAIL || !PHONE) && (
              <p className="mt-5 rounded-xl border border-[#E3B559]/40 bg-white/70 px-4 py-3 text-[12px] leading-[1.5] text-[#766A64]">
                Official contact details have not been supplied yet. Configure VITE_GMU_CONTACT_EMAIL and
                VITE_GMU_CONTACT_PHONE.
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
