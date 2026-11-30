export interface ConsentData {
  recordId: string;
  status: string;
  completedAt?: string;
  consentedName?: string;
  document: {
    id: string;
    fileName: string;
    filePath: string;
    version: number;
    createdAt: string;
  };
  entity: {
    name: string;
    email: string;
    type: string;
  };
}
