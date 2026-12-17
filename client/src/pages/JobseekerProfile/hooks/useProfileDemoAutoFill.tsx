import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { DemoAutoFillWidget } from "../../../components/DemoAutoFillWidget/DemoAutoFillWidget";
import {
  autoFillJobseekerStep,
  getJobseekerFieldsForStep,
} from "../../../components/DemoAutoFillWidget/demoPresets";
import type { JobseekerProfileFormData } from "../profileSchemas";

// Demo only: this file exists on multiple-login-demo and public-main, never on the four production branches
// (docs/automated-tasks/sync-commit-to-production-branches.md, 3a). ProfileCreate.tsx calls it and shows what it returns.
interface ProfileDemoAutoFillContext {
  methods: UseFormReturn<JobseekerProfileFormData>;
  currentStep: number;
  totalSteps: number;
  getStepLabelKey: (step: number) => string;
  t: (key: string) => string;
  setIsEmailAvailable: (value: boolean | null) => void;
  handleContinue: () => Promise<void>;
}

export function useProfileDemoAutoFill({
  methods,
  currentStep,
  totalSteps,
  getStepLabelKey,
  t,
  setIsEmailAvailable,
  handleContinue,
}: ProfileDemoAutoFillContext) {
  // Demo auto-fill state and handlers
  const [activeDemoPreset, setActiveDemoPreset] = useState("alex");

  const handleAutoFillJobseeker = () => {
    autoFillJobseekerStep(currentStep, methods.setValue, activeDemoPreset);
    if (currentStep === 1) {
      setIsEmailAvailable(true);
      methods.clearErrors([
        "email",
        "dob",
        "sinNumber",
        "licenseNumber",
        "passportNumber",
      ]);
    } else if (currentStep === 2) {
      methods.clearErrors(["street", "city", "province", "postalCode"]);
    } else if (currentStep === 3) {
      methods.clearErrors([
        "workPreference",
        "bio",
        "licenseType",
        "experience",
        "manualDriving",
        "availability",
      ]);
    } else if (currentStep === 4) {
      methods.clearErrors([
        "payrateType",
        "payRate",
        "paymentMethod",
        "hstGst",
        "overtimeHours",
        "overtimePayRate",
      ]);
    }
  };

  const handleAutoFillAndNext = async () => {
    handleAutoFillJobseeker();
    setTimeout(() => {
      handleContinue();
    }, 120);
  };

  return (
    <DemoAutoFillWidget
      title="Job Seeker Form"
      stepBadge={t(getStepLabelKey(currentStep))}
      currentStep={currentStep}
      totalSteps={totalSteps}
      fields={getJobseekerFieldsForStep(currentStep, activeDemoPreset)}
      onAutoFill={handleAutoFillJobseeker}
      onAutoFillAndNext={
        currentStep < totalSteps && currentStep < 5
          ? handleAutoFillAndNext
          : undefined
      }
      presets={[
        { id: "alex", name: "Alexander (Forklift)" },
        { id: "priya", name: "Priya (AZ Driver)" },
      ]}
      activePresetId={activeDemoPreset}
      onSelectPreset={(id) => setActiveDemoPreset(id)}
      hide={currentStep === 5}
      storageKey="demo_autofill_jobseeker"
    />
  );
}
