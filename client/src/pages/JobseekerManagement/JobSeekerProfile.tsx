import { ArrowLeft } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import "../../styles/components/header.css";
import "../../styles/pages/JobseekerProfileStyles.css";
import "../../styles/pages/JobSeekerPositions.css";
import { renderSkeletonLoader } from "./profile/renderSkeletonLoader";
import { useProfileState } from "./profile/useProfileState";
import { useProfileLoad } from "./profile/useProfileLoad";
import { useProfilePdfs } from "./profile/useProfilePdfs";
import { useProfilePositions } from "./profile/useProfilePositions";
import { useProfileConsent } from "./profile/useProfileConsent";
import { createProfileStatusHandlers } from "./profile/createProfileStatusHandlers";
import { createProfileActions } from "./profile/createProfileActions";
import { createRejectionReason } from "./profile/createRejectionReason";
import { createProfileRenderHelpers } from "./profile/createProfileRenderHelpers";
import { ProfileBanner } from "./profile/ProfileBanner";
import { ProfileDetails } from "./profile/ProfileDetails";
import { ProfileDocuments } from "./profile/ProfileDocuments";
import { ProfilePersonal } from "./profile/ProfilePersonal";
import { ProfileIdentification } from "./profile/ProfileIdentification";
import { ProfileAddress } from "./profile/ProfileAddress";
import { ProfileQualifications } from "./profile/ProfileQualifications";
import { ProfileCompensation } from "./profile/ProfileCompensation";
import { ProfileMeta } from "./profile/ProfileMeta";
import { ProfilePositions } from "./profile/ProfilePositions";
import { ProfileConsent } from "./profile/ProfileConsent";
import { ProfileConfirmModals } from "./profile/ProfileConfirmModals";
import { ProfileStatusModal } from "./profile/ProfileStatusModal";

export function JobSeekerProfile() {
  const r_useProfileState = useProfileState();
  const r_useProfileLoad = useProfileLoad({ ...r_useProfileState });
  const r_useProfilePdfs = useProfilePdfs({ ...r_useProfileState });
  const r_useProfilePositions = useProfilePositions({ ...r_useProfileState });
  const r_useProfileConsent = useProfileConsent({ ...r_useProfileState });
  const r_createProfileStatusHandlers = createProfileStatusHandlers({
    ...r_useProfileState,
  });
  const r_createProfileActions = createProfileActions({
    ...r_useProfileState,
    ...r_createProfileStatusHandlers,
  });
  const r_createRejectionReason = createRejectionReason({
    ...r_useProfileState,
  });
  const view1 = {
    ...r_useProfileState,
    ...r_useProfileLoad,
    ...r_useProfilePdfs,
    ...r_useProfilePositions,
    ...r_useProfileConsent,
    ...r_createProfileStatusHandlers,
    ...r_createProfileActions,
    ...r_createRejectionReason,
  };
  const { error, isJobSeeker, loading, navigate, profile, t, updateStatus } =
    view1;

  if (loading) {
    return renderSkeletonLoader(t);
  }

  if (error || !profile) {
    return (
      <div className="profile-container">
        <AppHeader
          title={t("jobSeekerProfile.title")}
          actions={
            <button
              className="button"
              onClick={() => navigate("/jobseeker-management")}
            >
              <ArrowLeft size={16} className="icon" />
              <span>
                {isJobSeeker
                  ? t("jobSeekerProfile.backToDashboard")
                  : t("jobSeekerProfile.backToJobSeekerManagement")}
              </span>
            </button>
          }
          statusMessage={updateStatus}
        />
        <div className="error-container">
          <p className="error-message">
            {error || t("jobSeekerProfile.failedToLoadProfile")}
          </p>
          <div className="error-actions">
            <button
              className="button "
              onClick={() => navigate("/jobseeker-management")}
            >
              {t("buttons.back")}
            </button>
            <button
              className="button primary"
              onClick={() => window.location.reload()}
            >
              {t("buttons.tryAgain")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const r_createProfileRenderHelpers = createProfileRenderHelpers({
    ...r_useProfileState,
    profile,
  });
  const view = { ...view1, ...r_createProfileRenderHelpers, profile };

  return (
    <div className="profile-container">
      <AppHeader
        title={t("jobSeekerProfile.title")}
        actions={
          <button
            className="button"
            onClick={() => navigate("/jobseeker-management")}
          >
            <ArrowLeft size={16} className="icon" />
            <span>
              {isJobSeeker
                ? t("jobSeekerProfile.backToDashboard")
                : t("jobSeekerProfile.backToJobSeekerManagement")}
            </span>
          </button>
        }
        statusMessage={updateStatus}
      />

      <main className="profile-main">
        <div className="profile-overview section-card">
          <ProfileBanner {...view} />

          <ProfileDetails {...view} />
        </div>
        <ProfileDocuments {...view} />
        <div className="profile-content grid-container">
          <ProfilePersonal {...view} />

          <ProfileIdentification {...view} />

          <ProfileAddress {...view} />

          <ProfileQualifications {...view} />

          <ProfileCompensation {...view} />

          <ProfileMeta {...view} />
        </div>

        <ProfilePositions {...view} />

        <ProfileConsent {...view} />
      </main>

      <ProfileConfirmModals {...view} />

      <ProfileStatusModal {...view} />
    </div>
  );
}
