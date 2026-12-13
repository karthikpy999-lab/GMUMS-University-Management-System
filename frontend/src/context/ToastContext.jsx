import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(null);
const MAX_TOASTS = 4;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((toast) => {
    const id = Date.now() + Math.random();
    const newToast = { id, ...toast };
    let duplicateId = null;

    setToasts((prev) => {
      const toastKey = `${newToast.type}:${newToast.message}`;
      const existing = prev.find((item) => `${item.type}:${item.message}` === toastKey);
      if (existing) {
        duplicateId = existing.id;
        return prev;
      }
      const next = [...prev, newToast];
      return next.length > MAX_TOASTS ? next.slice(next.length - MAX_TOASTS) : next;
    });

    if (duplicateId) {
      const existingTimer = timersRef.current.get(duplicateId);
      if (existingTimer) clearTimeout(existingTimer);
      const refreshId = window.setTimeout(() => removeToast(duplicateId), toast.duration || 4000);
      timersRef.current.set(duplicateId, refreshId);
      return duplicateId;
    }

    const timer = window.setTimeout(() => {
      removeToast(id);
    }, toast.duration || 4000);
    timersRef.current.set(id, timer);
    return id;
  }, [removeToast]);

  useEffect(() => () => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
