import type { useCompleteSignupSubmit } from "./useCompleteSignupSubmit";
import type { useCompleteSignupState } from "./useCompleteSignupState";

export function CompleteSignupSubmitButton(
  props: Pick<ReturnType<typeof useCompleteSignupSubmit>, "isSubmitDisabled"> &
    Pick<ReturnType<typeof useCompleteSignupState>, "loading" | "t">
) {
  const { isSubmitDisabled, loading, t } = props;
  return (
    <>
      <button type="submit" className="button" disabled={isSubmitDisabled}>
        {loading ? (
          <span className="loading-spinner"></span>
        ) : (
          t("completeSignup.completeSignupButton")
        )}
      </button>
    </>
  );
}
