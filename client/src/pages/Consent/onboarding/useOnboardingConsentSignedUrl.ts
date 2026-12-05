import { useCallback } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { decodeFilePath } from "../decodeFilePath";

export function useOnboardingConsentSignedUrl() {
  // Function to generate signed URL for document preview
  const getSignedUrl = useCallback(
    async (filePath: string): Promise<string | null> => {
      try {
        const decodedPath = decodeFilePath(filePath);
        const { data, error } = await supabase.storage
          .from("consent-documents")
          .createSignedUrl(decodedPath, 300);

        if (error) {
          console.error("Error creating signed URL:", error);
          return null;
        }
        return data?.signedUrl || null;
      } catch (err) {
        console.error("Error in getSignedUrl:", err);
        return null;
      }
    },
    []
  );

  return { getSignedUrl };
}
