import "../../styles/pages/ClientView.css";
import "../../styles/pages/PositionManagement.css";
import "../../styles/components/header.css";
import { usePositionViewState } from "./view/usePositionViewState";
import { createPositionViewConvert } from "./view/createPositionViewConvert";
import { usePositionViewLoad } from "./view/usePositionViewLoad";
import { createPositionViewHandlers } from "./view/createPositionViewHandlers";
import { createPositionViewTitle } from "./view/createPositionViewTitle";
import { PositionViewSkeleton } from "./view/PositionViewSkeleton";
import { PositionViewError } from "./view/PositionViewError";
import { PositionViewHeader } from "./view/PositionViewHeader";
import { PositionViewOverview } from "./view/PositionViewOverview";
import { PositionViewDetailsGrid } from "./view/PositionViewDetailsGrid";
import { PositionViewEditModal } from "./view/PositionViewEditModal";

export function PositionView() {
  const r_usePositionViewState = usePositionViewState();
  const r_createPositionViewConvert = createPositionViewConvert();
  const r_usePositionViewLoad = usePositionViewLoad({
    ...r_usePositionViewState,
    ...r_createPositionViewConvert,
  });
  const r_createPositionViewHandlers = createPositionViewHandlers({
    ...r_usePositionViewState,
  });
  const view1 = {
    ...r_usePositionViewState,
    ...r_createPositionViewConvert,
    ...r_usePositionViewLoad,
    ...r_createPositionViewHandlers,
  };
  const { error, loading, position } = view1;

  if (loading) {
    // Skeleton loader modeled after JobSeekerProfile
    return <PositionViewSkeleton {...view1} />;
  }

  if (error || !position) {
    return <PositionViewError {...view1} />;
  }

  const r_createPositionViewTitle = createPositionViewTitle({
    ...r_usePositionViewState,
    position,
  });
  const view = { ...view1, ...r_createPositionViewTitle, position };

  return (
    <div className="client-view-container">
      <PositionViewHeader {...view} />

      <main className="client-main">
        <PositionViewOverview {...view} />

        <PositionViewDetailsGrid {...view} />
      </main>

      <PositionViewEditModal {...view} />
    </div>
  );
}
