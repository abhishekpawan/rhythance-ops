import type { ClientCreateProps } from "./clientCreateProps";
import type { useClientCreateState } from "./useClientCreateState";

export function ClientLastSaved(
  props: Pick<Required<ClientCreateProps>, "isEditMode"> &
    Pick<ReturnType<typeof useClientCreateState>, "lastSaved">
) {
  const { isEditMode, lastSaved } = props;
  return (
    <>
      {lastSaved && !isEditMode && (
        <div className="last-saved">
          Last saved: {new Date(lastSaved).toLocaleString()}
        </div>
      )}
    </>
  );
}
