import { useEffect } from "react";
import type { useConsentSigningState } from "./useConsentSigningState";

export function useConsentSigningWindow(
  ctx: ReturnType<typeof useConsentSigningState>
) {
  const { setWindowSize } = ctx;
  // Window resize listener
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, []);

  return {};
}
