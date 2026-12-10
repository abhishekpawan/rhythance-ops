import { PAYRATE_TYPES } from "../../../constants/formOptions";
import { usePositionCreateOptions } from "../hooks/usePositionCreateOptions";
import { useForm, useFieldArray } from "react-hook-form";
import {
  PositionFormData,
  createPositionFormSchema,
} from "../positionCreateSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DEFAULT_POSITION_PAYMENT_METHOD,
  DEFAULT_POSITION_TERMS,
} from "./positionCreateDefaults";
import { usePositionClients } from "../hooks/usePositionClients";
import { useCopyFromPosition } from "../hooks/useCopyFromPosition";
import { usePositionRateCalculations } from "../hooks/usePositionRateCalculations";
import type { usePositionCreateState } from "./usePositionCreateState";
import type { usePositionCreateProps } from "./usePositionCreateProps";

export function usePositionCreateForm(
  ctx: ReturnType<typeof usePositionCreateState> &
    ReturnType<typeof usePositionCreateProps>
) {
  const {
    defaultSubcategory,
    isSubcategory,
    location,
    params,
    setError,
    setHasUnsavedChanges,
    t,
  } = ctx;
  const {
    titleOptions,
    subcategoryPositionDropdownOptions,
    employmentTermOptions,
    employmentTypeOptions,
    positionCategoryOptions,
    experienceOptions,
    payrateTypeOptions,
  } = usePositionCreateOptions(t);

  const id = params.id || location.state?.id;
  const methods = useForm<PositionFormData>({
    resolver: zodResolver(createPositionFormSchema(t)),
    defaultValues: {
      showOnJobPortal: false,
      stat: false,
      documentsRequired: {
        license: false,
        driverAbstract: false,
        tdgCertificate: false,
        sin: false,
        immigrationStatus: false,
        passport: false,
        cvor: false,
        resume: false,
        articlesOfIncorporation: false,
        directDeposit: false,
      },
      payrateType: PAYRATE_TYPES[0], // "Hourly" in every language: the stored value is the English one
      preferredPaymentMethod: DEFAULT_POSITION_PAYMENT_METHOD,
      terms: DEFAULT_POSITION_TERMS,
      isSubcategoryForm: defaultSubcategory,
      subcategoryPosition: [],
      subcategoryPositionDetails: [],
    },
    mode: "onBlur",
  });
  const { control, formState, handleSubmit, reset, watch } = methods;
  const { isDirty } = formState;
  const {
    fields: subcategoryDetailFields,
    replace: replaceSubcategoryDetails,
  } = useFieldArray({ control, name: "subcategoryPositionDetails" });
  const watchedSubcategoryPosition = watch("subcategoryPosition");
  const watchedSubcategoryDetails = watch("subcategoryPositionDetails");
  const { clients, clientLoading, clientOptions, copyFromClientOptions } =
    usePositionClients({ t, setError });
  const {
    copyFromClientId,
    setCopyFromClientId,
    copyFromPositionOptions,
    copyFromPositionsLoading,
    copyFromPositionLoading,
    copyFromSelectedPosition,
    setCopyFromSelectedPosition,
    setCopyFromPositions,
    handleCopyFromPositionSelect,
  } = useCopyFromPosition({
    isSubcategory,
    methods,
    setError,
    setHasUnsavedChanges,
    t,
  });
  usePositionRateCalculations(methods);

  return {
    titleOptions,
    subcategoryPositionDropdownOptions,
    employmentTermOptions,
    employmentTypeOptions,
    positionCategoryOptions,
    experienceOptions,
    payrateTypeOptions,
    id,
    methods,
    control,
    formState,
    handleSubmit,
    reset,
    watch,
    isDirty,
    subcategoryDetailFields,
    replaceSubcategoryDetails,
    watchedSubcategoryPosition,
    watchedSubcategoryDetails,
    clients,
    clientLoading,
    clientOptions,
    copyFromClientOptions,
    copyFromClientId,
    setCopyFromClientId,
    copyFromPositionOptions,
    copyFromPositionsLoading,
    copyFromPositionLoading,
    copyFromSelectedPosition,
    setCopyFromSelectedPosition,
    setCopyFromPositions,
    handleCopyFromPositionSelect,
  };
}
