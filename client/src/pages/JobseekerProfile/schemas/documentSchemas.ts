import { z } from "zod";

// Document Upload Schema
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
];

export const getSingleDocumentSchema = (messages: Record<string, string>) =>
  z
    .object({
      documentType: z
        .string()
        .min(1, { message: messages.documentTypeRequired }),
      documentTitle: z.string().optional(),
      documentFile: z
        .instanceof(File, { message: messages.documentFileRequired })
        .refine((file) => file?.size <= MAX_FILE_SIZE, messages.maxFileSize)
        .refine(
          (file) => ALLOWED_FILE_TYPES.includes(file?.type),
          messages.onlyPdfFiles
        )
        .optional(),
      documentNotes: z.string().optional(),
      documentPath: z.string().optional(),
      documentFileName: z.string().optional(),
      id: z.string().optional(),
    })
    .refine(
      (data) => {
        const hasFile = !!data.documentPath || !!data.documentFile;
        return hasFile;
      },
      {
        message: messages.documentFileRequired,
        path: ["documentFile"],
      }
    );

export const getDocumentUploadSchema = (messages: Record<string, string>) =>
  z.object({
    documents: z
      .array(getSingleDocumentSchema(messages))
      .min(1, { message: messages.atLeastOneDocumentRequired }),
  });
