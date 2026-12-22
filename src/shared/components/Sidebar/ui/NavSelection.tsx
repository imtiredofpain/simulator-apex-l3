import { useLayoutEffect, useRef } from 'react';

// One highlight in scroll coordinates, outside the clipped disclosure panels.
export function NavSelection() {
  const marker = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const pill = marker.current!;
    const menu = pill.parentElement!;
    let target: HTMLElement | null = null;
    let animation: Animation | undefined;
    const position = (next: HTMLElement | null, slide = false) => {
      if (!next) {
        pill.hidden = true;
        target = null;
        return;
      }
      const box = next.getBoundingClientRect();
      const bounds = menu.getBoundingClientRect();
      const start = slide && target && !pill.hidden ? pill.getBoundingClientRect() : null;
      const x = box.left - bounds.left + menu.scrollLeft;
      const y = box.top - bounds.top + menu.scrollTop;
      target = next;
      pill.hidden = false;
      pill.style.width = box.width + 'px';
      pill.style.height = box.height + 'px';
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      if (!start || Math.abs(start.top - box.top) < 1) return;
      animation?.cancel();
      if (document.documentElement.classList.contains('power-saving') ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      // Retarget from the current visual position, even on consecutive clicks.
      const distance = Math.abs(start.top - box.top);
      const from = `translate3d(${x + start.left - box.left}px, ${y + start.top - box.top}px, 0) scale(${start.width / box.width}, ${start.height / box.height})`;
      animation = pill.animate(
        [{ transform: from }, { transform: pill.style.transform }],
        { duration: Math.min(330, 225 + distance * .36), easing: 'cubic-bezier(.22,.75,.22,1)' }
      );
    };

    const sync = () => {
      const current = menu.querySelector<HTMLElement>('a[data-pending]') ??
        menu.querySelector<HTMLElement>('a[aria-current="page"]');
      const selected = current && !current.closest('.nav-fold[inert]')
        ? current : menu.querySelector<HTMLElement>('button[data-active="true"]');
      position(selected, selected !== target);
    };
    sync();

    const resize = new ResizeObserver(() => {
      if (target?.isConnected) position(target);
      else sync();
    });
    for (const child of menu.querySelectorAll<HTMLElement>('[data-sidebar="group"], .nav-fold')) {
      resize.observe(child);
    }
    const changes = new MutationObserver(sync);
    changes.observe(menu, { subtree: true, childList: true, attributes: true, attributeFilter: ['inert', 'aria-current', 'data-pending'] });
    return () => {
      animation?.cancel();
      changes.disconnect();
      resize.disconnect();
    };
  }, []);

  return <div ref={marker} className="nav-selection" aria-hidden="true" />;
}
