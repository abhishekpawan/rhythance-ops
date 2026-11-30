import { useCallback } from "react";
import { supabase } from "../../../lib/supabaseClient";

export function useOnboardingConsentSignedUrl() {
  // Helper function to decode HTML entities from file paths
  const decodeFilePath = (filePath: string): string => {
    return filePath
      .replace(/&#x2F;/g, "/")
      .replace(/&#x5C;/g, "\\")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"');
  };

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

  return { decodeFilePath, getSignedUrl };
}
