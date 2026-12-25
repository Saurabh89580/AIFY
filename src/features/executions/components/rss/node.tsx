"use client";

import type z from "zod";
import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";
import { DEFAULT_FEED_ITEMS, MAX_FEED_ITEMS, rssSchema } from "./schema";

type RssSettings = z.infer<typeof rssSchema>;

const RssDialog = ({ data, ...props }: NodeDialogProps<RssSettings>) => (
  <SettingsDialog
    {...props}
    title="RSS feed"
    description="Reads the first entries of an RSS or Atom feed."
    schema={rssSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      url: data.url ?? "",
      limit: data.limit ?? DEFAULT_FEED_ITEMS,
    }}
  >
    <VariableNameField example="news" property="items.[0].title" />
    <TextField
      name="url"
      label="Feed URL"
      placeholder="https://example.com/feed.xml"
    />
    <TextField
      name="limit"
      label="Number of entries"
      type="number"
      description={`From 1 to ${MAX_FEED_ITEMS}.`}
    />
  </SettingsDialog>
);

export const RssNode = createNode<RssSettings>({
  displayName: "RssNode",
  Dialog: RssDialog,
  describe: ({ url }) => url || undefined,
});
