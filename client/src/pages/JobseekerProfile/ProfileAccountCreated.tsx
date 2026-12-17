import "../../styles/pages/JobseekerProfileStyles.css";

import { useAccountCreatedState } from "./accountcreated/useAccountCreatedState";
import { createAccountCreatedHelpers } from "./accountcreated/createAccountCreatedHelpers";
import { AccountCreatedBack } from "./accountcreated/AccountCreatedBack";
import { AccountCreatedHeader } from "./accountcreated/AccountCreatedHeader";
import { AccountCreatedTabs } from "./accountcreated/AccountCreatedTabs";
import { AccountCreatedCredentials } from "./accountcreated/AccountCreatedCredentials";
import { AccountCreatedProfileTab } from "./accountcreated/AccountCreatedProfileTab";
import { AccountCreatedNote } from "./accountcreated/AccountCreatedNote";
import { AccountCreatedActions } from "./accountcreated/AccountCreatedActions";

export function ProfileAccountCreated() {
  const r_useAccountCreatedState = useAccountCreatedState();
  const view1 = { ...r_useAccountCreatedState };
  const { isValidState } = view1;

  // If no valid state, show nothing while redirecting
  if (!isValidState) {
    return null;
  }

  const r_createAccountCreatedHelpers = createAccountCreatedHelpers({
    ...r_useAccountCreatedState,
  });
  const view = { ...view1, ...r_createAccountCreatedHelpers };

  return (
    <div className="profile-created-container">
      <div className="success-card wide-card">
        <AccountCreatedBack {...view} />

        <AccountCreatedHeader {...view} />

        <AccountCreatedTabs {...view} />

        <div className="tab-content">
          <AccountCreatedCredentials {...view} />

          <AccountCreatedProfileTab {...view} />
        </div>

        <AccountCreatedNote {...view} />

        <AccountCreatedActions {...view} />
      </div>
    </div>
  );
}

export default ProfileAccountCreated;
