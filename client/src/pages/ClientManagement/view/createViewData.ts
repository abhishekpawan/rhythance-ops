import type { createValueHelpers } from "./createValueHelpers";
import type { useClientViewState } from "./useClientViewState";
import type { useClientViewHooks } from "./useClientViewHooks";

export function createViewData(
  ctx: ReturnType<typeof createValueHelpers> &
    ReturnType<typeof useClientViewState> &
    Pick<ReturnType<typeof useClientViewHooks>, "t">
) {
  const { client, getFieldValue, t } = ctx;
  const companyName =
    getFieldValue(client, "companyName") || t("clientManagement.view.unnamed");

  return { companyName };
}
