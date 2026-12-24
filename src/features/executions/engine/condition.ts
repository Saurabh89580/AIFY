export const CONDITION_OPERATORS = {
  equals: "equals",
  not_equals: "does not equal",
  contains: "contains",
  not_contains: "does not contain",
  greater_than: "is greater than",
  less_than: "is less than",
  is_empty: "is empty",
  is_not_empty: "is not empty",
} as const;

export type ConditionOperator = keyof typeof CONDITION_OPERATORS;

export const operatorNeedsValue = (operator: ConditionOperator) =>
  operator !== "is_empty" && operator !== "is_not_empty";

const toNumber = (value: string) => {
  const number = Number(value);
  if (value.trim() === "" || Number.isNaN(number)) {
    throw new TypeError(`"${value}" is not a number`);
  }
  return number;
};

export const evaluateCondition = (
  left: string,
  operator: ConditionOperator,
  right: string,
): boolean => {
  switch (operator) {
    case "equals":
      return left === right;
    case "not_equals":
      return left !== right;
    case "contains":
      return left.includes(right);
    case "not_contains":
      return !left.includes(right);
    case "greater_than":
      return toNumber(left) > toNumber(right);
    case "less_than":
      return toNumber(left) < toNumber(right);
    case "is_empty":
      return left.trim() === "";
    case "is_not_empty":
      return left.trim() !== "";
  }
};
