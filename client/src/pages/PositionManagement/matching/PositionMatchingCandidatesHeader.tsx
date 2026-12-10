import { Users, Search, Mail } from "lucide-react";
import { CustomDropdown } from "../../../components/CustomDropdown";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";
import type { usePositionMatchingHandlers } from "./usePositionMatchingHandlers";

export function PositionMatchingCandidatesHeader(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    | "t"
    | "selectedPosition"
    | "searchTerm"
    | "setSearchTerm"
    | "weekendAvailabilityOnly"
    | "setWeekendAvailabilityOnly"
    | "onlyAvailable"
    | "setOnlyAvailable"
    | "sendEmailOnAssign"
    | "setSendEmailOnAssign"
  > &
    Pick<
      ReturnType<typeof usePositionMatchingOptions>,
      | "experienceOptions"
      | "selectedExperienceOption"
      | "availabilityOptions"
      | "selectedAvailabilityOption"
    > &
    Pick<
      ReturnType<typeof usePositionMatchingHandlers>,
      "handleExperienceFilterSelect" | "handleAvailabilityFilterSelect"
    >
) {
  const {
    availabilityOptions,
    experienceOptions,
    handleAvailabilityFilterSelect,
    handleExperienceFilterSelect,
    onlyAvailable,
    searchTerm,
    selectedAvailabilityOption,
    selectedExperienceOption,
    selectedPosition,
    sendEmailOnAssign,
    setOnlyAvailable,
    setSearchTerm,
    setSendEmailOnAssign,
    setWeekendAvailabilityOnly,
    t,
    weekendAvailabilityOnly,
  } = props;
  return (
    <>
      <div className="panel-header">
        <div className="header-left">
          <Users className="header-icon" size={20} />
          <h2>{t("positionMatching.bestMatchJobseekers")}</h2>
          {selectedPosition && (
            <div className="position-badge-details">
              <span className="position-badge-title">
                {selectedPosition.title || t("positionMatching.notSpecified")}
              </span>
              <span className="position-badge-separator">|</span>
              <span className="position-badge-number">
                {selectedPosition.positionNumber ||
                  t("positionMatching.notSpecified")}
              </span>
              <span className="position-badge-separator">|</span>
              <span className="position-badge-category">
                {selectedPosition.positionCategory ||
                  t("positionMatching.notSpecified")}
              </span>
              <span className="position-badge-separator">|</span>
              <span className="position-badge-location">
                {selectedPosition.city || t("positionMatching.unknownCity")},{" "}
                {selectedPosition.province ||
                  t("positionMatching.unknownProvince")}
              </span>
            </div>
          )}
        </div>

        {selectedPosition && (
          <div className="candidates-filters">
            <div className="filter-group">
              <div className="search-input-wrapper">
                <Search className="search-icon" size={16} />
                <input
                  type="text"
                  placeholder={t("positionMatching.searchJobseekers")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>
            </div>

            <div className="filter-row">
              <div className="filter-dropdown-wrapper">
                <CustomDropdown
                  options={experienceOptions}
                  selectedOption={selectedExperienceOption}
                  onSelect={handleExperienceFilterSelect}
                  placeholder={t("positionMatching.filters.allExperience")}
                  searchable={false}
                />
              </div>

              <div className="filter-dropdown-wrapper">
                <CustomDropdown
                  options={availabilityOptions}
                  selectedOption={selectedAvailabilityOption}
                  onSelect={handleAvailabilityFilterSelect}
                  placeholder={t("positionMatching.filters.allAvailability")}
                  searchable={false}
                />
              </div>

              <div className="container-form">
                <input
                  type="checkbox"
                  id="weekendAvailabilityOnly"
                  className="toggle-form"
                  checked={weekendAvailabilityOnly}
                  onChange={(e) => setWeekendAvailabilityOnly(e.target.checked)}
                />
                <label htmlFor="weekendAvailabilityOnly" className="label-form">
                  {t("positionMatching.filters.weekendAvailable")}
                </label>
              </div>

              <div className="container-form">
                <input
                  type="checkbox"
                  id="onlyAvailableToggle"
                  className="toggle-form"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                />
                <label htmlFor="onlyAvailableToggle" className="label-form">
                  {t("positionMatching.filters.availableOnly")}
                </label>
              </div>

              <label className="checkbox-filter assignment-email-toggle">
                <input
                  type="checkbox"
                  checked={sendEmailOnAssign}
                  onChange={(e) => setSendEmailOnAssign(e.target.checked)}
                />
                <Mail size={14} className="email-toggle-icon" />
                <span>{t("positionMatching.filters.sendEmailOnAssign")}</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
