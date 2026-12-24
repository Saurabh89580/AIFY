import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { useExecutionsParams } from "./use-executions-params";

//Hook to fetch executions with suspense

export const useSuspenseExecutions = () => {
  const trpc = useTRPC();
  const [params] = useExecutionsParams();

  return useSuspenseQuery(
    trpc.executions.getMany.queryOptions(params, {
      refetchInterval: ({ state }) =>
        state.data?.items.some((item) => item.status === "RUNNING")
          ? 2000
          : false,
    }),
  );
};

//Hook to fetch a single execution using suspense

export const useSuspenseExecution = (id: string) => {
  const trpc = useTRPC();
  return useSuspenseQuery(
    trpc.executions.getOne.queryOptions(
      { id },
      {
        refetchInterval: ({ state }) =>
          state.data?.status === "RUNNING" ? 1000 : false,
      },
    ),
  );
};
