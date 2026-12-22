import type { FocusEvent, PointerEvent } from "react";

function targetOf(event: PointerEvent | FocusEvent) {
  return (event.target as Element).closest("a, button, .nav-profile");
}

function play(target: Element) {
  if (
    document.documentElement.classList.contains("power-saving") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) return;

  target.querySelectorAll<SVGAnimationElement>("animate, animateTransform")
    .forEach(part => part.beginElement?.());
}

export function createMenuReactions() {
  let timer: number | undefined;
  const cancel = () => window.clearTimeout(timer);
  return {
    cancel,
    handlers: {
      onPointerOver(event: PointerEvent) {
        const target = targetOf(event);
        if (!target || event.pointerType !== "mouse" ||
          (event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) return;

        cancel();
        timer = window.setTimeout(() => {
          if (target.isConnected && target.matches(":hover") && !target.matches('[aria-current="page"]')) {
            play(target);
          }
        }, 240);
      },
      onPointerLeave: cancel,
      onPointerDown: cancel,
      onFocus(event: FocusEvent) {
        const target = targetOf(event);
        if (target?.matches(":focus-visible")) play(target);
      },
    },
  };
}
