export type Shortcut =
  | "save"
  | "undo"
  | "redo"
  | "copy"
  | "paste"
  | "duplicate";

const PLAIN: Record<string, Shortcut> = {
  s: "save",
  z: "undo",
  c: "copy",
  v: "paste",
  d: "duplicate",
};

type Keys = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey"
>;

export const getShortcut = (event: Keys): Shortcut | undefined => {
  if (event.altKey || !(event.ctrlKey || event.metaKey)) return;
  const key = event.key.toLowerCase();
  if (event.shiftKey) return key === "z" ? "redo" : undefined;
  if (key === "y" && event.ctrlKey) return "redo";
  return PLAIN[key];
};
