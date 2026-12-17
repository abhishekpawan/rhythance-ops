import type { useAddressQualState } from "./useAddressQualState";

export function createAddressQualHelpers(
  ctx: ReturnType<typeof useAddressQualState>
) {
  const { allErrors, allFields, currentStep } = ctx;
  // Function to check if we should show an error for a specific field
  const shouldShowError = (fieldName: string) => {
    return (
      allFields.includes(fieldName) &&
      allErrors[fieldName as keyof typeof allErrors]
    );
  };

  // Content changes based on current step (2 or 3)
  const isAddressStep = currentStep === 2;

  return { shouldShowError, isAddressStep };
}
