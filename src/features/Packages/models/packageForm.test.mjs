import assert from "node:assert/strict";
import test from "node:test";
import { packageDraft, packagePayload, validatePackage } from "./packageForm.ts";
import { packageSearch, updatePackageSearch } from "./search.ts";

const item = {
  id: 8,
  name: "Набор",
  gtin: "00001234567890",
  article: "0001",
  product: { id: 2, name: "Сок" },
  packageLevel: 25,
  emissionMethod: 4,
  useBuffer: true,
  minBufferSize: 50,
  printTemplate: { id: 7, isActive: false },
  childComponents: [
    { childPackageId: 4, sortOrder: 1, quantity: 3 },
    { childPackageId: 3, sortOrder: 0, quantity: 1 },
  ],
};

test("изменение названия не заменяет состав набора, не теряет нули и не снимает шаблон", () => {
  const draft = packageDraft(item);
  assert.deepEqual(
    draft.units.map((unit) => unit.id),
    [3, 4],
  );
  const body = packagePayload({ ...draft, name: "  Новое имя  " }, item);
  assert.equal(body.name, "Новое имя");
  assert.equal(body.productId, 2);
  assert.equal(body.gtin, item.gtin);
  assert.equal(body.article, item.article);
  assert.equal(body.printTemplateId, 7);
  assert.ok(!("childComponentIds" in body));
  assert.ok(!("barcodeTemplateId" in body));
});

test("добавление и явная очистка дочерних упаковок используют идентификаторы упаковок", () => {
  const draft = packageDraft(item);
  assert.deepEqual(packagePayload(draft).childComponentIds, [3, 4]);
  assert.deepEqual(packagePayload({ ...draft, units: [{ id: 9 }] }, item).childComponentIds, [9]);
  assert.deepEqual(packagePayload({ ...draft, units: [] }, item).childComponentIds, []);
  assert.deepEqual(packagePayload({ ...draft, packageLevel: "10" }, item).childComponentIds, []);
  assert.equal(packagePayload({ ...draft, template: undefined }, item).printTemplateId, 0);
});

test("скрытые настройки буфера и скрипта не попадают в другую схему эмиссии", () => {
  const draft = { ...packageDraft(item), scriptExternalId: "script-id", barcodeTemplate: "2" };
  const l4 = packagePayload(draft);
  assert.equal(l4.scriptExternalId, null);
  assert.equal(l4.minBufferSize, 50);
  assert.equal(l4.barcodeTemplateId, 2);
  const l3 = packagePayload({ ...draft, emissionMethod: "3" });
  assert.equal(l3.scriptExternalId, "script-id");
  assert.equal(l3.useBuffer, false);
  assert.equal(l3.minBufferSize, 0);
});

test("форма проверяет GTIN, артикул, размер буфера, продукт и обязательный скрипт", () => {
  const draft = packageDraft(item);
  assert.equal(validatePackage(draft), "");
  assert.equal(validatePackage({ ...draft, gtin: "", article: "", minBufferSize: "0" }), "");
  for (const patch of [
    { gtin: "123" },
    { article: "А" },
    { minBufferSize: "-1" },
    { minBufferSize: "" },
    { product: undefined },
    { emissionMethod: "3" },
    { name: "   " },
    { packageLevel: "" },
  ]) {
    assert.ok(validatePackage({ ...draft, ...patch }));
  }
});

test("поиск учитывает несколько уровней и выключенный буфер, при смене фильтра сбрасывает страницу", () => {
  const params = new URLSearchParams(
    "q=0001&level=10&level=30&level=10&level=NaN&product=3&buffer=false&page=5&size=50",
  );
  assert.deepEqual(packageSearch(params), {
    Page: 5,
    Size: 50,
    SearchQuery: "0001",
    ProductId: 3,
    PackageLevels: [10, 30],
    IsEnabledBuffer: false,
  });
  const next = updatePackageSearch(params, "level", ["25"]);
  assert.deepEqual(next.getAll("level"), ["25"]);
  assert.equal(packageSearch(next).Page, 1);
  assert.equal(packageSearch(new URLSearchParams("size=999")).Size, 25);
});
