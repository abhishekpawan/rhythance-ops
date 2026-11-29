import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function AddressPrimarySecondary(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "provinceOptions">
) {
  const { getValues, methods, provinceOptions, setValue } = props;
  return (
    <>
      {/* Address 1 */}
      <div className="form-subsection">
        <h3>Primary Address</h3>
        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor="streetAddress1"
              className="form-label"
              data-required="*"
            >
              Street Address 1
            </label>
            <input
              type="text"
              id="streetAddress1"
              className="form-input"
              placeholder="Enter street address"
              {...methods.register("streetAddress1")}
            />
            {methods.formState.errors.streetAddress1 && (
              <p className="form-error">
                {methods.formState.errors.streetAddress1.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="city1" className="form-label" data-required="*">
              City 1
            </label>
            <input
              type="text"
              id="city1"
              className="form-input"
              placeholder="Enter city"
              {...methods.register("city1")}
            />
            {methods.formState.errors.city1 && (
              <p className="form-error">
                {methods.formState.errors.city1.message}
              </p>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="province1" className="form-label" data-required="*">
              Province 1
            </label>
            <CustomDropdown
              options={provinceOptions}
              selectedOption={
                provinceOptions.find(
                  (option) => option.value === getValues("province1")
                ) || null
              }
              onSelect={(option) => {
                setValue(
                  "province1",
                  (option as DropdownOption).value as string,
                  { shouldValidate: true }
                );
              }}
              placeholder="Select a province"
              searchable={true}
              clearable={true}
              onClear={() =>
                setValue("province1", "", { shouldValidate: true })
              }
            />
            {methods.formState.errors.province1 && (
              <p className="form-error">
                {methods.formState.errors.province1.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label
              htmlFor="postalCode1"
              className="form-label"
              data-required="*"
            >
              Postal Code 1
            </label>
            <input
              type="text"
              id="postalCode1"
              className="form-input"
              placeholder="Enter postal code"
              {...methods.register("postalCode1")}
            />
            {methods.formState.errors.postalCode1 && (
              <p className="form-error">
                {methods.formState.errors.postalCode1.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Address 2 */}
      <div className="form-subsection">
        <h3>Secondary Address</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="streetAddress2" className="form-label">
              Street Address 2
            </label>
            <input
              type="text"
              id="streetAddress2"
              className="form-input"
              placeholder="Enter street address"
              {...methods.register("streetAddress2")}
            />
            {methods.formState.errors.streetAddress2 && (
              <p className="form-error">
                {methods.formState.errors.streetAddress2.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="city2" className="form-label">
              City 2
            </label>
            <input
              type="text"
              id="city2"
              className="form-input"
              placeholder="Enter city"
              {...methods.register("city2")}
            />
            {methods.formState.errors.city2 && (
              <p className="form-error">
                {methods.formState.errors.city2.message}
              </p>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="province2" className="form-label">
              Province 2
            </label>
            <CustomDropdown
              options={provinceOptions}
              selectedOption={
                provinceOptions.find(
                  (option) => option.value === getValues("province2")
                ) || null
              }
              onSelect={(option) => {
                setValue(
                  "province2",
                  (option as DropdownOption).value as string,
                  { shouldValidate: true }
                );
              }}
              placeholder="Select a province"
              searchable={true}
              clearable={true}
              onClear={() =>
                setValue("province2", "", { shouldValidate: true })
              }
            />
            {methods.formState.errors.province2 && (
              <p className="form-error">
                {methods.formState.errors.province2.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="postalCode2" className="form-label">
              Postal Code 2
            </label>
            <input
              type="text"
              id="postalCode2"
              className="form-input"
              placeholder="Enter postal code"
              {...methods.register("postalCode2")}
            />
            {methods.formState.errors.postalCode2 && (
              <p className="form-error">
                {methods.formState.errors.postalCode2.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
