import { AppHeader } from "../../../components/AppHeader";
import { ArrowLeft } from "lucide-react";
import type { usePositionViewState } from "./usePositionViewState";

export function PositionViewSkeleton(
  props: Pick<ReturnType<typeof usePositionViewState>, "t">
) {
  const { t } = props;
  return (
    <>
      <div className="client-view-container">
        <AppHeader
          title={t("positionManagement.positionDetails")}
          actions={
            <button className="button" disabled>
              <ArrowLeft size={16} className="icon" />
              <span>{t("positionManagement.backToPositionManagement")}</span>
            </button>
          }
        />
        <main className="client-main">
          {/* Overview Skeleton */}
          <div className="client-overview section-card">
            <div className="client-banner"></div>
            <div className="client-details">
              <div className="client-avatar skeleton-avatar">
                <div
                  className="skeleton-icon"
                  style={{ width: "40px", height: "40px" }}
                ></div>
              </div>
              <div className="client-info-header">
                <div className="position-basic-info">
                  <div
                    className="skeleton-text"
                    style={{ width: "200px", height: "32px", margin: "8px 0" }}
                  ></div>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="detail-item">
                      <div
                        className="skeleton-text"
                        style={{ width: "80px", height: "14px" }}
                      ></div>
                      <div
                        className="skeleton-text"
                        style={{
                          width: "120px",
                          height: "16px",
                          marginLeft: "10px",
                        }}
                      ></div>
                    </div>
                  ))}
                </div>
                <div className="position-assignment-info">
                  <div className="assignment-summary">
                    <div
                      className="skeleton-text"
                      style={{
                        width: "180px",
                        height: "20px",
                        marginBottom: "10px",
                      }}
                    ></div>
                    <div className="jsp-status-tabs">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="jsp-tab">
                          <div
                            className="skeleton-text"
                            style={{ width: "60px", height: "16px" }}
                          ></div>
                          <div
                            className="skeleton-icon"
                            style={{ width: "16px", height: "16px" }}
                          ></div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="assigned-jobseekers">
                    <div
                      className="skeleton-text"
                      style={{
                        width: "140px",
                        height: "18px",
                        marginBottom: "10px",
                      }}
                    ></div>
                    <div className="jobseekers-list">
                      {[1, 2].map((i) => (
                        <div key={i} className="jobseeker-card">
                          <div className="jobseeker-details">
                            <div
                              className="skeleton-text"
                              style={{
                                width: "120px",
                                height: "16px",
                                marginBottom: "6px",
                              }}
                            ></div>
                            <div className="jobseeker-contact">
                              <div
                                className="skeleton-text"
                                style={{
                                  width: "100px",
                                  height: "14px",
                                  marginRight: "8px",
                                }}
                              ></div>
                              <div
                                className="skeleton-text"
                                style={{ width: "80px", height: "14px" }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div
                    className="skeleton-text"
                    style={{
                      width: "220px",
                      height: "32px",
                      marginTop: "16px",
                      borderRadius: "6px",
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
          {/* Details Grid Skeleton */}
          <div className="profile-content grid-container">
            {[
              t("positionManagement.basicDetails"),
              t("positionManagement.addressDetails"),
              t("positionManagement.employmentCategorization"),
              t("positionManagement.documentsRequired"),
              t("positionManagement.positionDetailsSection"),
              t("positionManagement.overtime"),
              t("positionManagement.paymentBillings"),
              t("positionManagement.notes"),
              t("positionManagement.tasks"),
            ].map((section) => (
              <div key={section} className="section-card">
                <div
                  className="skeleton-text"
                  style={{
                    width: "180px",
                    height: "20px",
                    marginBottom: "20px",
                  }}
                ></div>
                <div className="detail-group">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="detail-item">
                      <div
                        className="skeleton-text"
                        style={{ width: "100px", height: "14px" }}
                      ></div>
                      <div
                        className="skeleton-text"
                        style={{
                          width: "140px",
                          height: "16px",
                          marginLeft: "10px",
                        }}
                      ></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </>
  );
}
