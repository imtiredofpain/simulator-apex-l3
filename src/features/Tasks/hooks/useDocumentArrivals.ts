import { useEffect, useState } from "react";
import type { JobDocumentItem } from "../admin/types";
import { newDocumentIds } from "../models/documentArrivals";

export function useDocumentArrivals(scope: string, rows?: JobDocumentItem[]) {
  const [snapshot, setSnapshot] = useState(() => ({ scope, rows, added: new Set<string>() }));
  if (snapshot.scope !== scope || snapshot.rows !== rows) {
    const previous = snapshot.scope === scope ? snapshot.rows : undefined;
    setSnapshot({ scope, rows, added: newDocumentIds(previous, rows ?? []) });
  }

  useEffect(() => {
    if (!snapshot.added.size) return;
    const timer = window.setTimeout(() => {
      setSnapshot((current) => ({ ...current, added: new Set<string>() }));
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [snapshot.added]);

  return snapshot.added;
}
