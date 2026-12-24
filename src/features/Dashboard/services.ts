import type { DashboardBackgroundServicesDto, DashboardServiceHealthDto, DashboardWorkerMetricsDto } from './types';

const states = {
  Running: ['Запущен', 'success'],
  Waiting: ['Ожидание', 'success'],
  Executing: ['Выполняется', 'success'],
  Repeated: ['Повторные ошибки', 'destructive'],
  NotStarted: ['Не запущен', 'destructive'],
  Stopped: ['Остановлен', 'destructive'],
  Faulted: ['Ошибка', 'destructive'],
  Disabled: ['Отключён', 'secondary'],
  Unscheduled: ['Нет расписания', 'secondary'],
  Stalled: ['Завис', 'destructive'],
  NoProgress: ['Нет прогресса', 'destructive'],
} as const;

function describe(
  serviceName: string, label: string, state: keyof typeof states, metrics?: DashboardWorkerMetricsDto | null,
) {
  let current = state;
  if (state === 'Running' && metrics) {
    if (metrics.isStalled) current = 'Stalled';
    else if (metrics.consecutiveErrors > 1) current = 'Repeated';
    else if (metrics.consecutiveErrors > 0) current = 'Faulted';
    else current = metrics.isExecuting ? 'Executing' : 'Waiting';
  }
  const [status, variant] = states[current];
  return { serviceName, label, status, variant, metrics };
}

export type DashboardServiceItem = ReturnType<typeof describe>;

export function dashboardServices(data: DashboardBackgroundServicesDto) {
  const { jobService, documentService, bufferService, workers = [] } = data;
  const byName = new Map(workers.map(worker => [worker.serviceName, worker]));

  function detailed(health: DashboardServiceHealthDto, label: string, stalled = false, enabled = true) {
    const worker = byName.get(health.serviceName);
    byName.delete(health.serviceName);
    // Старые версии API возвращают только подробные метрики.
    const fallback = !enabled ? 'Disabled' : health.isRunning ? 'Running' : 'Stopped';
    const state = worker?.state ?? fallback;
    const signal = (worker?.metrics?.isStalled ?? health.isStalled) ? 'Stalled' : stalled ? 'NoProgress' : 'Running';
    return describe(health.serviceName, worker?.displayName ?? label, state === 'Running' ? signal : state, worker?.metrics);
  }

  const job = detailed(jobService.health, 'Задания', jobService.isProgressStalled);
  const document = detailed(documentService.health, 'Документы', documentService.isProgressStalled);
  const buffer = detailed(bufferService.health, 'Буфер кодов', false, bufferService.enabled);
  const additional = Array.from(byName.values(), worker =>
    describe(worker.serviceName, worker.displayName, worker.state, worker.metrics));
  const order = { destructive: 0, success: 1, secondary: 2 };
  const items = [job, document, buffer, ...additional].sort((a, b) => order[a.variant] - order[b.variant]);
  const running = items.filter(item => item.variant === 'success').length;
  const disabled = items.filter(item => item.variant === 'secondary').length;
  return { items, job, document, buffer, running, disabled, issues: items.length - running - disabled };
}
