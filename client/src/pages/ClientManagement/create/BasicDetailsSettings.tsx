import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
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
              Merge Invoice
            </label>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="currency" className="form-label">
            Currency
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
            placeholder="Select currency"
            searchable={false}
            clearable={false}
          />
          {methods.formState.errors.currency && (
            <p className="form-error">
              {methods.formState.errors.currency.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label
            htmlFor="workProvince"
            className="form-label"
            data-required="*"
          >
            Work Province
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
            placeholder="Select a province"
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("workProvince", "", { shouldValidate: true })
            }
          />
          {methods.formState.errors.workProvince && (
            <p className="form-error">
              {methods.formState.errors.workProvince.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="wsibCode" className="form-label">
            WSIB Code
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
              {methods.formState.errors.wsibCode.message}
            </p>
          )}
          <p className="form-hint">
            Format: 1 letter followed by 1 number (e.g., A1, B2)
          </p>
        </div>
      </div>
    </>
  );
}
