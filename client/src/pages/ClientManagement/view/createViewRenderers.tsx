import type { createValueHelpers } from "./createValueHelpers";
import type { useClientViewHooks } from "./useClientViewHooks";

export function createViewRenderers(
  ctx: ReturnType<typeof createValueHelpers> &
    Pick<ReturnType<typeof useClientViewHooks>, "t">
) {
  const { decodeHtmlEntities, t } = ctx;
  // Skeleton card component for consent records
  const SkeletonCard = () => (
    <div className="jsp-consent-card">
      <div className="jsp-consent-header">
        <div className="jsp-consent-title-section">
          <div
            className="jsp-consent-title skeleton-text"
            style={{ width: "60%", height: "16px" }}
          ></div>
          <div
            className="jsp-consent-code skeleton-text"
            style={{ width: "80px", height: "12px", marginTop: "4px" }}
          ></div>
        </div>
        <div
          className="jsp-status-badge skeleton-text"
          style={{ width: "70px", height: "20px" }}
        ></div>
      </div>
      <div className="jsp-consent-details">
        {[1, 2, 3].map((i) => (
          <div key={i} className="jsp-detail-row">
            <div
              className="skeleton-icon"
              style={{ width: "16px", height: "16px" }}
            ></div>
            <div
              className="skeleton-text"
              style={{ width: "150px", height: "14px" }}
            ></div>
          </div>
        ))}
      </div>
      <div className="jsp-consent-actions">
        <div
          className="skeleton-text"
          style={{ width: "140px", height: "32px", borderRadius: "6px" }}
        ></div>
      </div>
    </div>
  );

  const renderDetailItem = (
    label: string,
    value?: string | number | boolean | null
  ) => {
    const displayValue =
      value === null || value === undefined || value === ""
        ? t("common.notAvailable")
        : typeof value === "boolean"
          ? value
            ? t("common.yes")
            : t("common.no")
          : value;

    return (
      <div className="detail-item">
        <p className="detail-label">{label}:</p>
        <p className="detail-value">{displayValue}</p>
      </div>
    );
  };

  // Special renderer for website URLs
  const renderWebsiteItem = (
    label: string,
    value?: string | number | boolean | null
  ) => {
    if (!value || value === "") {
      return (
        <div className="detail-item">
          <p className="detail-label">{label}:</p>
          <p className="detail-value">{t("common.notAvailable")}</p>
        </div>
      );
    }

    const decodedUrl =
      typeof value === "string" ? decodeHtmlEntities(value) : String(value);

    // Check if URL has protocol, if not add https://
    let linkUrl = decodedUrl;
    if (decodedUrl && !decodedUrl.match(/^https?:\/\//)) {
      linkUrl = `https://${decodedUrl}`;
    }

    return (
      <div className="detail-item">
        <p className="detail-label">{label}:</p>
        <p className="detail-value">
          <a
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#0066cc", textDecoration: "underline" }}
          >
            {decodedUrl}
          </a>
        </p>
      </div>
    );
  };

  return { SkeletonCard, renderDetailItem, renderWebsiteItem };
}
