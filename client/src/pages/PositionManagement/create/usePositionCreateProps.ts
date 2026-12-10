import type { PositionCreateProps } from "./positionCreateProps";

export function usePositionCreateProps(props: PositionCreateProps) {
  const {
    isEditMode = false,
    isEditDraftMode = false,
    defaultSubcategory = false,
  } = props;

  return { isEditMode, isEditDraftMode, defaultSubcategory };
}
