import type { useCompensationState } from "./useCompensationState";

export function createCompensationHelpers(
  ctx: ReturnType<typeof useCompensationState>
) {
  const { allErrors, allFields } = ctx;
  // Function to check if we should show an error for a specific field
  const shouldShowError = (fieldName: string) => {
    return (
      allFields.includes(fieldName) &&
      allErrors[fieldName as keyof typeof allErrors]
    );
  };

  return { shouldShowError };
}
