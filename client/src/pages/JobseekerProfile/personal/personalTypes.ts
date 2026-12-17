// The personal info step's props (moved out of PersonalInfoForm.tsx unchanged, R-9s; only `export` added).

export interface PersonalInfoFormProps {
  currentStep: number;
  allFields: string[];
  onEmailAvailabilityChange?: (isAvailable: boolean | null) => void;
  disableEmail?: boolean;
  disableMobile?: boolean;
}
