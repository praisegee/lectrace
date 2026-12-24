import { useEffect } from "react";

type Handlers = Record<string, (e: KeyboardEvent) => void>;

export function useKeyboard(handlers: Handlers, deps: unknown[]) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // Letters typed into a text field (an API key, say) are text, not shortcuts.
      if (isTextField(e.target)) return;

      const key = [
        e.shiftKey ? "Shift+" : "",
        e.key,
      ].join("");

      const handler = handlers[key] ?? handlers[e.key];
      if (handler) {
        handler(e);
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function isTextField(target: EventTarget | null): boolean {
  return target instanceof HTMLTextAreaElement
    || (target instanceof HTMLInputElement && target.type !== "checkbox");
}
