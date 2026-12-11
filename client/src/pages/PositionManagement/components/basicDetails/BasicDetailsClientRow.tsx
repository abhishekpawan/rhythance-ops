import { CustomDropdown } from "../../../../components/CustomDropdown";
import type { useBasicDetailsForm } from "./useBasicDetailsForm";
import type { useBasicDetailsProps } from "./useBasicDetailsProps";

export function BasicDetailsClientRow(
  props: Pick<
    ReturnType<typeof useBasicDetailsForm>,
    "t" | "register" | "getValues" | "setValue" | "errors"
  > &
    Pick<
      ReturnType<typeof useBasicDetailsProps>,
      | "clientLoading"
      | "clientOptions"
      | "clients"
      | "onClientSelect"
      | "titleOptions"
      | "onTitleSelect"
    >
) {
  const {
    clientLoading,
    clientOptions,
    clients,
    errors,
    getValues,
    onClientSelect,
    onTitleSelect,
    register,
    setValue,
    t,
    titleOptions,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="client" className="form-label" data-required="*">
            {t("positionCreate.fields.client")}
          </label>
          <input type="hidden" {...register("client")} />
          {clientLoading ? (
            <div className="invoice-dropdown-skeleton">
              <div className="skeleton-dropdown-trigger">
                <div className="skeleton-icon"></div>
                <div className="skeleton-text skeleton-dropdown-text"></div>
                <div className="skeleton-icon skeleton-chevron"></div>
              </div>
            </div>
          ) : (
            <CustomDropdown
              options={clientOptions}
              selectedOption={(() => {
                const selectedClientId = getValues("client");
                if (!selectedClientId) return null;
                const selectedClient = clients.find(
                  (client) => client.id === selectedClientId
                );
                return selectedClient
                  ? {
                      id: selectedClient.id,
                      label: selectedClient.companyName,
                      value: selectedClient.id,
                    }
                  : null;
              })()}
              onSelect={onClientSelect}
              placeholder={t("positionCreate.placeholders.searchClients")}
              searchable={true}
              clearable={true}
              onClear={() => setValue("client", "")}
              emptyMessage={t("positionCreate.emptyMessages.noClients")}
            />
          )}
          {errors.client && (
            <p className="form-error">{errors.client.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="title" className="form-label" data-required="*">
            {t("positionCreate.fields.title")}
          </label>
          <input type="hidden" {...register("title")} />
          <CustomDropdown
            options={titleOptions}
            selectedOption={
              getValues("title")
                ? {
                    id: getValues("title"),
                    label: getValues("title"),
                    value: getValues("title"),
                  }
                : null
            }
            onSelect={onTitleSelect}
            placeholder={t("positionCreate.placeholders.searchJobTitles")}
            searchable={true}
            clearable={true}
            onClear={() => setValue("title", "")}
            emptyMessage={t("positionCreate.emptyMessages.noJobTitles")}
          />
          {errors.title && <p className="form-error">{errors.title.message}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="positionNumber" className="form-label">
            {t("positionCreate.fields.positionNumber")}
          </label>
          <input
            type="text"
            id="positionNumber"
            className="form-input"
            placeholder={t("positionCreate.placeholders.positionCode")}
            {...register("positionNumber")}
          />
        </div>
      </div>
    </>
  );
}
