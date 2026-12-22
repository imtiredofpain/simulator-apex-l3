import { NavDisclosure } from './NavDisclosure';
import type { SidebarGroupComponentItem } from '@shared/navigation/types';
import NavBar from './NavBar';
import { useLocation } from 'react-router-dom';

export function NavCollapsibleAsync({
  isOpen,
  routes,
}: {
  isOpen: boolean;
  routes: readonly SidebarGroupComponentItem[];
}) {
  const location = useLocation();

  return routes.map((route) => {
    const Component = route.component;
    const isActive =
      location.pathname === route.to || location.pathname.startsWith(`${route.to}/`);
    if (!isOpen) return <NavBar key={route.title} isOpen={false} routes={[route]} />;
    return (
      <NavDisclosure key={route.title} title={route.title} icon={route.icon} active={isActive}>
        {open => <Component isOpen={open} />}
      </NavDisclosure>
    );
  });
}
