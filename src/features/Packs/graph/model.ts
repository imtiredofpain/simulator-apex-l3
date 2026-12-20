import type {
  GraphPack,
  LinkChange,
  PackGraphOptions,
  PackGraphSnapshot,
  PackGraphSource,
} from "./types";

export const MAX_GRAPH_NODES = 180;
export const ROOT_PAGE_SIZE = 8;
export const ROOT_PAGE_SIZE_OPTIONS = [1, 4, 8, 12, 24, 48] as const;
export const CHILD_PAGE_SIZE = 12;
export const MAX_EXPANDED_BRANCHES = 8;
export const MAX_ROOT_PAGE = 20;
export const NODE_WIDTH = 228;
export const NODE_HEIGHT = 114;

export function normalizeRootPageSize(value: unknown): number {
  return typeof value === "number" &&
    ROOT_PAGE_SIZE_OPTIONS.some((size) => size === value)
    ? value
    : ROOT_PAGE_SIZE;
}

export interface GraphSpacing {
  horizontal: number;
  vertical: number;
}
export const DEFAULT_GRAPH_SPACING: GraphSpacing = {
  horizontal: 40,
  vertical: 84,
};
export const GRAPH_SPACING_LIMITS = {
  horizontal: { min: 16, max: 240 },
  vertical: { min: 32, max: 240 },
} as const;

export function normalizeGraphSpacing(value: unknown): GraphSpacing {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const bound = (key: keyof GraphSpacing) => {
    const number = record[key];
    const { min, max } = GRAPH_SPACING_LIMITS[key];
    return typeof number === "number" && Number.isFinite(number)
      ? Math.max(min, Math.min(max, Math.round(number / 4) * 4))
      : DEFAULT_GRAPH_SPACING[key];
  };
  return { horizontal: bound("horizontal"), vertical: bound("vertical") };
}

export function readGraphSpacing(raw: string | null): GraphSpacing {
  try {
    return normalizeGraphSpacing(raw ? JSON.parse(raw) : null);
  } catch {
    return { ...DEFAULT_GRAPH_SPACING };
  }
}

const levels: Record<string, { name: string; label: string; tone: string }> = {
  "40": { name: "PALLET", label: "Паллета", tone: "violet" },
  "30": { name: "BOX", label: "Короб", tone: "blue" },
  "25": { name: "SET", label: "Набор", tone: "amber" },
  "20": { name: "GROUP", label: "Группа", tone: "cyan" },
  "10": { name: "UNIT", label: "Единица", tone: "emerald" },
};

export function packLevel(value: number | string) {
  return (
    levels[String(value)] ??
    Object.values(levels).find(
      (level) => level.name === String(value).toUpperCase(),
    ) ?? { name: String(value), label: "Упаковка", tone: "blue" }
  );
}

export function linkChanges(
  previous: GraphPack[],
  current: GraphPack[],
  at: number,
): LinkChange[] {
  const before = new Map(previous.map((node) => [node.id, node]));
  return current.flatMap((node) => {
    const old = before.get(node.id);
    // Исчезновение из страницы или сворачивание не доказывают разрыв связи.
    if (!old || old.parentId === node.parentId) return [];
    return [
      {
        key: `${at}:${node.id}`,
        childId: node.id,
        from: old.parentId,
        to: node.parentId,
        at,
      },
    ];
  });
}

export function collapsePackBranch(
  expanded: Record<number, number>,
  packId: number,
  nodes: GraphPack[],
) {
  const children = new Map<number, number[]>();
  nodes.forEach((node) => {
    if (node.parentId === null) return;
    const group = children.get(node.parentId) ?? [];
    group.push(node.id);
    children.set(node.parentId, group);
  });
  const closed = new Set<number>();
  const queue = [packId];
  while (queue.length) {
    const id = queue.pop()!;
    if (closed.has(id)) continue;
    closed.add(id);
    queue.push(...(children.get(id) ?? []));
  }
  return Object.fromEntries(
    Object.entries(expanded).filter(([id]) => !closed.has(Number(id))),
  );
}

export async function readPackGraph(
  source: PackGraphSource,
  options: PackGraphOptions,
  signal: AbortSignal,
  previous?: PackGraphSnapshot,
): Promise<PackGraphSnapshot> {
  const belongs = (node: GraphPack) =>
    node.reservedForJobId === options.jobId && node.inn === options.inn;
  const isRootOnly = options.isRootOnly ?? true;
  const rootPageSize = normalizeRootPageSize(options.rootPageSize);
  const overviewFilter = {
    jobId: options.jobId,
    ...(options.onlyWithChildren ? { hasChildren: true } : {}),
  };
  let rootLevel: number | string | undefined;
  let seed;
  if (options.focusId) {
    seed = {
      items: await source.byIds([options.focusId], signal),
      hasNext: false,
    };
    if (
      !seed.items.some((node) => belongs(node) && node.id === options.focusId)
    )
      throw new Error("Пакет не найден в выбранных задании и организации.");
    rootLevel = seed.items.find(
      (node) => belongs(node) && node.id === options.focusId,
    )?.packageLevel;
  } else if (!isRootOnly) {
    // false снимает ограничение на корни: начальная страница может содержать пакеты с ParentId.
    seed = await source.search(
      {
        ...overviewFilter,
        isRootOnly: false,
        page: options.page,
        size: rootPageSize,
      },
      signal,
    );
  } else {
    // Один элемент определяет фактический верхний уровень без чтения всех пакетов задания.
    const top = await source.search(
      {
        ...overviewFilter,
        isRootOnly: true,
        sortBy: "packageLevel",
        sortDesc: true,
        page: 1,
        size: 1,
      },
      signal,
    );
    rootLevel = top.items.find(
      (node) =>
        belongs(node) &&
        node.parentId === null &&
        (!options.onlyWithChildren || node.childrenCount > 0),
    )?.packageLevel;
    seed =
      rootLevel === undefined
        ? { items: [], hasNext: false }
        : await source.search(
            {
              ...overviewFilter,
              isRootOnly: true,
              packageLevels: [rootLevel],
              page: options.page,
              size: rootPageSize,
            },
            signal,
          );
  }

  const requested = new Set(Object.keys(options.expanded).map(Number));
  const observed = new Map<number, GraphPack>();
  const observe = (items: GraphPack[]) =>
    items.filter(belongs).forEach((node) => observed.set(node.id, node));
  if (previous?.nodes.length) {
    const closed = previous.nodes
      .filter((node) => !requested.has(node.id))
      .map((node) => node.id);
    const watched = layoutPackGraph(previous.nodes, closed).nodes.map(
      (node) => node.pack.id,
    );
    if (watched.length) observe(await source.byIds(watched, signal));
  }

  // Видимая структура каждый раз строится заново. Старые дети не остаются в прежней упаковке.
  const nodes = new Map<number, GraphPack>();
  let limited = false;
  const accept = (items: GraphPack[]) => {
    for (const node of items) {
      if (!belongs(node)) continue;
      if (!nodes.has(node.id) && nodes.size >= MAX_GRAPH_NODES) {
        limited = true;
        continue;
      }
      nodes.set(node.id, node);
      observed.set(node.id, node);
    }
  };
  const roots = seed.items
    .map((node) => observed.get(node.id) ?? node)
    .filter(
      (node) =>
        belongs(node) &&
        (options.focusId
          ? node.id === options.focusId
          : (!options.onlyWithChildren || node.childrenCount > 0) &&
            (!isRootOnly ||
              (node.parentId === null &&
                packLevel(node.packageLevel).name ===
                  packLevel(rootLevel!).name))),
    );
  accept(roots);

  const initiallyClosed = [...nodes.values()]
    .filter((node) => !requested.has(node.id))
    .map((node) => node.id);
  const queue = layoutPackGraph([...nodes.values()], initiallyClosed).nodes.map(
    (node) => node.pack,
  );
  const expanded = new Set<number>();
  const hasMoreChildren: number[] = [];
  while (queue.length) {
    signal.throwIfAborted();
    const parent = queue.shift()!;
    if (!requested.has(parent.id) || expanded.has(parent.id)) continue;
    if (expanded.size >= MAX_EXPANDED_BRANCHES) {
      limited = true;
      break;
    }
    expanded.add(parent.id);
    if (parent.childrenCount <= 0) continue;
    const size = Math.min(
      options.expanded[parent.id],
      48,
      MAX_GRAPH_NODES - nodes.size,
    );
    if (size <= 0) {
      limited = true;
      break;
    }
    const children = await source.search(
      { jobId: options.jobId, parentId: parent.id, page: 1, size },
      signal,
    );
    observe(children.items);
    accept(
      children.items.filter(
        (child) => child.id !== parent.id && child.parentId === parent.id,
      ),
    );
    if (children.hasNext) hasMoreChildren.push(parent.id);
    // В очередь попадают только явно раскрытые пользователем дочерние пакеты.
    queue.push(
      ...children.items.filter(
        (child) =>
          nodes.has(child.id) &&
          requested.has(child.id) &&
          !expanded.has(child.id),
      ),
    );
  }
  signal.throwIfAborted();
  const updatedAt = Date.now();
  const changes = [
    ...linkChanges(previous?.nodes ?? [], [...observed.values()], updatedAt),
    ...(previous?.changes ?? []),
  ].slice(0, 12);
  return {
    nodes: [...nodes.values()],
    expanded: [...expanded],
    hasMoreChildren,
    hasNext: seed.hasNext,
    rootLevel,
    limited: limited || nodes.size >= MAX_GRAPH_NODES,
    changes,
    updatedAt,
  };
}

export interface PlacedPack {
  pack: GraphPack;
  x: number;
  y: number;
}
export interface PackGraphLayout {
  nodes: PlacedPack[];
  edges: { id: string; parent: PlacedPack; child: PlacedPack }[];
  width: number;
  height: number;
}

export function layoutPackGraph(
  packs: GraphPack[],
  collapsed: number[] = [],
  spacing: GraphSpacing = DEFAULT_GRAPH_SPACING,
): PackGraphLayout {
  const gap = normalizeGraphSpacing(spacing);
  const byId = new Map(packs.map((node) => [node.id, node]));
  const children = new Map<number, GraphPack[]>();
  packs.forEach((node) => {
    if (
      node.parentId !== null &&
      node.parentId !== node.id &&
      byId.has(node.parentId)
    ) {
      const group = children.get(node.parentId) ?? [];
      group.push(node);
      children.set(node.parentId, group);
    }
  });
  const roots = packs.filter(
    (node) =>
      node.parentId === null ||
      !byId.has(node.parentId) ||
      node.parentId === node.id,
  );
  const placed = new Map<number, PlacedPack>();
  const visited = new Set<number>();
  let column = 0;
  const visit = (node: GraphPack, depth: number): number => {
    visited.add(node.id);
    const start = column;
    const branch = collapsed.includes(node.id)
      ? []
      : (children.get(node.id) ?? []).filter((child) => !visited.has(child.id));
    const xs = branch.map((child) => visit(child, depth + 1));
    if (!xs.length) column++;
    const x = xs.length
      ? (xs[0] + xs[xs.length - 1]) / 2
      : start * (NODE_WIDTH + gap.horizontal) + 48;
    placed.set(node.id, {
      pack: node,
      x,
      y: depth * (NODE_HEIGHT + gap.vertical) + 48,
    });
    return x;
  };
  roots.forEach((node) => {
    visit(node, 0);
    column += 0.45;
  });
  // Повреждённые циклы не зацикливают раскладку.
  packs
    .filter((node) => !visited.has(node.id))
    .forEach((node) => {
      let parent = node.parentId;
      const seen = new Set<number>([node.id]);
      while (parent !== null && byId.has(parent) && !seen.has(parent)) {
        if (collapsed.includes(parent)) return;
        seen.add(parent);
        parent = byId.get(parent)!.parentId;
      }
      if (!visited.has(node.id)) {
        visit(node, 0);
        column += 0.45;
      }
    });
  const nodes = [...placed.values()];
  const edges = nodes.flatMap((child) => {
    const parent =
      child.pack.parentId === null
        ? undefined
        : placed.get(child.pack.parentId);
    return parent && parent !== child
      ? [{ id: `${parent.pack.id}:${child.pack.id}`, parent, child }]
      : [];
  });
  return {
    nodes,
    edges,
    width: Math.max(
      NODE_WIDTH + 96,
      ...nodes.map((node) => node.x + NODE_WIDTH + 48),
    ),
    height: Math.max(
      NODE_HEIGHT + 96,
      ...nodes.map((node) => node.y + NODE_HEIGHT + 48),
    ),
  };
}
