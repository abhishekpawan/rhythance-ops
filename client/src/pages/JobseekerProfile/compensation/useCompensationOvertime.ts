import { useState, useEffect } from "react";
import type { useCompensationState } from "./useCompensationState";

export function useCompensationOvertime(
  ctx: ReturnType<typeof useCompensationState>
) {
  const { trigger, watch } = ctx;
  const [showOvertimeFields, setShowOvertimeFields] = useState(false);

  // Watch overtime toggle to show/hide overtime fields
  const overtimeEnabled = watch("overtimeEnabled");

  // Update state when overtimeEnabled changes
  useEffect(() => {
    if (overtimeEnabled !== showOvertimeFields) {
      setShowOvertimeFields(overtimeEnabled);

      // If overtime was just enabled, trigger validation after a short delay
      // to allow the UI to update first
      if (overtimeEnabled) {
        setTimeout(() => {
          trigger(["overtimeHours", "overtimeBillRate", "overtimePayRate"]);
        }, 100);
      }
    }
  }, [overtimeEnabled, showOvertimeFields, trigger]);

  return { showOvertimeFields, setShowOvertimeFields, overtimeEnabled };
}
