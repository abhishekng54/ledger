/**
 * useBackLayer — while `open` is true, the back button calls `onBack` (to
 * close this screen or panel) instead of leaving the app. See lib/backStack.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { openLayer } from "../lib/backStack";

export function useBackLayer(open: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  useLayoutEffect(() => {
    onBackRef.current = onBack;
  });

  useEffect(() => {
    if (!open) return;
    return openLayer(() => onBackRef.current());
  }, [open]);
}
