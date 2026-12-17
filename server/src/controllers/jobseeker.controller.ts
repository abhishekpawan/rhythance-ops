// The jobseeker endpoints, one file each (moved out of routes/jobseekers.ts; the router imports them from here).
export { listJobseekers } from "./jobseeker.list.js";
export { getJobseekerProfile } from "./jobseeker.read.js";
export { activateJobseeker } from "./jobseeker.activate.js";
export { updateJobseekerStatus } from "./jobseeker.status.js";
export { updateJobseekerProfile } from "./jobseeker.update.js";
export { deleteJobseekerProfile } from "./jobseeker.delete.js";
export { listJobseekerDrafts } from "./jobseeker.draftList.js";
export { getJobseekerDraft } from "./jobseeker.draftRead.js";
export { createJobseekerDraft } from "./jobseeker.draftCreate.js";
export { updateJobseekerDraft } from "./jobseeker.draftUpdate.js";
export { deleteJobseekerDraft } from "./jobseeker.draftDelete.js";
export { getPositionCandidates } from "./jobseeker.positionCandidates.js";
