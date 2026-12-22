import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDocumentTitle } from '../src/shared/navigation/formatDocumentTitle.ts';

const task = { page: 'Задание', admin: true, id: '42' };

test('Раздел открывает заголовок, режим администрации указан в конце', () => {
  const overview = { page: 'Обзор системы', admin: false };
  assert.equal(formatDocumentTitle(overview), 'Обзор системы — Apex L3');
  assert.equal(formatDocumentTitle({ ...overview, section: 'Очереди', admin: true }),
    'Очереди · Обзор системы — Apex L3 (админ)');
});

test('До загрузки виден ID, затем номер задания и активная вкладка', () => {
  assert.equal(formatDocumentTitle(task), 'Задание #42 — Apex L3 (админ)');
  assert.equal(formatDocumentTitle({ ...task, subject: '  JOB-0042  ', section: 'Документы' }),
    'JOB-0042 · Документы · Задание — Apex L3 (админ)');
  assert.equal(formatDocumentTitle({ ...task, subject: '  ' }), formatDocumentTitle(task));
});

test('Название раздела не дублируется, если с него уже начинается заголовок', () => {
  const page = { page: 'Отчёты', admin: false };
  assert.equal(formatDocumentTitle({ ...page, subject: 'Отчёты о нанесении' }),
    'Отчёты о нанесении — Apex L3');
  assert.equal(formatDocumentTitle({ ...page, subject: 'Нанесение' }),
    'Нанесение · Отчёты — Apex L3');
});

test('Произвольные значения маршрута не подставляются вместо номера', () => {
  for (const id of ['42?token=secret', 'opaque', '-1', '12345678901234567890']) {
    assert.equal(formatDocumentTitle({ ...task, id }), 'Задание — Apex L3 (админ)');
  }
});

test('Диалог и экран доступа скрывают сведения об открытом задании', () => {
  const locked = { ...task, subject: 'JOB-42', access: 'Вход в админ-панель' };
  assert.equal(formatDocumentTitle(locked), 'Вход в админ-панель — Apex L3 (админ)');
  assert.equal(formatDocumentTitle({ ...locked, dialog: 'Оформление · Настройки' }),
    'Оформление · Настройки — Apex L3 (админ)');
});

test('Лишние пробелы и длинные названия сокращаются без обрезки названия раздела', () => {
  const line = { page: 'Линия', admin: false };
  assert.equal(formatDocumentTitle({ ...line, subject: ' Розлив\n   № 23 ' }),
    'Розлив № 23 · Линия — Apex L3');
  assert.equal(formatDocumentTitle({ ...line, subject: 'А'.repeat(60) }),
    'А'.repeat(55) + '… · Линия — Apex L3');
});
