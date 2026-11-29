import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import { useLanguage } from "../../../contexts/language/language-provider";
import { translateFormMessage } from "./translateFormMessage";
import type { useClientCreateState } from "./useClientCreateState";
import type { useClientCreateForm } from "./useClientCreateForm";

export function BasicDetailsPeople(
  props: Pick<
    ReturnType<typeof useClientCreateState>,
    | "clientManagerOptions"
    | "clientRepresentativeOptions"
    | "salesPersonOptions"
    | "accountingPersonOptions"
    | "accountingManagerOptions"
  > &
    Pick<
      ReturnType<typeof useClientCreateForm>,
      "getValues" | "setValue" | "methods"
    >
) {
  const { t } = useLanguage();
  const {
    accountingManagerOptions,
    accountingPersonOptions,
    clientManagerOptions,
    clientRepresentativeOptions,
    getValues,
    methods,
    salesPersonOptions,
    setValue,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="clientManager" className="form-label">
            {t("clientForm.labels.clientManager")}
          </label>
          <CustomDropdown
            options={clientManagerOptions}
            selectedOption={
              clientManagerOptions.find(
                (option) => option.value === getValues("clientManager")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "clientManager",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder={t("clientForm.placeholders.selectClientManager")}
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("clientManager", "", { shouldValidate: true })
            }
          />
          {methods.formState.errors.clientManager && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.clientManager.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="clientRep" className="form-label">
            {t("clientForm.labels.clientRepresentative")}
          </label>
          <CustomDropdown
            options={clientRepresentativeOptions}
            selectedOption={
              clientRepresentativeOptions.find(
                (option) => option.value === getValues("clientRep")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "clientRep",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder={t(
              "clientForm.placeholders.selectClientRepresentative"
            )}
            searchable={true}
            clearable={true}
            onClear={() => setValue("clientRep", "", { shouldValidate: true })}
          />
          {methods.formState.errors.clientRep && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.clientRep.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="salesPerson" className="form-label">
            {t("clientForm.labels.salesPerson")}
          </label>
          <CustomDropdown
            options={salesPersonOptions}
            selectedOption={
              salesPersonOptions.find(
                (option) => option.value === getValues("salesPerson")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "salesPerson",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder={t("clientForm.placeholders.selectSalesPerson")}
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("salesPerson", "", { shouldValidate: true })
            }
          />
          {methods.formState.errors.salesPerson && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.salesPerson.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="accountingPerson" className="form-label">
            {t("clientForm.labels.accountingPerson")}
          </label>
          <CustomDropdown
            options={accountingPersonOptions}
            selectedOption={
              accountingPersonOptions.find(
                (option) => option.value === getValues("accountingPerson")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "accountingPerson",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder={t("clientForm.placeholders.selectAccountingPerson")}
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("accountingPerson", "", {
                shouldValidate: true,
              })
            }
          />
          {methods.formState.errors.accountingPerson && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.accountingPerson.message
              )}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="accountingManager" className="form-label">
            {t("clientForm.labels.accountingManager")}
          </label>
          <CustomDropdown
            options={accountingManagerOptions}
            selectedOption={
              accountingManagerOptions.find(
                (option) => option.value === getValues("accountingManager")
              ) || null
            }
            onSelect={(option) => {
              setValue(
                "accountingManager",
                (option as DropdownOption).value as string,
                { shouldValidate: true }
              );
            }}
            placeholder={t("clientForm.placeholders.selectAccountingManager")}
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("accountingManager", "", {
                shouldValidate: true,
              })
            }
          />
          {methods.formState.errors.accountingManager && (
            <p className="form-error">
              {translateFormMessage(
                t,
                methods.formState.errors.accountingManager.message
              )}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
