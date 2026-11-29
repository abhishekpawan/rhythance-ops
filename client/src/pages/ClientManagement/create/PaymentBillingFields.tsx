import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import type { createClientStaticOptions } from "./createClientStaticOptions";
import type { useClientCreateForm } from "./useClientCreateForm";

export function PaymentBillingFields(
  props: Pick<
    ReturnType<typeof createClientStaticOptions>,
    "paymentMethodOptions" | "paymentTermsOptions" | "payCycleOptions"
  > &
    Pick<
      ReturnType<typeof useClientCreateForm>,
      "getValues" | "setValue" | "methods"
    >
) {
  const {
    getValues,
    methods,
    payCycleOptions,
    paymentMethodOptions,
    paymentTermsOptions,
    setValue,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label
            htmlFor="preferredPaymentMethod"
            className="form-label"
            data-required="*"
          >
            Preferred Payment Method
          </label>
          <CustomDropdown
            options={paymentMethodOptions}
            selectedOption={
              paymentMethodOptions.find(
                (option) => option.value === getValues("preferredPaymentMethod")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "preferredPaymentMethod",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder="Select payment method"
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("preferredPaymentMethod", "", {
                shouldValidate: true,
              })
            }
          />
          {methods.formState.errors.preferredPaymentMethod && (
            <p className="form-error">
              {methods.formState.errors.preferredPaymentMethod.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="terms" className="form-label" data-required="*">
            Terms
          </label>
          <CustomDropdown
            options={paymentTermsOptions}
            selectedOption={
              paymentTermsOptions.find(
                (option) => option.value === getValues("terms")
              ) || null
            }
            onSelect={(option) => {
              setValue("terms", (option as DropdownOption).value as string, {
                shouldValidate: true,
              });
            }}
            placeholder="Select terms"
            searchable={true}
            clearable={true}
            onClear={() => setValue("terms", "", { shouldValidate: true })}
          />
          {methods.formState.errors.terms && (
            <p className="form-error">
              {methods.formState.errors.terms.message}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="payCycle" className="form-label" data-required="*">
            Pay Cycle
          </label>
          <CustomDropdown
            options={payCycleOptions}
            selectedOption={
              payCycleOptions.find(
                (option) => option.value === getValues("payCycle")
              ) || null
            }
            onSelect={(option) => {
              setValue("payCycle", (option as DropdownOption).value as string, {
                shouldValidate: true,
              });
            }}
            placeholder="Select pay cycle"
            searchable={true}
            clearable={true}
            onClear={() => setValue("payCycle", "", { shouldValidate: true })}
          />
          {methods.formState.errors.payCycle && (
            <p className="form-error">
              {methods.formState.errors.payCycle.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="creditLimit" className="form-label" data-required="*">
            Credit Limit
          </label>
          <input
            type="text"
            id="creditLimit"
            className="form-input"
            placeholder="Enter credit limit"
            {...methods.register("creditLimit")}
          />
          {methods.formState.errors.creditLimit && (
            <p className="form-error">
              {methods.formState.errors.creditLimit.message}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="notes" className="form-label">
            Notes
          </label>
          <textarea
            id="notes"
            className="form-textarea"
            placeholder="Enter any additional notes about this client"
            rows={4}
            {...methods.register("notes")}
          />
          {methods.formState.errors.notes && (
            <p className="form-error">
              {methods.formState.errors.notes.message}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
