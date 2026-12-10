import { CopyFromPositionCard } from "../components/CopyFromPositionCard";
import type { usePositionCreateProps } from "./usePositionCreateProps";
import type { usePositionCreateForm } from "./usePositionCreateForm";

export function PositionCreateCopyFrom(
  props: Pick<
    ReturnType<typeof usePositionCreateProps>,
    "isEditMode" | "isEditDraftMode"
  > &
    Pick<
      ReturnType<typeof usePositionCreateForm>,
      | "copyFromClientOptions"
      | "copyFromClientId"
      | "copyFromPositionOptions"
      | "copyFromPositionsLoading"
      | "copyFromPositionLoading"
      | "copyFromSelectedPosition"
      | "setCopyFromClientId"
      | "setCopyFromSelectedPosition"
      | "setCopyFromPositions"
      | "handleCopyFromPositionSelect"
    >
) {
  const {
    copyFromClientId,
    copyFromClientOptions,
    copyFromPositionLoading,
    copyFromPositionOptions,
    copyFromPositionsLoading,
    copyFromSelectedPosition,
    handleCopyFromPositionSelect,
    isEditDraftMode,
    isEditMode,
    setCopyFromClientId,
    setCopyFromPositions,
    setCopyFromSelectedPosition,
  } = props;
  return (
    <>
      {!isEditMode && !isEditDraftMode && (
        <CopyFromPositionCard
          copyFromClientOptions={copyFromClientOptions}
          copyFromClientId={copyFromClientId}
          copyFromPositionOptions={copyFromPositionOptions}
          copyFromPositionsLoading={copyFromPositionsLoading}
          copyFromPositionLoading={copyFromPositionLoading}
          copyFromSelectedPosition={copyFromSelectedPosition}
          onClientSelect={(option) => {
            if (Array.isArray(option)) return;
            setCopyFromClientId((option?.value as string) || null);
            setCopyFromSelectedPosition(null);
          }}
          onClientClear={() => {
            setCopyFromClientId(null);
            setCopyFromPositions([]);
            setCopyFromSelectedPosition(null);
          }}
          onPositionSelect={handleCopyFromPositionSelect}
          onPositionClear={() => setCopyFromSelectedPosition(null)}
        />
      )}
    </>
  );
}
