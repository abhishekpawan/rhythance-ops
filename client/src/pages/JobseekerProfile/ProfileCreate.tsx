import "../../styles/components/form.css";
import "../../styles/pages/JobseekerProfileStyles.css";
import "../../styles/components/header.css";
import { useProfileDemoAutoFill } from "./hooks/useProfileDemoAutoFill";
import { type ProfileCreateProps } from "./create/profileCreateTypes";
import { useProfileCreateBase } from "./create/useProfileCreateBase";
import { useProfileCreateState } from "./create/useProfileCreateState";
import { useProfileCreateForm } from "./create/useProfileCreateForm";
import { useProfileCreateLoad } from "./create/useProfileCreateLoad";
import { useProfileCreateEffects } from "./create/useProfileCreateEffects";
import { createStepFields } from "./create/createStepFields";
import { createValidateCurrentStep } from "./create/createValidateCurrentStep";
import { createSaveDraft } from "./create/createSaveDraft";
import { createSubmitHandlers } from "./create/createSubmitHandlers";
import { createStepNavigation } from "./create/createStepNavigation";
import { createStepRenderers } from "./create/createStepRenderers";
import { createProfileCreateViews } from "./create/createProfileCreateViews";
import { ProfileCreateHeader } from "./create/ProfileCreateHeader";
import { ProfileCreateRequirementBanner } from "./create/ProfileCreateRequirementBanner";
import { ProfileCreateOverlay } from "./create/ProfileCreateOverlay";
import { ProfileCreateFormCard } from "./create/ProfileCreateFormCard";
import { ProfileCreateSubmitModal } from "./create/ProfileCreateSubmitModal";

export function ProfileCreate(props: ProfileCreateProps) {
  const r_useProfileCreateBase = useProfileCreateBase(props);
  const r_useProfileCreateState = useProfileCreateState({
    ...r_useProfileCreateBase,
  });
  const r_useProfileCreateForm = useProfileCreateForm({
    ...r_useProfileCreateBase,
  });
  const r_useProfileCreateLoad = useProfileCreateLoad({
    ...r_useProfileCreateBase,
    ...r_useProfileCreateState,
    ...r_useProfileCreateForm,
  });
  const r_useProfileCreateEffects = useProfileCreateEffects({
    ...r_useProfileCreateState,
    ...r_useProfileCreateBase,
    ...r_useProfileCreateForm,
  });
  const r_createStepFields = createStepFields();
  const r_createValidateCurrentStep = createValidateCurrentStep({
    ...r_useProfileCreateForm,
    ...r_createStepFields,
    ...r_useProfileCreateState,
    ...r_useProfileCreateBase,
  });
  const r_createSaveDraft = createSaveDraft({
    ...r_useProfileCreateBase,
    ...r_useProfileCreateState,
    ...r_useProfileCreateForm,
  });
  const r_createSubmitHandlers = createSubmitHandlers({
    ...r_useProfileCreateBase,
    ...r_useProfileCreateState,
  });
  const r_createStepNavigation = createStepNavigation({
    ...r_useProfileCreateState,
    ...r_createValidateCurrentStep,
    ...r_useProfileCreateForm,
    ...r_useProfileCreateBase,
    ...r_createSaveDraft,
    ...r_createSubmitHandlers,
  });
  const r_createStepRenderers = createStepRenderers({
    ...r_useProfileCreateBase,
    ...r_useProfileCreateState,
    ...r_createStepFields,
  });
  const r_createProfileCreateViews = createProfileCreateViews({
    ...r_useProfileCreateState,
    ...r_useProfileCreateBase,
  });
  const view1 = {
    ...r_useProfileCreateBase,
    ...r_useProfileCreateState,
    ...r_useProfileCreateForm,
    ...r_useProfileCreateLoad,
    ...r_useProfileCreateEffects,
    ...r_createStepFields,
    ...r_createValidateCurrentStep,
    ...r_createSaveDraft,
    ...r_createSubmitHandlers,
    ...r_createStepNavigation,
    ...r_createStepRenderers,
    ...r_createProfileCreateViews,
  };
  const view = view1;
  const { renderLoadingIndicator, renderStepIndicator } = view;

  const demoAutoFillWidget = useProfileDemoAutoFill(view); // demo only

  return (
    <div className="profile-create-container">
      {demoAutoFillWidget}
      <ProfileCreateHeader {...view} />

      {renderStepIndicator()}

      <ProfileCreateRequirementBanner {...view} />

      {renderLoadingIndicator()}
      <ProfileCreateOverlay {...view} />

      <ProfileCreateFormCard {...view} />

      <ProfileCreateSubmitModal {...view} />
    </div>
  );
}
