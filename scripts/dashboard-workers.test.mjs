import assert from 'node:assert/strict';
import test from 'node:test';
import { dashboardServices } from '../src/features/Dashboard/services.ts';

const service = (serviceName, isRunning = true) => ({
  health: { serviceName, isRunning, isStalled: false },
});
const metrics = {
  jobService: service('JobService'),
  documentService: service('DocumentService'),
  bufferService: { ...service('BufferService', false), enabled: false },
};
const workers = [
  { serviceName: 'JobService', displayName: 'Задания', state: 'Running' },
  { serviceName: 'DocumentService', displayName: 'Документы', state: 'Running' },
  { serviceName: 'BufferService', displayName: 'Буфер кодов', state: 'Disabled' },
  { serviceName: 'NewWorker', displayName: 'Новый сервис', state: 'Running' },
];

test('Сводка учитывает новый сервис и отдельно считает отключённые', () => {
  const view = dashboardServices({ ...metrics, workers });
  assert.equal(view.items.length, 4);
  assert.equal(view.running, 3);
  assert.equal(view.disabled, 1);
  assert.equal(view.issues, 0);
  assert.equal(view.items.find(x => x.serviceName === 'NewWorker').label, 'Новый сервис');
});

test('Сбой, остановка и отсутствие запуска видны даже при исправных основных сервисах', () => {
  for (const [state, status] of [['Faulted', 'Ошибка'], ['Stopped', 'Остановлен'], ['NotStarted', 'Не запущен']]) {
    const view = dashboardServices({ ...metrics, workers: [...workers.slice(0, 3), { ...workers[3], state }] });
    assert.equal(view.issues, 1);
    assert.equal(view.items[0].status, status);
    assert.equal(view.running, 2);
  }
});

test('Ожидание расписания не считается сбоем, зависание и отсутствие прогресса требуют внимания', () => {
  const view = dashboardServices({
    ...metrics,
    jobService: { ...metrics.jobService, isProgressStalled: true },
    documentService: { health: { ...metrics.documentService.health, isStalled: true } },
    workers: [...workers, { serviceName: 'Import', displayName: 'Импорт', state: 'Unscheduled' }],
  });
  assert.equal(view.issues, 2);
  assert.equal(view.disabled, 2);
  assert.deepEqual(view.items.slice(0, 2).map(x => x.status), ['Нет прогресса', 'Завис']);
});

test('Старый API сохраняет три карточки и корректный статус выключенного буфера', () => {
  const view = dashboardServices(metrics);
  assert.equal(view.items.length, 3);
  assert.equal(view.disabled, 1);
  assert.equal(view.issues, 0);
});

test('Видны ожидание, работа, сбой и восстановление нового воркера', () => {
  for (const [activity, status, issues] of [
    [{ isExecuting: false }, 'Ожидание', 0],
    [{ isExecuting: true }, 'Выполняется', 0],
    [{ consecutiveErrors: 1 }, 'Ошибка', 1],
    [{ consecutiveErrors: 3 }, 'Повторные ошибки', 1],
    [{ isStalled: true, consecutiveErrors: 1 }, 'Завис', 1],
    [{ lastError: 'Сбой', consecutiveErrors: 0 }, 'Ожидание', 0],
  ]) {
    const view = dashboardServices({ ...metrics, workers: [...workers.slice(0, 3), { ...workers[3], metrics: activity }] });
    const row = view.items.find(item => item.serviceName === 'NewWorker');
    assert.equal(row.status, status);
    assert.deepEqual(row.metrics, activity);
    assert.equal(view.issues, issues);
    if (issues) assert.equal(view.items[0].serviceName, 'NewWorker');
  }
});

test('Остановка и отключение имеют приоритет над данными последнего цикла', () => {
  const view = dashboardServices({ ...metrics, workers: workers.map(w => ({
    ...w, state: w.serviceName === 'JobService' ? 'Stopped' : w.state, metrics: { isStalled: true },
  })) });
  assert.equal(view.job.status, 'Остановлен');
  assert.equal(view.buffer.status, 'Отключён');
});
