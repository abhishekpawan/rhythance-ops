import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import { useLanguage } from "../../../contexts/language/language-provider";
import { translateFormMessage } from "./translateFormMessage";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function BasicDetailsSettings(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<
      ReturnType<typeof createClientStaticOptions>,
      "currencyOptions" | "provinceOptions"
    >
) {
  const { t } = useLanguage();
  const { currencyOptions, getValues, methods, provinceOptions, setValue } =
    props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <div className="checkbox-container">
            <input
              type="checkbox"
              id="mergeInvoice"
              className="form-checkbox"
              {...methods.register("mergeInvoice")}
            />
            <label htmlFor="mergeInvoice" className="checkbox-label">
              {t("clientForm.labels.mergeInvoice")}
            </label>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="currency" className="form-label">
            {t("clientForm.labels.currency")}
          </label>
          <CustomDropdown
            options={currencyOptions}
            selectedOption={
              currencyOptions.find(
                (option) => option.value === getValues("currency")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "currency",
                (option as DropdownOption).value as "CAD" | "USD",
                { shouldValidate: true }
              );
            }}
            placeholder={t("clientForm.placeholders.selectCurrency")}
            searchable={false}
            clearable={false}
          />
          {methods.formState.errors.currency && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.currency.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label
            htmlFor="workProvince"
            className="form-label"
            data-required="*"
          >
            {t("clientForm.labels.workProvince")}
          </label>
          <CustomDropdown
            options={provinceOptions}
            selectedOption={
              provinceOptions.find(
                (option) => option.value === getValues("workProvince")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "workProvince",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder={t("clientForm.placeholders.selectProvince")}
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("workProvince", "", { shouldValidate: true })
            }
          />
          {methods.formState.errors.workProvince && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.workProvince.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="wsibCode" className="form-label">
            {t("clientForm.labels.wsibCode")}
          </label>
          <input
            type="text"
            id="wsibCode"
            className="form-input"
            placeholder="A1"
            maxLength={2}
            style={{ textTransform: "uppercase" }}
            {...methods.register("wsibCode")}
          />
          {methods.formState.errors.wsibCode && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.wsibCode.message
              )}
            </p>
          )}
          <p className="form-hint">{t("clientForm.hints.wsibFormat")}</p>
        </div>
      </div>
    </>
  );
}
