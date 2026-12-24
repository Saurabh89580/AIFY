import { expect, it } from "vitest";
import { workflowGraphSchema } from "@/features/workflows/graph-schema";

const node = (id: string, type = "HTTP_REQUEST") => ({
  id,
  type,
  position: { x: 0, y: 0 },
});
const isValid = (graph: unknown) =>
  workflowGraphSchema.safeParse(graph).success;

it("accepts only graphs that can be executed", () => {
  const nodes = [node("a", "MANUAL_TRIGGER"), node("b")];
  const edge = { source: "a", target: "b" };

  expect(isValid({ nodes, edges: [edge] })).toBe(true);
  expect(isValid({ nodes: [node("a", "NOT_A_TYPE")], edges: [] })).toBe(false);
  expect(isValid({ nodes, edges: [{ source: "a", target: "gone" }] })).toBe(
    false,
  );
  expect(isValid({ nodes, edges: [edge, { source: "b", target: "a" }] })).toBe(
    false,
  );
});
