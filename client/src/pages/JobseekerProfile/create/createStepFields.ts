export function createStepFields() {
  // Add this function to control which validation errors are shown
  const getStepFields = (step: number): string[] => {
    switch (step) {
      case 1:
        return [
          "firstName",
          "lastName",
          "dob",
          "email",
          "billingEmail",
          "mobile",
          "licenseNumber",
          "passportNumber",
          "sinNumber",
          "sinExpiry",
          "workPermitUci",
          "workPermitExpiry",
          "businessNumber",
          "corporationName",
        ];
      case 2:
        return ["street", "city", "province", "postalCode"];
      case 3:
        return [
          "licenseType",
          "experience",
          "availability",
          "manualDriving",
          "workPreference",
          "bio",
          "weekendAvailability",
        ];
      case 4:
        return [
          "payrateType",
          "billRate",
          "payRate",
          "paymentMethod",
          "hstGst",
          "cashDeduction",
          "sinPayrollHoursCap",
          "overtimeEnabled",
          "overtimeHours",
          "overtimeBillRate",
          "overtimePayRate",
        ];
      case 5:
        return ["documents"];
      default:
        return [];
    }
  };

  return { getStepFields };
}
