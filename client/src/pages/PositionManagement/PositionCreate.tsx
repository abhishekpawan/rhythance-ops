import "../../styles/pages/PositionManagement.css";
import "../../styles/components/form.css";
import "../../styles/components/header.css";
import type { PositionCreateProps } from "./create/positionCreateProps";
import { usePositionCreateProps } from "./create/usePositionCreateProps";
import { usePositionCreateState } from "./create/usePositionCreateState";
import { usePositionCreateForm } from "./create/usePositionCreateForm";
import { createPositionCreateHandlers } from "./create/createPositionCreateHandlers";
import { usePositionCreateEffects } from "./create/usePositionCreateEffects";
import { PositionCreateHeader } from "./create/PositionCreateHeader";
import { PositionCreateSubcategoryBanner } from "./create/PositionCreateSubcategoryBanner";
import { PositionCreateCopyFrom } from "./create/PositionCreateCopyFrom";
import { PositionCreateForm } from "./create/PositionCreateForm";
import { PositionCreateExitModal } from "./create/PositionCreateExitModal";
import { usePositionDemoAutoFill } from "./hooks/usePositionDemoAutoFill";

export function PositionCreate(props: PositionCreateProps) {
  const r_usePositionCreateProps = usePositionCreateProps(props);
  const r_usePositionCreateState = usePositionCreateState({
    ...r_usePositionCreateProps,
  });
  const r_usePositionCreateForm = usePositionCreateForm({
    ...r_usePositionCreateState,
    ...r_usePositionCreateProps,
  });
  const r_createPositionCreateHandlers = createPositionCreateHandlers({
    ...r_usePositionCreateState,
    ...r_usePositionCreateProps,
    ...r_usePositionCreateForm,
  });
  const r_usePositionCreateEffects = usePositionCreateEffects({
    ...r_usePositionCreateForm,
    ...r_usePositionCreateState,
    ...r_usePositionCreateProps,
    ...r_createPositionCreateHandlers,
  });
  const view1 = {
    ...r_usePositionCreateProps,
    ...r_usePositionCreateState,
    ...r_usePositionCreateForm,
    ...r_createPositionCreateHandlers,
    ...r_usePositionCreateEffects,
  };
  const {
    clientOptions,
    handleClientSelect,
    handleTitleSelect,
    methods,
    setHasUnsavedChanges,
    titleOptions,
    ...view
  } = view1;
  const { error, lastSaved, success, t } = view;

  const demoAutoFillWidget = usePositionDemoAutoFill({
    methods,
    setHasUnsavedChanges,
    clientOptions,
    titleOptions,
    handleClientSelect,
    handleTitleSelect,
  }); // demo only

  return (
    <div className="page-container">
      {demoAutoFillWidget}
      <PositionCreateHeader {...view} />

      <div className="client-create">
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        {lastSaved && (
          <div className="last-saved">
            {t("positionCreate.info.lastSaved", {
              date: new Date(lastSaved).toLocaleString(),
            })}
          </div>
        )}

        <PositionCreateSubcategoryBanner {...view} />

        <PositionCreateCopyFrom {...view} />

        <PositionCreateForm
          {...view}
          clientOptions={clientOptions}
          handleClientSelect={handleClientSelect}
          handleTitleSelect={handleTitleSelect}
          methods={methods}
          titleOptions={titleOptions}
        />
      </div>

      <PositionCreateExitModal {...view} />
    </div>
  );
}
