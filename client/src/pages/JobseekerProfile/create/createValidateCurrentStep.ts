import { JobseekerProfileFormData } from "../profileSchemas";
import {
  validateDOB,
  logValidation,
  validateSIN,
} from "../../../utils/validation";
import type { useProfileCreateForm } from "./useProfileCreateForm";
import type { createStepFields } from "./createStepFields";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateBase } from "./useProfileCreateBase";

export function createValidateCurrentStep(
  ctx: ReturnType<typeof useProfileCreateForm> &
    ReturnType<typeof createStepFields> &
    ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof useProfileCreateBase>
) {
  const {
    currentStep,
    getStepFields,
    hidePayRate,
    isJobSeeker,
    lightRules,
    methods,
    validationMessages,
  } = ctx;
  // Centralized validation function for the current step
  const validateCurrentStep = async () => {
    const values = methods.getValues();
    const currentFields = getStepFields(currentStep);

    // Trigger validation only for fields in the current step
    const isValid = await methods.trigger(
      currentFields as Array<keyof JobseekerProfileFormData>
    );

    // Special case for step 1 (Personal info validation)
    if (currentStep === 1) {
      let personalInfoValid = isValid;

      // Check for DOB validation - ensure it's not in the future and user is at least 18
      if (values.dob) {
        const dobResult = validateDOB(values.dob);
        if (!dobResult.isValid && dobResult.errorMessage) {
          methods.setError("dob", {
            type: "custom",
            message: dobResult.errorMessage,
          });
          personalInfoValid = false;
          logValidation(
            "validateCurrentStep: DOB validation failed: " +
              dobResult.errorMessage
          );
        }
      }

      // Check for ID document requirement
      if (lightRules) {
        if (
          personalInfoValid &&
          (!values.licenseNumber || values.licenseNumber.trim() === "")
        ) {
          methods.setError("licenseNumber", {
            type: "custom",
            message:
              validationMessages.licenseNumberRequired ||
              "Driver's license number is required",
          });
          personalInfoValid = false;
        }
      } else if (
        personalInfoValid &&
        !values.licenseNumber &&
        !values.passportNumber
      ) {
        methods.setError("licenseNumber", {
          type: "custom",
          message: "Either a license number or passport number is required",
        });
        personalInfoValid = false;
      }

      // Check for valid SIN if provided
      if (personalInfoValid && values.sinNumber) {
        const sinResult = validateSIN(values.sinNumber);
        if (!sinResult.isValid && sinResult.errorMessage) {
          methods.setError("sinNumber", {
            type: "custom",
            message: sinResult.errorMessage,
          });
          personalInfoValid = false;
          logValidation(
            "validateCurrentStep: SIN validation failed: " +
              sinResult.errorMessage
          );
        }

        // Check if SIN Expiry is required and missing - only for SINs starting with '9' (temporary residents)
        if (
          values.sinNumber.trim() !== "" &&
          values.sinNumber.startsWith("9") &&
          (!values.sinExpiry || values.sinExpiry.trim() === "")
        ) {
          methods.setError("sinExpiry", {
            type: "custom",
            message:
              "SIN Expiry is required for temporary residents (SIN starting with '9')",
          });
          personalInfoValid = false;
          logValidation(
            "validateCurrentStep: SIN Expiry validation failed - required when SIN starts with '9'"
          );
        }

        // Work/study permit fields — Zod object refinements may not run on partial trigger(); enforce here (same as SIN expiry)
        if (
          values.sinNumber.trim() !== "" &&
          values.sinNumber.startsWith("9")
        ) {
          const uci = (values.workPermitUci || "").trim();
          if (!uci) {
            methods.setError("workPermitUci", {
              type: "custom",
              message: validationMessages.workPermitUciRequired,
            });
            personalInfoValid = false;
            logValidation(
              "validateCurrentStep: Work permit UCI required when SIN starts with '9'"
            );
          } else if (!/^\d{8}$|^\d{10}$/.test(uci)) {
            methods.setError("workPermitUci", {
              type: "custom",
              message: validationMessages.workPermitUciInvalid,
            });
            personalInfoValid = false;
            logValidation(
              "validateCurrentStep: Work permit UCI format invalid"
            );
          }

          if (
            !values.workPermitExpiry ||
            values.workPermitExpiry.trim() === ""
          ) {
            methods.setError("workPermitExpiry", {
              type: "custom",
              message: validationMessages.workPermitExpiryRequired,
            });
            personalInfoValid = false;
            logValidation(
              "validateCurrentStep: Work permit expiry required when SIN starts with '9'"
            );
          }
        }
      }

      if (!personalInfoValid) {
        return false;
      }
    }

    // Special case for step 4 (compensation validation) for non-jobseekers
    if (currentStep === 4 && isValid && !isJobSeeker) {
      // Ensure billRate defaults to "0" since it is a hidden input
      if (!values.billRate || values.billRate.trim() === "") {
        methods.setValue("billRate", "0");
      }

      // Ensure payRate defaults to "0" when it is hidden from the form
      if (hidePayRate && (!values.payRate || values.payRate.trim() === "")) {
        methods.setValue("payRate", "0");
      }

      // For non-jobseekers, validate payrate, payRate, and paymentMethod as required
      // (the light rules do not make compensation mandatory)
      if (!lightRules) {
        let compensationValid = true;

        if (!values.payrateType) {
          methods.setError("payrateType", {
            type: "custom",
            message: validationMessages.payrateTypeRequired,
          });
          compensationValid = false;
        }

        if (!hidePayRate && !values.payRate) {
          methods.setError("payRate", {
            type: "custom",
            message: validationMessages.payRateRequired,
          });
          compensationValid = false;
        }

        if (!values.paymentMethod) {
          methods.setError("paymentMethod", {
            type: "custom",
            message: validationMessages.paymentMethodRequired,
          });
          compensationValid = false;
        }

        if (!compensationValid) {
          return false;
        }
      }
    }

    // Special case for step 5 (documents validation)
    if (currentStep === 5 && isValid) {
      // Check if documents array exists and has items
      if (!values.documents || values.documents.length === 0) {
        methods.setError("documents", {
          type: "custom",
          message: lightRules
            ? validationMessages.atLeastOneDocumentRequired ||
              "At least one document is required"
            : "At least one document is required",
        });
        return false;
      }

      // Check each document has required fields
      let documentsValid = true;
      values.documents.forEach((doc, index) => {
        if (!doc.documentType) {
          methods.setError(
            `documents.${index}.documentType` as `documents.${number}.documentType`,
            {
              type: "custom",
              message: "Document type is required",
            }
          );
          documentsValid = false;
        }

        // Check if document has either a file or path
        if (!doc.documentFile && !doc.documentPath) {
          methods.setError(
            `documents.${index}.documentFile` as `documents.${number}.documentFile`,
            {
              type: "custom",
              message: "Document file is required",
            }
          );
          documentsValid = false;
        }
      });

      if (lightRules) {
        // Require at least one Driver's License or Passport document (government_id accepted for older profiles)
        const hasDlOrPassportDoc = values.documents.some(
          (doc) =>
            (doc.documentType === "drivers_license" ||
              doc.documentType === "passport" ||
              doc.documentType === "government_id") &&
            (doc.documentFile || doc.documentPath)
        );
        if (!hasDlOrPassportDoc) {
          methods.setError("documents", {
            type: "custom",
            message:
              validationMessages.dlOrPassportDocumentRequired ||
              "Driver's license or passport document is required",
          });
          documentsValid = false;
        }

        // Work permit document required only for temporary residents (SIN starting with '9')
        if (
          values.sinNumber &&
          values.sinNumber.trim() !== "" &&
          values.sinNumber.trim().startsWith("9")
        ) {
          const hasWorkPermitDoc = values.documents.some(
            (doc) =>
              doc.documentType === "work_permit" &&
              (doc.documentFile || doc.documentPath)
          );
          if (!hasWorkPermitDoc) {
            methods.setError("documents", {
              type: "custom",
              message:
                validationMessages.workPermitUciRequired ||
                "Work permit document is required for temporary residents",
            });
            documentsValid = false;
          }
        }
      }

      return documentsValid;
    }

    return isValid;
  };

  return { validateCurrentStep };
}
