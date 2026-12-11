import { useEffect } from "react";
import { UseFormReturn } from "react-hook-form";
import { PositionFormData } from "../positionCreateSchema";
import { rateChange, type RateInputs } from "../positionRates";

/** Writes what `rateChange` decided into the form, `prefix` being "" or the path of a subcategory row. */
function applyRateChange(
  methods: UseFormReturn<PositionFormData>,
  prefix: string,
  field: string | undefined,
  rates: RateInputs
) {
  const change = rateChange(field, rates);
  if (!change) return;
  methods.setValue(
    `${prefix}${change.target}` as Parameters<typeof methods.setValue>[0],
    change.value as never,
    { shouldValidate: change.validate }
  );
}

export function usePositionRateCalculations(
  methods: UseFormReturn<PositionFormData>
) {
  useEffect(() => {
    let isCalculating = false;

    const subscription = methods.watch((value, { name, type }) => {
      if (isCalculating || type !== "change") return;
      if (value.isSubcategoryForm) return;

      isCalculating = true;
      try {
        applyRateChange(methods, "", name, value);
      } finally {
        isCalculating = false;
      }
    });

    return () => subscription.unsubscribe();
  }, [methods]);

  useEffect(() => {
    let isCalculating = false;
    const subscription = methods.watch((value, { name, type }) => {
      if (isCalculating || type !== "change") return;
      if (!value.isSubcategoryForm) return;
      const match = name?.match(
        /^subcategoryPositionDetails\.(\d+)\.(markup|billRate|regularPayRate)$/
      );
      if (!match) return;
      const idx = Number(match[1]);
      const field = match[2];
      const rows = value.subcategoryPositionDetails || [];
      const row = rows[idx];
      if (!row) return;

      isCalculating = true;
      try {
        applyRateChange(
          methods,
          `subcategoryPositionDetails.${idx}.`,
          field,
          row
        );
      } finally {
        isCalculating = false;
      }
    });

    return () => subscription.unsubscribe();
  }, [methods]);
}
