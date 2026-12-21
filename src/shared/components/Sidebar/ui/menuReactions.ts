import type { FocusEvent, PointerEvent } from "react";

function targetOf(event: PointerEvent | FocusEvent) {
  return (event.target as Element).closest("a, button, .nav-profile");
}

function play(target: Element) {
  if (
    document.documentElement.classList.contains("power-saving") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  // Native SVG timelines finish even when the pointer leaves the item.
  target
    .querySelectorAll<SVGAnimationElement>("animate, animateTransform")
    .forEach((part) => part.beginElement?.());
}

export const menuReactions = {
  onPointerOver(event: PointerEvent) {
    const target = targetOf(event);
    if (
      !target ||
      event.pointerType === "touch" ||
      (event.relatedTarget instanceof Node && target.contains(event.relatedTarget))
    )
      return;

    // Passing across several rows should only animate the one where the pointer stops.
    window.setTimeout(() => {
      if (target.isConnected && target.matches(":hover")) play(target);
    }, 75);
  },
  onPointerDown(event: PointerEvent) {
    const target = targetOf(event);
    if (target && event.button === 0) play(target);
  },
  onFocus(event: FocusEvent) {
    const target = targetOf(event);
    if (target?.matches(":focus-visible")) play(target);
  },
};
