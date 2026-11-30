import { useCallback } from "react";
import { getClients } from "../../../services/api/client";
import { ClientOption, JobseekerOption } from "./consentCreateTypes";
import { getJobseekerProfiles } from "../../../services/api/jobseeker";
import type { useConsentCreateState } from "./useConsentCreateState";

export function useConsentRecipientsFetch(
  ctx: ReturnType<typeof useConsentCreateState>
) {
  const {
    setAvailableRecipients,
    setError,
    setLoadingRecipients,
    step1Data,
    t,
  } = ctx;
  const fetchRecipients = useCallback(async () => {
    if (!step1Data.recipientType) return;

    setLoadingRecipients(true);
    try {
      if (step1Data.recipientType === "client") {
        // Fetch all clients using existing API
        const response = await getClients({
          page: 1,
          limit: 1000,
          searchTerm: "",
          companyNameFilter: "",
          shortCodeFilter: "",
          listNameFilter: "",
          contactFilter: "",
          emailFilter: "",
          mobileFilter: "",
          paymentMethodFilter: "",
          paymentCycleFilter: "",
        });

        // Transform to ClientOption format
        const clients: ClientOption[] = response.clients.map((client) => ({
          id: client.id as string,
          companyName: client.companyName || t("consent.common.unknownCompany"),
          emailAddress1: client.emailAddress1 || "",
          contactPersonName1: client.contactPersonName1 || "",
        }));

        setAvailableRecipients(clients);
      } else {
        // Fetch all verified jobseekers using existing API
        const response = await getJobseekerProfiles({
          page: 1,
          limit: 1000,
          search: "",
          nameFilter: "",
          emailFilter: "",
          phoneFilter: "",
          locationFilter: "",
          employeeIdFilter: "",
          experienceFilter: "all",
          statusFilter: "verified",
          dateFilter: "",
        });

        // Transform to JobseekerOption format
        const jobseekers: JobseekerOption[] = response.profiles.map(
          (profile) => {
            const nameParts = profile.name?.split(" ") || ["", ""];
            return {
              id: profile.id,
              firstName: nameParts[0] || "",
              lastName: nameParts.slice(1).join(" ") || "",
              email: profile.email,
              phoneNumber: profile.phoneNumber || "",
            };
          }
        );

        setAvailableRecipients(jobseekers);
      }
    } catch (err) {
      console.error("Error fetching recipients:", err);
      setError(t("consent.create.messages.failedToFetchRecipients"));
    } finally {
      setLoadingRecipients(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [step1Data.recipientType, t]);

  return { fetchRecipients };
}
