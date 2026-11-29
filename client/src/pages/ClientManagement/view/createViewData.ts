import type { createValueHelpers } from "./createValueHelpers";
import type { useClientViewState } from "./useClientViewState";

export function createViewData(
  ctx: ReturnType<typeof createValueHelpers> &
    ReturnType<typeof useClientViewState>
) {
  const { client, getFieldValue } = ctx;
  const companyName = getFieldValue(client, "companyName") || "Unnamed Client";

  return { companyName };
}
