import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function AddressAdditional(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "provinceOptions">
) {
  const { getValues, methods, provinceOptions, setValue } = props;
  return (
    <>
      {/* Address 3 */}
      <div className="form-subsection">
        <h3>Additional Address</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="streetAddress3" className="form-label">
              Street Address 3
            </label>
            <input
              type="text"
              id="streetAddress3"
              className="form-input"
              placeholder="Enter street address"
              {...methods.register("streetAddress3")}
            />
            {methods.formState.errors.streetAddress3 && (
              <p className="form-error">
                {methods.formState.errors.streetAddress3.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="city3" className="form-label">
              City 3
            </label>
            <input
              type="text"
              id="city3"
              className="form-input"
              placeholder="Enter city"
              {...methods.register("city3")}
            />
            {methods.formState.errors.city3 && (
              <p className="form-error">
                {methods.formState.errors.city3.message}
              </p>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="province3" className="form-label">
              Province 3
            </label>
            <CustomDropdown
              options={provinceOptions}
              selectedOption={
                provinceOptions.find(
                  (option) => option.value === getValues("province3")
                ) || null
              }
              onSelect={(option) => {
                setValue(
                  "province3",
                  (option as DropdownOption).value as string,
                  { shouldValidate: true }
                );
              }}
              placeholder="Select a province"
              searchable={true}
              clearable={true}
              onClear={() =>
                setValue("province3", "", { shouldValidate: true })
              }
            />
            {methods.formState.errors.province3 && (
              <p className="form-error">
                {methods.formState.errors.province3.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="postalCode3" className="form-label">
              Postal Code 3
            </label>
            <input
              type="text"
              id="postalCode3"
              className="form-input"
              placeholder="Enter postal code"
              {...methods.register("postalCode3")}
            />
            {methods.formState.errors.postalCode3 && (
              <p className="form-error">
                {methods.formState.errors.postalCode3.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
