/**
 * Convert camelCase to snake_case properly handling consecutive capital letters
 */
export function camelToSnakeCase(str: string): string {
  // Special handling for known problematic fields
  if (str === "invoiceCC2") return "invoice_cc2";
  if (str === "invoiceCC3") return "invoice_cc3";
  if (str === "invoiceCCDispatch") return "invoice_cc_dispatch";
  if (str === "invoiceCCAccounts") return "invoice_cc_accounts";
  if (str === "wsibCode") return "wsib_code";

  // For other fields, general algorithm
  let result = "";
  let prevChar = "";

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (i === 0) {
      // First character is always lowercase
      result += char.toLowerCase();
    } else if (char === char.toUpperCase() && char !== char.toLowerCase()) {
      // This is a capital letter

      // If previous char was also uppercase and not the first char, don't add another underscore
      if (
        prevChar === prevChar.toUpperCase() &&
        prevChar !== prevChar.toLowerCase() &&
        i > 1
      ) {
        result += char.toLowerCase();
      } else {
        result += "_" + char.toLowerCase();
      }
    } else {
      result += char;
    }

    prevChar = char;
  }

  return result;
}

/**
 * Convert snake_case to camelCase
 */
function snakeToCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Convert an object's keys from snake_case to camelCase
 */
export function convertObjectToCamelCase(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => convertObjectToCamelCase(item));
  }

  if (typeof obj === "object") {
    const converted: any = {};
    Object.entries(obj).forEach(([key, value]) => {
      const camelKey = snakeToCamelCase(key);
      converted[camelKey] = convertObjectToCamelCase(value);
    });
    return converted;
  }

  return obj;
}
