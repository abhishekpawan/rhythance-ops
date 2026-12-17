import { USER_ROLES } from "../../constants/formOptions";
import type { useUsersState } from "./useUsersState";
import type { useRolesWindow } from "./useRolesWindow";

export function UsersRolesModal(
  props: Pick<
    ReturnType<typeof useUsersState>,
    | "isRolesModalOpen"
    | "setIsRolesModalOpen"
    | "t"
    | "rolesModalUser"
    | "selectedRoles"
    | "rolesError"
    | "rolesSaving"
  > &
    Pick<ReturnType<typeof useRolesWindow>, "toggleRoleSelection" | "saveRoles">
) {
  const {
    isRolesModalOpen,
    rolesError,
    rolesModalUser,
    rolesSaving,
    saveRoles,
    selectedRoles,
    setIsRolesModalOpen,
    t,
    toggleRoleSelection,
  } = props;
  return (
    <>
      {/* Roles Modal */}
      {isRolesModalOpen && (
        <div className="modal open" onClick={() => setIsRolesModalOpen(false)}>
          <div
            className="status-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>
                {t("userManagement.setRoles")}
                {rolesModalUser
                  ? `: ${rolesModalUser.name || rolesModalUser.email}`
                  : ""}
              </h3>
              <button
                className="close-button"
                onClick={() => setIsRolesModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div
                role="group"
                aria-label={t("userManagement.availableRoles")}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                {USER_ROLES.filter((r) => r !== "admin").map((role) => (
                  <label
                    key={role}
                    className="checkbox-label"
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedRoles.includes(role)}
                      onChange={() => toggleRoleSelection(role)}
                    />
                    <span>{t(`roles.${role}`)}</span>
                  </label>
                ))}
              </div>
              {rolesError && (
                <div className="error-message" style={{ marginTop: 12 }}>
                  {rolesError}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="button secondary"
                onClick={() => setIsRolesModalOpen(false)}
              >
                {t("buttons.cancel")}
              </button>
              <button
                className="button primary"
                onClick={saveRoles}
                disabled={rolesSaving}
              >
                {rolesSaving ? t("messages.loading") : t("buttons.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
