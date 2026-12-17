// The create/edit page's own types and two small constants (moved out of ProfileCreate.tsx unchanged, R-9s; only `export` added).

// Interface for ProfileCreate props
export interface ProfileCreateProps {
  isEditMode?: boolean;
  isDraftEditMode?: boolean;
  isNewForm?: boolean; // Add new prop to indicate creating a fresh form
}

export type CreateSubmissionStage = "documents" | "account" | "profile";

export type CreateSubmissionOverlayState =
  | {
      mode: "idle";
      activeStage: CreateSubmissionStage;
    }
  | {
      mode: "progress";
      activeStage: CreateSubmissionStage;
    }
  | {
      mode: "success";
      activeStage: CreateSubmissionStage;
    };

export const createSubmissionStageOrder: CreateSubmissionStage[] = [
  "documents",
  "account",
  "profile",
];

export const delay = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
