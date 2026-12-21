import assert from "node:assert/strict";
import test from "node:test";
import { codesExportQuery } from "../src/features/Tasks/models/codesExport.ts";
import {
  activeFilters,
  codesQuery,
  parseJobId,
  readCodesState,
  resetCodesFilters,
  updateCodesParams,
} from "../src/features/Packs/search/model.ts";

test("IC, GTIN и SN сохраняют ведущие нули; массивы отправляются повторяющимися параметрами", () => {
  const state = readCodesState(
    new URLSearchParams(
      "ic=00123&sn=0007&gtin=00460&statuses=1&statuses=2&statuses=1&packageLevels=10,30",
    ),
  );
  const params = new URLSearchParams(codesQuery(state).search);
  assert.equal(params.get("ic"), "00123");
  assert.equal(params.get("sn"), "0007");
  assert.equal(params.get("gtin"), "00460");
  assert.deepEqual(params.getAll("statuses"), ["1", "2"]);
  assert.deepEqual(params.getAll("packageLevels"), ["10", "30"]);
});

test("фильтры «без ошибок» и «свободные» передают false и учитываются как активные", () => {
  const state = readCodesState(
    new URLSearchParams("hasError=false&isReserved=false&isRootOnly=true"),
  );
  const params = new URLSearchParams(codesQuery(state).search);
  assert.equal(params.get("hasError"), "false");
  assert.equal(params.get("isReserved"), "false");
  assert.equal(params.get("isRootOnly"), "true");
  assert.equal(activeFilters(state.filters), 3);
});

test("смена фильтра и размера страницы сбрасывает страницу, переход по страницам сохраняет фильтры", () => {
  const original = new URLSearchParams("ic=123&page=8&size=25");
  const filtered = updateCodesParams(original, "gtin", "00460");
  assert.equal(filtered.has("page"), false);
  assert.equal(original.get("page"), "8");
  const next = updateCodesParams(filtered, "page", 2);
  assert.equal(next.get("page"), "2");
  assert.equal(next.get("ic"), "123");
  assert.equal(updateCodesParams(next, "size", 50).has("page"), false);
});

test("сброс удаляет фильтры и страницу, сохраняя размер и сортировку", () => {
  const params = resetCodesFilters(
    new URLSearchParams(
      "ic=001&hasError=false&page=9&size=75&sortBy=status&sortDesc=false",
    ),
  );
  assert.equal(params.toString(), "size=75&sortBy=status&sortDesc=false");
  assert.equal(activeFilters(readCodesState(params).filters), 0);
});

test("невалидные размеры страниц и сортировки не дают неограниченную выборку", () => {
  const state = readCodesState(
    new URLSearchParams("page=-1&size=500000&sortBy=unknown"),
  );
  assert.equal(state.page, 1);
  assert.equal(state.size, 25);
  assert.equal(state.sortBy, "createdAt");
});

test("COUNT использует фильтры без пагинации и сортировки", () => {
  const built = codesQuery(
    readCodesState(
      new URLSearchParams(
        "page=8&size=75&sortBy=status&sortDesc=false&jobId=7&hasError=false",
      ),
    ),
  );
  const count = new URLSearchParams(built.count);
  for (const key of ["page", "size", "sortBy", "sortDesc"])
    assert.equal(count.has(key), false);
  assert.equal(count.get("jobId"), "7");
  assert.equal(count.get("hasError"), "false");
});

test("даты покрывают локальный день целиком и отправляются в UTC", () => {
  const built = codesQuery(
    readCodesState(
      new URLSearchParams("createdFrom=2026-11-26&createdTo=2026-11-26"),
    ),
  );
  const params = new URLSearchParams(built.search);
  const start = new Date(params.get("createdFrom"));
  const end = new Date(params.get("createdTo"));
  assert.equal(start.getHours(), 0);
  assert.equal(end.getHours(), 23);
  assert.equal(end.getMilliseconds(), 999);
  assert.equal(start.getDate(), 26);
});

test("невозможная дата и обратный диапазон отклоняются до запроса", () => {
  assert.throws(
    () =>
      codesQuery(readCodesState(new URLSearchParams("createdFrom=2026-02-31"))),
    /существующую дату/,
  );
  assert.throws(
    () =>
      codesQuery(
        readCodesState(
          new URLSearchParams(
            "productionDateFrom=2026-11-27&productionDateTo=2026-11-26",
          ),
        ),
      ),
    /не может быть позже/,
  );
});

test("ID родителя поддерживает безопасные long, ID задания ограничен int", () => {
  assert.equal(
    new URLSearchParams(
      codesQuery(readCodesState(new URLSearchParams("parentId=4000000000")))
        .search,
    ).get("parentId"),
    "4000000000",
  );
  assert.throws(
    () => codesQuery(readCodesState(new URLSearchParams("jobId=4000000000"))),
    /целыми положительными/,
  );
  assert.throws(
    () => codesQuery(readCodesState(new URLSearchParams("parentId=1.5"))),
    /целыми положительными/,
  );
});

test("пустые фильтры и отключённое ограничение на корни не передаются", () => {
  const state = readCodesState(
    updateCodesParams(
      new URLSearchParams("isRootOnly=true"),
      "isRootOnly",
      false,
    ),
  );
  assert.equal(codesQuery(state).count, "");
});

test("в карточке упаковки поиск и подсчёт ограничены её ID даже после сброса фильтров", () => {
  const params = new URLSearchParams("tab=codes&packageId=99&ic=0001");
  const reset = resetCodesFilters(params);
  assert.equal(reset.get("tab"), "codes");
  for (const source of [params, reset]) {
    const { search, count } = codesQuery(readCodesState(source), { packageId: 7 });
    for (const query of [search, count]) {
      assert.deepEqual(new URLSearchParams(query).getAll("packageId"), ["7"]);
    }
  }
});

test("вкладка кодов фиксирует задание для поиска, подсчёта и сброса фильтров", () => {
  const params = new URLSearchParams("tab=codes&jobId=99&packageId=7&sn=0007&hasError=true&page=3&size=50&sortBy=status");
  const scope = { jobId: 42 };
  const { search, count } = codesQuery(readCodesState(params), scope);
  for (const query of [search, count]) {
    const values = new URLSearchParams(query);
    assert.deepEqual(values.getAll("jobId"), ["42"]);
    assert.equal(values.get("packageId"), "7");
    assert.equal(values.get("sn"), "0007");
    assert.equal(values.get("hasError"), "true");
  }
  assert.equal(new URLSearchParams(search).get("page"), "3");
  assert.equal(new URLSearchParams(count).has("page"), false);
  const reset = resetCodesFilters(params);
  assert.equal(reset.get("tab"), "codes");
  assert.equal(codesQuery(readCodesState(reset), scope).count, "jobId=42");
  assert.throws(() => codesQuery(readCodesState(params), { jobId: 0 }), /целыми положительными/);
});

test("выгрузка задания передаёт формат, статусы и уровни упаковки", () => {
  const { filters } = readCodesState(new URLSearchParams(
    "ic=012&sn=034&hasError=true&statuses=0,2&productionStatuses=5&packageLevels=10&packageLevels=30",
  ));
  assert.deepEqual(codesExportQuery(0, filters), {
    format: 0, packStatuses: [0, 2], productionStatuses: [5], packageLevels: [10, 30],
  });
  assert.equal(codesExportQuery(1, readCodesState(new URLSearchParams()).filters).packStatuses, undefined);
});

test("резервирование передаёт одинаковые условия для поиска и подсчёта", () => {
  for (const [url, mode, jobId, expected] of [
    ["", "all", "", ""],
    ["isReserved=false", "false", "", "isReserved=false"],
    ["isReserved=true", "true", "", "isReserved=true"],
    ["jobId=42", "true", "42", "jobId=42"],
    ["isReserved=true&jobId=42", "true", "42", "jobId=42"],
    ["isReserved=false&jobId=42", "false", "", "isReserved=false"],
  ]) {
    const state = readCodesState(new URLSearchParams(url));
    assert.equal(state.filters.isReserved, mode);
    assert.equal(state.filters.jobId, jobId);
    assert.equal(activeFilters(state.filters), url ? 1 : 0);
    const { search, count } = codesQuery(state);
    assert.equal(count, expected);
    const params = new URLSearchParams(search);
    for (const key of ["isReserved", "jobId"]) {
      assert.deepEqual(params.getAll(key), new URLSearchParams(expected).getAll(key));
    }
  }
});

test("выбор и сброс задания сохраняют режим резерва, смена режима убирает задание", () => {
  const start = new URLSearchParams("tab=codes&page=4&isReserved=true&ic=0001");
  const selected = updateCodesParams(start, "jobId", "42");
  assert.equal(selected.has("page"), false);
  assert.equal(selected.has("isReserved"), false);
  assert.equal(selected.get("jobId"), "42");
  assert.equal(codesQuery(readCodesState(selected), { packageId: 7 }).count, "ic=0001&jobId=42&packageId=7");
  const cleared = updateCodesParams(selected, "jobId", "");
  assert.equal(cleared.has("jobId"), false);
  assert.equal(cleared.get("isReserved"), "true");
  for (const mode of ["false", "all"]) {
    const next = updateCodesParams(selected, "isReserved", mode);
    assert.equal(next.has("jobId"), false);
    assert.equal(next.get("isReserved"), mode === "false" ? "false" : null);
    assert.equal(next.get("tab"), "codes");
    assert.equal(next.get("ic"), "0001");
  }
  assert.equal(resetCodesFilters(selected).toString(), "tab=codes");
});

test("во вкладке задания режим резерва из ссылки не влияет на поиск", () => {
  const link = new URLSearchParams("isReserved=false&jobId=11");
  assert.equal(codesQuery(readCodesState(link), { jobId: 42 }).count, "jobId=42");
});

test("прямой ввод ID задания допускает только положительные int и необязательный #", () => {
  for (const value of ["42", " #42 ", "0042"]) assert.equal(parseJobId(value), 42);
  for (const value of ["", "#", "0", "-1", "4.2", "L3-42", "2147483648"]) {
    assert.equal(parseJobId(value), undefined);
  }
});
