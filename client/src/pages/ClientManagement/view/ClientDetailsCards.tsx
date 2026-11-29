import type { createViewRenderers } from "./createViewRenderers";
import type { createValueHelpers } from "./createValueHelpers";
import type { useClientViewState } from "./useClientViewState";

export function ClientDetailsCards(
  props: Pick<
    ReturnType<typeof createViewRenderers>,
    "renderDetailItem" | "renderWebsiteItem"
  > &
    Pick<ReturnType<typeof createValueHelpers>, "getFieldValue"> & {
      client: NonNullable<ReturnType<typeof useClientViewState>["client"]>;
    }
) {
  const { client, getFieldValue, renderDetailItem, renderWebsiteItem } = props;
  return (
    <>
      <div className="personal-details-section section-card">
        <h2 className="section-title">Company Information</h2>
        <div className="detail-group">
          {renderDetailItem(
            "Company Name",
            getFieldValue(client, "companyName")
          )}
          {renderDetailItem(
            "Billing Name",
            getFieldValue(client, "billingName")
          )}
          {renderDetailItem("Short Code", getFieldValue(client, "shortCode"))}
          {renderDetailItem("List Name", getFieldValue(client, "listName"))}
          {renderWebsiteItem("Website", getFieldValue(client, "website"))}
          {renderDetailItem(
            "Client Manager",
            getFieldValue(client, "clientManager")
          )}
          {renderDetailItem(
            "Sales Person",
            getFieldValue(client, "salesPerson")
          )}
          {renderDetailItem(
            "Accounting Person",
            getFieldValue(client, "accountingPerson")
          )}
          {renderDetailItem(
            "Accounting Manager",
            getFieldValue(client, "accountingManager")
          )}
          {renderDetailItem(
            "Client Representative",
            getFieldValue(client, "clientRep")
          )}
          {renderDetailItem(
            "Merge Invoice",
            getFieldValue(client, "mergeInvoice")
          )}
          {renderDetailItem("Currency", getFieldValue(client, "currency"))}
          {renderDetailItem(
            "Work Province",
            getFieldValue(client, "workProvince")
          )}
          {renderDetailItem("WSIB Code", getFieldValue(client, "wsibCode"))}
        </div>
      </div>

      <div className="contact-section section-card">
        <h2 className="section-title">Primary Contact</h2>
        <div className="detail-group">
          {renderDetailItem(
            "Contact Person",
            getFieldValue(client, "contactPersonName1")
          )}
          {renderDetailItem(
            "Email Address",
            getFieldValue(client, "emailAddress1")
          )}
          {renderDetailItem("Mobile", getFieldValue(client, "mobile1"))}
          {renderDetailItem("Address", getFieldValue(client, "streetAddress1"))}
          {renderDetailItem("City", getFieldValue(client, "city1"))}
          {renderDetailItem("Province", getFieldValue(client, "province1"))}
          {renderDetailItem(
            "Postal Code",
            getFieldValue(client, "postalCode1")
          )}
        </div>
      </div>

      <div className="contact-section section-card">
        <h2 className="section-title">Secondary Contact</h2>
        <div className="detail-group">
          {renderDetailItem(
            "Contact Person",
            getFieldValue(client, "contactPersonName2")
          )}
          {renderDetailItem(
            "Email Address",
            getFieldValue(client, "emailAddress2")
          )}
          {renderDetailItem("Mobile", getFieldValue(client, "mobile2"))}
          {renderDetailItem(
            "CC on Invoices",
            getFieldValue(client, "invoiceCc2")
          )}
          {renderDetailItem("Address", getFieldValue(client, "streetAddress2"))}
          {renderDetailItem("City", getFieldValue(client, "city2"))}
          {renderDetailItem("Province", getFieldValue(client, "province2"))}
          {renderDetailItem(
            "Postal Code",
            getFieldValue(client, "postalCode2")
          )}
        </div>
      </div>

      <div className="contact-section section-card">
        <h2 className="section-title">Tertiary Contact</h2>
        <div className="detail-group">
          {renderDetailItem(
            "Contact Person",
            getFieldValue(client, "contactPersonName3")
          )}
          {renderDetailItem(
            "Email Address",
            getFieldValue(client, "emailAddress3")
          )}
          {renderDetailItem("Mobile", getFieldValue(client, "mobile3"))}
          {renderDetailItem(
            "CC on Invoices",
            getFieldValue(client, "invoiceCc3")
          )}
          {renderDetailItem("Address", getFieldValue(client, "streetAddress3"))}
          {renderDetailItem("City", getFieldValue(client, "city3"))}
          {renderDetailItem("Province", getFieldValue(client, "province3"))}
          {renderDetailItem(
            "Postal Code",
            getFieldValue(client, "postalCode3")
          )}
        </div>
      </div>

      <div className="department-section section-card">
        <h2 className="section-title">Department Information</h2>
        <div className="detail-group">
          {renderDetailItem(
            "Dispatch Department Email",
            getFieldValue(client, "dispatchDeptEmail")
          )}
          {renderDetailItem(
            "CC Dispatch on Invoices",
            getFieldValue(client, "invoiceCcDispatch")
          )}
          {renderDetailItem(
            "Accounts Department Email",
            getFieldValue(client, "accountsDeptEmail")
          )}
          {renderDetailItem(
            "CC Accounts on Invoices",
            getFieldValue(client, "invoiceCcAccounts")
          )}
          {renderDetailItem(
            "Invoice Language",
            getFieldValue(client, "invoiceLanguage")
          )}
        </div>
      </div>

      <div className="payment-section section-card">
        <h2 className="section-title">Payment & Billing</h2>
        <div className="detail-group">
          {renderDetailItem(
            "Preferred Payment Method",
            getFieldValue(client, "preferredPaymentMethod")
          )}
          {renderDetailItem("Terms", getFieldValue(client, "terms"))}
          {renderDetailItem("Pay Cycle", getFieldValue(client, "payCycle"))}
          {renderDetailItem(
            "Credit Limit",
            getFieldValue(client, "creditLimit")
          )}
          {renderDetailItem("Notes", getFieldValue(client, "notes"))}
        </div>
      </div>
    </>
  );
}
