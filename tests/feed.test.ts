import { describe, expect, it } from "vitest";
import { parseFeed } from "@/features/executions/lib/feed";

const rss = (items: string, before = "") =>
  `<?xml version="1.0"?>${before}<rss version="2.0"><channel><title>News</title><link>https://example.com</link>${items}</channel></rss>`;

describe("parseFeed", () => {
  it("reads RSS 2.0 as plain text", () => {
    const xml = rss(`
      <item>
        <title>Tom &amp; Jerry&amp;#8217;s day</title>
        <link>https://example.com/a?x=1&amp;y=2</link>
        <description><![CDATA[<p>Hello <b>world</b> &amp; you</p>]]></description>
        <pubDate>Fri, 25 Dec 2026 10:00:00 +0100</pubDate>
      </item>
      <item><title>Second</title><description>&lt;p&gt;Hi&lt;/p&gt;</description></item>`);
    expect(parseFeed(xml, 10)).toEqual({
      title: "News",
      items: [
        {
          title: "Tom & Jerry\u2019s day",
          link: "https://example.com/a?x=1&y=2",
          summary: "Hello world & you",
          publishedAt: "2026-12-25T09:00:00.000Z",
        },
        { title: "Second", link: "", summary: "Hi", publishedAt: null },
      ],
    });
  });

  it("reads Atom, with XHTML and several links", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom">
      <title type="text">Blog</title>
      <entry>
        <title type="html"><![CDATA[One <em>two</em>]]></title>
        <link rel="self" href="https://example.com/self"/>
        <link href="https://example.com/a?x=1&amp;y=2"/>
        <content type="xhtml"><div>First <b>second</b> third</div></content>
        <updated>2026-12-24T00:00:00Z</updated>
      </entry></feed>`;
    expect(parseFeed(xml, 10)).toEqual({
      title: "Blog",
      items: [
        {
          title: "One two",
          link: "https://example.com/a?x=1&y=2",
          summary: "First second third",
          publishedAt: "2026-12-24T00:00:00.000Z",
        },
      ],
    });
  });

  it("reads RSS 1.0", () => {
    const xml = `<rdf:RDF xmlns:dc="x"><channel rdf:about="x"><title>Old</title></channel>
      <item rdf:about="y"><title>A</title><link>https://example.com/a</link><dc:date>2026-01-02</dc:date></item></rdf:RDF>`;
    expect(parseFeed(xml, 10)).toEqual({
      title: "Old",
      items: [
        {
          title: "A",
          link: "https://example.com/a",
          summary: "",
          publishedAt: "2026-01-02T00:00:00.000Z",
        },
      ],
    });
  });

  it("limits the items and the length of a summary", () => {
    const item = `<item><description>${"a".repeat(2000)}</description></item>`;
    const feed = parseFeed(rss(item.repeat(5)), 2);
    expect(feed?.items).toHaveLength(2);
    expect(feed?.items[0].summary).toHaveLength(501);
  });

  it("handles a large feed with many escaped tags", () => {
    const item = `<item><description>${"&lt;p&gt;x&lt;/p&gt;".repeat(2000)}</description></item>`;
    expect(parseFeed(rss(item.repeat(20)), 50)?.items).toHaveLength(20);
  });

  it("never expands entities that the feed defines", () => {
    const doctype = `<!DOCTYPE rss [<!ENTITY a "boom"><!ENTITY b "&a;&a;"><!ENTITY c SYSTEM "file:///etc/passwd">]>`;
    const xml = rss("<item><title>&b; &c;</title></item>", doctype);
    const text = JSON.stringify(parseFeed(xml, 10));
    expect(text).not.toContain("boom");
    expect(text).not.toContain("root:");
  });

  it("returns null for anything that isn't a feed", () => {
    for (const text of [
      "",
      "hello",
      '{"a":1}',
      "<!doctype html><html><body><p>Hi<br></body></html>",
      "<rss></rss>",
    ]) {
      expect(parseFeed(text, 10)).toBeNull();
    }
  });

  it("accepts a channel without items", () => {
    expect(parseFeed(rss(""), 10)).toEqual({ title: "News", items: [] });
  });
});
