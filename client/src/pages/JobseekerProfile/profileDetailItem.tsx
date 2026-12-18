/**
 * One label and its value on the account-created page and the success page: a missing value is the "not available" text, a
 * yes or no is its word. Written twice before R-9b (inbox 179); the words come in already translated.
 */
export function renderProfileDetailItem(
  label: string,
  value: string | number | boolean | null | undefined,
  words: { na: string; yes: string; no: string }
) {
  const displayValue =
    value === null || value === undefined || value === ""
      ? words.na
      : typeof value === "boolean"
        ? value
          ? words.yes
          : words.no
        : value;
  return (
    <div className="detail-item">
      <p className="detail-label">{label}</p>
      <p className="detail-value">{displayValue}</p>
    </div>
  );
}
