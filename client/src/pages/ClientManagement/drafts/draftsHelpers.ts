// Format date utility function
export const formatDate = (
  dateString: string | undefined,
  notAvailable: string
) => {
  if (!dateString) return notAvailable;
  return new Date(dateString).toLocaleString();
};
