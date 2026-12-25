import { format, formatDistanceToNow } from "date-fns";

/** "5 minutes ago", with the exact time on hover. */
export const RelativeTime = ({ date }: { date: Date }) => (
  // The text can change between the server's render and the browser's.
  <time
    dateTime={date.toISOString()}
    title={format(date, "PPpp")}
    suppressHydrationWarning
  >
    {formatDistanceToNow(date, { addSuffix: true })}
  </time>
);
