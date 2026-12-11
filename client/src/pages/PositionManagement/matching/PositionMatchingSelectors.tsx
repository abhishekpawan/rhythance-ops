import { CustomDropdown } from "../../../components/CustomDropdown";
import {
  getPositionDisplayTitle,
  positionMatchingStyleDropdownSublabel,
} from "../../../utils/positionDisplay";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";
import type { usePositionMatchingHandlers } from "./usePositionMatchingHandlers";

export function PositionMatchingSelectors(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    | "t"
    | "clientLoading"
    | "positionsLoading"
    | "selectedPosition"
    | "selectedClient"
  > &
    Pick<
      ReturnType<typeof usePositionMatchingOptions>,
      "clientOptions" | "selectedClientOption" | "positionOptions"
    > &
    Pick<
      ReturnType<typeof usePositionMatchingHandlers>,
      "handleClientSelect" | "handlePositionSelectDropdown"
    >
) {
  const {
    clientLoading,
    clientOptions,
    handleClientSelect,
    handlePositionSelectDropdown,
    positionOptions,
    positionsLoading,
    selectedClient,
    selectedClientOption,
    selectedPosition,
    t,
  } = props;
  return (
    <>
      {/* Client Selector */}
      <div className="position-selector">
        <label htmlFor="client-select">
          {t("positionMatching.selectClient")}:
        </label>
        {clientLoading ? (
          <div className="position-loading">
            <div className="loading-spinner"></div>
            <span>{t("positionMatching.loadingClients")}</span>
          </div>
        ) : (
          <CustomDropdown
            options={clientOptions}
            selectedOption={selectedClientOption || null}
            onSelect={handleClientSelect}
            placeholder={t("positionMatching.selectClientPlaceholder")}
            searchable={true}
            loading={clientLoading}
            emptyMessage={t("positionMatching.noClientsAvailable")}
          />
        )}
      </div>

      {/* Position Selector */}
      <div className="position-selector">
        <label htmlFor="position-select">
          {t("positionMatching.selectPosition")}:
        </label>
        {positionsLoading ? (
          <div className="position-loading">
            <div className="loading-spinner"></div>
            <span>{t("positionMatching.loadingPositions")}</span>
          </div>
        ) : (
          <CustomDropdown
            options={positionOptions}
            selectedOption={
              selectedPosition
                ? {
                    id: selectedPosition.id || "",
                    label: `${getPositionDisplayTitle(selectedPosition, t("positionMatching.notSpecified"), t("positionManagement.positionTypeBadgeSubcategory"))} - ${selectedPosition.positionNumber || t("positionMatching.notSpecified")}`,
                    sublabel: positionMatchingStyleDropdownSublabel(
                      selectedPosition,
                      t
                    ),
                    value: selectedPosition,
                  }
                : null
            }
            onSelect={(option) => {
              if (Array.isArray(option)) return;
              handlePositionSelectDropdown(option);
            }}
            placeholder={
              selectedClient
                ? t("positionMatching.selectPositionPlaceholder")
                : t("positionMatching.selectClientFirst")
            }
            searchable={true}
            loading={positionsLoading}
            disabled={!selectedClient}
            emptyMessage={
              selectedClient
                ? t("positionMatching.noPositionsAvailable")
                : t("positionMatching.selectClientFirst")
            }
          />
        )}
      </div>
    </>
  );
}
