import { CheckCircle2Icon, Loader2Icon, XCircleIcon } from "lucide-react";
import { ExecutionStatus } from "@/generated/prisma";

export const ExecutionStatusIcon = ({
  status,
}: {
  status: ExecutionStatus;
}) => {
  switch (status) {
    case ExecutionStatus.SUCCESS:
      return <CheckCircle2Icon className="size-5 text-green-600" />;
    case ExecutionStatus.FAILED:
      return <XCircleIcon className="size-5 text-red-500" />;
    case ExecutionStatus.RUNNING:
      return <Loader2Icon className="size-5 animate-spin text-blue-500" />;
  }
};

export const formatStatus = (status: ExecutionStatus) =>
  status.charAt(0) + status.slice(1).toLowerCase();
