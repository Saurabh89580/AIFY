"use client";
import Link from "next/link";
import { NodeIcon } from "@/components/node-icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NODE_CATALOG } from "@/features/executions/node-catalog";
import type { NodeType } from "@/generated/prisma";
import { formatMs } from "../lib/format";

const EmptyText = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
);

interface FailingNodesTableProps {
  nodes: {
    nodeId: string;
    nodeType: NodeType;
    workflowId: string;
    workflowName: string;
    runs: number;
    failures: number;
  }[];
}

export const FailingNodesTable = ({ nodes }: FailingNodesTableProps) => {
  if (nodes.length === 0) {
    return <EmptyText>No node failed in this period.</EmptyText>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Node</TableHead>
          <TableHead className="text-right">Failures</TableHead>
          <TableHead className="text-right">Runs</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="tabular-nums">
        {nodes.map((node) => {
          const { icon, label } = NODE_CATALOG[node.nodeType];
          return (
            <TableRow key={`${node.nodeId}-${node.nodeType}`}>
              <TableCell className="whitespace-normal">
                <div className="flex items-center gap-3">
                  <NodeIcon icon={icon} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium">{label}</p>
                    <Link
                      href={`/workflows/${node.workflowId}`}
                      className="text-xs break-words text-muted-foreground hover:underline"
                    >
                      {node.workflowName}
                    </Link>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-right">{node.failures}</TableCell>
              <TableCell className="text-right">{node.runs}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};

interface NodeTypesTableProps {
  types: { nodeType: NodeType; runs: number; averageMs: number }[];
}

export const NodeTypesTable = ({ types }: NodeTypesTableProps) => {
  if (types.length === 0) {
    return <EmptyText>No node finished in this period.</EmptyText>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Node type</TableHead>
          <TableHead className="text-right">Average</TableHead>
          <TableHead className="text-right">Runs</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="tabular-nums">
        {types.map(({ nodeType, averageMs, runs }) => {
          const { icon, label } = NODE_CATALOG[nodeType];
          return (
            <TableRow key={nodeType}>
              <TableCell>
                <div className="flex items-center gap-3 font-medium">
                  <NodeIcon icon={icon} className="shrink-0" />
                  {label}
                </div>
              </TableCell>
              <TableCell className="text-right">
                {formatMs(averageMs)}
              </TableCell>
              <TableCell className="text-right">{runs}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
