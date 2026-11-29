import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import { useLanguage } from "../../../contexts/language/language-provider";
import { ContactBlock } from "./ContactBlock";
import { translateFormMessage } from "./translateFormMessage";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function ContactAdditionalDepartment(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "invoiceLanguageOptions">
) {
  const { t } = useLanguage();
  const { getValues, invoiceLanguageOptions, methods, setValue } = props;
  return (
    <>
      <ContactBlock
        methods={methods}
        n={3}
        heading={t("clientForm.sections.additionalContact")}
        copyFlag
      />

      {/* Department Emails */}
      <div className="form-subsection">
        <h3>{t("clientForm.sections.departmentEmails")}</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="dispatchDeptEmail" className="form-label">
              {t("clientForm.labels.dispatchDeptEmail")}
            </label>
            <input
              type="email"
              id="dispatchDeptEmail"
              className="form-input"
              placeholder={t("clientForm.placeholders.enterDispatchEmail")}
              {...methods.register("dispatchDeptEmail")}
            />
            {methods.formState.errors.dispatchDeptEmail && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors.dispatchDeptEmail.message
                )}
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
                {t("clientForm.labels.invoiceCC")}
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="accountsDeptEmail" className="form-label">
              {t("clientForm.labels.accountsDeptEmail")}
            </label>
            <input
              type="email"
              id="accountsDeptEmail"
              className="form-input"
              placeholder={t("clientForm.placeholders.enterAccountsEmail")}
              {...methods.register("accountsDeptEmail")}
            />
            {methods.formState.errors.accountsDeptEmail && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors.accountsDeptEmail.message
                )}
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
                {t("clientForm.labels.invoiceCC")}
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="invoiceLanguage" className="form-label">
              {t("clientForm.labels.invoiceLanguage")}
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
              placeholder={t("clientForm.placeholders.selectLanguage")}
              searchable={false}
              clearable={false}
            />
            {methods.formState.errors.invoiceLanguage && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors.invoiceLanguage.message
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
