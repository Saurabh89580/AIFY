import { XMLParser } from "fast-xml-parser";

const SUMMARY_LENGTH = 500;

export interface FeedItem {
  title: string;
  link: string;
  /** Plain text. */
  summary: string;
  /** ISO date. */
  publishedAt: string | null;
}

export interface Feed {
  title: string;
  items: FeedItem[];
}

/** An XML element: its text, or an object when it has attributes or children. */
type XmlNode = string | { [name: string]: XmlNode | XmlNode[] | undefined };

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  // Entities that a feed defines itself are never expanded, which rules out
  // expansion attacks. decodeEntities handles the standard ones.
  processEntities: false,
  // These can hold XHTML. As raw text, the words stay in order.
  stopNodes: [
    "feed.title",
    "feed.entry.title",
    "feed.entry.summary",
    "feed.entry.content",
  ],
});

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "\u2026",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201c",
  rdquo: "\u201d",
};

const decodeCodePoint = (code: number) =>
  code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";

const decodeEntities = (text: string) =>
  text.replace(
    /&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,6}));/gi,
    (entity, decimal, hex, name) => {
      if (decimal) return decodeCodePoint(Number(decimal));
      if (hex) return decodeCodePoint(Number.parseInt(hex, 16));
      return NAMED_ENTITIES[name] ?? entity;
    },
  );

const toArray = <T>(value: T | T[] | undefined): T[] => {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
};

const child = (node: XmlNode | undefined, name: string) =>
  typeof node === "object" ? toArray(node[name]) : [];

/** The text of the first of these child elements that has any. */
const rawText = (node: XmlNode | undefined, ...names: string[]) => {
  for (const name of names) {
    for (const element of child(node, name)) {
      const text = typeof element === "string" ? element : element["#text"];
      if (typeof text === "string" && text.trim()) return text.trim();
    }
  }
  return "";
};

/** Feeds hold HTML escaped as XML, so entities are decoded on both levels. */
const toPlainText = (text: string) => {
  const html = decodeEntities(text.replace(/<!\[CDATA\[|\]\]>/g, ""));
  return decodeEntities(html.replace(/<[a-z/!?][^<>]*>/gi, " "))
    .replace(/\s+/g, " ")
    .trim();
};

const shorten = (text: string) =>
  text.length > SUMMARY_LENGTH
    ? `${text.slice(0, SUMMARY_LENGTH).trimEnd()}\u2026`
    : text;

const toIsoDate = (text: string) => {
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** Atom links are attributes, and rel="alternate" is the page to read. */
const atomLink = (entry: XmlNode) => {
  const links = child(entry, "link").filter((link) => typeof link === "object");
  const link =
    links.find((item) => (item["@_rel"] ?? "alternate") === "alternate") ??
    links[0];
  const href = link?.["@_href"];
  return typeof href === "string" ? decodeEntities(href) : "";
};

const toItem = (
  item: XmlNode,
  link: string,
  summaryTags: string[],
  dateTags: string[],
): FeedItem => ({
  title: toPlainText(rawText(item, "title")),
  link,
  summary: shorten(toPlainText(rawText(item, ...summaryTags))),
  publishedAt: toIsoDate(rawText(item, ...dateTags)),
});

const rssItem = (item: XmlNode) =>
  toItem(
    item,
    decodeEntities(rawText(item, "link")),
    ["description", "content:encoded"],
    ["pubDate", "dc:date"],
  );

const atomItem = (entry: XmlNode) =>
  toItem(
    entry,
    atomLink(entry),
    ["summary", "content"],
    ["published", "updated"],
  );

const parseXml = (xml: string): XmlNode | null => {
  try {
    return parser.parse(xml);
  } catch {
    return null;
  }
};

/** Reads RSS 2.0, RSS 1.0 and Atom. Returns null for anything else. */
export const parseFeed = (xml: string, limit: number): Feed | null => {
  const root = parseXml(xml);
  if (!root) return null;

  const [atom] = child(root, "feed");
  if (atom !== undefined) {
    return {
      title: toPlainText(rawText(atom, "title")),
      items: child(atom, "entry").slice(0, limit).map(atomItem),
    };
  }

  const [rdf] = child(root, "rdf:RDF");
  const [rss] = child(root, "rss");
  const [channel] = child(rss ?? rdf, "channel");
  if (channel === undefined) return null;
  // RSS 1.0 lists its items next to the channel, not inside it.
  const items = child(rdf ?? channel, "item");
  return {
    title: toPlainText(rawText(channel, "title")),
    items: items.slice(0, limit).map(rssItem),
  };
};
