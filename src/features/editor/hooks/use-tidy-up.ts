import {
  type Edge,
  type Node,
  useReactFlow,
  type XYPosition,
} from "@xyflow/react";
import { animate, useReducedMotion } from "motion/react";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { layoutGraph } from "../lib/layout";

const between = (from: XYPosition, to: XYPosition, progress: number) => ({
  x: from.x + (to.x - from.x) * progress,
  y: from.y + (to.y - from.y) * progress,
});

interface TidyUpOptions {
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
}

/** Moves the nodes into an automatic layout and fits it in the view. */
export const useTidyUp = ({ nodes, edges, setNodes }: TidyUpOptions) => {
  const { fitView } = useReactFlow();
  const reducedMotion = useReducedMotion();
  const animation = useRef<{ stop: () => void }>(null);

  const stop = useCallback(() => animation.current?.stop(), []);
  useEffect(() => stop, [stop]);

  const tidyUp = () => {
    stop();
    const targets = layoutGraph(nodes, edges);
    const starts = new Map(nodes.map((node) => [node.id, node.position]));
    const moveNodes = (progress: number) =>
      setNodes((current) =>
        current.map((node) => {
          const start = starts.get(node.id);
          const target = targets.get(node.id);
          if (!start || !target) return node;
          return { ...node, position: between(start, target, progress) };
        }),
      );

    animation.current = animate(0, 1, {
      duration: reducedMotion ? 0 : 0.35,
      ease: "easeOut",
      onUpdate: moveNodes,
      onComplete: () => {
        moveNodes(1);
        // Wait until React Flow knows the final positions.
        setTimeout(() => fitView({ duration: 400, maxZoom: 1.25 }), 50);
      },
    });
  };

  return { tidyUp, stop };
};
