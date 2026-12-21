import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { sectionIcons } from '@shared/config/sectionIcons';

export function PageHeading({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const Icon = sectionIcons[pathname] ?? sectionIcons['/' + pathname.split('/')[1]];
  return (
    <h1 className="page-heading">
      {typeof children === 'string' && Icon && <Icon aria-hidden size={23} />}
      {children}
    </h1>
  );
}
