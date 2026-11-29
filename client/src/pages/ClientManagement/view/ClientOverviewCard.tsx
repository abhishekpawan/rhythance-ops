import { Building } from "lucide-react";
import type { createViewData } from "./createViewData";
import type { useClientViewState } from "./useClientViewState";
import type { createViewRenderers } from "./createViewRenderers";
import type { createValueHelpers } from "./createValueHelpers";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientOverviewCard(
  props: Pick<ReturnType<typeof createViewData>, "companyName"> & {
    client: NonNullable<ReturnType<typeof useClientViewState>["client"]>;
  } & Pick<ReturnType<typeof createViewRenderers>, "renderDetailItem"> &
    Pick<ReturnType<typeof createValueHelpers>, "getFieldValue" | "formatDate">
) {
  const { t } = useLanguage();
  const { client, companyName, formatDate, getFieldValue, renderDetailItem } =
    props;
  return (
    <>
      <div className="client-overview section-card">
        <div className="client-banner"></div>

        <div className="client-details">
          <div className="client-avatar">
            <Building size={40} />
          </div>
          <div className="client-info-header">
            <h1 className="client-name">
              {companyName}
              {client?.isInactive && (
                <span className="inactive-badge inactive-badge-lg">
                  {t("status.inactive")}
                </span>
              )}
            </h1>
            {renderDetailItem(
              t("clientManagement.view.labels.billingName"),
              getFieldValue(client, "billingName")
            )}
            {renderDetailItem(
              t("clientManagement.view.labels.shortCode"),
              getFieldValue(client, "shortCode")
            )}
            {renderDetailItem(
              t("clientManagement.view.labels.created"),
              formatDate(getFieldValue(client, "createdAt"))
            )}
            {renderDetailItem(
              t("clientManagement.view.labels.lastUpdated"),
              formatDate(
                getFieldValue(client, "updatedAt") ||
                  getFieldValue(client, "lastUpdated")
              )
            )}
          </div>
        </div>
      </div>
    </>
  );
}
