import type { usePersonalInfoState } from "./usePersonalInfoState";

export function PersonalInfoHeading(
  props: Pick<ReturnType<typeof usePersonalInfoState>, "t">
) {
  const { t } = props;
  return (
    <>
      <h2>{t("profileCreate.personalInfo.sectionTitle")}</h2>
      <p className="form-description">
        {t("profileCreate.personalInfo.sectionDescription")}
      </p>
    </>
  );
}
