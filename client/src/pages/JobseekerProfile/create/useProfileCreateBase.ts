import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useFeatureFlag } from "../../../contexts/FeatureFlagsContext";
import { createFormSchema } from "../profileSchemas";
import { useEffect } from "react";
import type { ProfileCreateProps } from "./profileCreateTypes";

export function useProfileCreateBase(props: ProfileCreateProps) {
  const {
    isEditMode = false,
    isDraftEditMode = false,
    isNewForm = false,
  } = props;
  const { id: profileId } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { isJobSeeker, user } = useAuth();
  const { t } = useLanguage();
  // Per-portal rules (feature flags). Light rules: licence number required, SIN and
  // most address fields optional, driver's licence/passport document instead of SIN +
  // government ID. Hidden pay rate: the pay rate and bill rate default to 0.
  const lightRules = useFeatureFlag("jobseeker_profile_godspeed_rules", false);
  const hidePayRate = useFeatureFlag("hide_jobseeker_pay_rate", false);

  // Create translated validation messages
  const validationMessages = {
    firstNameRequired: t("profileCreate.personalInfo.firstNameRequired"),
    lastNameRequired: t("profileCreate.personalInfo.lastNameRequired"),
    dobRequired: t("profileCreate.personalInfo.dobRequired"),
    emailInvalid: t("profileCreate.personalInfo.emailInvalid"),
    mobileRequired: t("profileCreate.personalInfo.mobileRequired"),
    sinNumberRequired: t("profileCreate.personalInfo.sinNumberRequired"),
    mobileInvalid: t("profileCreate.personalInfo.mobileInvalid"),
    licenseNumberRequired: t(
      "profileCreate.personalInfo.licenseNumberRequired"
    ),
    dlOrPassportDocumentRequired: t(
      "profileCreate.documents.dlOrPassportDocumentRequired"
    ),
    licenseOrPassportRequired: t(
      "profileCreate.personalInfo.licenseOrPassportRequired"
    ),
    sinExpiryRequired: t(
      lightRules
        ? "lightRules.personalInfo.sinExpiryRequired"
        : "profileCreate.personalInfo.sinExpiryRequired"
    ),
    workPermitUciRequired: t(
      "profileCreate.personalInfo.workPermitUciRequired"
    ),
    workPermitUciInvalid: t("profileCreate.personalInfo.workPermitUciInvalid"),
    workPermitExpiryRequired: t(
      "profileCreate.personalInfo.workPermitExpiryRequired"
    ),
    // Address validation messages
    streetRequired: t("profileCreate.address.streetRequired"),
    cityRequired: t("profileCreate.address.cityRequired"),
    provinceRequired: t("profileCreate.address.provinceRequired"),
    postalCodeRequired: t("profileCreate.address.postalCodeRequired"),
    // Qualifications validation messages
    workPreferenceRequired: t(
      "profileCreate.qualifications.workPreferenceRequired"
    ),
    bioRequired: t("profileCreate.qualifications.bioRequired"),
    bioMaxLength: t("profileCreate.qualifications.bioMaxLength"),
    licenseTypeRequired: t("profileCreate.qualifications.licenseTypeRequired"),
    experienceRequired: t("profileCreate.qualifications.experienceRequired"),
    // Compensation validation messages
    payrateTypeRequired: t("profileCreate.compensation.payrateTypeRequired"),
    billRateRequired: t("profileCreate.compensation.billRateRequired"),
    payRateRequired: t("profileCreate.compensation.payRateRequired"),
    paymentMethodRequired: t(
      "profileCreate.compensation.paymentMethodRequired"
    ),
    sinPayrollHoursRequired: t(
      "profileCreate.compensation.sinPayrollHoursRequired"
    ),
    overtimeHoursRequired: t(
      "profileCreate.compensation.overtimeHoursRequired"
    ),
    overtimeBillRateRequired: t(
      "profileCreate.compensation.overtimeBillRateRequired"
    ),
    overtimePayRateRequired: t(
      "profileCreate.compensation.overtimePayRateRequired"
    ),
    // Document validation messages
    documentTypeRequired: t("profileCreate.documents.documentTypeRequired"),
    documentFileRequired: t("profileCreate.documents.documentFileRequired"),
    atLeastOneDocumentRequired: t(
      "profileCreate.documents.atLeastOneDocumentRequired"
    ),
    maxFileSize: t("profileCreate.documents.maxFileSize"),
    onlyPdfFiles: t("profileCreate.documents.onlyPdfFiles"),
  };

  // Create form schema with translated messages
  const formSchema = createFormSchema(validationMessages, lightRules);

  // Check if isNewForm is passed via location state
  const locationIsNewForm = location.state?.isNewForm === true;
  const shouldStartWithNewForm = isNewForm || locationIsNewForm;

  // Clear location state after checking
  useEffect(() => {
    if (locationIsNewForm) {
      // Clear the isNewForm from location state to prevent it persisting on refresh
      window.history.replaceState({}, document.title);
    }
  }, [locationIsNewForm]);

  return {
    isEditMode,
    isDraftEditMode,
    isNewForm,
    profileId,
    location,
    navigate,
    isJobSeeker,
    user,
    t,
    lightRules,
    hidePayRate,
    validationMessages,
    formSchema,
    locationIsNewForm,
    shouldStartWithNewForm,
  };
}
