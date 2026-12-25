import { NonRetriableError } from "inngest";

/**
 * Authorization header value for a saved token. fetch puts an invalid header
 * value into its error message, so check the token before it gets there.
 */
export const bearerToken = (token: string) => {
  const trimmed = token.trim();
  if (!/^[\x21-\x7e]+$/.test(trimmed)) {
    throw new NonRetriableError(
      "The credential for this node isn't a valid token. Save it again without spaces or line breaks.",
    );
  }
  return `Bearer ${trimmed}`;
};
