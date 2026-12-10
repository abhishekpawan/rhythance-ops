import { Controller } from "react-hook-form";
import { CustomDropdown } from "../../../../components/CustomDropdown";
import type { useBasicDetailsForm } from "./useBasicDetailsForm";
import type { useBasicDetailsProps } from "./useBasicDetailsProps";

export function BasicDetailsManagersRow(
  props: Pick<
    ReturnType<typeof useBasicDetailsForm>,
    "t" | "register" | "control" | "errors"
  > &
    Pick<
      ReturnType<typeof useBasicDetailsProps>,
      "isSubcategory" | "subcategoryPositionDropdownOptions"
    >
) {
  const {
    control,
    errors,
    isSubcategory,
    register,
    subcategoryPositionDropdownOptions,
    t,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="clientManager" className="form-label">
            {t("positionCreate.fields.clientManager")}
          </label>
          <input
            type="text"
            id="clientManager"
            className="form-input auto-populated"
            placeholder={t("positionCreate.placeholders.autoFilled")}
            disabled
            {...register("clientManager")}
          />
        </div>

        <div className="form-group">
          <label htmlFor="salesManager" className="form-label">
            {t("positionCreate.fields.salesManager")}
          </label>
          <input
            type="text"
            id="salesManager"
            className="form-input auto-populated"
            placeholder={t("positionCreate.placeholders.autoFilled")}
            disabled
            {...register("salesManager")}
          />
        </div>

        {!isSubcategory && (
          <div className="form-group">
            <div className="container-form">
              <input
                type="checkbox"
                id="showOnJobPortal"
                className="toggle-form"
                {...register("showOnJobPortal")}
              />
              <label htmlFor="showOnJobPortal" className="label-form">
                {t("positionCreate.fields.showOnJobPortal")}
              </label>
            </div>
          </div>
        )}

        {isSubcategory && (
          <div className="form-group" id="subcategory-position-type-field">
            <label
              htmlFor="subcategory-position"
              className="form-label"
              data-required="*"
            >
              {t("positionCreate.subcategory.positionTypeLabel")}
            </label>
            <Controller
              name="subcategoryPosition"
              control={control}
              render={({ field }) => (
                <CustomDropdown
                  multiSelect={true}
                  showSelectAll={true}
                  options={subcategoryPositionDropdownOptions}
                  selectedOptions={subcategoryPositionDropdownOptions.filter(
                    (option) =>
                      (field.value || []).includes(String(option.value))
                  )}
                  onSelect={(opts) => {
                    if (Array.isArray(opts)) {
                      field.onChange(
                        opts.map((option) => String(option.value))
                      );
                    } else if (
                      opts &&
                      typeof opts === "object" &&
                      "value" in opts
                    ) {
                      field.onChange([String(opts.value)]);
                    } else {
                      field.onChange([]);
                    }
                  }}
                  placeholder={t(
                    "positionCreate.subcategory.selectPositionTypePlaceholder"
                  )}
                  searchable={true}
                  clearable={true}
                  onClear={() => field.onChange([])}
                  emptyMessage={t(
                    "positionCreate.subcategory.noPositionTypeOptionsConfigured"
                  )}
                />
              )}
            />
            {errors.subcategoryPosition &&
              typeof errors.subcategoryPosition.message === "string" && (
                <p className="form-error" id="subcategory-position-type-error">
                  {errors.subcategoryPosition.message as string}
                </p>
              )}
          </div>
        )}

        <div className="form-group">
          <div className="container-form">
            <input
              type="checkbox"
              id="stat"
              className="toggle-form"
              {...register("stat")}
            />
            <label htmlFor="stat" className="label-form">
              {t("positionCreate.fields.stat")}
            </label>
          </div>
        </div>
      </div>
    </>
  );
}
