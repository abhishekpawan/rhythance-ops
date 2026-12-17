import type { useSignupSubmit } from "./useSignupSubmit";
import type { useSignupState } from "./useSignupState";

export function SignupSubmitButton(
  props: Pick<ReturnType<typeof useSignupSubmit>, "isSubmitDisabled"> &
    Pick<ReturnType<typeof useSignupState>, "isLoading" | "t">
) {
  const { isLoading, isSubmitDisabled, t } = props;
  return (
    <>
      <button
        type="submit"
        className="button btn-hover-float"
        disabled={isSubmitDisabled}
      >
        {isLoading ? (
          <span className="loading-spinner"></span>
        ) : (
          t("auth.signup")
        )}
      </button>
    </>
  );
}
