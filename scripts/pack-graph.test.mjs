import assert from "node:assert/strict";
import test from "node:test";
import {
  CHILD_PAGE_SIZE,
  MAX_EXPANDED_BRANCHES,
  MAX_GRAPH_NODES,
  NODE_HEIGHT,
  NODE_WIDTH,
  DEFAULT_GRAPH_SPACING,
  normalizeGraphSpacing,
  readGraphSpacing,
  collapsePackBranch,
  layoutPackGraph,
  linkChanges,
  readPackGraph,
} from "../src/features/Packs/graph/model.ts";

import { packLevel } from "../src/shared/lib/packLevel.ts";

test("граф и карточки одинаково распознают код и название каждого уровня", () => {
  for (const [id, name] of [[10, "UNIT"], [20, "GROUP"], [25, "SET"], [30, "BOX"], [40, "PALLET"]]) {
    const level = packLevel(id);
    assert.equal(level.name, name);
    assert.equal(level.tone, name.toLowerCase());
    assert.deepEqual(packLevel(String(id)), level);
    assert.deepEqual(packLevel(` ${name.toLowerCase()} `), level);
  }
});

test("неизвестный уровень сохраняет код и получает нейтральную иконку", () => {
  assert.equal(packLevel(99).name, "99");
  assert.equal(packLevel("OTHER").tone, "unknown");
  assert.equal(packLevel("").name, "—");
});

const options = { jobId: 7, inn: "123", page: 1, expanded: {} };
const pack = (id, parentId = null, packageLevel = 10, extra = {}) => ({
  id,
  parentId,
  packageLevel,
  inn: "123",
  reservedForJobId: 7,
  childrenCount: 0,
  status: 0,
  productionStatus: 0,
  code: { ic: `code-${id}` },
  ...extra,
});
const fixture = () => [
  pack(1, null, 40),
  pack(2, 1, 30),
  pack(3, 2),
  pack(4, 1, 30),
  pack(5, 4),
  pack(9, null, 30),
];
const load = (
  source,
  overrides = {},
  previous,
  signal = new AbortController().signal,
) => readPackGraph(source, { ...options, ...overrides }, signal, previous);
const full = { 1: CHILD_PAGE_SIZE, 2: CHILD_PAGE_SIZE, 4: CHILD_PAGE_SIZE };

function sourceFor(records) {
  const rows = records.map((row) => ({
    ...row,
    childrenCount: records.filter((child) => child.parentId === row.id).length,
  }));
  const calls = [];
  return {
    calls,
    async search(filter, signal) {
      signal.throwIfAborted();
      calls.push({ kind: "search", filter });
      const result = rows.filter(
        (row) =>
          row.reservedForJobId === filter.jobId &&
          (!filter.isRootOnly || row.parentId === null) &&
          (filter.hasChildren === undefined ||
            row.childrenCount > 0 === filter.hasChildren) &&
          (!filter.packageLevels ||
            filter.packageLevels.includes(row.packageLevel)) &&
          (filter.parentId === undefined || row.parentId === filter.parentId),
      );
      if (filter.sortBy === "packageLevel")
        result.sort(
          (a, b) =>
            (Number(a.packageLevel) - Number(b.packageLevel)) *
            (filter.sortDesc ? -1 : 1),
        );
      const offset = ((filter.page ?? 1) - 1) * filter.size;
      return {
        items: structuredClone(result.slice(offset, offset + filter.size)),
        hasNext: result.length > offset + filter.size,
      };
    },
    async byIds(ids, signal) {
      signal.throwIfAborted();
      calls.push({ kind: "byIds", ids });
      return structuredClone(rows.filter((row) => ids.includes(row.id)));
    },
  };
}

test("сначала показывается только верхний PALLET, запросов детей нет", async () => {
  const source = sourceFor(fixture());
  const snapshot = await load(source);
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [1],
  );
  assert.deepEqual(snapshot.expanded, []);
  assert.equal(snapshot.rootLevel, 40);
  assert.equal(layoutPackGraph(snapshot.nodes).edges.length, 0);
  assert.ok(!source.calls.some((call) => call.filter?.parentId));
  assert.equal(source.calls[0].filter.size, 1);
  assert.equal(source.calls[0].filter.sortBy, "packageLevel");
  assert.ok(
    source.calls.every(
      (call) => call.kind !== "search" || call.filter.isRootOnly === true,
    ),
  );
});

test("IsRootOnly=false передаётся в endpoint и снимает ограничения на ParentId и верхний уровень", async () => {
  const source = sourceFor(fixture());
  const snapshot = await load(source, { isRootOnly: false });
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [1, 2, 3, 4, 5, 9],
  );
  assert.deepEqual(snapshot.expanded, []);
  assert.equal(source.calls.length, 1);
  assert.equal(source.calls[0].filter.isRootOnly, false);
  assert.equal(source.calls[0].filter.packageLevels, undefined);
  assert.equal(snapshot.rootLevel, undefined);
});

test("при отключённом флаге видны пакеты с родителем вне начальной выборки", async () => {
  const source = sourceFor([pack(2, 1, 30), pack(3, 2)]);
  assert.equal((await load(source)).nodes.length, 0);
  const snapshot = await load(source, { isRootOnly: false });
  const closed = layoutPackGraph(
    snapshot.nodes,
    snapshot.nodes.map((node) => node.id),
  );
  assert.deepEqual(
    closed.nodes.map((node) => node.pack.id),
    [2],
  );
  assert.equal(snapshot.nodes.find((node) => node.id === 2).parentId, 1);
});

test("IsRootOnly применяется к обзору, не к запросам непосредственных детей", async () => {
  for (const isRootOnly of [true, false]) {
    const source = sourceFor(fixture());
    await load(source, { isRootOnly, expanded: { 1: 12 } });
    const calls = source.calls.filter(
      (call) => call.filter?.parentId !== undefined,
    );
    assert.equal(calls.length, 1);
    assert.equal(calls[0].filter.isRootOnly, undefined);
    assert.equal(calls[0].filter.parentId, 1);
  }
});

test("в режиме всех пакетов скрытый потомок не раскрывается без открытия родителя", async () => {
  const source = sourceFor(fixture());
  await load(source, { isRootOnly: false, expanded: { 2: 12 } });
  assert.ok(!source.calls.some((call) => call.filter?.parentId !== undefined));
});

test("«Только с вложениями» отбирает непустые пакеты до пагинации в обоих режимах", async () => {
  const records = [pack(8, null, 40), ...fixture()];
  for (const isRootOnly of [true, false]) {
    const source = sourceFor(records);
    const snapshot = await load(source, {
      isRootOnly,
      onlyWithChildren: true,
      rootPageSize: 1,
    });
    assert.deepEqual(
      snapshot.nodes.map((node) => node.id),
      [1],
    );
    assert.equal(snapshot.hasNext, !isRootOnly);
    assert.ok(source.calls.every((call) => call.filter?.hasChildren === true));
    if (!isRootOnly) {
      const second = await load(source, {
        isRootOnly,
        onlyWithChildren: true,
        rootPageSize: 1,
        page: 2,
      });
      assert.deepEqual(
        second.nodes.map((node) => node.id),
        [2],
      );
    }
  }
});

test("пустой верхний PALLET не скрывает непустые корневые BOX", async () => {
  const snapshot = await load(
    sourceFor([pack(1, null, 40), pack(2, null, 30), pack(3, 2)]),
    { onlyWithChildren: true },
  );
  assert.equal(snapshot.rootLevel, 30);
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [2],
  );
});

test("фильтр вложений не скрывает UNIT при раскрытии и не ограничивает поиск по ID", async () => {
  const source = sourceFor(fixture());
  const snapshot = await load(source, {
    onlyWithChildren: true,
    expanded: full,
  });
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id).sort(),
    [1, 2, 3, 4, 5],
  );
  assert.ok(
    source.calls
      .filter((call) => call.filter?.parentId !== undefined)
      .every((call) => call.filter.hasChildren === undefined),
  );
  const focused = await load(source, { onlyWithChildren: true, focusId: 3 });
  assert.deepEqual(
    focused.nodes.map((node) => node.id),
    [3],
  );
});

test("выключенный фильтр сохраняет пустые упаковки и не отправляет HasChildren=false", async () => {
  const source = sourceFor([pack(1, null, 40)]);
  const snapshot = await load(source, { onlyWithChildren: false });
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [1],
  );
  assert.ok(
    source.calls.every((call) => call.filter?.hasChildren === undefined),
  );
});

test("выбранный размер страницы управляет пагинацией в обоих режимах IsRootOnly", async () => {
  const records = [
    ...Array.from({ length: 55 }, (_, i) => pack(i + 1, null, 40)),
    ...Array.from({ length: 24 }, (_, i) => pack(i + 1000, 1, 30)),
  ];
  for (const isRootOnly of [true, false]) {
    for (const rootPageSize of [1, 4, 8, 12, 24, 48]) {
      const source = sourceFor(records);
      const snapshot = await load(source, {
        isRootOnly,
        rootPageSize,
        page: 2,
      });
      const eligible = records.filter(
        (node) => !isRootOnly || node.parentId === null,
      );
      assert.deepEqual(
        snapshot.nodes.map((node) => node.id),
        eligible.slice(rootPageSize, rootPageSize * 2).map((node) => node.id),
      );
      assert.equal(snapshot.hasNext, eligible.length > rootPageSize * 2);
      const calls = source.calls.filter((call) => call.kind === "search");
      assert.equal(calls.at(-1).filter.size, rootPageSize);
      assert.equal(calls.at(-1).filter.page, 2);
      assert.ok(calls.every((call) => call.filter.parentId === undefined));
      if (isRootOnly) assert.equal(calls[0].filter.size, 1);
    }
  }
});

test("размер начальной страницы не меняет загрузку детей при раскрытии", async () => {
  const source = sourceFor([
    pack(1, null, 40),
    pack(2, null, 40),
    ...Array.from({ length: 24 }, (_, i) => pack(i + 1000, 1, 30)),
  ]);
  const snapshot = await load(source, {
    rootPageSize: 1,
    expanded: { 1: CHILD_PAGE_SIZE },
  });
  assert.equal(snapshot.nodes.length, 1 + CHILD_PAGE_SIZE);
  assert.equal(snapshot.hasNext, true);
  assert.deepEqual(snapshot.hasMoreChildren, [1]);
  assert.equal(
    source.calls.find((call) => call.filter?.parentId === 1).filter.size,
    CHILD_PAGE_SIZE,
  );
});

test("неверная настройка размера не приводит к неограниченному запросу", async () => {
  const records = Array.from({ length: 55 }, (_, i) => pack(i + 1, null, 40));
  for (const rootPageSize of [
    undefined,
    null,
    "48",
    -1,
    0,
    7,
    3.5,
    Infinity,
    NaN,
    500000,
  ]) {
    const source = sourceFor(records);
    const snapshot = await load(source, { rootPageSize });
    assert.equal(snapshot.nodes.length, 8);
    assert.equal(source.calls.at(-1).filter.size, 8);
    assert.equal(snapshot.hasNext, true);
  }
});

test("если PALLET нет, начальный уровень BOX; пустой верхний короб тоже виден", async () => {
  const snapshot = await load(
    sourceFor(
      fixture()
        .filter((node) => node.id !== 1)
        .map((node) =>
          node.parentId === 1 ? { ...node, parentId: null } : node,
        ),
    ),
  );
  assert.equal(snapshot.rootLevel, 30);
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id).sort((a, b) => a - b),
    [2, 4, 9],
  );
  assert.deepEqual(snapshot.expanded, []);
});

test("UNIT может быть верхним уровнем, если более высоких упаковок нет", async () => {
  const snapshot = await load(sourceFor([pack(3), pack(4)]));
  assert.equal(snapshot.rootLevel, 10);
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [3, 4],
  );
});

test("раскрытие PALLET загружает только непосредственные BOX, не UNIT", async () => {
  const source = sourceFor(fixture());
  const snapshot = await load(source, { expanded: { 1: 12 } });
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [1, 2, 4],
  );
  assert.deepEqual(snapshot.expanded, [1]);
  assert.deepEqual(
    source.calls
      .filter((call) => call.filter?.parentId)
      .map((call) => call.filter.parentId),
    [1],
  );
});

test("следующий клик раскрывает только выбранный BOX", async () => {
  const source = sourceFor(fixture());
  const snapshot = await load(source, { expanded: { 1: 12, 2: 12 } });
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [1, 2, 4, 3],
  );
  assert.deepEqual(
    source.calls
      .filter((call) => call.filter?.parentId)
      .map((call) => call.filter.parentId),
    [1, 2],
  );
  assert.equal(
    snapshot.nodes.some((node) => node.id === 5),
    false,
  );
});

test("фоновое обновление не раскрывает новые уровни", async () => {
  const before = await load(sourceFor(fixture()), { expanded: { 1: 12 } });
  const source = sourceFor([...fixture(), pack(6, 2)]);
  const after = await load(source, { expanded: { 1: 12 } }, before);
  assert.deepEqual(
    after.nodes.map((node) => node.id),
    [1, 2, 4],
  );
  assert.equal(after.nodes.find((node) => node.id === 2).childrenCount, 2);
  assert.ok(!source.calls.some((call) => call.filter?.parentId === 2));
});

test("новый ребёнок виден в раскрытой ветке при следующем обновлении", async () => {
  const before = await load(sourceFor(fixture()), {
    expanded: { 1: 12, 2: 12 },
  });
  const after = await load(
    sourceFor([...fixture(), pack(6, 2)]),
    { expanded: { 1: 12, 2: 12 } },
    before,
  );
  assert.equal(
    after.nodes.some((node) => node.id === 6),
    true,
  );
  assert.equal(
    after.nodes.some((node) => node.id === 5),
    false,
  );
});

test("разагрегированный UNIT удаляется из текущего дерева, а разрыв фиксируется", async () => {
  const before = await load(sourceFor(fixture()), { expanded: full });
  const records = fixture().map((row) =>
    row.id === 3 ? { ...row, parentId: null } : row,
  );
  const after = await load(sourceFor(records), { expanded: full }, before);
  assert.equal(
    after.nodes.some((node) => node.id === 3),
    false,
  );
  assert.deepEqual(
    after.changes.map(({ childId, from, to }) => ({ childId, from, to })),
    [{ childId: 3, from: 2, to: null }],
  );
  assert.ok(
    !layoutPackGraph(after.nodes).edges.some((edge) => edge.id === "2:3"),
  );
});

test("перенос в закрытый BOX не раскрывает этот BOX автоматически", async () => {
  const expanded = { 1: 12, 2: 12 };
  const before = await load(sourceFor(fixture()), { expanded });
  const records = fixture().map((row) =>
    row.id === 3 ? { ...row, parentId: 4 } : row,
  );
  const after = await load(sourceFor(records), { expanded }, before);
  assert.equal(
    after.nodes.some((node) => node.id === 3),
    false,
  );
  assert.deepEqual(
    after.changes.map(({ from, to }) => ({ from, to })),
    [{ from: 2, to: 4 }],
  );
  const opened = await load(sourceFor(records), { expanded: full }, after);
  assert.ok(
    layoutPackGraph(opened.nodes).edges.some((edge) => edge.id === "4:3"),
  );
});

test("сворачивание ветки сбрасывает раскрытие всех её потомков", async () => {
  const before = await load(sourceFor(fixture()), { expanded: full });
  const closed = collapsePackBranch(full, 1, before.nodes);
  assert.deepEqual(closed, {});
  const after = await load(sourceFor(fixture()), { expanded: closed }, before);
  assert.deepEqual(
    after.nodes.map((node) => node.id),
    [1],
  );
  const reopened = await load(
    sourceFor(fixture()),
    { expanded: { 1: 12 } },
    after,
  );
  assert.deepEqual(
    reopened.nodes.map((node) => node.id),
    [1, 2, 4],
  );
  assert.deepEqual(reopened.changes, []);
});

test("«Свернуть всё» возвращает только верхний уровень и не делает запросы детей", async () => {
  const before = await load(sourceFor(fixture()), { expanded: full });
  const source = sourceFor(fixture());
  const after = await load(source, { expanded: {} }, before);
  assert.deepEqual(
    after.nodes.map((node) => node.id),
    [1],
  );
  assert.deepEqual(after.expanded, []);
  assert.deepEqual(after.changes, []);
  assert.ok(!source.calls.some((call) => call.filter?.parentId));
  assert.deepEqual(source.calls.find((call) => call.kind === "byIds").ids, [1]);
});

test("поиск по ID тоже начинается с одной свёрнутой карточки", async () => {
  const source = sourceFor(fixture());
  const snapshot = await load(source, { focusId: 2 });
  assert.deepEqual(
    snapshot.nodes.map((node) => node.id),
    [2],
  );
  assert.deepEqual(snapshot.expanded, []);
  assert.equal(source.calls.length, 1);
  await assert.rejects(
    load(sourceFor([pack(1, null, 40, { inn: "999" })]), { focusId: 1 }),
    /не найден/,
  );
  await assert.rejects(
    load(sourceFor([pack(1, null, 40, { reservedForJobId: 99 })]), {
      focusId: 1,
    }),
    /не найден/,
  );
});

test("чужое задание и ИНН не добавляются в дерево", async () => {
  const snapshot = await load(
    sourceFor([
      ...fixture(),
      pack(6, 1, 30, { inn: "999" }),
      pack(7, 1, 30, { reservedForJobId: 99 }),
    ]),
    { expanded: full },
  );
  assert.ok(
    snapshot.nodes.every(
      (node) => node.inn === "123" && node.reservedForJobId === 7,
    ),
  );
});

test("начальный запрос задания на 500 000 пакетов не загружает их детей", async () => {
  const source = {
    async search(filter) {
      assert.equal(filter.parentId, undefined);
      return {
        items: [pack(1, null, 40, { childrenCount: 500000 })],
        hasNext: false,
      };
    },
    async byIds() {
      throw Error("Не должно быть обхода");
    },
  };
  const snapshot = await load(source);
  assert.equal(snapshot.nodes.length, 1);
  assert.deepEqual(snapshot.expanded, []);
});

test("явно раскрытые ветки ограничены 180 узлами и восемью запросами детей", async () => {
  let childrenRequests = 0;
  const roots = Array.from({ length: 8 }, (_, i) =>
    pack(i + 1, null, 40, { childrenCount: 62500 }),
  );
  const source = {
    async search(filter) {
      if (filter.sortBy === "packageLevel")
        return { items: [roots[0]], hasNext: true };
      if (!filter.parentId) return { items: roots, hasNext: true };
      childrenRequests++;
      assert.ok(filter.size <= 48);
      return {
        items: Array.from({ length: filter.size }, (_, i) =>
          pack(filter.parentId * 1000 + i, filter.parentId),
        ),
        hasNext: true,
      };
    },
    async byIds() {
      return [];
    },
  };
  const selected = {
    expanded: Object.fromEntries(roots.map((row) => [row.id, 48])),
  };
  const before = await load(source, selected);
  assert.equal(before.nodes.length, MAX_GRAPH_NODES);
  assert.ok(childrenRequests <= MAX_EXPANDED_BRANCHES);
  assert.equal(before.limited, true);
  const after = await load(source, selected, before);
  assert.equal(after.nodes.length, MAX_GRAPH_NODES);
  assert.ok(after.expanded.length > 0);
  assert.deepEqual(
    (await load(source, { expanded: {} }, after)).nodes.map((node) => node.id),
    roots.map((node) => node.id),
  );
});

test("ошибка запроса раскрываемой ветки отклоняет снимок целиком", async () => {
  const source = sourceFor(fixture());
  const search = source.search.bind(source);
  source.search = async (filter, signal) => {
    if (filter.parentId) throw Error("upstream unavailable");
    return search(filter, signal);
  };
  assert.equal((await load(source)).nodes.length, 1);
  await assert.rejects(
    load(source, { expanded: { 1: 12 } }),
    /upstream unavailable/,
  );
});

test("отмена останавливает загрузку", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    load(sourceFor(fixture()), {}, undefined, controller.signal),
    { name: "AbortError" },
  );
});

test("иерархия идёт сверху вниз, родитель центрируется над детьми", async () => {
  const snapshot = await load(sourceFor(fixture()), { expanded: full });
  const layout = layoutPackGraph(snapshot.nodes);
  for (const { parent, child } of layout.edges)
    assert.ok(child.y >= parent.y + NODE_HEIGHT);
  const children = layout.nodes.filter((node) => node.pack.parentId === 1);
  const parent = layout.nodes.find((node) => node.pack.id === 1);
  assert.equal(parent.x, (children[0].x + children[children.length - 1].x) / 2);
  for (const node of layout.nodes)
    for (const other of layout.nodes) {
      if (node !== other && node.y === other.y)
        assert.ok(Math.abs(node.x - other.x) >= NODE_WIDTH);
    }
});

test("повреждённые циклы не зацикливают раскладку и сворачивание", () => {
  const nodes = [pack(1, 2, 40), pack(2, 1, 30), pack(3, 3)];
  const layout = layoutPackGraph(nodes);
  assert.equal(layout.nodes.length, 3);
  assert.ok(
    layout.nodes.every(
      (node) => Number.isFinite(node.x) && Number.isFinite(node.y),
    ),
  );
  assert.deepEqual(collapsePackBranch({ 1: 12, 2: 12, 3: 12 }, 1, nodes), {
    3: 12,
  });
});

test("загрузка и сворачивание сами по себе не считаются изменением ParentId", () => {
  assert.deepEqual(linkChanges([pack(3, 2)], [], 10), []);
  assert.deepEqual(linkChanges([], [pack(3, 2)], 10), []);
});

test("расстояния регулируются отдельно по горизонтали и вертикали", async () => {
  const snapshot = await load(sourceFor(fixture()), { expanded: full });
  const ordinary = layoutPackGraph(snapshot.nodes);
  const spaced = layoutPackGraph(snapshot.nodes, [], {
    horizontal: 160,
    vertical: 200,
  });
  const at = (layout, id) => layout.nodes.find((node) => node.pack.id === id);
  assert.ok(
    at(spaced, 4).x - at(spaced, 2).x > at(ordinary, 4).x - at(ordinary, 2).x,
  );
  assert.equal(at(spaced, 2).y - at(spaced, 1).y, NODE_HEIGHT + 200);
  assert.deepEqual(
    spaced.edges.map((edge) => edge.id),
    ordinary.edges.map((edge) => edge.id),
  );
});

test("сохранённые расстояния проверяются и ограничиваются безопасным диапазоном", () => {
  assert.deepEqual(readGraphSpacing(null), DEFAULT_GRAPH_SPACING);
  assert.deepEqual(readGraphSpacing("не JSON"), DEFAULT_GRAPH_SPACING);
  assert.deepEqual(readGraphSpacing('{"horizontal":120,"vertical":200}'), {
    horizontal: 120,
    vertical: 200,
  });
  assert.deepEqual(
    normalizeGraphSpacing({ horizontal: -100, vertical: 100000 }),
    { horizontal: 16, vertical: 240 },
  );
  assert.deepEqual(
    normalizeGraphSpacing({ horizontal: NaN, vertical: "84" }),
    DEFAULT_GRAPH_SPACING,
  );
});
