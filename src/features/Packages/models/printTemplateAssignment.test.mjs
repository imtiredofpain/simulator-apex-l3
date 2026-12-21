import assert from 'node:assert/strict';
import test from 'node:test';

import { toCreatePackagePrintTemplateId, toUpdatePackagePrintTemplateId } from './printTemplateAssignment.ts';

test('преобразует выбранный шаблон в идентификатор', () => {
	assert.equal(toCreatePackagePrintTemplateId('42'), 42);
	assert.equal(toUpdatePackagePrintTemplateId('42', null), 42);
});

test('преобразует незаданное значение при создании в null', () => {
	assert.equal(toCreatePackagePrintTemplateId(''), null);
	assert.equal(toCreatePackagePrintTemplateId(null), null);
	assert.equal(toCreatePackagePrintTemplateId(undefined), null);
	assert.equal(toCreatePackagePrintTemplateId('__none__'), null);
});

test('преобразует незаданное значение в команду снятия существующего назначения', () => {
	assert.equal(toUpdatePackagePrintTemplateId('__none__', 42), 0);
});

test('сохраняет текущее значение, если назначение не изменилось', () => {
	assert.equal(toUpdatePackagePrintTemplateId('__none__', null), null);
	assert.equal(toUpdatePackagePrintTemplateId(undefined, undefined), null);
	assert.equal(toUpdatePackagePrintTemplateId('42', 42), 42);
});
