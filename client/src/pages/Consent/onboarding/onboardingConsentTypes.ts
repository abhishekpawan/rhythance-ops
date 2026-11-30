export interface OnboardingConsentData {
  status: string;
  token: string;
  completedAt?: string;
  consentedName?: string;
  document: {
    id: string;
    fileName: string;
    filePath: string;
    consentMode: string;
    version: number;
    createdAt: string;
  };
}
