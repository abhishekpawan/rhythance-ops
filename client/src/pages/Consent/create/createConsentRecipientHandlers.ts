import { ClientOption, JobseekerOption } from "./consentCreateTypes";
import type { useConsentCreateState } from "./useConsentCreateState";

export function createConsentRecipientHandlers(
  ctx: ReturnType<typeof useConsentCreateState>
) {
  const { availableRecipients, recipientSearch, setStep3Data, step3Data } = ctx;
  const handleRecipientSelect = (recipient: ClientOption | JobseekerOption) => {
    const isAlreadySelected = step3Data.selectedRecipients.some(
      (r) => r.id === recipient.id
    );

    if (!isAlreadySelected) {
      setStep3Data((prev) => ({
        ...prev,
        selectedRecipients: [...prev.selectedRecipients, recipient],
      }));
    }
  };

  const handleRecipientRemove = (recipientId: string) => {
    setStep3Data((prev) => ({
      ...prev,
      selectedRecipients: prev.selectedRecipients.filter(
        (r) => r.id !== recipientId
      ),
    }));
  };

  const handleSelectAll = () => {
    // Select all filtered recipients
    const recipientsToAdd = filteredRecipients.filter(
      (recipient) =>
        !step3Data.selectedRecipients.some(
          (selected) => selected.id === recipient.id
        )
    );

    setStep3Data((prev) => ({
      ...prev,
      selectedRecipients: [...prev.selectedRecipients, ...recipientsToAdd],
    }));
  };

  const handleUnselectAll = () => {
    // Unselect all filtered recipients
    const filteredIds = filteredRecipients.map((r) => r.id);
    setStep3Data((prev) => ({
      ...prev,
      selectedRecipients: prev.selectedRecipients.filter(
        (r) => !filteredIds.includes(r.id)
      ),
    }));
  };

  const getRecipientDisplayName = (
    recipient: ClientOption | JobseekerOption
  ): string => {
    if ("companyName" in recipient) {
      return recipient.companyName;
    } else {
      return `${recipient.firstName} ${recipient.lastName}`;
    }
  };

  const getRecipientDisplayEmail = (
    recipient: ClientOption | JobseekerOption
  ): string => {
    if ("emailAddress1" in recipient) {
      return recipient.emailAddress1;
    } else {
      return recipient.email;
    }
  };

  // Filter recipients based on search term
  const filteredRecipients = availableRecipients.filter((recipient) => {
    if (!recipientSearch) return true;

    const searchLower = recipientSearch.toLowerCase();
    const name = getRecipientDisplayName(recipient).toLowerCase();
    const email = getRecipientDisplayEmail(recipient).toLowerCase();

    return name.includes(searchLower) || email.includes(searchLower);
  });

  const areAllSelected =
    filteredRecipients.length > 0 &&
    filteredRecipients.every((recipient) =>
      step3Data.selectedRecipients.some(
        (selected) => selected.id === recipient.id
      )
    );

  return {
    handleRecipientSelect,
    handleRecipientRemove,
    handleSelectAll,
    handleUnselectAll,
    getRecipientDisplayName,
    getRecipientDisplayEmail,
    filteredRecipients,
    areAllSelected,
  };
}
