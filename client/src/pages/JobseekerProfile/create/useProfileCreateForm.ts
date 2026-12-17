import { useForm } from "react-hook-form";
import { JobseekerProfileFormData } from "../profileSchemas";
import { zodResolver } from "@hookform/resolvers/zod";
import type { useProfileCreateBase } from "./useProfileCreateBase";

export function useProfileCreateForm(
  ctx: ReturnType<typeof useProfileCreateBase>
) {
  const { formSchema, hidePayRate, isEditMode, isJobSeeker, lightRules, user } =
    ctx;
  // Initialize form methods with zod resolver
  const methods = useForm<JobseekerProfileFormData>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    criteriaMode: "all",
    defaultValues: {
      // Personal info defaults
      firstName: "",
      lastName: "",
      dob: "",
      email: isJobSeeker && user?.email ? user.email : "",
      billingEmail: "",
      mobile:
        isJobSeeker && user?.user_metadata?.phoneNumber
          ? user.user_metadata.phoneNumber
          : "",
      licenseNumber: "",
      passportNumber: "",
      sinNumber: "",
      sinExpiry: "",
      workPermitUci: "",
      workPermitExpiry: "",
      businessNumber: "",
      corporationName: "",

      // Address & Qualifications defaults
      street: "",
      city: "",
      province: "",
      postalCode: "",
      workPreference: "",
      licenseType: "",
      experience: "",
      manualDriving: "NA",
      availability: "Full-Time",
      weekendAvailability: false,

      // Compensation defaults
      payrateType: "Hourly",
      billRate: "0",
      payRate: hidePayRate ? "0" : "",
      paymentMethod: "",
      hstGst: "",
      cashDeduction: "0",
      sinPayrollHoursCap: "",
      overtimeEnabled: false,
      overtimeHours: "",
      overtimeBillRate: "",
      overtimePayRate: "",

      // Document upload defaults - Updated for multiple documents
      documents: [],
      // documentFile is not included in defaultValues since it's a File object
    },
  });

  const watchedDocuments = methods.watch("documents");
  const recruiterEditRequiresGovernmentId =
    isEditMode &&
    !isJobSeeker &&
    !(
      watchedDocuments?.some(
        (doc) =>
          (lightRules
            ? doc.documentType === "drivers_license" ||
              doc.documentType === "passport" ||
              doc.documentType === "government_id"
            : doc.documentType === "government_id") &&
          (!!doc.documentPath || doc.documentFile instanceof File)
      ) ?? false
    );

  // Helper function to scroll to first error
  const scrollToError = () => {
    setTimeout(() => {
      const errorElement = document.querySelector(".error-message");
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 100); // Short delay to ensure DOM is updated
  };

  return {
    methods,
    watchedDocuments,
    recruiterEditRequiresGovernmentId,
    scrollToError,
  };
}
