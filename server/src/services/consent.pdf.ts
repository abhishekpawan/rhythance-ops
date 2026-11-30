import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { supabase } from "../services/consent.client.js";
import {
  decodeStoragePath,
  sanitizeFileBaseName,
  formatConsentDateForTemplate,
  type ConsentAutofillFieldType,
  type NormalizedConsentAutofillField,
} from "../services/consent.helpers.js";

export async function generateFilledConsentPdf(params: {
  templateFilePath: string;
  originalFileName: string;
  recordId: string;
  consentedName: string;
  completedAt: string;
  autofillFields: NormalizedConsentAutofillField[];
}): Promise<{ filePath: string; fileName: string }> {
  const {
    templateFilePath,
    originalFileName,
    recordId,
    consentedName,
    completedAt,
    autofillFields,
  } = params;

  const decodedTemplatePath = decodeStoragePath(templateFilePath);

  const { data: sourceFile, error: downloadError } = await supabase.storage
    .from("consent-documents")
    .download(decodedTemplatePath);

  if (downloadError || !sourceFile) {
    throw new Error(
      `Failed to read template document: ${downloadError?.message || "Unknown error"}`
    );
  }

  const templateBytes = new Uint8Array(await sourceFile.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const autofillValues: Record<ConsentAutofillFieldType, string> = {
    consentedName: consentedName.trim(),
    consentDate: formatConsentDateForTemplate(completedAt),
  };

  autofillFields.forEach((field) => {
    const pageIndex = field.page - 1;
    const page = pages[pageIndex];

    if (!page) {
      throw new Error(
        `Template field "${field.fieldType}" references missing page ${field.page}.`
      );
    }

    const value = autofillValues[field.fieldType];
    if (!value) {
      return;
    }

    const { width, height } = page.getSize();
    const drawX = field.xPct * width;
    const drawY = height - field.yPct * height;

    page.drawText(value, {
      x: drawX,
      y: drawY,
      size: field.size,
      font,
      color: rgb(0, 0, 0),
    });
  });

  const outputBytes = await pdfDoc.save();
  const safeBaseName = sanitizeFileBaseName(originalFileName);
  const outputFileName = `${safeBaseName}_consent_${recordId.slice(0, 8)}.pdf`;
  const outputPath = `filled-consents/${recordId}/${Date.now()}_${outputFileName}`;

  const { data: uploadedFile, error: uploadError } = await supabase.storage
    .from("consent-documents")
    .upload(outputPath, outputBytes, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Failed to store generated consent PDF: ${uploadError.message}`
    );
  }

  return {
    filePath: uploadedFile?.path || outputPath,
    fileName: outputFileName,
  };
}
