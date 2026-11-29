import { ArrowLeft, Edit } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import "../../styles/pages/ClientView.css";
import "../../styles/components/header.css";
import { useClientViewHooks } from "./view/useClientViewHooks";
import { useClientViewState } from "./view/useClientViewState";
import { createValueHelpers } from "./view/createValueHelpers";
import { useClientViewEffects } from "./view/useClientViewEffects";
import { createViewActions } from "./view/createViewActions";
import { createViewRenderers } from "./view/createViewRenderers";
import { createViewData } from "./view/createViewData";
import { ClientViewSkeleton } from "./view/ClientViewSkeleton";
import { ClientViewError } from "./view/ClientViewError";
import { ClientOverviewCard } from "./view/ClientOverviewCard";
import { ClientDetailsCards } from "./view/ClientDetailsCards";
import { ClientConsentSection } from "./view/ClientConsentSection";

// The client view page. Its state and functions live in ./view: the hooks and factories below are called in the
// order the code stood in this component (the render helpers are made again on every render, as before), then each
// screen section reads what it uses from the props it gets.
export function ClientView() {
  const r_useClientViewHooks = useClientViewHooks();
  const r_useClientViewState = useClientViewState();
  const r_createValueHelpers = createValueHelpers(r_useClientViewHooks.t);
  const r_useClientViewEffects = useClientViewEffects({
    ...r_useClientViewState,
    ...r_useClientViewHooks,
  });
  const r_createViewActions = createViewActions({
    ...r_useClientViewState,
    ...r_useClientViewHooks,
  });
  const r_createViewRenderers = createViewRenderers({
    ...r_createValueHelpers,
    t: r_useClientViewHooks.t,
  });
  const view1 = {
    ...r_useClientViewHooks,
    ...r_useClientViewState,
    ...r_createValueHelpers,
    ...r_useClientViewEffects,
    ...r_createViewActions,
    ...r_createViewRenderers,
  };
  const { client, error, handleEditClient, loading, navigate, t } = view1;

  if (loading) {
    // Skeleton loader modeled after JobSeekerProfile/PositionView
    return <ClientViewSkeleton />;
  }

  if (error || !client) {
    return <ClientViewError error={error} navigate={navigate} />;
  }

  const r_createViewData = createViewData({
    ...r_createValueHelpers,
    t,
    ...r_useClientViewState,
    client,
  });
  const view = { ...view1, ...r_createViewData, client };
  const { companyName } = view;

  return (
    <div className="client-view-container">
      <AppHeader
        title={
          typeof companyName === "string"
            ? companyName
            : t("clientManagement.view.title")
        }
        actions={
          <>
            <button
              className="button"
              onClick={() => navigate("/client-management")}
            >
              <ArrowLeft size={16} />
              <span>{t("clientManagement.view.back")}</span>
            </button>
            <button className="button primary" onClick={handleEditClient}>
              <Edit size={16} />
              {t("clientManagement.view.edit")}
            </button>
          </>
        }
        statusMessage={error}
        statusType="error"
      />

      <main className="client-main">
        <ClientOverviewCard
          client={view.client}
          companyName={view.companyName}
          formatDate={view.formatDate}
          getFieldValue={view.getFieldValue}
          renderDetailItem={view.renderDetailItem}
        />

        <div className="profile-content grid-container">
          <ClientDetailsCards
            client={view.client}
            getFieldValue={view.getFieldValue}
            renderDetailItem={view.renderDetailItem}
            renderWebsiteItem={view.renderWebsiteItem}
          />
        </div>

        <ClientConsentSection
          SkeletonCard={view.SkeletonCard}
          companyName={view.companyName}
          consentError={view.consentError}
          consentLoading={view.consentLoading}
          consentPagination={view.consentPagination}
          consentRecords={view.consentRecords}
          formatConsentDate={view.formatConsentDate}
          handleConsentPageChange={view.handleConsentPageChange}
          navigate={view.navigate}
        />
      </main>
    </div>
  );
}
