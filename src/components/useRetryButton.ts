import { useLayoutEffect, useRef } from 'react';

/**
 * Restores keyboard focus when a failed owner read replaces its Retry button.
 * Another control that the visitor selected during the read keeps its focus.
 */
export function useRetryButton(loading: boolean, retry: () => void) {
  const button = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  // A passive effect from the previous failure can consume a new retry's focus request.
  useLayoutEffect(() => {
    if (loading || !restoreFocus.current) return;
    restoreFocus.current = false;
    if (document.activeElement === document.body) button.current?.focus();
  }, [loading]);
  return {
    ref: button,
    onClick: () => {
      restoreFocus.current = document.activeElement === button.current;
      retry();
    },
  };
}
