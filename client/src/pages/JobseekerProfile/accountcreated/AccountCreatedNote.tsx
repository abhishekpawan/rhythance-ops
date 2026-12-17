import type { useAccountCreatedState } from "./useAccountCreatedState";

export function AccountCreatedNote(
  props: Pick<ReturnType<typeof useAccountCreatedState>, "state" | "t">
) {
  const { state, t } = props;
  return (
    <>
      <div className="verification-note">
        {state.accountCreated
          ? t("profileAccountCreated.verificationNoteWithCredentials")
          : t("profileAccountCreated.verificationNote")}
      </div>
    </>
  );
}
