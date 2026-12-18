// The columns a save of the Create Profile form's draft writes, for the staff routes (POST and PUT /api/jobseekers/drafts)
// and for a jobseeker's own draft (PUT /api/profile/draft): the same six columns on a change and the same nine on a new
// row (written four times before R-9b, inbox 179). `now` is one ISO time stamp for every column that holds a time.

/** The form's data, the step it was left at and the address, as the draft stores them, written by `userId`. */
export function draftChangeColumns(
  userId: string | undefined,
  draftData: unknown,
  currentStep: number,
  email: string | null,
  now: string
) {
  return {
    form_data: draftData,
    last_updated: now,
    current_step: currentStep,
    email,
    updated_at: now,
    updated_by_user_id: userId,
  };
}

/** The columns of a new draft of `userId`, made by `userId`. */
export function draftNewColumns(
  userId: string | undefined,
  draftData: unknown,
  currentStep: number,
  email: string | null,
  now: string
) {
  return {
    user_id: userId,
    ...draftChangeColumns(userId, draftData, currentStep, email, now),
    created_at: now,
    created_by_user_id: userId,
  };
}
