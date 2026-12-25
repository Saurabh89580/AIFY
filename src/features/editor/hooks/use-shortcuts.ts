import { useEffect, useRef } from "react";
import { getShortcut, type Shortcut } from "../lib/shortcuts";

const TEXT_FIELDS =
  "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const OPEN_DIALOG =
  "[role='dialog'][data-state='open'], [role='alertdialog'][data-state='open']";

const isBusyElsewhere = (target: EventTarget | null) =>
  (target instanceof Element && target.closest(TEXT_FIELDS) !== null) ||
  document.querySelector(OPEN_DIALOG) !== null;

const hasSelectedText = () => window.getSelection()?.isCollapsed === false;

export const useShortcuts = (actions: Record<Shortcut, () => void>) => {
  const latestActions = useRef(actions);
  useEffect(() => {
    latestActions.current = actions;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const shortcut = getShortcut(event);
      if (!shortcut || isBusyElsewhere(event.target)) return;
      if (shortcut === "copy" && hasSelectedText()) return;
      event.preventDefault();
      if (shortcut === "save" && event.repeat) return;
      latestActions.current[shortcut]();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
};
