import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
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
            Client Manager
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
            placeholder="Select a client manager"
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("clientManager", "", { shouldValidate: true })
            }
          />
          {methods.formState.errors.clientManager && (
            <p className="form-error">
              {methods.formState.errors.clientManager.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="clientRep" className="form-label">
            Client Representative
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
            placeholder="Select a client representative"
            searchable={true}
            clearable={true}
            onClear={() => setValue("clientRep", "", { shouldValidate: true })}
          />
          {methods.formState.errors.clientRep && (
            <p className="form-error">
              {methods.formState.errors.clientRep.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="salesPerson" className="form-label">
            Sales Person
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
            placeholder="Select a sales person"
            searchable={true}
            clearable={true}
            onClear={() =>
              setValue("salesPerson", "", { shouldValidate: true })
            }
          />
          {methods.formState.errors.salesPerson && (
            <p className="form-error">
              {methods.formState.errors.salesPerson.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="accountingPerson" className="form-label">
            Accounting Person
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
            placeholder="Select an accounting person"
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
              {methods.formState.errors.accountingPerson.message}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="accountingManager" className="form-label">
            Accounting Manager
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
            placeholder="Select an accounting manager"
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
              {methods.formState.errors.accountingManager.message}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
