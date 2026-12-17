import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";

export function SignupNameField(
  props: Pick<ReturnType<typeof useSignupState>, "t"> &
    Pick<ReturnType<typeof useSignupForm>, "register" | "errors">
) {
  const { errors, register, t } = props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="name" className="form-label">
          {t("forms.name")}
        </label>
        <input
          id="name"
          placeholder={t("forms.namePlaceholder")}
          className="form-input"
          {...register("name")}
        />
        {errors.name && <p className="error-message">{errors.name.message}</p>}
      </div>
    </>
  );
}
