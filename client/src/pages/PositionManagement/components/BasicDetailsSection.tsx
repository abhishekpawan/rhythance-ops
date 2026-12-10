import type { BasicDetailsSectionProps } from "./basicDetails/basicDetailsSectionProps";
import { useBasicDetailsProps } from "./basicDetails/useBasicDetailsProps";
import { useBasicDetailsForm } from "./basicDetails/useBasicDetailsForm";
import { BasicDetailsClientRow } from "./basicDetails/BasicDetailsClientRow";
import { BasicDetailsDatesRow } from "./basicDetails/BasicDetailsDatesRow";
import { BasicDetailsManagersRow } from "./basicDetails/BasicDetailsManagersRow";
import { BasicDetailsDescriptionRow } from "./basicDetails/BasicDetailsDescriptionRow";

export function BasicDetailsSection(props: BasicDetailsSectionProps) {
  const r_useBasicDetailsProps = useBasicDetailsProps(props);
  const r_useBasicDetailsForm = useBasicDetailsForm();
  const view1 = { ...r_useBasicDetailsProps, ...r_useBasicDetailsForm };
  const { t } = view1;
  const view = view1;

  return (
    <div className="form-section">
      <h2>{t("positionCreate.sections.basicDetails")}</h2>

      <BasicDetailsClientRow {...view} />

      <BasicDetailsDatesRow {...view} />

      <BasicDetailsManagersRow {...view} />

      <BasicDetailsDescriptionRow {...view} />
    </div>
  );
}
