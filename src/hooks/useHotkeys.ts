"use client";

import { useEffect } from "react";

type Hotkey = {
  key: string;
  meta?: boolean;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
};

function matchHotkey(e: KeyboardEvent, hotkey: Hotkey) {
  if (e.key.toLowerCase() !== hotkey.key.toLowerCase()) return false;
  if (hotkey.meta != null && e.metaKey !== hotkey.meta) return false;
  if (hotkey.ctrl != null && e.ctrlKey !== hotkey.ctrl) return false;
  if (hotkey.shift != null && e.shiftKey !== hotkey.shift) return false;
  if (hotkey.alt != null && e.altKey !== hotkey.alt) return false;
  return true;
}

export function useHotkeys(hotkeys: Hotkey[], handler: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (hotkeys.some((hk) => matchHotkey(e, hk))) {
        e.preventDefault();
        handler();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, handler, hotkeys]);
}

