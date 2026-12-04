import { useCallback, useEffect, useRef, useState } from "react";
import { AlertIcon, CheckIcon, CloseIcon } from "../icons";

const DURATION_MS = 3000;

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const dismiss = useCallback(() => { clearTimeout(timer.current); setToast(null); }, []);
  const notify = useCallback((message, tone = "success") => {
    clearTimeout(timer.current);
    setToast({ message, tone, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), DURATION_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { toast, notify, dismiss };
}

// The live region is always mounted so screen readers announce new messages.
export default function ToastRegion({ toast, onDismiss }) {
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div key={toast.key} className={`toast toast-${toast.tone}`}>
          {toast.tone === "error" ? <AlertIcon /> : <CheckIcon />}
          <span>{toast.message}</span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={onDismiss}>
            <CloseIcon size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
