import type { createViewRenderers } from "./createViewRenderers";
import type { createValueHelpers } from "./createValueHelpers";
import type { useClientViewState } from "./useClientViewState";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientDetailsCards(
  props: Pick<
    ReturnType<typeof createViewRenderers>,
    "renderDetailItem" | "renderWebsiteItem"
  > &
    Pick<ReturnType<typeof createValueHelpers>, "getFieldValue"> & {
      client: NonNullable<ReturnType<typeof useClientViewState>["client"]>;
    }
) {
  const { t } = useLanguage();
  const { client, getFieldValue, renderDetailItem, renderWebsiteItem } = props;
  return (
    <>
      <div className="personal-details-section section-card">
        <h2 className="section-title">
          {t("clientManagement.view.sections.companyInformation")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("clientManagement.view.labels.companyName"),
            getFieldValue(client, "companyName")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.billingName"),
            getFieldValue(client, "billingName")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.shortCode"),
            getFieldValue(client, "shortCode")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.listName"),
            getFieldValue(client, "listName")
          )}
          {renderWebsiteItem(
            t("clientManagement.view.labels.website"),
            getFieldValue(client, "website")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.clientManager"),
            getFieldValue(client, "clientManager")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.salesPerson"),
            getFieldValue(client, "salesPerson")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.accountingPerson"),
            getFieldValue(client, "accountingPerson")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.accountingManager"),
            getFieldValue(client, "accountingManager")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.clientRepresentative"),
            getFieldValue(client, "clientRep")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.mergeInvoice"),
            getFieldValue(client, "mergeInvoice")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.currency"),
            getFieldValue(client, "currency")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.workProvince"),
            getFieldValue(client, "workProvince")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.wsibCode"),
            getFieldValue(client, "wsibCode")
          )}
        </div>
      </div>

      <div className="contact-section section-card">
        <h2 className="section-title">
          {t("clientManagement.view.sections.primaryContact")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("clientManagement.view.labels.contactPerson"),
            getFieldValue(client, "contactPersonName1")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.emailAddress"),
            getFieldValue(client, "emailAddress1")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.mobile"),
            getFieldValue(client, "mobile1")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.address"),
            getFieldValue(client, "streetAddress1")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.city"),
            getFieldValue(client, "city1")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.province"),
            getFieldValue(client, "province1")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.postalCode"),
            getFieldValue(client, "postalCode1")
          )}
        </div>
      </div>

      <div className="contact-section section-card">
        <h2 className="section-title">
          {t("clientManagement.view.sections.secondaryContact")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("clientManagement.view.labels.contactPerson"),
            getFieldValue(client, "contactPersonName2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.emailAddress"),
            getFieldValue(client, "emailAddress2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.mobile"),
            getFieldValue(client, "mobile2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.ccOnInvoices"),
            getFieldValue(client, "invoiceCc2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.address"),
            getFieldValue(client, "streetAddress2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.city"),
            getFieldValue(client, "city2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.province"),
            getFieldValue(client, "province2")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.postalCode"),
            getFieldValue(client, "postalCode2")
          )}
        </div>
      </div>

      <div className="contact-section section-card">
        <h2 className="section-title">
          {t("clientManagement.view.sections.tertiaryContact")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("clientManagement.view.labels.contactPerson"),
            getFieldValue(client, "contactPersonName3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.emailAddress"),
            getFieldValue(client, "emailAddress3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.mobile"),
            getFieldValue(client, "mobile3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.ccOnInvoices"),
            getFieldValue(client, "invoiceCc3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.address"),
            getFieldValue(client, "streetAddress3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.city"),
            getFieldValue(client, "city3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.province"),
            getFieldValue(client, "province3")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.postalCode"),
            getFieldValue(client, "postalCode3")
          )}
        </div>
      </div>

      <div className="department-section section-card">
        <h2 className="section-title">
          {t("clientManagement.view.sections.departmentInformation")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("clientManagement.view.labels.dispatchDeptEmail"),
            getFieldValue(client, "dispatchDeptEmail")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.ccDispatch"),
            getFieldValue(client, "invoiceCcDispatch")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.accountsDeptEmail"),
            getFieldValue(client, "accountsDeptEmail")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.ccAccounts"),
            getFieldValue(client, "invoiceCcAccounts")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.invoiceLanguage"),
            getFieldValue(client, "invoiceLanguage")
          )}
        </div>
      </div>

      <div className="payment-section section-card">
        <h2 className="section-title">
          {t("clientManagement.view.sections.paymentBilling")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("clientManagement.view.labels.preferredPaymentMethod"),
            getFieldValue(client, "preferredPaymentMethod")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.terms"),
            getFieldValue(client, "terms")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.payCycle"),
            getFieldValue(client, "payCycle")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.creditLimit"),
            getFieldValue(client, "creditLimit")
          )}
          {renderDetailItem(
            t("clientManagement.view.labels.notes"),
            getFieldValue(client, "notes")
          )}
        </div>
      </div>
    </>
  );
}
