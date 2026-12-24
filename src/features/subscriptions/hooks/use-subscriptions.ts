import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";

export const useHasActiveSubscription = (isBillingEnabled: boolean) => {
  const { data, isLoading } = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => (await authClient.customer.state()).data,
    enabled: isBillingEnabled,
  });
  return {
    hasActiveSubscription: Boolean(data?.active_subscriptions?.length),
    isLoading,
  };
};
