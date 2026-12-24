import { describe, expect, it } from "vitest";
import { evaluateCondition } from "@/features/executions/engine/condition";
import { renderTemplate } from "@/features/executions/engine/template";

describe("renderTemplate", () => {
  it("doesn't escape values as HTML", () => {
    expect(
      renderTemplate("{{name}}: {{url}}", {
        name: `Tom & "Jo"`,
        url: "https://example.com/?a=1&b=2",
      }),
    ).toBe(`Tom & "Jo": https://example.com/?a=1&b=2`);
  });

  it("inserts text and objects as valid JSON", () => {
    const body = renderTemplate(
      `{"text": {{json text}}, "user": {{json user}}}`,
      {
        text: 'She said "hi"\n',
        user: { id: 1 },
      },
    );
    expect(JSON.parse(body)).toEqual({
      text: 'She said "hi"\n',
      user: { id: 1 },
    });
    expect(renderTemplate("{{json missing}}", {})).toBe("null");
  });

  it("reads form answers whose question has spaces", () => {
    const googleForm = { responses: { "Your name": "Asha" } };
    expect(
      renderTemplate("{{googleForm.responses.[Your name]}}", { googleForm }),
    ).toBe("Asha");
  });
});

describe("evaluateCondition", () => {
  it.each([
    ["a", "equals", "a", true],
    ["a", "not_equals", "a", false],
    ["hello", "contains", "ell", true],
    ["hello", "not_contains", "ell", false],
    ["9", "less_than", "10", true],
    ["100", "greater_than", "20", true],
    [" ", "is_empty", "", true],
    ["x", "is_not_empty", "", true],
  ] as const)("%s %s %s is %s", (left, operator, right, expected) => {
    expect(evaluateCondition(left, operator, right)).toBe(expected);
  });

  it("refuses to compare text as numbers", () => {
    expect(() => evaluateCondition("abc", "greater_than", "1")).toThrow(
      '"abc" is not a number',
    );
    expect(() => evaluateCondition("", "less_than", "1")).toThrow(TypeError);
  });
});
