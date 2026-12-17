// The next employee code (GS + 6 digits) of a verified jobseeker, from the highest code in use (moved out of
// routes/jobseekers.ts, R-9s). `existingCodes` is the answer of the "highest GS code" query: none, or one row.
export function nextEmployeeCode(
  existingCodes: Array<{ employee_id?: string | null }> | null
): string {
  let nextNumber = 1; // Default starting number

  if (existingCodes && existingCodes.length > 0) {
    const highestCode = existingCodes[0].employee_id;
    if (highestCode && highestCode.startsWith("GS")) {
      // Extract the numeric part and increment
      const numericPart = highestCode.substring(2); // Remove 'GS' prefix
      const currentNumber = parseInt(numericPart, 10);
      if (!isNaN(currentNumber)) {
        nextNumber = currentNumber + 1;
      }
    }
  }

  // Format the employee code as GS + 6-digit number (e.g., GS000001)
  return `GS${nextNumber.toString().padStart(6, "0")}`;
}
