import {
  CustomDropdown,
  DropdownOption,
} from "../../components/CustomDropdown";
import type { useUsersState } from "./useUsersState";
import type { useManagerWindow } from "./useManagerWindow";

export function UsersManagerModal(
  props: Pick<
    ReturnType<typeof useUsersState>,
    | "isManagerModalOpen"
    | "setIsManagerModalOpen"
    | "t"
    | "managerModalUser"
    | "managerOptions"
    | "selectedManagerOption"
    | "setSelectedManagerOption"
    | "managerLoading"
    | "managerError"
    | "savingManager"
  > &
    Pick<ReturnType<typeof useManagerWindow>, "saveManager">
) {
  const {
    isManagerModalOpen,
    managerError,
    managerLoading,
    managerModalUser,
    managerOptions,
    saveManager,
    savingManager,
    selectedManagerOption,
    setIsManagerModalOpen,
    setSelectedManagerOption,
    t,
  } = props;
  return (
    <>
      {/* Manager Modal */}
      {isManagerModalOpen && (
        <div
          className="modal open"
          onClick={() => setIsManagerModalOpen(false)}
        >
          <div
            className="status-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>
                {t("userManagement.setManager")}
                {managerModalUser
                  ? `: ${managerModalUser.name || managerModalUser.email}`
                  : ""}
              </h3>
              <button
                className="close-button"
                onClick={() => setIsManagerModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <CustomDropdown
                options={managerOptions.filter(
                  (o) => o.id !== managerModalUser?.id
                )}
                selectedOption={selectedManagerOption}
                onSelect={(opt) =>
                  setSelectedManagerOption(opt as DropdownOption)
                }
                placeholder={t("userManagement.selectManagerPlaceholder")}
                searchable
                loading={managerLoading}
                clearable
                onClear={() => setSelectedManagerOption(null)}
              />
              {managerError && (
                <div className="error-message" style={{ marginTop: 12 }}>
                  {managerError}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="button secondary"
                onClick={() => setIsManagerModalOpen(false)}
              >
                {t("buttons.cancel")}
              </button>
              <button
                className="button primary"
                onClick={saveManager}
                disabled={savingManager}
              >
                {savingManager ? t("messages.loading") : t("buttons.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
