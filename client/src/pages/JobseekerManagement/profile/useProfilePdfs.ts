import { useEffect } from "react";
import { PDFCache } from "./profileTypes";
import { decodePath } from "./profileHelpers";
import { supabase } from "../../../lib/supabaseClient";
import type { useProfileState } from "./useProfileState";

export function useProfilePdfs(ctx: ReturnType<typeof useProfileState>) {
  const {
    pdfCache,
    profile,
    setDownloadError,
    setDownloadingDocId,
    setIsPdfModalOpen,
    setLoadingPdfs,
    setPdfCache,
    setSelectedPdfName,
    setSelectedPdfUrl,
    t,
  } = ctx;
  // Function to get signed URL for a document (for preview)
  const getSignedUrl = async (documentPath: string): Promise<string | null> => {
    try {
      // Decode the path before using it
      const decodedPath = decodePath(documentPath);

      if (!decodedPath) {
        console.error(
          "Cannot get signed URL: document path is missing or invalid."
        );
        return null;
      }

      const { data, error } = await supabase.storage
        .from("jobseeker-documents")
        .createSignedUrl(decodedPath, 300); // 5 minutes expiry

      if (error) {
        console.error("Error creating signed URL:", error);
        return null;
      }

      return data?.signedUrl || null;
    } catch (err) {
      console.error("Error in getSignedUrl:", err);
      return null;
    }
  };

  // Effect to load all PDFs once profile is loaded and has documents
  useEffect(() => {
    if (profile?.documents && profile.documents.length > 0) {
      const loadAllPdfs = async () => {
        setLoadingPdfs(true);
        const newCache: PDFCache = {};

        try {
          // Process all documents in parallel
          await Promise.all(
            // Use optional chaining to safely access documents
            profile.documents?.map(async (doc) => {
              if (doc.documentPath) {
                try {
                  const signedUrl = await getSignedUrl(doc.documentPath);
                  newCache[doc.documentPath] = signedUrl;
                } catch (err) {
                  console.error(
                    `Error getting signed URL for ${doc.documentPath}:`,
                    err
                  );
                  newCache[doc.documentPath] = null;
                }
              }
            }) || []
          );

          setPdfCache(newCache);
        } catch (err) {
          console.error("Error loading PDFs:", err);
        } finally {
          setLoadingPdfs(false);
        }
      };

      loadAllPdfs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.documents]);

  // Function to handle previewing a document
  const handlePreviewDocument = async (
    documentPath?: string | null,
    documentFileName?: string | null
  ) => {
    if (!documentPath) {
      setDownloadError("Document path is missing.");
      setTimeout(() => setDownloadError(null), 3000);
      return;
    }

    try {
      // Use the cached signed URL if available
      const signedUrl =
        pdfCache[documentPath] || (await getSignedUrl(documentPath));

      if (signedUrl) {
        setSelectedPdfUrl(signedUrl);
        setSelectedPdfName(documentFileName || t("jobSeekerProfile.document"));
        setIsPdfModalOpen(true);

        // Cache the URL if not already cached
        if (!pdfCache[documentPath]) {
          setPdfCache({
            ...pdfCache,
            [documentPath]: signedUrl,
          });
        }
      } else {
        throw new Error("Could not generate preview URL.");
      }
    } catch (err) {
      console.error("Error preparing document preview:", err);
      setDownloadError(
        err instanceof Error ? err.message : "Could not preview the document."
      );
      setTimeout(() => setDownloadError(null), 5000);
    }
  };

  const handleDownloadDocument = async (
    documentPath?: string | null,
    docId?: string,
    documentFileName?: string
  ) => {
    if (!documentPath) {
      setDownloadError("Document path is missing.");
      setTimeout(() => setDownloadError(null), 3000);
      return;
    }

    // Set loading state for this specific document
    setDownloadingDocId(docId || "unknown");
    setDownloadError(null);

    try {
      // Use cached URL if available or get a new one
      let signedUrl = pdfCache[documentPath];

      if (!signedUrl) {
        // Decode the path before using it
        const decodedPath = decodePath(documentPath);

        if (!decodedPath) {
          throw new Error("Document path is missing or invalid.");
        }

        // Generate a signed URL (expires in 300 seconds)
        const { data, error } = await supabase.storage
          .from("jobseeker-documents")
          .createSignedUrl(decodedPath, 300); // 5 minutes expiry

        if (error) {
          console.error("Supabase download URL error:", error);
          throw error;
        }

        signedUrl = data?.signedUrl || null;

        // Cache the URL
        if (signedUrl) {
          setPdfCache({
            ...pdfCache,
            [documentPath]: signedUrl,
          });
        }
      }

      if (signedUrl) {
        // Create a temporary anchor element to trigger download
        const downloadLink = document.createElement("a");
        downloadLink.href = signedUrl;

        // Use the documentFileName if provided, otherwise extract from path or use a default
        let filename = "document.pdf";
        if (documentFileName) {
          filename = documentFileName;
        } else {
          const pathFilename = documentPath.split("/").pop();
          if (pathFilename) filename = pathFilename;
        }

        downloadLink.download = filename;

        // Append to body, click, and remove to trigger download
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      } else {
        throw new Error("Could not retrieve signed URL for download.");
      }
    } catch (err) {
      console.error("Error in handleDownloadDocument:", err);
      setDownloadError(
        err instanceof Error ? err.message : "Could not download the document."
      );
      setTimeout(() => setDownloadError(null), 5000); // Clear error after 5 seconds
    } finally {
      setDownloadingDocId(null); // Clear loading state
    }
  };

  return { getSignedUrl, handlePreviewDocument, handleDownloadDocument };
}
