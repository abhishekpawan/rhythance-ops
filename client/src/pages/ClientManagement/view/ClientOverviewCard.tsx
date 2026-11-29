import { Building } from "lucide-react";
import type { createViewData } from "./createViewData";
import type { useClientViewState } from "./useClientViewState";
import type { createViewRenderers } from "./createViewRenderers";
import type { createValueHelpers } from "./createValueHelpers";

export function ClientOverviewCard(
  props: Pick<ReturnType<typeof createViewData>, "companyName"> & {
    client: NonNullable<ReturnType<typeof useClientViewState>["client"]>;
  } & Pick<ReturnType<typeof createViewRenderers>, "renderDetailItem"> &
    Pick<ReturnType<typeof createValueHelpers>, "getFieldValue" | "formatDate">
) {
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
                  Inactive
                </span>
              )}
            </h1>
            {renderDetailItem(
              "Billing Name",
              getFieldValue(client, "billingName")
            )}
            {renderDetailItem("Short Code", getFieldValue(client, "shortCode"))}
            {renderDetailItem(
              "Created",
              formatDate(getFieldValue(client, "createdAt"))
            )}
            {renderDetailItem(
              "Last Updated",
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
