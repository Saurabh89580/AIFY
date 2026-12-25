import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useQueryStates } from "nuqs";
import { useTRPC } from "@/trpc/client";
import { insightsParams } from "../params";

export const useInsightsParams = () => useQueryStates(insightsParams);

/** Loaded in the browser, because only the browser knows the time zone. */
export const useInsights = () => {
  const trpc = useTRPC();
  const [{ days }] = useInsightsParams();
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();

  return useQuery({
    ...trpc.insights.get.queryOptions({ days, timeZone }),
    placeholderData: keepPreviousData,
  });
};
