import assert from 'node:assert/strict';
import test from 'node:test';
import { newDocumentIds } from '../src/features/Tasks/models/documentArrivals.ts';
import { retryDisabledReason } from '../src/features/Tasks/models/documentRetry.ts';
import { changeDocumentFilters, readDocumentFilters } from '../src/features/Tasks/models/documentFilters.ts';

test('Восстанавливает фильтры из адреса и не меняет параметры карточки', () => {
  const initial = new URLSearchParams('tab=documents&source=jobs');
  const filter = { group: 'Active', documentType: 'SUZ_ORDER', statusKey: 'SendOrder', page: 3, size: 25 };
  const next = changeDocumentFilters(initial, filter);
  assert.deepEqual(readDocumentFilters(next), filter);
  assert.equal(next.get('tab'), 'documents');
  assert.equal(next.get('source'), 'jobs');
  assert.equal(initial.has('docPage'), false);
});

test('Смена группы, типа, статуса или размера страницы возвращает на первую страницу', () => {
  const params = new URLSearchParams('tab=documents&docPage=8&docGroup=Failed&docType=SUZ_ORDER');
  for (const patch of [{ group: 'Active' }, { documentType: undefined }, { statusKey: 'Draft' }, { size: 50 }]) {
    assert.equal(readDocumentFilters(changeDocumentFilters(params, patch)).page, 1);
  }
  const reset = changeDocumentFilters(params, { group: 'All', documentType: undefined, statusKey: undefined });
  assert.equal(reset.toString(), 'tab=documents');
});

test('Некорректные значения не отправляются как группа, страница или размер', () => {
  const params = new URLSearchParams('docPage=9999999999&docSize=5000&docGroup=Unknown&docStatus=%20');
  assert.deepEqual(readDocumentFilters(params), {
    group: 'All', page: 1, size: 10, documentType: undefined, statusKey: undefined,
  });
});

test('Можно снять задержку одного документа или повторить обработку после ошибки', () => {
  const scheduled = { group: 'Active', retryAt: '2027-01-05T05:10:00Z', isSuccess: false };
  assert.equal(retryDisabledReason(scheduled), null);
  assert.ok(retryDisabledReason({ ...scheduled, retryAt: null }));
  for (const group of ['Failed', 'NeedsAttention']) {
    assert.equal(retryDisabledReason({ group, isSuccess: false }), null);
  }
});

test('Черновик, отменённый и успешно завершённый документ нельзя запустить случайно', () => {
  for (const group of ['Draft', 'Cancelled', 'Completed']) {
    assert.ok(retryDisabledReason({ group, isSuccess: group === 'Completed', retryAt: '2027-01-05T05:10:00Z' }));
  }
});

test('Подсвечивает поступившие документы, включая первую запись в пустом списке', () => {
  const row = { id: '1', createdAt: '2026-12-22T13:00:00Z' };
  const newer = { id: '2', createdAt: '2026-12-22T13:00:01Z' };
  assert.deepEqual([...newDocumentIds(undefined, [row])], []);
  assert.deepEqual([...newDocumentIds([], [row])], ['1']);
  assert.deepEqual([...newDocumentIds([row], [newer, row, { ...newer, id: '3' }])], ['2', '3']);
});

test('Обновление статуса или появление старой строки со следующей страницы не считается поступлением', () => {
  const row = { id: '1', createdAt: '2026-12-22T13:00:00Z' };
  const older = { id: '2', createdAt: '2026-12-22T12:00:00Z' };
  assert.equal(newDocumentIds([row], [{ ...row, status: 'Processing' }, older]).size, 0);
  assert.equal(newDocumentIds([row], []).size, 0);
});
