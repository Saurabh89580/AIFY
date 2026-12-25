import type { Metadata } from "next";
import { Suspense } from "react";
import { Insights } from "@/features/insights/components/insights";
import { requireAuth } from "@/lib/auth-utils";

export const metadata: Metadata = { title: "Insights" };

const Page = async () => {
  await requireAuth();
  return (
    <Suspense>
      <Insights />
    </Suspense>
  );
};

export default Page;
