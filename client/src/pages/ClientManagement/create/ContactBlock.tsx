import { useLanguage } from "../../../contexts/language/language-provider";
import { translateFormMessage } from "./translateFormMessage";
import type { useClientCreateForm } from "./useClientCreateForm";

/**
 * One of the three contacts of the form (name, email, mobile, and for the second and third the "Invoice CC" box); the
 * first one is required and has no box. The fields are named after the number: `contactPersonName1`, `emailAddress2`,
 * `mobile3`, `invoiceCC2` ...
 */
export function ContactBlock(
  props: Pick<ReturnType<typeof useClientCreateForm>, "methods"> & {
    n: 1 | 2 | 3;
    heading: string;
    required?: boolean;
    copyFlag?: boolean;
  }
) {
  const { t } = useLanguage();
  const { copyFlag, heading, methods, n, required } = props;
  const name = `contactPersonName${n}` as const;
  const email = `emailAddress${n}` as const;
  const mobile = `mobile${n}` as const;
  const flag = `invoiceCC${n}` as "invoiceCC2" | "invoiceCC3";
  const mark = required ? "*" : undefined;
  return (
    <div className="form-subsection">
      <h3>{heading}</h3>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor={name} className="form-label" data-required={mark}>
            {t("clientForm.labels.contactPersonName", { n })}
          </label>
          <input
            type="text"
            id={name}
            className="form-input"
            placeholder={t("clientForm.placeholders.enterContactName")}
            {...methods.register(name)}
          />
          {methods.formState.errors[name] && (
            <p className="form-error">
              {translateFormMessage(t, methods.formState.errors[name]?.message)}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor={email} className="form-label" data-required={mark}>
            {t("clientForm.labels.emailAddress", { n })}
          </label>
          <input
            type="email"
            id={email}
            className="form-input"
            placeholder={t("clientForm.placeholders.enterEmailAddress")}
            {...methods.register(email)}
          />
          {methods.formState.errors[email] && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors[email]?.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor={mobile} className="form-label" data-required={mark}>
            {t("clientForm.labels.mobile", { n })}
          </label>
          <input
            type="tel"
            id={mobile}
            className="form-input"
            placeholder={t("clientForm.placeholders.enterMobileNumber")}
            {...methods.register(mobile)}
          />
          {methods.formState.errors[mobile] && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors[mobile]?.message
              )}
            </p>
          )}
        </div>
      </div>
      {copyFlag && (
        <div className="form-row">
          <div className="form-group">
            <div className="checkbox-container">
              <input
                type="checkbox"
                id={flag}
                className="form-checkbox"
                {...methods.register(flag)}
              />
              <label htmlFor={flag} className="checkbox-label">
                {t("clientForm.labels.invoiceCC")}
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
