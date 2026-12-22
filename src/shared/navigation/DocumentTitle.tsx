import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { useMatches } from 'react-router-dom';
import { formatDocumentTitle } from './formatDocumentTitle';
import type { RouteConfig } from './types';

type Part = 'subject' | 'section' | 'dialog' | 'access';
const TitleContext = createContext<Record<Part, (value?: string) => void> | null>(null);

// Publish only values explicitly supplied by a mounted page or its active tab.
// Never copy arbitrary search parameters, form values or markup into the title.
export function TitlePart({ part, value }: { part: Part; value?: string }) {
  const update = useContext(TitleContext)?.[part];
  useLayoutEffect(() => {
    if (!update || !value) return;
    update(value);
    return () => update();
  }, [update, value]);
  return null;
}

export function DocumentTitle({ children }: { children: ReactNode }) {
  const match = useMatches().at(-1);
  const handle = match?.handle as RouteConfig['handle'];
  const label = handle?.title ?? handle?.crumb?.();
  const [subject, setSubject] = useState<string>();
  const [section, setSection] = useState<string>();
  const [access, setAccess] = useState<string>();
  const [dialog, setDialog] = useState<string>();
  const setters = useMemo(() => ({
    subject: setSubject, section: setSection, access: setAccess, dialog: setDialog,
  }), []);

  const title = formatDocumentTitle({
    page: typeof label === 'string' ? label : 'Главная',
    admin: import.meta.env.MODE === 'admin',
    id: match?.params.id,
    subject, section, dialog, access,
  });
  useLayoutEffect(() => {
    document.title = title;
  }, [title]);

  return <TitleContext.Provider value={setters}>{children}</TitleContext.Provider>;
}
