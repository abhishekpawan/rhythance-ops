import { FormProvider } from "react-hook-form";
import { useLanguage } from "../../contexts/language/language-provider";
import "../../styles/pages/ClientManagement.css";
import "../../styles/components/form.css";
import "../../styles/components/header.css";
import { useClientDemoAutoFill } from "./create/useClientDemoAutoFill";
import type { ClientCreateProps } from "./create/clientCreateProps";
import { useClientCreateState } from "./create/useClientCreateState";
import { useClientCreateForm } from "./create/useClientCreateForm";
import { useClientDropdownOptionsLoader } from "./create/useClientDropdownOptionsLoader";
import { createClientStaticOptions } from "./create/createClientStaticOptions";
import { createClientHandlers } from "./create/createClientHandlers";
import { useClientCreateEffects } from "./create/useClientCreateEffects";
import { ClientCreateHeader } from "./create/ClientCreateHeader";
import { ClientLastSaved } from "./create/ClientLastSaved";
import { BasicDetailsIdentity } from "./create/BasicDetailsIdentity";
import { BasicDetailsPeople } from "./create/BasicDetailsPeople";
import { BasicDetailsSettings } from "./create/BasicDetailsSettings";
import { ContactPrimarySecondary } from "./create/ContactPrimarySecondary";
import { ContactAdditionalDepartment } from "./create/ContactAdditionalDepartment";
import { AddressPrimarySecondary } from "./create/AddressPrimarySecondary";
import { AddressAdditional } from "./create/AddressAdditional";
import { PaymentBillingFields } from "./create/PaymentBillingFields";
import { ClientFormNavigation } from "./create/ClientFormNavigation";
import { ExitConfirmationModal } from "./create/ExitConfirmationModal";

export function ClientCreate({
  isEditMode = false,
  isEditDraftMode = false,
}: ClientCreateProps) {
  const { t } = useLanguage();
  const r_useClientCreateState = useClientCreateState();
  const r_useClientCreateForm = useClientCreateForm();
  const r_useClientDropdownOptionsLoader = useClientDropdownOptionsLoader({
    ...r_useClientCreateState,
  });
  const r_createClientStaticOptions = createClientStaticOptions(t);
  const r_createClientHandlers = createClientHandlers({
    isEditMode,
    isEditDraftMode,
    t,
    ...r_useClientCreateState,
    ...r_useClientCreateForm,
  });
  const view1 = {
    ...r_useClientCreateState,
    ...r_useClientCreateForm,
    ...r_useClientDropdownOptionsLoader,
    ...r_createClientStaticOptions,
    ...r_createClientHandlers,
  };
  const {
    accountingManagerOptions,
    accountingPersonOptions,
    clientManagerOptions,
    clientRepresentativeOptions,
    handleFormSubmit,
    handleSubmit,
    methods,
    salesPersonOptions,
    setHasUnsavedChanges,
  } = view1;

  const demoAutoFillWidget = useClientDemoAutoFill({
    methods,
    setHasUnsavedChanges,
    clientManagerOptions,
    clientRepresentativeOptions,
    salesPersonOptions,
    accountingPersonOptions,
    accountingManagerOptions,
  }); // demo only

  const r_useClientCreateEffects = useClientCreateEffects({
    isEditMode,
    isEditDraftMode,
    ...r_useClientCreateForm,
    ...r_useClientCreateState,
    ...r_createClientHandlers,
    setHasUnsavedChanges,
  });
  const view = { ...view1, ...r_useClientCreateEffects };

  // Basic component structure - detailed form to be added
  return (
    <div className="page-container">
      {demoAutoFillWidget}
      <ClientCreateHeader
        error={view.error}
        handleCancel={view.handleCancel}
        handleSaveDraft={view.handleSaveDraft}
        hasUnsavedChanges={view.hasUnsavedChanges}
        isEditMode={isEditMode}
        pageTitle={view.pageTitle}
        saving={view.saving}
        success={view.success}
      />

      <div className="content-container">
        <ClientLastSaved isEditMode={isEditMode} lastSaved={view.lastSaved} />

        <FormProvider {...methods}>
          <form
            onSubmit={handleSubmit(handleFormSubmit)}
            className="client-form"
          >
            <div className="form-card">
              {/* Basic Details Section */}
              <div className="form-section">
                <h2>{t("clientForm.sections.basicDetails")}</h2>
                <BasicDetailsIdentity
                  getValues={view.getValues}
                  listNameOptions={view.listNameOptions}
                  methods={methods}
                  setValue={view.setValue}
                />

                <BasicDetailsPeople
                  accountingManagerOptions={accountingManagerOptions}
                  accountingPersonOptions={accountingPersonOptions}
                  clientManagerOptions={clientManagerOptions}
                  clientRepresentativeOptions={clientRepresentativeOptions}
                  getValues={view.getValues}
                  methods={methods}
                  salesPersonOptions={salesPersonOptions}
                  setValue={view.setValue}
                />

                <BasicDetailsSettings
                  currencyOptions={view.currencyOptions}
                  getValues={view.getValues}
                  methods={methods}
                  provinceOptions={view.provinceOptions}
                  setValue={view.setValue}
                />
              </div>

              {/* Contact Details Section */}
              <div className="form-section">
                <h2>{t("clientForm.sections.contactDetails")}</h2>

                <ContactPrimarySecondary methods={methods} />

                <ContactAdditionalDepartment
                  getValues={view.getValues}
                  invoiceLanguageOptions={view.invoiceLanguageOptions}
                  methods={methods}
                  setValue={view.setValue}
                />
              </div>

              {/* Address Details Section */}
              <div className="form-section">
                <h2>{t("clientForm.sections.addressDetails")}</h2>

                <AddressPrimarySecondary
                  getValues={view.getValues}
                  methods={methods}
                  provinceOptions={view.provinceOptions}
                  setValue={view.setValue}
                />

                <AddressAdditional
                  getValues={view.getValues}
                  methods={methods}
                  provinceOptions={view.provinceOptions}
                  setValue={view.setValue}
                />
              </div>

              {/* Payment & Billings Section */}
              <div className="form-section">
                <h2>{t("clientForm.sections.paymentBillings")}</h2>
                <PaymentBillingFields
                  getValues={view.getValues}
                  methods={methods}
                  payCycleOptions={view.payCycleOptions}
                  paymentMethodOptions={view.paymentMethodOptions}
                  paymentTermsOptions={view.paymentTermsOptions}
                  setValue={view.setValue}
                />
              </div>
            </div>

            <ClientFormNavigation
              handleCancel={view.handleCancel}
              isEditMode={isEditMode}
              loading={view.loading}
            />
          </form>
        </FormProvider>
      </div>

      <ExitConfirmationModal
        handleSaveDraft={view.handleSaveDraft}
        navigateBack={view.navigateBack}
        setShowExitConfirmation={view.setShowExitConfirmation}
        showExitConfirmation={view.showExitConfirmation}
      />
    </div>
  );
}
