import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState, useEffect } from "react";
import { AccountCreatedState } from "./accountCreatedTypes";

export function useAccountCreatedState() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<"credentials" | "profile">(
    "credentials"
  );
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  const [isValidState, setIsValidState] = useState<boolean>(false);

  // Get data from state
  const state = location.state as AccountCreatedState;

  // Check if we have valid state data on component mount
  useEffect(() => {
    // Validate that we have the required state data with strict validation
    if (
      !state ||
      !state.profile ||
      !state.email ||
      state.accountCreated === undefined
    ) {
      console.log("Invalid state detected, redirecting to dashboard");
      // Redirect to dashboard if accessed directly
      navigate("/dashboard", { replace: true });
      return;
    }

    // Add an additional check for accountCreated status if password is expected
    if (state.accountCreated && !state.password) {
      console.log(
        "Account created but password missing, redirecting to dashboard"
      );
      navigate("/dashboard", { replace: true });
      return;
    }

    setIsValidState(true);
  }, [state, navigate]);

  return {
    location,
    navigate,
    t,
    language,
    passwordVisible,
    setPasswordVisible,
    activeTab,
    setActiveTab,
    copySuccess,
    setCopySuccess,
    isValidState,
    setIsValidState,
    state,
  };
}
