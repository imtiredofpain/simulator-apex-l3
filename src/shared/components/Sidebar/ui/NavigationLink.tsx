import { useTransition, type ComponentProps } from 'react';
import { useHref, useLinkClickHandler } from 'react-router-dom';

type Props = Omit<ComponentProps<'a'>, 'href'> & { to: string };

export function NavigationLink({ to, target, onClick, ...props }: Props) {
  const href = useHref(to);
  const follow = useLinkClickHandler<HTMLAnchorElement>(to, { target });
  const [pending, startTransition] = useTransition();
  return (
    <a
      {...props}
      target={target}
      href={href}
      data-pending={pending || undefined}
      onClick={event => {
        onClick?.(event);
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
            event.shiftKey || event.altKey || (target && target !== '_self')) return;
        startTransition(() => follow(event));
      }}
    />
  );
}
