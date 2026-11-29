import type { ClientCreateProps } from "./clientCreateProps";
import type { createClientHandlers } from "./createClientHandlers";
import type { useClientCreateState } from "./useClientCreateState";

export function ClientFormNavigation(
  props: Pick<Required<ClientCreateProps>, "isEditMode"> &
    Pick<ReturnType<typeof createClientHandlers>, "handleCancel"> &
    Pick<ReturnType<typeof useClientCreateState>, "loading">
) {
  const { handleCancel, isEditMode, loading } = props;
  return (
    <>
      <div className="form-navigation">
        <button
          type="button"
          className="button secondary"
          onClick={handleCancel}
        >
          Cancel
        </button>
        <button type="submit" className="button primary" disabled={loading}>
          {loading
            ? isEditMode
              ? "Updating..."
              : "Creating..."
            : isEditMode
              ? "Update Client"
              : "Create Client"}
        </button>
      </div>
    </>
  );
}
