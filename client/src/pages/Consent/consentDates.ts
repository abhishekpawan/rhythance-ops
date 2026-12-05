/**
 * The date format of the public consent pages (the signing page and the jobseeker's onboarding page): the long
 * English form with the time, for example "November 1, 2026 at 10:00 AM"; a text that is not a date is shown as it is.
 */
export function createConsentSigningFormat() {
  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  return { formatDate };
}
