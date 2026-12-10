import { FormProvider } from "react-hook-form";
import { BasicDetailsSection } from "../components/BasicDetailsSection";
import { AddressDetailsSection } from "../components/AddressDetailsSection";
import { EmploymentCategorizationSection } from "../components/EmploymentCategorizationSection";
import { DocumentsRequiredSection } from "../components/DocumentsRequiredSection";
import { NormalPositionDetailsSection } from "../components/NormalPositionDetailsSection";
import { SubcategoryPositionDetailsSection } from "../components/SubcategoryPositionDetailsSection";
import { OvertimeSection } from "../components/OvertimeSection";
import { NotesTasksSection } from "../components/NotesTasksSection";
import type { usePositionCreateForm } from "./usePositionCreateForm";
import type { createPositionCreateHandlers } from "./createPositionCreateHandlers";
import type { usePositionCreateProps } from "./usePositionCreateProps";
import type { usePositionCreateState } from "./usePositionCreateState";

export function PositionCreateForm(
  props: Pick<
    ReturnType<typeof usePositionCreateForm>,
    | "methods"
    | "handleSubmit"
    | "clientLoading"
    | "clientOptions"
    | "clients"
    | "subcategoryPositionDropdownOptions"
    | "titleOptions"
    | "employmentTermOptions"
    | "employmentTypeOptions"
    | "positionCategoryOptions"
    | "experienceOptions"
    | "payrateTypeOptions"
    | "subcategoryDetailFields"
  > &
    Pick<
      ReturnType<typeof createPositionCreateHandlers>,
      | "handleFormSubmit"
      | "handleFormInvalid"
      | "handleClientSelect"
      | "handleTitleSelect"
      | "handleCancel"
      | "handleCreateClick"
    > &
    Pick<
      ReturnType<typeof usePositionCreateProps>,
      "isEditDraftMode" | "isEditMode"
    > &
    Pick<
      ReturnType<typeof usePositionCreateState>,
      "isSubcategory" | "minEndDate" | "loading" | "t"
    >
) {
  const {
    clientLoading,
    clientOptions,
    clients,
    employmentTermOptions,
    employmentTypeOptions,
    experienceOptions,
    handleCancel,
    handleClientSelect,
    handleCreateClick,
    handleFormInvalid,
    handleFormSubmit,
    handleSubmit,
    handleTitleSelect,
    isEditDraftMode,
    isEditMode,
    isSubcategory,
    loading,
    methods,
    minEndDate,
    payrateTypeOptions,
    positionCategoryOptions,
    subcategoryDetailFields,
    subcategoryPositionDropdownOptions,
    t,
    titleOptions,
  } = props;
  return (
    <>
      <FormProvider {...methods}>
        <form
          onSubmit={handleSubmit(handleFormSubmit, handleFormInvalid)}
          className="client-form"
        >
          <div className="form-card">
            <BasicDetailsSection
              clientLoading={clientLoading}
              clientOptions={clientOptions}
              clients={clients}
              isEditDraftMode={isEditDraftMode}
              isSubcategory={isSubcategory}
              minEndDate={minEndDate}
              onClientSelect={handleClientSelect}
              onTitleSelect={handleTitleSelect}
              subcategoryPositionDropdownOptions={
                subcategoryPositionDropdownOptions
              }
              titleOptions={titleOptions}
            />
            <AddressDetailsSection />
            <EmploymentCategorizationSection
              employmentTermOptions={employmentTermOptions}
              employmentTypeOptions={employmentTypeOptions}
              positionCategoryOptions={positionCategoryOptions}
              experienceOptions={experienceOptions}
            />
            {!isSubcategory && <DocumentsRequiredSection />}
            {!isSubcategory && (
              <NormalPositionDetailsSection
                payrateTypeOptions={payrateTypeOptions}
              />
            )}
            {isSubcategory && (
              <SubcategoryPositionDetailsSection
                fields={subcategoryDetailFields}
                payrateTypeOptions={payrateTypeOptions}
              />
            )}
            <OvertimeSection />
            <NotesTasksSection />
          </div>

          <div className="form-navigation">
            <button
              type="button"
              className="button secondary"
              onClick={handleCancel}
              disabled={loading}
            >
              {t("buttons.cancel")}
            </button>
            <button
              type="submit"
              className="button primary"
              disabled={loading}
              onClick={handleCreateClick}
            >
              {loading
                ? isEditMode
                  ? t("positionCreate.buttons.updating")
                  : t("positionCreate.buttons.creating")
                : isEditMode
                  ? t("positionCreate.buttons.updatePosition")
                  : t("positionCreate.buttons.createPosition")}
            </button>
          </div>
        </form>
      </FormProvider>
    </>
  );
}
