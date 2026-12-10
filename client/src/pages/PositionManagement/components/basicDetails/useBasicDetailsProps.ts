import type { BasicDetailsSectionProps } from "./basicDetailsSectionProps";

export function useBasicDetailsProps(props: BasicDetailsSectionProps) {
  const {
    clientLoading,
    clientOptions,
    clients,
    isEditDraftMode,
    isSubcategory,
    minEndDate,
    onClientSelect,
    onTitleSelect,
    subcategoryPositionDropdownOptions,
    titleOptions,
  } = props;

  return {
    clientLoading,
    clientOptions,
    clients,
    isEditDraftMode,
    isSubcategory,
    minEndDate,
    onClientSelect,
    onTitleSelect,
    subcategoryPositionDropdownOptions,
    titleOptions,
  };
}
