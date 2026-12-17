import { generateUUID } from "./jobseeker.helpers.js";
import { validationByDocument } from "../utils/documentValidation.js";
import type { AiValidationRow } from "../utils/documentValidation.js";
import type { DocumentRecord } from "./jobseeker.types.js";

// What the jobseeker routes do to the documents of a profile (moved out of routes/jobseekers.ts, R-9s; each is the
// same statements as before, now in a function).

// The documents whose metadata changed on an update get a new id (the AI document check keys its answers on the id);
// the others keep theirs.
export function renewChangedDocumentIds(
  documents: any[],
  currentDocuments: DocumentRecord[]
): any[] {
  // Create a map of existing document IDs to document objects for quick lookup
  const existingDocsMap = new Map();
  currentDocuments.forEach((doc: DocumentRecord) => {
    if (doc.id) {
      existingDocsMap.set(doc.id, doc);
    }
  });

  // Update document IDs whenever any document metadata changes
  return documents.map((doc: any) => {
    // If doc has an ID and it exists in current documents
    if (doc.id && existingDocsMap.has(doc.id)) {
      const oldDoc = existingDocsMap.get(doc.id);

      // Check if any metadata has changed
      const hasMetadataChanged =
        doc.documentPath !== oldDoc.documentPath ||
        doc.documentType !== oldDoc.documentType ||
        doc.documentTitle !== oldDoc.documentTitle ||
        doc.documentFileName !== oldDoc.documentFileName ||
        doc.documentNotes !== oldDoc.documentNotes;

      if (hasMetadataChanged) {
        // Document metadata changed, generate new ID
        const newId = generateUUID();
        const changedFields = [];

        if (doc.documentPath !== oldDoc.documentPath)
          changedFields.push("path");
        if (doc.documentType !== oldDoc.documentType)
          changedFields.push("type");
        if (doc.documentTitle !== oldDoc.documentTitle)
          changedFields.push("title");
        if (doc.documentFileName !== oldDoc.documentFileName)
          changedFields.push("fileName");
        if (doc.documentNotes !== oldDoc.documentNotes)
          changedFields.push("notes");

        console.log(
          `Document metadata changed - Old ID: ${
            doc.id
          }, New ID: ${newId}, Changed fields: ${changedFields.join(", ")}`
        );

        return {
          ...doc,
          id: newId, // Generate a new UUID for the updated document
        };
      }
    }
    // No changes or new document, keep as is
    return doc;
  });
}

// Puts the AI document check's current answer on each document of the profile view (a document with no answer keeps
// `aiValidation: null`).
export function mergeAiValidations(
  documents: any[],
  aiValidations: AiValidationRow[]
): any[] {
  // document_id -> its current answer; rows of documents no longer on the profile (inactive) are left out
  const validationMap = validationByDocument(aiValidations);

  // Update documents with validation data where available
  return documents.map((doc: DocumentRecord) => {
    if (doc.id && validationMap[doc.id]) {
      return {
        ...doc,
        aiValidation: validationMap[doc.id],
      };
    }
    return doc; // Already has aiValidation: null from earlier
  });
}
