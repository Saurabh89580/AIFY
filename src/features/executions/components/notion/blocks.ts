const MAX_BLOCKS = 100;

/**
 * Notion takes 2000 characters per piece of text. This counts whole characters,
 * and an emoji can count twice, so half of that always fits.
 */
export const toRichText = (text: string) =>
  (text.match(/[\s\S]{1,1000}/gu) ?? []).map((content) => ({
    type: "text",
    text: { content },
  }));

/**
 * One paragraph block per line. Notion takes 100 blocks per request, so the
 * last block holds all the lines that are left.
 */
export const toParagraphs = (content: string) => {
  const lines = content.split(/\r?\n/).filter((line) => line.trim() !== "");
  const paragraphs =
    lines.length > MAX_BLOCKS
      ? [
          ...lines.slice(0, MAX_BLOCKS - 1),
          lines.slice(MAX_BLOCKS - 1).join("\n"),
        ]
      : lines;
  return paragraphs.map((text) => ({
    object: "block",
    type: "paragraph",
    paragraph: { rich_text: toRichText(text) },
  }));
};
