/** Public address of the app, for the webhook URLs that users copy. */
export const getAppUrl = () =>
  process.env.NEXT_PUBLIC_APP_URL ||
  (typeof window === "undefined"
    ? "http://localhost:3000"
    : window.location.origin);
