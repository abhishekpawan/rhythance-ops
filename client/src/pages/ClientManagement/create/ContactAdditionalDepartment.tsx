import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function ContactAdditionalDepartment(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "invoiceLanguageOptions">
) {
  const { getValues, invoiceLanguageOptions, methods, setValue } = props;
  return (
    <>
      {/* Contact Person 3 */}
      <div className="form-subsection">
        <h3>Additional Contact</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="contactPersonName3" className="form-label">
              Contact Person Name 3
            </label>
            <input
              type="text"
              id="contactPersonName3"
              className="form-input"
              placeholder="Enter contact name"
              {...methods.register("contactPersonName3")}
            />
            {methods.formState.errors.contactPersonName3 && (
              <p className="form-error">
                {methods.formState.errors.contactPersonName3.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="emailAddress3" className="form-label">
              Email Address 3
            </label>
            <input
              type="email"
              id="emailAddress3"
              className="form-input"
              placeholder="Enter email address"
              {...methods.register("emailAddress3")}
            />
            {methods.formState.errors.emailAddress3 && (
              <p className="form-error">
                {methods.formState.errors.emailAddress3.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="mobile3" className="form-label">
              Mobile 3
            </label>
            <input
              type="tel"
              id="mobile3"
              className="form-input"
              placeholder="Enter mobile number"
              {...methods.register("mobile3")}
            />
            {methods.formState.errors.mobile3 && (
              <p className="form-error">
                {methods.formState.errors.mobile3.message}
              </p>
            )}
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <div className="checkbox-container">
              <input
                type="checkbox"
                id="invoiceCC3"
                className="form-checkbox"
                {...methods.register("invoiceCC3")}
              />
              <label htmlFor="invoiceCC3" className="checkbox-label">
                Invoice CC
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Department Emails */}
      <div className="form-subsection">
        <h3>Department Emails</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="dispatchDeptEmail" className="form-label">
              Dispatch Dept. Email
            </label>
            <input
              type="email"
              id="dispatchDeptEmail"
              className="form-input"
              placeholder="Enter dispatch email"
              {...methods.register("dispatchDeptEmail")}
            />
            {methods.formState.errors.dispatchDeptEmail && (
              <p className="form-error">
                {methods.formState.errors.dispatchDeptEmail.message}
              </p>
            )}
            <div className="checkbox-container">
              <input
                type="checkbox"
                id="invoiceCCDispatch"
                className="form-checkbox"
                {...methods.register("invoiceCCDispatch")}
              />
              <label htmlFor="invoiceCCDispatch" className="checkbox-label">
                Invoice CC
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="accountsDeptEmail" className="form-label">
              Accounts Dept. Email
            </label>
            <input
              type="email"
              id="accountsDeptEmail"
              className="form-input"
              placeholder="Enter accounts email"
              {...methods.register("accountsDeptEmail")}
            />
            {methods.formState.errors.accountsDeptEmail && (
              <p className="form-error">
                {methods.formState.errors.accountsDeptEmail.message}
              </p>
            )}
            <div className="checkbox-container">
              <input
                type="checkbox"
                id="invoiceCCAccounts"
                className="form-checkbox"
                {...methods.register("invoiceCCAccounts")}
              />
              <label htmlFor="invoiceCCAccounts" className="checkbox-label">
                Invoice CC
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="invoiceLanguage" className="form-label">
              Invoice Language
            </label>
            <CustomDropdown
              options={invoiceLanguageOptions}
              selectedOption={
                invoiceLanguageOptions.find(
                  (option) => option.value === getValues("invoiceLanguage")
                ) || null
              }
              onSelect={(option) => {
                setValue(
                  "invoiceLanguage",
                  (option as DropdownOption).value as "English" | "French",
                  { shouldValidate: true }
                );
              }}
              placeholder="Select language"
              searchable={false}
              clearable={false}
            />
            {methods.formState.errors.invoiceLanguage && (
              <p className="form-error">
                {methods.formState.errors.invoiceLanguage.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
