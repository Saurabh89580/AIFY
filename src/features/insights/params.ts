import { parseAsNumberLiteral } from "nuqs/server";

export const PERIODS = [7, 30] as const;

export const insightsParams = {
  days: parseAsNumberLiteral(PERIODS)
    .withDefault(7)
    .withOptions({ clearOnDefault: true }),
};
