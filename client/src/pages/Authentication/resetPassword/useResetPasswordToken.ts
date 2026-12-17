import { useEffect } from "react";
import { supabase } from "../../../lib/supabaseClient";
import type { useResetPasswordState } from "./useResetPasswordState";

export function useResetPasswordToken(
  ctx: ReturnType<typeof useResetPasswordState>
) {
  const { location, setError, setHasToken, setIsVerifying, t } = ctx;
  useEffect(() => {
    // Check for token in URL hash or query params
    const checkForTokens = async () => {
      // Check URL hash for access_token
      const hashParams = new URLSearchParams(location.hash.substring(1));
      const accessToken = hashParams.get("access_token");
      const type = hashParams.get("type");

      // Check URL query for initial recovery token
      const queryParams = new URLSearchParams(location.search);
      const recoveryToken = queryParams.get("token");
      const recoveryType = queryParams.get("type");

      if (accessToken && type === "recovery") {
        // We have a valid token in the hash
        setHasToken(true);
        setIsVerifying(false);
      } else if (recoveryToken && recoveryType === "recovery") {
        // We have the initial token but Supabase is still processing the redirect

        // Direct validation attempt with the token from the URL
        handleInitialToken(recoveryToken);
      } else {
        // No tokens found in URL, check if we have a session already

        const { data } = await supabase.auth.getSession();
        if (data.session) {
          setHasToken(true);
          setIsVerifying(false);
        } else {
          // No valid tokens or session found
          setIsVerifying(false);
          setError(t("reset.errors.invalidLink"));
        }
      }
    };

    // Process the token directly with Supabase
    const handleInitialToken = async (token: string) => {
      try {
        // Create a session directly using the token
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: "recovery",
        });

        if (error) {
          // Even if token verification fails, check if we somehow have a session
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData.session) {
            setHasToken(true);
            setIsVerifying(false);
          } else {
            setIsVerifying(false);
            setError(t("reset.errors.invalidLink"));
          }
        } else if (data && data.session) {
          setHasToken(true);
          setIsVerifying(false);
        } else {
          // If token seems valid but no session yet, wait a bit longer
          setTimeout(checkForTokens, 2000);
        }
      } catch (err) {
        setIsVerifying(false);
        setError(t("reset.errors.validationError"));
      }
    };

    // Start the token check process after a short delay
    const timer = setTimeout(() => checkForTokens(), 1000);
    return () => clearTimeout(timer);
  }, [location]);

  return {};
}
