"use client";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  type ColorMode,
  type Connection,
  Controls,
  type Edge,
  type EdgeChange,
  MiniMap,
  type Node,
  type NodeChange,
  Panel,
  ReactFlow,
} from "@xyflow/react";
import { useAtomValue, useSetAtom } from "jotai";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorView, LoadingView } from "@/components/entity-components";
import { nodeComponents } from "@/configs/node-components";
import { wouldCreateCycle } from "@/features/executions/engine/graph";
import {
  runStatusesAtom,
  useWorkflowStatusSubscription,
} from "@/features/executions/hooks/use-node-status";
import { useSuspenseWorkflow } from "@/features/workflows/hooks/use-workflows";
import { editorAtom } from "../store/atoms";
import { AddNodeButton } from "./add-node-button";
import { EditorTools } from "./editor-tools";

import "@xyflow/react/dist/style.css";
import { NodeType } from "@/generated/prisma";
import { ExecuteWorkflowButton } from "./execute-workflow-button";

const DELETE_KEYS = ["Backspace", "Delete"];

export const EditorLoading = () => {
  return <LoadingView message="Loading editor..." />;
};

export const EditorError = () => {
  return <ErrorView message="Error loading editor." />;
};

export const Editor = ({ workflowId }: { workflowId: string }) => {
  const { data: workflow } = useSuspenseWorkflow(workflowId);

  const setEditor = useSetAtom(editorAtom);

  const [nodes, setNodes] = useState<Node[]>(workflow.nodes);
  const [edges, setEdges] = useState<Edge[]>(workflow.edges);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) =>
      setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
    [],
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
    [],
  );
  const onConnect = useCallback(
    (params: Connection) =>
      setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
    [],
  );
  const isValidConnection = useCallback(
    (connection: Connection | Edge) => !wouldCreateCycle(edges, connection),
    [edges],
  );

  useWorkflowStatusSubscription(workflowId);
  const { nodes: runStatuses } = useAtomValue(runStatusesAtom);
  // Edges flow while the node they lead to is running.
  const displayedEdges = useMemo(
    () =>
      edges.map((edge) => ({
        ...edge,
        animated: runStatuses[edge.target] === "loading",
      })),
    [edges, runStatuses],
  );
  const { resolvedTheme } = useTheme();
  // The server doesn't know the theme, so start light and switch once mounted.
  const [colorMode, setColorMode] = useState<ColorMode>("light");
  useEffect(() => {
    setColorMode(resolvedTheme === "dark" ? "dark" : "light");
  }, [resolvedTheme]);

  const hasManualTrigger = useMemo(() => {
    return nodes.some((node) => node.type === NodeType.MANUAL_TRIGGER);
  }, [nodes]);

  return (
    <div className="size-full">
      <ReactFlow
        nodes={nodes}
        edges={displayedEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        colorMode={colorMode}
        nodeTypes={nodeComponents}
        onInit={setEditor}
        proOptions={{
          hideAttribution: true,
        }}
        fitView
        fitViewOptions={{ maxZoom: 1.25 }}
        snapGrid={[10, 10]}
        snapToGrid={true}
        panOnDrag
        panOnScroll
        selectionOnDrag
        deleteKeyCode={DELETE_KEYS}
      >
        <Background />
        <Controls />
        <MiniMap />
        <EditorTools
          workflowId={workflowId}
          nodes={nodes}
          edges={edges}
          setNodes={setNodes}
          setEdges={setEdges}
          saved={workflow}
        />
        <Panel position="top-right">
          <AddNodeButton />
        </Panel>
        {hasManualTrigger && (
          <Panel position="bottom-center">
            <ExecuteWorkflowButton workflowId={workflowId} />
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
};
