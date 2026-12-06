"use client";

import { useEffect } from "react";

interface KeyboardShortcutHandlers {
  onOpenSearch: () => void;
  onOpenNewProject: () => void;
  onEscape: () => void;
  isDialogOpen: boolean;
}

/**
 * Returns true if the user is currently typing inside any editable control.
 * Prevents single-key shortcuts like `N` from firing while typing text.
 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tagName = target.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }

  // Covers rich-text editors and elements with contenteditable="true"
  if (target.isContentEditable || target.closest('[contenteditable="true"]')) {
    return true;
  }

  return false;
}

export function useKeyboardShortcuts({
  onOpenSearch,
  onOpenNewProject,
  onEscape,
  isDialogOpen,
}: KeyboardShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore auto-repeated keystrokes when a key is held down
      if (event.repeat) return;

      const key = event.key.toLowerCase();

      // 1. Escape — ALWAYS works (even when focused inside an input inside a dialog)
      if (event.key === "Escape") {
        if (isDialogOpen) {
          event.preventDefault();
          onEscape();
        }
        return;
      }

      // 2. Ctrl+K (Windows/Linux) or Cmd+K (macOS) — Global Search
      if ((event.ctrlKey || event.metaKey) && !event.altKey && key === "k") {
        event.preventDefault(); // Stops Chrome/Edge from jumping to the address bar
        onOpenSearch();
        return;
      }

      // 3. Plain `N` — New Project (ONLY when not typing in an input, no modifiers, no open dialog)
      const hasModifier =
        event.ctrlKey || event.metaKey || event.altKey;

      if (
        key === "n" &&
        !hasModifier &&
        !isDialogOpen &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault(); // Prevents `n` from leaking into the auto-focused modal input!
        onOpenNewProject();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenSearch, onOpenNewProject, onEscape, isDialogOpen]);
}