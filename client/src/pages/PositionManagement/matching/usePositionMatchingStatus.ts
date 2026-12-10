import { useCallback } from "react";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function usePositionMatchingStatus(
  ctx: ReturnType<typeof usePositionMatchingState>
) {
  const { setStatusMessage, setStatusType } = ctx;
  // Memoized callbacks
  const setStatusWithTimeout = useCallback(
    (message: string, type: "success" | "error" | "pending") => {
      setStatusMessage(message);
      setStatusType(type);
      setTimeout(() => setStatusMessage(null), 3000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const getSimilarityColor = useCallback((score: number) => {
    if (score >= 80) return "var(--success)";
    if (score >= 60) return "#f59e0b";
    if (score >= 40) return "#ef4444";
    return "var(--text-muted)";
  }, []);

  return { setStatusWithTimeout, getSimilarityColor };
}
