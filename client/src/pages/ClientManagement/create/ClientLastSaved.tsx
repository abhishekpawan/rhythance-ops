import { useLanguage } from "../../../contexts/language/language-provider";
import type { ClientCreateProps } from "./clientCreateProps";
import type { useClientCreateState } from "./useClientCreateState";

export function ClientLastSaved(
  props: Pick<Required<ClientCreateProps>, "isEditMode"> &
    Pick<ReturnType<typeof useClientCreateState>, "lastSaved">
) {
  const { t } = useLanguage();
  const { isEditMode, lastSaved } = props;
  return (
    <>
      {lastSaved && !isEditMode && (
        <div className="last-saved">
          {t("clientForm.messages.lastSaved", {
            date: new Date(lastSaved).toLocaleString(),
          })}
        </div>
      )}
    </>
  );
}
