import { NODE_CATALOG, NODE_GROUPS } from "@/features/executions/node-catalog";
import type { NodeType } from "@/generated/prisma";

const ALL_TYPES = NODE_GROUPS.flatMap((group) => group.types);

/** Lower is better. Undefined when the node doesn't match. */
const getRank = (type: NodeType, query: string) => {
  const label = NODE_CATALOG[type].label.toLowerCase();
  if (label.startsWith(query)) return 0;
  if (label.includes(query)) return 1;
  if (NODE_CATALOG[type].description.toLowerCase().includes(query)) return 2;
};

/** Node types whose name or description contains the query, names first. */
export const searchNodes = (search: string): NodeType[] => {
  const query = search.trim().toLowerCase();
  return ALL_TYPES.map((type) => ({ type, rank: getRank(type, query) }))
    .filter((match) => match.rank !== undefined)
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
    .map((match) => match.type);
};
