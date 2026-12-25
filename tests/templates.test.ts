import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { agentSchema } from "@/features/executions/components/agent/schema";
import { codeSchema } from "@/features/executions/components/code/schema";
import { extractSchema } from "@/features/executions/components/extract/schema";
import { gitHubSchema } from "@/features/executions/components/github/schema";
import { notionSchema } from "@/features/executions/components/notion/schema";
import { rssSchema } from "@/features/executions/components/rss/schema";
import { switchSchema } from "@/features/executions/components/switch/schema";
import {
  aiNodeSchema,
  conditionSchema,
  discordSchema,
  emailSchema,
  httpRequestSchema,
  setFieldsSchema,
  slackSchema,
  telegramSchema,
  waitSchema,
} from "@/features/executions/lib/schemas";
import { TRIGGER_TYPES } from "@/features/executions/node-catalog";
import { TEMPLATES } from "@/features/templates/templates";
import { scheduleSchema } from "@/features/triggers/lib/schedule";
import {
  type WorkflowGraph,
  workflowGraphSchema,
} from "@/features/workflows/graph-schema";
import { NodeType } from "@/generated/prisma";

type GraphNode = WorkflowGraph["nodes"][number];

const TRIGGER_VARIABLES: Partial<Record<NodeType, string>> = {
  GOOGLE_FORM_TRIGGER: "googleForm",
  STRIPE_TRIGGER: "stripe",
  WEBHOOK_TRIGGER: "webhook",
  SCHEDULE_TRIGGER: "schedule",
};

const SETTINGS_SCHEMAS: Partial<Record<NodeType, z.ZodType>> = {
  AI_AGENT: agentSchema,
  CODE: codeSchema,
  EXTRACT: extractSchema,
  GITHUB: gitHubSchema,
  NOTION: notionSchema,
  OPENAI: aiNodeSchema,
  RSS: rssSchema,
  SWITCH: switchSchema,
  CONDITION: conditionSchema,
  DISCORD: discordSchema,
  EMAIL: emailSchema,
  HTTP_REQUEST: httpRequestSchema,
  SCHEDULE_TRIGGER: scheduleSchema,
  SET_FIELDS: setFieldsSchema,
  SLACK: slackSchema,
  TELEGRAM: telegramSchema,
  WAIT: waitSchema,
};

/** Settings that a template leaves empty for the user. */
const PERSONAL_SETTINGS = [
  "credentialId",
  "webhookUrl",
  "chatId",
  "databaseId",
  "repository",
  "from",
  "to",
];

const getOutputs = ({ type, data }: GraphNode): string[] => {
  if (type === NodeType.CONDITION) return ["true", "false"];
  if (type !== NodeType.SWITCH) return ["source-1"];
  const cases: { id: string }[] = data?.cases ?? [];
  return [...cases.map(({ id }) => id), "default"];
};

const collectStrings = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(collectStrings);
};

/** Roots of the {{variables}} in templates and of input.variables in code. */
const getUsedVariables = ({ data }: GraphNode) =>
  collectStrings(data).flatMap((text) =>
    [
      ...text.matchAll(/\{\{(?:json )?([\w$]+)/g),
      ...text.matchAll(/\binput\.([\w$]+)/g),
    ].map((match) => match[1]),
  );

const getAncestors = (graph: WorkflowGraph, id: string): GraphNode[] =>
  graph.edges
    .filter(({ target }) => target === id)
    .flatMap(({ source }) => [
      ...graph.nodes.filter((node) => node.id === source),
      ...getAncestors(graph, source),
    ]);

describe.each(TEMPLATES)("template: $title", ({ graph }) => {
  it("is a graph that can be executed", () => {
    expect(workflowGraphSchema.safeParse(graph).error).toBeUndefined();
    expect(new Set(graph.nodes.map(({ id }) => id)).size).toBe(
      graph.nodes.length,
    );
  });

  it("connects only handles that exist", () => {
    const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
    for (const edge of graph.edges) {
      const source = nodes.get(edge.source) as GraphNode;
      const target = nodes.get(edge.target) as GraphNode;
      expect(getOutputs(source)).toContain(edge.sourceHandle);
      expect(edge.targetHandle).toBe("target-1");
      expect(TRIGGER_TYPES).not.toContain(target.type);
    }
  });

  it("uses only variables from earlier nodes", () => {
    for (const node of graph.nodes) {
      const available = getAncestors(graph, node.id).map(
        ({ type, data }) => TRIGGER_VARIABLES[type] ?? data?.variableName,
      );
      for (const variable of getUsedVariables(node)) {
        expect(available, `used by ${node.id}`).toContain(variable);
      }
    }
  });

  it("has valid settings, apart from the ones left for the user", () => {
    for (const { id, type, data } of graph.nodes) {
      const result = SETTINGS_SCHEMAS[type]?.safeParse(data);
      const invalid =
        result?.error?.issues.map(({ path }) => String(path[0])) ?? [];
      const unexpected = invalid.filter(
        (name) => !PERSONAL_SETTINGS.includes(name) || data?.[name],
      );
      expect(unexpected, id).toEqual([]);
    }
  });
});

it("has unique template ids", () => {
  expect(new Set(TEMPLATES.map(({ id }) => id)).size).toBe(TEMPLATES.length);
});
