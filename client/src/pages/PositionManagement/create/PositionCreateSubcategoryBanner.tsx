import type { usePositionCreateProps } from "./usePositionCreateProps";
import type { usePositionCreateState } from "./usePositionCreateState";

export function PositionCreateSubcategoryBanner(
  props: Pick<
    ReturnType<typeof usePositionCreateProps>,
    "defaultSubcategory" | "isEditMode" | "isEditDraftMode"
  > &
    Pick<ReturnType<typeof usePositionCreateState>, "t">
) {
  const { defaultSubcategory, isEditDraftMode, isEditMode, t } = props;
  return (
    <>
      {defaultSubcategory && !isEditMode && !isEditDraftMode && (
        <div className="card subcategory-banner-card">
          <strong className="subcategory-banner-title">
            {t("positionCreate.subcategory.bannerTitle")}
          </strong>
          <p className="subcategory-banner-subtitle">
            {t("positionCreate.subcategory.sectionSubtitle")}
          </p>
        </div>
      )}
    </>
  );
}
