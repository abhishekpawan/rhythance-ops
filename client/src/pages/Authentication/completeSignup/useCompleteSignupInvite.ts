import { useEffect } from "react";
import { supabase } from "../../../lib/supabaseClient";
import type { useCompleteSignupState } from "./useCompleteSignupState";

export function useCompleteSignupInvite(
  ctx: ReturnType<typeof useCompleteSignupState>
) {
  const { setLinkExpired, setReady } = ctx;
  useEffect(() => {
    const checkAuthState = async () => {
      try {
        // First, check if we have an active session (user might already be authenticated via invite link)
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session && session.user) {
          // For invited users, we should allow access if they have a valid session
          // regardless of metadata - the invitation flow creates a session
          setReady(true);
          return;
        }

        // If no session, check URL hash for auth tokens (from redirect)
        const hash = window.location.hash.startsWith("#")
          ? window.location.hash.substring(1)
          : window.location.hash;
        const params = new URLSearchParams(hash);

        // Check for error states
        const error = params.get("error");
        const errorCode = params.get("error_code");
        const errorDescription = params.get("error_description");

        if (
          error === "access_denied" &&
          (errorCode === "otp_expired" || errorDescription?.includes("expired"))
        ) {
          setLinkExpired(true);
          setReady(true);
          return;
        }

        // Check for auth tokens in URL hash
        const accessToken = params.get("access_token");
        const refreshToken = params.get("refresh_token");
        const type = params.get("type");

        if (accessToken && refreshToken && type === "invite") {
          // Set session with tokens from URL
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (setSessionError) {
            setLinkExpired(true);
          } else {
            setReady(true);
          }
        } else {
          // Also check URL search params (sometimes tokens come as query params)
          const searchParams = new URLSearchParams(window.location.search);
          const searchAccessToken = searchParams.get("access_token");
          const searchRefreshToken = searchParams.get("refresh_token");
          const searchType = searchParams.get("type");

          if (
            searchAccessToken &&
            searchRefreshToken &&
            searchType === "invite"
          ) {
            const { error: setSessionError } = await supabase.auth.setSession({
              access_token: searchAccessToken,
              refresh_token: searchRefreshToken,
            });

            if (setSessionError) {
              setLinkExpired(true);
            } else {
              setReady(true);
            }
          } else {
            setLinkExpired(true);
          }
        }
      } catch (error) {
        setLinkExpired(true);
      } finally {
        setReady(true);
      }
    };

    checkAuthState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {};
}
