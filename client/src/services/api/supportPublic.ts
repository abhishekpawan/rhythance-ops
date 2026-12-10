import axios from "axios";
import { api } from "./index";
import { SupportContext } from "../../types/support";

export interface SignedOutHelpRequestInput {
  name: string;
  email: string;
  message: string;
  locale: string;
  context: SupportContext;
  /** a UUID made once per form opening, so a double click or retry creates one ticket */
  idempotencyKey: string;
  /** the honeypot field's value; normally "" */
  website: string;
}

/**
 * Sends a help request from someone who is not signed in (no token needed).
 * Errors carry the HTTP status (e.g. 429) and the server error code, like the other support calls.
 */
export async function createSignedOutHelpRequest(
  input: SignedOutHelpRequestInput
): Promise<void> {
  try {
    await api.post("/api/support/public/tickets", input);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const data = error.response.data as
        { error?: string; code?: string } | undefined;
      const err = new Error(data?.error || "Failed to send help request");
      (err as Error & { status?: number; code?: string }).status =
        error.response.status;
      (err as Error & { status?: number; code?: string }).code = data?.code;
      throw err;
    }
    throw error instanceof Error
      ? error
      : new Error("Failed to send help request");
  }
}
