import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import { Clock, User } from "lucide-react";
import {
  isHybridPaymentMethod,
  profileUsesCashDeductionField,
} from "../../../lib/hybridPayrollSplit";
import type { useAccountCreatedState } from "./useAccountCreatedState";
import type { createAccountCreatedHelpers } from "./createAccountCreatedHelpers";

export function AccountCreatedProfileTab(
  props: Pick<
    ReturnType<typeof useAccountCreatedState>,
    "activeTab" | "t" | "state"
  > &
    Pick<
      ReturnType<typeof createAccountCreatedHelpers>,
      "getDisplayName" | "renderDetailItem" | "formatDate"
    >
) {
  const { activeTab, formatDate, getDisplayName, renderDetailItem, state, t } =
    props;
  return (
    <>
      {activeTab === "profile" && (
        <div className="profile-main">
          <div className="profile-overview section-card">
            <div className="profile-banner">
              <div className="profile-status pending">
                <Clock className="status-icon pending" />
                <span className="status-text pending">
                  {t("profileAccountCreated.statusPending")}
                </span>
              </div>
            </div>

            <div className="profile-details">
              <div className="profile-avatar-container">
                <div className="profile-avatar">
                  <User size={40} />
                </div>
                <h1 className="profile-name">{getDisplayName()}</h1>
              </div>
              <div className="profile-info-header">
                <div className="profile-info-details">
                  {renderDetailItem(
                    t("profileAccountCreated.email"),
                    state.profile.email
                  )}
                  {renderDetailItem(
                    t("profileAccountCreated.mobile"),
                    state.profile.mobile
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="profile-content grid-container">
            <div className="personal-details-section section-card">
              <h2 className="section-title">
                {t("profileAccountCreated.personalInformation")}
              </h2>
              <div className="detail-group">
                {renderDetailItem(
                  t("profileAccountCreated.firstName"),
                  state.profile.first_name
                )}
                {renderDetailItem(
                  t("profileAccountCreated.lastName"),
                  state.profile.last_name
                )}
                {renderDetailItem(
                  t("profileAccountCreated.email"),
                  state.profile.email
                )}
                {renderDetailItem(
                  t("profileAccountCreated.mobile"),
                  state.profile.mobile
                )}
                {renderDetailItem(
                  t("profileAccountCreated.dateOfBirth"),
                  formatDate(state.profile.dob)
                )}
              </div>
            </div>

            <div className="identification-section section-card">
              <h2 className="section-title">
                {t("profileAccountCreated.identification")}
              </h2>
              <div className="detail-group">
                {renderDetailItem(
                  t("profileAccountCreated.licenseNumber"),
                  state.profile.license_number
                )}
                {renderDetailItem(
                  t("profileAccountCreated.passportNumber"),
                  state.profile.passport_number
                )}
                {renderDetailItem(
                  t("profileAccountCreated.sinNumber"),
                  state.profile.sin_number
                )}
                {renderDetailItem(
                  t("profileAccountCreated.sinExpiry"),
                  formatDate(state.profile.sin_expiry)
                )}
                {renderDetailItem(
                  t("profileAccountCreated.businessNumber"),
                  state.profile.business_number
                )}
                {renderDetailItem(
                  t("profileAccountCreated.corporationName"),
                  state.profile.corporation_name
                )}
              </div>
            </div>

            <div className="address-section section-card">
              <h2 className="section-title">
                {t("profileAccountCreated.address")}
              </h2>
              <div className="detail-group">
                {renderDetailItem(
                  t("profileAccountCreated.street"),
                  state.profile.street
                )}
                {renderDetailItem(
                  t("profileAccountCreated.city"),
                  state.profile.city
                )}
                {renderDetailItem(
                  t("profileAccountCreated.province"),
                  state.profile.province
                )}
                {renderDetailItem(
                  t("profileAccountCreated.postalCode"),
                  state.profile.postal_code
                )}
              </div>
            </div>

            <div className="qualifications-section section-card">
              <h2 className="section-title">
                {t("profileAccountCreated.qualifications")}
              </h2>
              <div className="detail-group">
                {renderDetailItem(
                  t("profileAccountCreated.workPreference"),
                  state.profile.work_preference
                )}
                {renderDetailItem(
                  t("profileAccountCreated.bio"),
                  state.profile.bio
                )}
                {renderDetailItem(
                  t("profileAccountCreated.licenseType"),
                  jobseekerOptionLabel(
                    "licenseType",
                    state.profile.license_type,
                    t
                  )
                )}
                {renderDetailItem(
                  t("profileAccountCreated.experience"),
                  jobseekerOptionLabel(
                    "experience",
                    state.profile.experience,
                    t
                  )
                )}
                {renderDetailItem(
                  t("profileAccountCreated.manualDriving"),
                  jobseekerOptionLabel(
                    "manualDriving",
                    state.profile.manual_driving,
                    t
                  )
                )}
                {renderDetailItem(
                  t("profileAccountCreated.availability"),
                  jobseekerOptionLabel(
                    "availability",
                    state.profile.availability,
                    t
                  )
                )}
                {renderDetailItem(
                  t("profileAccountCreated.weekendAvailability"),
                  state.profile.weekend_availability
                )}
              </div>
            </div>

            <div className="compensation-section section-card">
              <h2 className="section-title">
                {t("profileAccountCreated.compensation")}
              </h2>
              <div className="detail-group">
                {renderDetailItem(
                  t("profileAccountCreated.payrateType"),
                  jobseekerOptionLabel(
                    "payrateType",
                    state.profile.payrate_type,
                    t
                  )
                )}
                {renderDetailItem(
                  t("profileAccountCreated.billRate"),
                  state.profile.bill_rate
                )}
                {renderDetailItem(
                  t("profileAccountCreated.payRate"),
                  state.profile.pay_rate
                )}
                {renderDetailItem(
                  t("profileAccountCreated.paymentMethod"),
                  jobseekerOptionLabel(
                    "paymentMethod",
                    state.profile.payment_method,
                    t
                  )
                )}
                {renderDetailItem(
                  t("profileAccountCreated.hstGst"),
                  state.profile.hst_gst
                )}
                {isHybridPaymentMethod(state.profile.payment_method) &&
                  renderDetailItem(
                    t("jobSeekerProfile.sinPayrollHoursCap"),
                    state.profile.sin_payroll_hours_cap != null &&
                      state.profile.sin_payroll_hours_cap !== ""
                      ? String(state.profile.sin_payroll_hours_cap)
                      : undefined
                  )}
                {profileUsesCashDeductionField(state.profile.payment_method) &&
                  renderDetailItem(
                    t("profileAccountCreated.cashDeduction"),
                    state.profile.cash_deduction
                  )}
                {renderDetailItem(
                  t("profileAccountCreated.overtimeEnabled"),
                  state.profile.overtime_enabled
                )}
                {state.profile.overtime_enabled && (
                  <>
                    {renderDetailItem(
                      t("profileAccountCreated.overtimeHoursAfter"),
                      state.profile.overtime_hours
                    )}
                    {renderDetailItem(
                      t("profileAccountCreated.overtimeBillRate"),
                      state.profile.overtime_bill_rate
                    )}
                    {renderDetailItem(
                      t("profileAccountCreated.overtimePayRate"),
                      state.profile.overtime_pay_rate
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
