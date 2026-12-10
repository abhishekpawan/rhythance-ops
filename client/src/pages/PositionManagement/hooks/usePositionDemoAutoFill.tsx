import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { DropdownOption } from "../../../components/CustomDropdown";
import { DemoAutoFillWidget } from "../../../components/DemoAutoFillWidget/DemoAutoFillWidget";
import {
  POSITION_PRESETS,
  getPositionPreviewFields,
} from "../../../components/DemoAutoFillWidget/demoPresets";
import type { PositionFormData } from "../positionCreateSchema";

// Demo only: this file exists on multiple-login-demo and public-main, never on the four production branches
// (docs/automated-tasks/sync-commit-to-production-branches.md, 3a). PositionCreate.tsx calls it and shows what it returns.
interface PositionDemoAutoFillContext {
  methods: UseFormReturn<PositionFormData>;
  setHasUnsavedChanges: (value: boolean) => void;
  clientOptions: DropdownOption[];
  titleOptions: DropdownOption[];
  handleClientSelect: (
    option: DropdownOption | DropdownOption[]
  ) => Promise<void>;
  handleTitleSelect: (option: DropdownOption | DropdownOption[]) => void;
}

export function usePositionDemoAutoFill({
  methods,
  setHasUnsavedChanges,
  clientOptions,
  titleOptions,
  handleClientSelect,
  handleTitleSelect,
}: PositionDemoAutoFillContext) {
  // Demo Auto-fill state and handler
  const [activePositionPreset, setActivePositionPreset] = useState("forklift");

  const handleAutoFillPosition = async () => {
    const preset =
      POSITION_PRESETS[activePositionPreset]?.data ||
      POSITION_PRESETS.forklift.data;

    if (clientOptions && clientOptions.length > 0) {
      const selectedOption = clientOptions[0];
      await handleClientSelect(selectedOption);
    } else {
      methods.setValue("streetAddress", preset.streetAddress, {
        shouldValidate: true,
        shouldDirty: true,
      });
      methods.setValue("city", preset.city, {
        shouldValidate: true,
        shouldDirty: true,
      });
      methods.setValue("province", preset.province, {
        shouldValidate: true,
        shouldDirty: true,
      });
      methods.setValue("postalCode", preset.postalCode, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }

    if (titleOptions && titleOptions.length > 0) {
      const match =
        titleOptions.find((o) =>
          String(o.value || "")
            .toLowerCase()
            .includes(preset.title.toLowerCase())
        ) || titleOptions[0];
      handleTitleSelect(match);
    } else {
      methods.setValue("title", preset.title, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }

    methods.setValue("description", preset.description, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("startDate", preset.startDate, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("endDate", preset.endDate, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("showOnJobPortal", preset.showOnJobPortal, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("stat", preset.stat, {
      shouldValidate: true,
      shouldDirty: true,
    });

    methods.setValue("employmentTerm", preset.employmentTerm, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("employmentType", preset.employmentType, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("positionCategory", preset.positionCategory, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("experience", preset.experience, {
      shouldValidate: true,
      shouldDirty: true,
    });

    methods.setValue("numberOfPositions", preset.numberOfPositions, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("payrateType", preset.payrateType, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("regularPayRate", preset.regularPayRate, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("premiumPayRate", preset.premiumPayRate, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("markup", preset.markup, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("billRate", preset.billRate, {
      shouldValidate: true,
      shouldDirty: true,
    });

    methods.setValue("overtimeEnabled", preset.overtimeEnabled, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("overtimeHours", preset.overtimeHours, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("overtimeBillRate", preset.overtimeBillRate, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("overtimePayRate", preset.overtimePayRate, {
      shouldValidate: true,
      shouldDirty: true,
    });

    methods.setValue("preferredPaymentMethod", preset.preferredPaymentMethod, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("terms", preset.terms, {
      shouldValidate: true,
      shouldDirty: true,
    });
    methods.setValue("notes", preset.notes, {
      shouldValidate: true,
      shouldDirty: true,
    });

    methods.setValue(
      "documentsRequired",
      {
        license: preset.documentsRequired.license,
        driverAbstract: false,
        tdgCertificate: false,
        sin: preset.documentsRequired.sin,
        immigrationStatus: false,
        passport: false,
        cvor: false,
        resume: preset.documentsRequired.resume,
        articlesOfIncorporation: false,
        directDeposit: false,
      },
      { shouldValidate: true, shouldDirty: true }
    );

    methods.clearErrors();
    setHasUnsavedChanges(true);
  };

  return (
    <DemoAutoFillWidget
      title="Create Position"
      stepBadge="Position Details"
      fields={getPositionPreviewFields(activePositionPreset)}
      onAutoFill={handleAutoFillPosition}
      presets={[
        { id: "forklift", name: "Forklift Operator" },
        { id: "generalLabour", name: "General Labour" },
      ]}
      activePresetId={activePositionPreset}
      onSelectPreset={(id) => setActivePositionPreset(id)}
      storageKey="demo_autofill_position"
    />
  );
}
