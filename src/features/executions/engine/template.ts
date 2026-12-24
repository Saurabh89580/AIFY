import Handlebars from "handlebars";
import type { WorkflowContext } from "./run-plan";

const handlebars = Handlebars.create();

handlebars.registerHelper("json", (value: unknown) =>
  JSON.stringify(value ?? null, null, 2),
);

export class TemplateError extends Error {
  constructor(template: string, options: ErrorOptions) {
    super(`Can't read the template "${template.slice(0, 100)}"`, options);
    this.name = "TemplateError";
  }
}

/**
 * Handlebars reads the end of {"user": {{json user}}} as a closing "}}}", so
 * move the last brace away. JSON ignores the extra space.
 */
const separateClosingBrace = (template: string) =>
  template.replace(/(?<!\{)(\{\{[^{}]*\}\})(?=\})/g, "$1 ");

/**
 * Fills `{{variables}}` from the workflow context. Values are inserted as they
 * are: the result goes to APIs and prompts, never into HTML.
 */
export const renderTemplate = (template: string, context: WorkflowContext) => {
  try {
    return handlebars.compile(separateClosingBrace(template), {
      noEscape: true,
    })(context);
  } catch (error) {
    throw new TemplateError(template, { cause: error });
  }
};
