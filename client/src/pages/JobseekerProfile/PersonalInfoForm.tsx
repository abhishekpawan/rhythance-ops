import type { PersonalInfoFormProps } from "./personal/personalTypes";
import { usePersonalInfoState } from "./personal/usePersonalInfoState";
import { createPersonalInfoHandlers } from "./personal/createPersonalInfoHandlers";
import { usePersonalInfoEmailEffect } from "./personal/usePersonalInfoEmailEffect";
import { PersonalInfoHeading } from "./personal/PersonalInfoHeading";
import { PersonalInfoNameRow } from "./personal/PersonalInfoNameRow";
import { PersonalInfoContactRows } from "./personal/PersonalInfoContactRows";
import { PersonalInfoLicenseRow } from "./personal/PersonalInfoLicenseRow";
import { PersonalInfoIdentification } from "./personal/PersonalInfoIdentification";

export function PersonalInfoForm(props: PersonalInfoFormProps) {
  const r_usePersonalInfoState = usePersonalInfoState(props);
  const r_createPersonalInfoHandlers = createPersonalInfoHandlers({
    ...r_usePersonalInfoState,
  });
  const r_usePersonalInfoEmailEffect = usePersonalInfoEmailEffect({
    ...r_usePersonalInfoState,
  });
  const view1 = {
    ...r_usePersonalInfoState,
    ...r_createPersonalInfoHandlers,
    ...r_usePersonalInfoEmailEffect,
  };

  const view = view1;

  return (
    <div className="form-containerform-step-container">
      <PersonalInfoHeading {...view} />

      <PersonalInfoNameRow {...view} />

      <PersonalInfoContactRows {...view} />

      <PersonalInfoLicenseRow {...view} />

      <PersonalInfoIdentification {...view} />
    </div>
  );
}
