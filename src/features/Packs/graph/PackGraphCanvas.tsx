import { packLevel } from "@shared/lib/packLevel";
import { PackLevelIcon } from "@shared/components/PackLevel";
import { usePowerSavingStore, selectEnabled } from "@shared/processes/power-saving/model/store";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  Minus,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@shared/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@shared/components/ui/popover";
import {
  DEFAULT_GRAPH_SPACING,
  GRAPH_SPACING_LIMITS,
  layoutPackGraph,
  NODE_HEIGHT,
  NODE_WIDTH,
  readGraphSpacing,
} from "./model";
import type { GraphPack, LinkChange } from "./types";
import { PackDetailsLink } from "../ui/PackDetailsLink";
import "./packGraph.css";

interface PackGraphCanvasProps {
  nodes: GraphPack[];
  changes: LinkChange[];
  updatedAt: number;
  collapsed: number[];
  expanded: number[];
  selectedId?: number;
  onSelect: (id: number) => void;
  onToggle: (id: number) => void;
}

export function PackGraphCanvas({
  nodes,
  changes,
  updatedAt,
  collapsed,
  expanded,
  selectedId,
  onSelect,
  onToggle,
}: PackGraphCanvasProps) {
  const [spacing, setSpacing] = useState(() => {
    try {
      return readGraphSpacing(localStorage.getItem("pack-graph:spacing"));
    } catch {
      return { ...DEFAULT_GRAPH_SPACING };
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("pack-graph:spacing", JSON.stringify(spacing));
    } catch {
      /* В ограниченном браузере настройка остаётся в памяти. */
    }
  }, [spacing]);
  const layout = useMemo(
    () => layoutPackGraph(nodes, collapsed, spacing),
    [nodes, collapsed, spacing],
  );
  const powerSaving = usePowerSavingStore(selectEnabled);
  const reduceMotion = useReducedMotion() || powerSaving;
  const container = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const [viewport, setViewport] = useState({ x: 20, y: 20, scale: 0.8 });
  const [viewportMode, setViewportMode] = useState<"direct" | "layout">(
    "direct",
  );
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState({ width: 800, height: 560 });
  const previousLayout = useRef<ReturnType<typeof layoutPackGraph> | null>(
    null,
  );

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fit = () => {
    setViewportMode("direct");
    const scale = Math.min(
      1,
      Math.max(
        0.18,
        Math.min(
          (size.width - 32) / layout.width,
          (size.height - 32) / layout.height,
        ),
      ),
    );
    setViewport({
      x: (size.width - layout.width * scale) / 2,
      y: (size.height - layout.height * scale) / 2,
      scale,
    });
  };

  useEffect(() => {
    const previous = previousLayout.current;
    previousLayout.current = layout;
    if (!layout.nodes.length) return;
    const anchor =
      layout.nodes.find((node) => node.pack.id === selectedId) ??
      layout.nodes.find((node) => node.pack.id === nodes[0]?.id) ??
      layout.nodes[0];
    if (!previous?.nodes.length) {
      const width = container.current?.clientWidth || size.width;
      const scale = Math.min(1, Math.max(0.72, (width - 48) / layout.width));
      setViewport({
        x:
          layout.nodes.length === 1
            ? width / 2 - (anchor.x + NODE_WIDTH / 2) * scale
            : 24,
        y: 24,
        scale,
      });
      return;
    }
    // Раскрытие расширяет дерево по горизонтали, но выбранная карточка остаётся на месте.
    const before = previous.nodes.find(
      (node) => node.pack.id === anchor.pack.id,
    );
    if (before && (before.x !== anchor.x || before.y !== anchor.y)) {
      setViewportMode("layout");
      setViewport((current) => ({
        ...current,
        x: current.x + (before.x - anchor.x) * current.scale,
        y: current.y + (before.y - anchor.y) * current.scale,
      }));
    }
  }, [layout, nodes, selectedId, size.width]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      setViewportMode("direct");
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      setViewport((current) => {
        const scale = Math.max(
          0.18,
          Math.min(1.8, current.scale * Math.exp(-event.deltaY * 0.0015)),
        );
        const ratio = scale / current.scale;
        return {
          scale,
          x: x - (x - current.x) * ratio,
          y: y - (y - current.y) * ratio,
        };
      });
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);

  const zoom = (factor: number) => {
    setViewportMode("direct");
    setViewport((current) => {
      const scale = Math.max(0.18, Math.min(1.8, current.scale * factor));
      const ratio = scale / current.scale;
      return {
        scale,
        x: size.width / 2 - (size.width / 2 - current.x) * ratio,
        y: size.height / 2 - (size.height / 2 - current.y) * ratio,
      };
    });
  };
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.button !== 0 ||
      (event.target as HTMLElement).closest("button, a")
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setViewportMode("direct");
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      originX: viewport.x,
      originY: viewport.y,
      moved: false,
    };
    suppressClick.current = false;
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) {
      start.moved = true;
      setDragging(true);
    }
    if (start.moved)
      setViewport((current) => ({
        ...current,
        x: start.originX + dx,
        y: start.originY + dy,
      }));
  };
  const endDrag = () => {
    suppressClick.current = Boolean(drag.current?.moved);
    drag.current = null;
    setDragging(false);
  };
  const broken = changes
    .filter((change) => change.from !== null && updatedAt - change.at < 10000)
    .map((change) => `${change.from}:${change.childId}`);
  const recent = new Map(
    [...changes]
      .filter((change) => updatedAt - change.at < 10000)
      .reverse()
      .map((change) => [change.childId, change]),
  );
  const duration = reduceMotion ? 0 : 0.34;

  return (
    <div
      className="pack-graph-stage"
      ref={container}
      data-dragging={dragging}
      role="region"
      aria-label="Холст связей пакетов"
      tabIndex={0}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const directions: Record<string, [number, number]> = {
          ArrowLeft: [60, 0],
          ArrowRight: [-60, 0],
          ArrowUp: [0, 60],
          ArrowDown: [0, -60],
        };
        const direction = directions[event.key];
        if (direction) {
          event.preventDefault();
          setViewportMode("direct");
          setViewport((value) => ({
            ...value,
            x: value.x + direction[0],
            y: value.y + direction[1],
          }));
        }
        if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          zoom(1.2);
        }
        if (event.key === "-") {
          event.preventDefault();
          zoom(1 / 1.2);
        }
        if (event.key === "0") fit();
      }}
    >
      <motion.div
        className="pack-graph-world"
        initial={false}
        animate={{ x: viewport.x, y: viewport.y, scale: viewport.scale }}
        transition={{
          duration: viewportMode === "layout" ? duration : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{
          width: layout.width,
          height: layout.height,
        }}
      >
        <svg
          className="pack-graph-edges"
          width={layout.width}
          height={layout.height}
          aria-hidden="true"
        >
          <AnimatePresence custom={broken}>
            {layout.edges.map(({ id, parent, child }) => {
              const x1 = parent.x + NODE_WIDTH / 2;
              const y1 = parent.y + NODE_HEIGHT;
              const x2 = child.x + NODE_WIDTH / 2;
              const y2 = child.y;
              const middle = (y1 + y2) / 2;
              const path = `M ${x1} ${y1} C ${x1} ${middle}, ${x2} ${middle}, ${x2} ${y2}`;
              const active =
                selectedId === parent.pack.id || selectedId === child.pack.id;
              return (
                <motion.path
                  key={id}
                  d={path}
                  fill="none"
                  stroke={active ? "var(--primary)" : "var(--graph-link)"}
                  strokeWidth={active ? 2.5 : 1.7}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ d: path, pathLength: 1, opacity: 1 }}
                  variants={{
                    removed: (keys: string[]) => ({
                      pathLength: 0,
                      opacity: 0,
                      stroke: keys.includes(id)
                        ? "#f87171"
                        : "var(--graph-link)",
                      transition: { duration, stroke: { duration: 0 } },
                    }),
                  }}
                  exit="removed"
                  transition={{ duration }}
                />
              );
            })}
          </AnimatePresence>
        </svg>
        <AnimatePresence>
          {layout.nodes.map(({ pack, x, y }) => {
            const level = packLevel(pack.packageLevel);
            const change = recent.get(pack.id);
            const isOpen =
              expanded.includes(pack.id) && !collapsed.includes(pack.id);
            return (
              <motion.div
                key={pack.id}
                className="pack-graph-node"
                data-level={level.tone}
                data-selected={selectedId === pack.id}
                data-change={
                  change
                    ? change.to === null
                      ? "detached"
                      : "attached"
                    : undefined
                }
                style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
                initial={{ x, y: y + 18, opacity: 0, scale: 0.92 }}
                animate={{ x, y, opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.88, y: y + 16 }}
                transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  className="pack-graph-node-main"
                  onClick={() => {
                    if (!suppressClick.current) onSelect(pack.id);
                  }}
                  aria-pressed={selectedId === pack.id}
                  aria-label={`${level.label}, пакет ${pack.id}`}
                >
                  <span className="pack-graph-node-heading">
                    <span className="pack-graph-icon">
                      <PackLevelIcon level={pack.packageLevel} className="size-[18px]" />
                    </span>
                    <span className="pack-graph-level">{level.name}</span>
                    <span className="pack-graph-node-id">#{pack.id}</span>
                  </span>
                  <span className="pack-graph-code" title={pack.code?.ic}>
                    {pack.code?.ic || `Пакет ${pack.id}`}
                  </span>
                </button>
                <div className="pack-graph-node-bottom">
                  <span>
                    {change
                      ? change.to === null
                        ? "Связь разорвана"
                        : "Новая связь"
                      : pack.parentId !== null
                        ? `В упаковке #${pack.parentId}`
                        : "Верхний уровень"}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {(pack.childrenCount > 0 || isOpen) && (
                      <button
                        type="button"
                        aria-label={`${isOpen ? "Свернуть" : "Раскрыть"} пакет ${pack.id}`}
                        aria-expanded={isOpen}
                        title={`${pack.childrenCount.toLocaleString("ru-RU")} вложенных пакетов · ${isOpen ? "свернуть" : "раскрыть"}`}
                        onClick={() => onToggle(pack.id)}
                      >
                        {pack.childrenCount.toLocaleString("ru-RU")}{" "}
                        {isOpen ? (
                          <ChevronDown size={14} />
                        ) : (
                          <ChevronRight size={14} />
                        )}
                      </button>
                    )}
                    <PackDetailsLink
                      packId={pack.id}
                      inn={pack.inn}
                      className="pack-graph-open size-6"
                    />
                  </div>
                </div>
                {pack.parentId !== null && (
                  <span className="pack-graph-port pack-graph-port-in" />
                )}
                {pack.childrenCount > 0 && (
                  <span className="pack-graph-port pack-graph-port-out" />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
      <div
        className="pack-graph-controls"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Уменьшить масштаб"
          title="Уменьшить"
          onClick={() => zoom(1 / 1.2)}
        >
          <Minus />
        </Button>
        <span className="min-w-10 text-center text-xs tabular-nums">
          {Math.round(viewport.scale * 100)}%
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Увеличить масштаб"
          title="Увеличить"
          onClick={() => zoom(1.2)}
        >
          <Plus />
        </Button>
        <span className="mx-1 h-5 border-l border-border" />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Показать весь граф"
          title="Показать весь граф (0)"
          onClick={fit}
        >
          <Crosshair />
        </Button>
        <span className="mx-1 h-5 border-l border-border" />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Расстояния между пакетами"
              title="Настроить расстояния"
            >
              <SlidersHorizontal />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="start"
            className="w-80 max-w-[92vw] space-y-5 rounded-xl"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div>
              <p className="text-sm font-semibold">Расстояния на холсте</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Настройте плотность текущей иерархии
              </p>
            </div>
            {(
              [
                ["horizontal", "Между пакетами", "Расстояние между пакетами"],
                ["vertical", "Между уровнями", "Расстояние между уровнями"],
              ] as const
            ).map(([key, label, aria]) => (
              <label key={key} className="flex flex-col gap-3">
                <span className="flex items-center justify-between gap-3 text-sm">
                  <span>{label}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {spacing[key]} px
                  </span>
                </span>
                <input
                  type="range"
                  aria-label={aria}
                  min={GRAPH_SPACING_LIMITS[key].min}
                  max={GRAPH_SPACING_LIMITS[key].max}
                  step={4}
                  value={spacing[key]}
                  onChange={(event) =>
                    setSpacing((current) => ({
                      ...current,
                      [key]: Number(event.target.value),
                    }))
                  }
                  className="h-5 w-full cursor-pointer accent-primary"
                />
              </label>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              disabled={
                spacing.horizontal === DEFAULT_GRAPH_SPACING.horizontal &&
                spacing.vertical === DEFAULT_GRAPH_SPACING.vertical
              }
              onClick={() => setSpacing({ ...DEFAULT_GRAPH_SPACING })}
            >
              Сбросить расстояния
            </Button>
          </PopoverContent>
        </Popover>
      </div>
      <div className="pack-graph-hint">
        Перетаскивайте холст · Колесо — масштаб
      </div>
    </div>
  );
}
