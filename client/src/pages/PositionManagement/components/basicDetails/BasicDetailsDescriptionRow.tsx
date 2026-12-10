import type { useBasicDetailsForm } from "./useBasicDetailsForm";

export function BasicDetailsDescriptionRow(
  props: Pick<
    ReturnType<typeof useBasicDetailsForm>,
    "t" | "register" | "errors"
  >
) {
  const { errors, register, t } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="description" className="form-label" data-required="*">
            {t("positionCreate.fields.description")}
          </label>
          <textarea
            id="description"
            className="form-textarea"
            placeholder={t("positionCreate.placeholders.positionDescription")}
            rows={4}
            {...register("description")}
          />
          {errors.description && (
            <p className="form-error">{errors.description.message}</p>
          )}
        </div>
      </div>
    </>
  );
}
