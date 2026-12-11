import {
  EMPLOYMENT_TERMS,
  EMPLOYMENT_TYPES,
  POSITION_CATEGORIES,
  EXPERIENCE_LEVELS,
} from "../../../constants/formOptions";
import { positionOptionLabel } from "../../../utils/positionDisplay";
import type { usePositionManagementState } from "./usePositionManagementState";

export function PositionManagementTableHeadColumns(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    | "t"
    | "locationFilter"
    | "setLocationFilter"
    | "employmentTermFilter"
    | "setEmploymentTermFilter"
    | "employmentTypeFilter"
    | "setEmploymentTypeFilter"
    | "positionCategoryFilter"
    | "setPositionCategoryFilter"
    | "experienceFilter"
    | "setExperienceFilter"
  >
) {
  const {
    employmentTermFilter,
    employmentTypeFilter,
    experienceFilter,
    locationFilter,
    positionCategoryFilter,
    setEmploymentTermFilter,
    setEmploymentTypeFilter,
    setExperienceFilter,
    setLocationFilter,
    setPositionCategoryFilter,
    t,
  } = props;
  return (
    <>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.location")}
          </div>
          <div className="column-search">
            <input
              type="text"
              placeholder={t("positionManagement.placeholders.searchLocation")}
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="column-search-input"
            />
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.employmentTerm")}
          </div>
          <div className="column-search">
            <select
              value={employmentTermFilter}
              onChange={(e) => setEmploymentTermFilter(e.target.value)}
              className="column-filter-select"
            >
              <option value="all">
                {t("positionManagement.filters.allEmploymentTerms")}
              </option>
              {EMPLOYMENT_TERMS.map((term) => (
                <option key={term} value={term}>
                  {positionOptionLabel(term, t)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.employmentType")}
          </div>
          <div className="column-search">
            <select
              value={employmentTypeFilter}
              onChange={(e) => setEmploymentTypeFilter(e.target.value)}
              className="column-filter-select"
            >
              <option value="all">
                {t("positionManagement.filters.allEmploymentTypes")}
              </option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {positionOptionLabel(type, t)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.category")}
          </div>
          <div className="column-search">
            <select
              value={positionCategoryFilter}
              onChange={(e) => setPositionCategoryFilter(e.target.value)}
              className="column-filter-select"
            >
              <option value="all">
                {t("positionManagement.filters.allCategories")}
              </option>
              {POSITION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {positionOptionLabel(category, t)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.experience")}
          </div>
          <div className="column-search">
            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              className="column-filter-select"
            >
              <option value="all">
                {t("positionManagement.filters.allExperience")}
              </option>
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {positionOptionLabel(level, t)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </th>
      {/* <th>
                    <div className="column-filter">
                      <div className="column-title">{t("positionManagement.columns.showOnPortal")}</div>
                      <div className="column-search">
                        <select
                          value={showOnPortalFilter}
                          onChange={(e) =>
                            setShowOnPortalFilter(e.target.value)
                          }
                          className="column-filter-select"
                        >
                          <option value="all">{t("positionManagement.filters.allPortalStatus")}</option>
                          <option value="true">{t("positionManagement.yes")}</option>
                          <option value="false">{t("positionManagement.no")}</option>
                        </select>
                      </div>
                    </div>
                  </th> */}
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.actions")}
          </div>
          <div className="column-search">
            <div className="actions-info">
              <span className="actions-help-text">
                {t("positionManagement.actions.helpText")}
              </span>
            </div>
          </div>
        </div>
      </th>
    </>
  );
}
