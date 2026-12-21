import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAuditRequest,
  initialState,
  optionTitle,
} from "../src/features/AuditLogs/model/filters.ts";

const permissions = new Set(["Users.View", "Organizations.View"]);
function request(filters, rights = permissions) {
  return buildAuditRequest(
    { ...initialState, filters: { ...initialState.filters, ...filters } },
    rights,
  );
}

test("при открытии журнала запрашивается первая страница без ограничения по текущей организации", () => {
  assert.deepEqual(request({}).body, { page: 1, size: 50, ascending: false });
});

test("массивы значений, нулевой раздел и результат с ошибкой отправляются без потерь", () => {
  const values = {
    ...initialState.filters,
    search: "  запуск  ",
    success: "no",
    userIds: [9, 15],
    organizationIds: [2],
    actions: [3],
    sections: [0, 7],
    statusCodes: "400, 403 400",
  };
  const result = buildAuditRequest(
    { page: 3, size: 25, ascending: true, filters: values },
    permissions,
  );
  assert.deepEqual(result.body, {
    page: 3,
    size: 25,
    ascending: true,
    search: "запуск",
    success: false,
    userIds: [9, 15],
    organizationIds: [2],
    actions: [3],
    sections: [0, 7],
    statusCodes: [400, 403],
  });
});

test("идентификаторы пользователей и организаций учитываются только при наличии соответствующего права", () => {
  const filters = { userIds: [1], organizationIds: [2], success: "yes" };
  assert.deepEqual(request(filters, new Set(["Audit.View"])).body, {
    page: 1,
    size: 50,
    ascending: false,
    success: true,
  });
  assert.equal(request(filters, new Set(["Users.View"])).body.organizationIds, undefined);
  assert.equal(request(filters, new Set(["Organizations.View"])).body.userIds, undefined);
});

test("локальные границы периода сохраняют секунды при переводе в UTC", () => {
  const from = "2026-12-01T10:30:01";
  const to = "2026-12-01T12:15:59";
  const { body } = request({ from, to });
  assert.equal(body.from, new Date(2026, 11, 1, 10, 30, 1).toISOString());
  assert.equal(body.to, new Date(2026, 11, 1, 12, 15, 59).toISOString());
  assert.ok(request({ from: to, to: from }).error);
  assert.ok(request({ from: "invalid" }).error);
  assert.ok(request({ to: "2026-02-31T12:00" }).error);
});

test("некорректные коды и слишком длинный текст не создают запрос", () => {
  for (const statusCodes of ["200, error", "4.5", "2147483648", "1e2"]) {
    assert.ok(request({ statusCodes }).error);
  }
  assert.ok(request({ search: "я".repeat(201) }).error);
  assert.ok(request({ search: "я".repeat(200) }).body);
});

test("подпись из справочника имеет приоритет над системным именем", () => {
  assert.equal(optionTitle({ value: 1, name: "Create", title: "создание" }), "Создание");
  assert.equal(optionTitle({ value: 1, name: "Create", title: "" }), "Create");
});
