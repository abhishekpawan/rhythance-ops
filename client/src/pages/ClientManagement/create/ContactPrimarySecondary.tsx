import type { useClientCreateForm } from "./useClientCreateForm";

export function ContactPrimarySecondary(
  props: Pick<ReturnType<typeof useClientCreateForm>, "methods">
) {
  const { methods } = props;
  return (
    <>
      {/* Contact Person 1 */}
      <div className="form-subsection">
        <h3>Primary Contact</h3>
        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor="contactPersonName1"
              className="form-label"
              data-required="*"
            >
              Contact Person Name 1
            </label>
            <input
              type="text"
              id="contactPersonName1"
              className="form-input"
              placeholder="Enter contact name"
              {...methods.register("contactPersonName1")}
            />
            {methods.formState.errors.contactPersonName1 && (
              <p className="form-error">
                {methods.formState.errors.contactPersonName1.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label
              htmlFor="emailAddress1"
              className="form-label"
              data-required="*"
            >
              Email Address 1
            </label>
            <input
              type="email"
              id="emailAddress1"
              className="form-input"
              placeholder="Enter email address"
              {...methods.register("emailAddress1")}
            />
            {methods.formState.errors.emailAddress1 && (
              <p className="form-error">
                {methods.formState.errors.emailAddress1.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="mobile1" className="form-label" data-required="*">
              Mobile 1
            </label>
            <input
              type="tel"
              id="mobile1"
              className="form-input"
              placeholder="Enter mobile number"
              {...methods.register("mobile1")}
            />
            {methods.formState.errors.mobile1 && (
              <p className="form-error">
                {methods.formState.errors.mobile1.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Contact Person 2 */}
      <div className="form-subsection">
        <h3>Secondary Contact</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="contactPersonName2" className="form-label">
              Contact Person Name 2
            </label>
            <input
              type="text"
              id="contactPersonName2"
              className="form-input"
              placeholder="Enter contact name"
              {...methods.register("contactPersonName2")}
            />
            {methods.formState.errors.contactPersonName2 && (
              <p className="form-error">
                {methods.formState.errors.contactPersonName2.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="emailAddress2" className="form-label">
              Email Address 2
            </label>
            <input
              type="email"
              id="emailAddress2"
              className="form-input"
              placeholder="Enter email address"
              {...methods.register("emailAddress2")}
            />
            {methods.formState.errors.emailAddress2 && (
              <p className="form-error">
                {methods.formState.errors.emailAddress2.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="mobile2" className="form-label">
              Mobile 2
            </label>
            <input
              type="tel"
              id="mobile2"
              className="form-input"
              placeholder="Enter mobile number"
              {...methods.register("mobile2")}
            />
            {methods.formState.errors.mobile2 && (
              <p className="form-error">
                {methods.formState.errors.mobile2.message}
              </p>
            )}
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <div className="checkbox-container">
              <input
                type="checkbox"
                id="invoiceCC2"
                className="form-checkbox"
                {...methods.register("invoiceCC2")}
              />
              <label htmlFor="invoiceCC2" className="checkbox-label">
                Invoice CC
              </label>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
