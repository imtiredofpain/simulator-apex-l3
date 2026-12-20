export interface GraphPack {
  id: number;
  inn: string;
  packageLevel: number | string;
  status: number | string;
  productionStatus: number | string;
  reservedForJobId: number | null;
  parentId: number | null;
  childrenCount: number;
  code?: { ic: string; gtin?: string; lotNumber?: string } | null;
}

export interface PackGraphOptions {
  jobId: number;
  inn: string;
  page: number;
  rootPageSize?: number;
  focusId?: number;
  isRootOnly?: boolean;
  onlyWithChildren?: boolean;
  expanded: Record<number, number>;
}

export interface LinkChange {
  key: string;
  childId: number;
  from: number | null;
  to: number | null;
  at: number;
}

export interface PackGraphSnapshot {
  nodes: GraphPack[];
  expanded: number[];
  hasMoreChildren: number[];
  hasNext: boolean;
  rootLevel?: number | string;
  limited: boolean;
  changes: LinkChange[];
  updatedAt: number;
}

export interface GraphPage {
  items: GraphPack[];
  hasNext: boolean;
}

export interface PackGraphSource {
  search: (
    filter: Record<string, unknown>,
    signal: AbortSignal,
  ) => Promise<GraphPage>;
  byIds: (ids: number[], signal: AbortSignal) => Promise<GraphPack[]>;
}
