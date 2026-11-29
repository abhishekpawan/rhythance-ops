import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import { useLanguage } from "../../../contexts/language/language-provider";
import { translateFormMessage } from "./translateFormMessage";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { useClientCreateState } from "./useClientCreateState";

export function BasicDetailsIdentity(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof useClientCreateState>, "listNameOptions">
) {
  const { t } = useLanguage();
  const { getValues, listNameOptions, methods, setValue } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="companyName" className="form-label" data-required="*">
            {t("clientForm.labels.companyName")}
          </label>
          <input
            type="text"
            id="companyName"
            className="form-input"
            placeholder={t("clientForm.placeholders.enterCompanyName")}
            {...methods.register("companyName")}
          />
          {methods.formState.errors.companyName && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.companyName.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="billingName" className="form-label" data-required="*">
            {t("clientForm.labels.billingName")}
          </label>
          <input
            type="text"
            id="billingName"
            className="form-input"
            placeholder={t("clientForm.placeholders.enterBillingName")}
            {...methods.register("billingName")}
          />
          {methods.formState.errors.billingName && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.billingName.message
              )}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="shortCode" className="form-label">
            {t("clientForm.labels.shortCode")}
          </label>
          <input
            type="text"
            id="shortCode"
            className="form-input"
            placeholder="ABC"
            maxLength={5}
            {...methods.register("shortCode")}
          />
          {methods.formState.errors.shortCode && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.shortCode.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="listName" className="form-label">
            {t("clientForm.labels.listName")}
          </label>
          <CustomDropdown
            options={listNameOptions}
            selectedOption={
              listNameOptions.find(
                (option) => option.value === getValues("listName")
              ) || null
            }
            onSelect={(option) => {
              setValue("listName", (option as DropdownOption).value as string, {
                shouldValidate: true,
              });
            }}
            placeholder={t("clientForm.placeholders.selectListName")}
            searchable={true}
            clearable={true}
            onClear={() => setValue("listName", "", { shouldValidate: true })}
          />
          {methods.formState.errors.listName && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.listName.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="website" className="form-label">
            {t("clientForm.labels.website")}
          </label>
          <input
            type="text"
            id="website"
            className="form-input"
            placeholder="https://example.com"
            {...methods.register("website")}
          />
          {methods.formState.errors.website && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.website.message
              )}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
