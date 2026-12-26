/**
 * A short notice at the bottom of the screen, with an optional action such as
 * Undo. It goes away on its own after TOAST_MS.
 */
import { useEffect, useRef } from "react";
import type { Palette } from "../../types";
import { TOAST_MS } from "../../constants/config";
import { S } from "../../styles/styles";

export interface ToastState {
  message: string;
  action?: { label: string; run: () => void };
}

export function Toast({
  toast,
  onDismiss,
  palette,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
  palette: Palette;
}) {
  const dismissRef = useRef(onDismiss);
  useEffect(() => {
    dismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dismissRef.current(), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return (
    <div role="status" className="toast" style={{ ...S.toast, background: palette.text, color: palette.ink }}>
      <span>{toast.message}</span>
      {toast.action && (
        <button
          className="ghost"
          style={S.toastBtn}
          onClick={() => {
            toast.action?.run();
            onDismiss();
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
