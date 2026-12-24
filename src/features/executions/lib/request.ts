import { NonRetriableError } from "inngest";
import {
  BlockedAddressError,
  HttpStatusError,
  safeFetch,
} from "@/lib/safe-fetch";

/** safeFetch that tells Inngest which failures are worth another attempt. */
export const request: typeof safeFetch = async (url, options) => {
  try {
    return await safeFetch(url, options);
  } catch (error) {
    const isPermanent =
      error instanceof BlockedAddressError ||
      error instanceof TypeError ||
      (error instanceof HttpStatusError && !error.isRetryable);
    if (isPermanent) {
      throw new NonRetriableError(error.message, { cause: error });
    }
    throw error;
  }
};
