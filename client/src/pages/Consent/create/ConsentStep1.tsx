import { Users, FileText } from "lucide-react";
import type { useConsentCreateState } from "./useConsentCreateState";

export function ConsentStep1(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    "currentStep" | "t" | "step1Data" | "setStep1Data" | "setCurrentStep"
  >
) {
  const { currentStep, setCurrentStep, setStep1Data, step1Data, t } = props;
  return (
    <>
      {/* Step 1: Choose recipient type */}
      {currentStep === 1 && (
        <div className="step-container animate-slide-in">
          <div className="card create-consent-card">
            <div className="card-header">
              <h2>{t("consent.create.step1.title")}</h2>
              <p>{t("consent.create.step1.description")}</p>
            </div>
            <div className="card-body">
              <div className="recipient-type-selection">
                <div
                  className={`recipient-type-card ${
                    step1Data.recipientType === "client" ? "selected" : ""
                  }`}
                  onClick={() => {
                    setStep1Data({ recipientType: "client" });
                    setCurrentStep(2);
                  }}
                >
                  <div className="card-icon">
                    <Users size={28} />
                  </div>
                  <div className="recipient-type-card-content">
                    <h3>{t("consent.create.step1.clients")}</h3>
                    <p>{t("consent.create.step1.clientDescription")}</p>
                  </div>
                </div>

                <div
                  className={`recipient-type-card ${
                    step1Data.recipientType === "jobseeker_profile"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => {
                    setStep1Data({ recipientType: "jobseeker_profile" });
                    setCurrentStep(2);
                  }}
                >
                  <div className="card-icon">
                    <FileText size={28} />
                  </div>
                  <div className="recipient-type-card-content">
                    <h3>{t("consent.create.step1.jobseekers")}</h3>
                    <p>{t("consent.create.step1.jobseekerDescription")}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
