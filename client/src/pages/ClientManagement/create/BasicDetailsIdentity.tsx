import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { useClientCreateState } from "./useClientCreateState";

export function BasicDetailsIdentity(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof useClientCreateState>, "listNameOptions">
) {
  const { getValues, listNameOptions, methods, setValue } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="companyName" className="form-label" data-required="*">
            Company Name
          </label>
          <input
            type="text"
            id="companyName"
            className="form-input"
            placeholder="Enter company name"
            {...methods.register("companyName")}
          />
          {methods.formState.errors.companyName && (
            <p className="form-error">
              {methods.formState.errors.companyName.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="billingName" className="form-label" data-required="*">
            Billing Name
          </label>
          <input
            type="text"
            id="billingName"
            className="form-input"
            placeholder="Enter billing name"
            {...methods.register("billingName")}
          />
          {methods.formState.errors.billingName && (
            <p className="form-error">
              {methods.formState.errors.billingName.message}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="shortCode" className="form-label">
            Short Code (2-5 letters)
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
              {methods.formState.errors.shortCode.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="listName" className="form-label">
            List Name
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
            placeholder="Select a list name"
            searchable={true}
            clearable={true}
            onClear={() => setValue("listName", "", { shouldValidate: true })}
          />
          {methods.formState.errors.listName && (
            <p className="form-error">
              {methods.formState.errors.listName.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="website" className="form-label">
            Website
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
              {methods.formState.errors.website.message}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
