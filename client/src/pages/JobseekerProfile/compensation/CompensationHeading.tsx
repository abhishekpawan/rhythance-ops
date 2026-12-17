import type { useCompensationState } from "./useCompensationState";

export function CompensationHeading(
  props: Pick<
    ReturnType<typeof useCompensationState>,
    "t" | "lightRules" | "isJobSeeker"
  >
) {
  const { isJobSeeker, lightRules, t } = props;
  return (
    <>
      <h2>{t("profileCreate.compensation.sectionTitle")}</h2>
      <p className="form-description">
        {t(
          lightRules
            ? "lightRules.compensation.sectionDescription"
            : "profileCreate.compensation.sectionDescription"
        )}
        {isJobSeeker && (
          <span className="text-info">
            {" "}
            As a jobseeker, bill rate and pay rate fields are optional.
          </span>
        )}
      </p>
    </>
  );
}
