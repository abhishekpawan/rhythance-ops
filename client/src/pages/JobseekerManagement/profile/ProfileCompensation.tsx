import {
  isHybridPaymentMethod,
  profileUsesCashDeductionField,
} from "../../../lib/hybridPayrollSplit";
import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";

export function ProfileCompensation(
  props: Pick<ReturnType<typeof useProfileState>, "isJobSeeker" | "t"> & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileRenderHelpers>, "renderDetailItem">
) {
  const { isJobSeeker, profile, renderDetailItem, t } = props;
  return (
    <>
      {/* Only show compensation section for admins and recruiters */}
      {!isJobSeeker && (
        <div className="compensation-section section-card">
          <h2 className="section-title">
            {t("jobSeekerProfile.compensation")}
          </h2>
          <div className="detail-group">
            {renderDetailItem(
              t("jobSeekerProfile.payrateType"),
              jobseekerOptionLabel("payrateType", profile.payrateType, t)
            )}
            {renderDetailItem(t("jobSeekerProfile.payRate"), profile.payRate)}
            {renderDetailItem(
              t("jobSeekerProfile.paymentMethod"),
              jobseekerOptionLabel("paymentMethod", profile.paymentMethod, t)
            )}
            {renderDetailItem(t("jobSeekerProfile.hstGst"), profile.hstGst)}
            {isHybridPaymentMethod(profile.paymentMethod) &&
              renderDetailItem(
                t("jobSeekerProfile.sinPayrollHoursCap"),
                profile.sinPayrollHoursCap != null &&
                  profile.sinPayrollHoursCap !== ""
                  ? String(profile.sinPayrollHoursCap)
                  : undefined
              )}
            {profileUsesCashDeductionField(profile.paymentMethod) &&
              renderDetailItem(
                t("jobSeekerProfile.cashDeduction"),
                profile.cashDeduction
              )}
            {renderDetailItem(
              t("jobSeekerProfile.overtimeEnabled"),
              profile.overtimeEnabled
            )}
            {profile.overtimeEnabled && (
              <>
                {renderDetailItem(
                  t("jobSeekerProfile.overtimeHoursAfter"),
                  profile.overtimeHours
                )}
                {renderDetailItem(
                  t("jobSeekerProfile.overtimeBillRate"),
                  profile.overtimeBillRate
                )}
                {renderDetailItem(
                  t("jobSeekerProfile.overtimePayRate"),
                  profile.overtimePayRate
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
