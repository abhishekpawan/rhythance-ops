import { PAYRATE_TYPES } from "../constants/formOptions";

/**
 * The pay rate type as the page's language writes it. The value stored and sent is the English one ("Hourly"), whatever
 * the language of the page (inbox 135); a value that is not one of the five (an old row, a typed one) is shown as it is.
 */
export function payrateTypeLabel(
  value: string | null | undefined,
  t: (key: string) => string
): string {
  if (!value) return "";
  return (PAYRATE_TYPES as readonly string[]).includes(value)
    ? t(`positionCreate.payrateTypes.${value.toLowerCase()}`)
    : value;
}

/** The options a position is described with, as a stored English value -> the key of its text in the locale files. */
const POSITION_OPTION_KEYS: Record<string, string> = {
  Permanent: "positionCreate.optionLabels.permanent",
  Contract: "positionCreate.optionLabels.contract",
  Temporary: "positionCreate.optionLabels.temporary",
  "Full-time": "positionCreate.optionLabels.fullTime",
  "Part-time": "positionCreate.optionLabels.partTime",
  Casual: "positionCreate.optionLabels.casual",
  Driver: "positionCreate.optionLabels.driver",
  Warehouse: "positionCreate.optionLabels.warehouse",
  Forklifter: "positionCreate.optionLabels.forklifter",
  Office: "positionCreate.optionLabels.office",
  Management: "positionCreate.optionLabels.management",
  Sales: "positionCreate.optionLabels.sales",
  Technician: "positionCreate.optionLabels.technician",
  Other: "positionCreate.optionLabels.other",
  "0-6 Months": "positionCreate.optionLabels.months06",
  "6-12 Months": "positionCreate.optionLabels.months612",
  "1-2 Years": "positionCreate.optionLabels.years12",
  "2-3 Years": "positionCreate.optionLabels.years23",
  "3-4 Years": "positionCreate.optionLabels.years34",
  "4-5 Years": "positionCreate.optionLabels.years45",
  "5+ Years": "positionCreate.optionLabels.years5Plus",
  None: "positionManagement.none",
  "N/A": "positionManagement.nA",
  "Direct Deposit": "positionCreate.selectOptions.directDeposit",
  Cheque: "positionCreate.selectOptions.cheque",
  "Wire Transfer": "positionCreate.selectOptions.wireTransfer",
  "Due on Receipt": "positionCreate.selectOptions.dueOnReceipt",
  "Net 15": "positionCreate.selectOptions.net15",
  "Net 22": "positionCreate.selectOptions.net22",
  "Net 30": "positionCreate.selectOptions.net30",
  "Net 45": "positionCreate.selectOptions.net45",
  "Net 60": "positionCreate.selectOptions.net60",
  "Net 65": "positionCreate.selectOptions.net65",
  "Net 90": "positionCreate.selectOptions.net90",
};

/**
 * An option of a position (employment term and type, category, experience, payment method, terms) as the page's language
 * writes it. The value stored and sent stays the English one; a value without a text of its own is shown as it is.
 */
export function positionOptionLabel(
  value: string | null | undefined,
  t: (key: string) => string
): string {
  if (!value) return "";
  const key = POSITION_OPTION_KEYS[value];
  return key ? t(key) : value;
}

/** The ten documents a position can require, in the order of the form. */
export const POSITION_DOCUMENT_KEYS = [
  "license",
  "driverAbstract",
  "tdgCertificate",
  "sin",
  "immigrationStatus",
  "passport",
  "cvor",
  "resume",
  "articlesOfIncorporation",
  "directDeposit",
] as const;

/** The documents a position requires, by name, in the page's language ("" when none is required). */
export function documentsRequiredLabel(
  documents: object,
  t: (key: string) => string
): string {
  return Object.entries(documents)
    .filter(([, isRequired]) => isRequired)
    .map(([doc]) =>
      (POSITION_DOCUMENT_KEYS as readonly string[]).includes(doc)
        ? t(`positionManagement.documentNames.${doc}`)
        : doc.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())
    )
    .join(", ");
}

export interface PositionDisplayFields {
  title?: string | null;
  isSubcategory?: boolean | null;
  is_subcategory?: boolean | null;
  subcategoryPosition?: string[] | string | null;
  subcategory_position?: string[] | string | null;
}

function cleanSubcategoryLabel(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
}

function normalizeStringSubcategoryPositionValues(value: string): string[] {
  const trimmed = value.trim();

  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      return normalizeSubcategoryPositionArray(JSON.parse(trimmed));
    } catch {
      // Fall through to comma splitting below.
    }
  }

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map(cleanSubcategoryLabel)
      .filter((item) => item.length > 0);
  }

  return trimmed
    .split(",")
    .map(cleanSubcategoryLabel)
    .filter((item) => item.length > 0);
}

export function normalizeSubcategoryPositionArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) =>
        typeof item === "string"
          ? normalizeStringSubcategoryPositionValues(item)
          : [cleanSubcategoryLabel(item)]
      )
      .filter((item) => item.length > 0);
  }

  if (typeof value === "string") {
    return normalizeStringSubcategoryPositionValues(value);
  }

  return [];
}

export function getPositionDisplayTitle(
  position: PositionDisplayFields,
  fallbackTitle = "Unknown Position",
  subcategoryWord = "Subcategory"
): string {
  const title = position.title?.trim() || fallbackTitle;
  const isSubcategory =
    position.isSubcategory === true || position.is_subcategory === true;
  const subcategoryLabels = normalizeSubcategoryPositionArray(
    position.subcategoryPosition ?? position.subcategory_position
  );

  if (!isSubcategory || subcategoryLabels.length === 0) {
    return title;
  }

  return `${title} - (${subcategoryWord} - ${subcategoryLabels.join(", ")})`;
}

/** Same sublabel pattern as Position Matching position dropdown (pay | # | category | location). */
export function positionMatchingStyleDropdownSublabel(
  position: {
    regularPayRate?: string | null;
    positionNumber?: string | null;
    positionCategory?: string | null;
    city?: string | null;
    province?: string | null;
  },
  t: (key: string) => string
): string {
  const pay = (
    Number.parseFloat(String(position.regularPayRate || "0")) || 0
  ).toFixed(2);
  return `${t("positionMatching.payRateLabel")}: $${pay} | ${
    position.positionNumber || t("positionMatching.notSpecified")
  } | ${position.positionCategory || t("positionMatching.notSpecified")} | ${
    position.city || t("positionMatching.unknownCity")
  }, ${position.province || t("positionMatching.unknownProvince")}`;
}
