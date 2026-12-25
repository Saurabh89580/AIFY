import { type NodeType, Prisma } from "@/generated/prisma";
import prisma from "@/lib/db";

export interface InsightsScope {
  userId: string;
  /** Number of calendar days, today included. */
  days: number;
  /** A valid IANA name. */
  timeZone: string;
}

interface Summary {
  total: number;
  succeeded: number;
  failed: number;
  medianMs: number | null;
  p95Ms: number | null;
}

interface DailyRuns {
  /** YYYY-MM-DD in the user's time zone. */
  day: string;
  succeeded: number;
  failed: number;
}

interface FailingNode {
  nodeId: string;
  nodeType: NodeType;
  workflowId: string;
  workflowName: string;
  runs: number;
  failures: number;
}

interface NodeTypeDuration {
  nodeType: NodeType;
  runs: number;
  averageMs: number;
}

// The bundler can load Prisma twice, and Prisma only recognizes nested fragments
// of its own copy. So statements are put together here, not by the client.
const query = <Row>(statement: Prisma.Sql) =>
  prisma.$queryRaw<Row[]>(statement);

const today = (timeZone: string) =>
  Prisma.sql`date_trunc('day', now() AT TIME ZONE ${timeZone}::text)`;

const firstDay = ({ days, timeZone }: InsightsScope) =>
  Prisma.sql`(${today(timeZone)} - make_interval(days => ${days - 1}::int))`;

// Prisma stores times as UTC in columns without a time zone. The first day is
// converted to that, so that the index on startedAt can be used.
const inScope = (scope: InsightsScope) => Prisma.sql`
  w."userId" = ${scope.userId}
  AND e."startedAt" >=
    ${firstDay(scope)} AT TIME ZONE ${scope.timeZone}::text AT TIME ZONE 'UTC'`;

const durationMs = (table: "e" | "n") => {
  const alias = Prisma.raw(table);
  return Prisma.sql`(extract(epoch FROM ${alias}."finishedAt" - ${alias}."startedAt") * 1000)::float8`;
};

export const getSummary = async (scope: InsightsScope) => {
  const duration = durationMs("e");
  const [summary] = await query<Summary>(Prisma.sql`
    SELECT
      count(*)::int AS "total",
      (count(*) FILTER (WHERE e.status = 'SUCCESS'))::int AS "succeeded",
      (count(*) FILTER (WHERE e.status = 'FAILED'))::int AS "failed",
      percentile_cont(0.5) WITHIN GROUP (ORDER BY ${duration})
        FILTER (WHERE e.status <> 'RUNNING') AS "medianMs",
      percentile_cont(0.95) WITHIN GROUP (ORDER BY ${duration})
        FILTER (WHERE e.status <> 'RUNNING') AS "p95Ms"
    FROM "Execution" e
    JOIN "Workflow" w ON w.id = e."workflowId"
    WHERE ${inScope(scope)}`);
  return summary;
};

export const getDailyRuns = (scope: InsightsScope) =>
  query<DailyRuns>(Prisma.sql`
    WITH runs AS (
      SELECT
        date_trunc(
          'day',
          e."startedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${scope.timeZone}::text
        ) AS day,
        e.status
      FROM "Execution" e
      JOIN "Workflow" w ON w.id = e."workflowId"
      WHERE ${inScope(scope)}
    )
    SELECT
      to_char(days.day, 'YYYY-MM-DD') AS "day",
      (count(*) FILTER (WHERE runs.status = 'SUCCESS'))::int AS "succeeded",
      (count(*) FILTER (WHERE runs.status = 'FAILED'))::int AS "failed"
    FROM generate_series(
      ${firstDay(scope)}, ${today(scope.timeZone)}, interval '1 day'
    ) AS days(day)
    LEFT JOIN runs ON runs.day = days.day
    GROUP BY days.day
    ORDER BY days.day`);

export const getFailingNodes = (scope: InsightsScope) =>
  query<FailingNode>(Prisma.sql`
    SELECT
      n."nodeId",
      n."nodeType"::text AS "nodeType",
      w.id AS "workflowId",
      w.name AS "workflowName",
      count(*)::int AS "runs",
      (count(*) FILTER (WHERE n.status = 'FAILED'))::int AS "failures"
    FROM "NodeRun" n
    JOIN "Execution" e ON e.id = n."executionId"
    JOIN "Workflow" w ON w.id = e."workflowId"
    WHERE ${inScope(scope)} AND n.status IN ('SUCCESS', 'FAILED')
    GROUP BY n."nodeId", n."nodeType", w.id
    HAVING count(*) FILTER (WHERE n.status = 'FAILED') > 0
    ORDER BY "failures" DESC, "runs", n."nodeId"
    LIMIT 10`);

export const getNodeTypeDurations = (scope: InsightsScope) =>
  query<NodeTypeDuration>(Prisma.sql`
    SELECT
      n."nodeType"::text AS "nodeType",
      count(*)::int AS "runs",
      avg(${durationMs("n")}) AS "averageMs"
    FROM "NodeRun" n
    JOIN "Execution" e ON e.id = n."executionId"
    JOIN "Workflow" w ON w.id = e."workflowId"
    WHERE ${inScope(scope)}
      AND n.status IN ('SUCCESS', 'FAILED')
      AND n."finishedAt" IS NOT NULL
      AND n."nodeType" <> 'WAIT'
    GROUP BY n."nodeType"
    ORDER BY "averageMs" DESC
    LIMIT 10`);
