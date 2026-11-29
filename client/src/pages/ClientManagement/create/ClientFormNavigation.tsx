import { useLanguage } from "../../../contexts/language/language-provider";
import type { ClientCreateProps } from "./clientCreateProps";
import type { createClientHandlers } from "./createClientHandlers";
import type { useClientCreateState } from "./useClientCreateState";

export function ClientFormNavigation(
  props: Pick<Required<ClientCreateProps>, "isEditMode"> &
    Pick<ReturnType<typeof createClientHandlers>, "handleCancel"> &
    Pick<ReturnType<typeof useClientCreateState>, "loading">
) {
  const { t } = useLanguage();
  const { handleCancel, isEditMode, loading } = props;
  return (
    <>
      <div className="form-navigation">
        <button
          type="button"
          className="button secondary"
          onClick={handleCancel}
        >
          {t("clientForm.buttons.cancel")}
        </button>
        <button type="submit" className="button primary" disabled={loading}>
          {loading
            ? isEditMode
              ? t("clientForm.buttons.updating")
              : t("clientForm.buttons.creating")
            : isEditMode
              ? t("clientForm.buttons.updateClient")
              : t("clientForm.buttons.createClient")}
        </button>
      </div>
    </>
  );
}
