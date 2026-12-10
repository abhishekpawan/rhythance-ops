export interface AssignedJobseeker {
  id: string;
  userId: string;
  name: string;
  email: string;
  mobile?: string;
  similarityScore?: number;
}
