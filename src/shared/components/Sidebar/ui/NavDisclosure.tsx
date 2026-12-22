import { useId, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@shared/components/ui/sidebar';
import type { IconType } from '@shared/navigation/types';

type Props = {
  title: string;
  icon?: IconType;
  active: boolean;
  initiallyOpen?: boolean;
  children: ReactNode | ((open: boolean) => ReactNode);
};

export function NavDisclosure({ title, icon: Icon, active, initiallyOpen, children }: Props) {
  const [open, setOpen] = useState(active || !!initiallyOpen);
  const id = useId();

  // Keep the grid mounted so a second click reverses the transition in place.
  // Inert removes closed links from keyboard navigation immediately.
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          type="button"
          className="nav-item"
          isActive={active}
          aria-expanded={open}
          aria-controls={id}
          data-state={open ? "open" : "closed"}
          onClick={() => setOpen(value => !value)}
        >
          {Icon && <Icon className="size-[18px]!" />}
          <span>{title}</span>
          <ChevronRight className="nav-chevron ml-auto" />
        </SidebarMenuButton>
        <div id={id} className="nav-fold" inert={!open}>
          <div>{typeof children === 'function' ? children(open) : children}</div>
        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
