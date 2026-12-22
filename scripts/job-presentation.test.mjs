import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dateText,
  inactiveWithoutActivity,
  packageRows,
  levelMetrics,
  partialReportSections,
  productionRows,
} from '../src/features/Tasks/models/taskPresentation.ts';

function partialReportRows(settings) {
  const { schedule, selection } = partialReportSections(settings);
  return [...schedule, ...selection];
}

const partial = {
  use: true, startTime: '00:00:00', interval: '01:30:00',
  productionTimeOffset: '00:15:00', productionDateOffset: 0,
  lastTimeAuto: '0001-01-01T00:00:00', lastTimeManual: '2026-01-01T00:00:00Z',
  needPartialReportManual: true, allowManual: false, internalField: 'private',
};

test('Отключённые отчёты скрывают расписание, историю и сохранённые значения', () => {
  assert.deepEqual(partialReportRows({ ...partial, use: false }), []);
  assert.deepEqual(partialReportRows({}), []);
});

test('Для каждого правила виден только применимый сдвиг, нулевой сдвиг даты сохраняется', () => {
  for (const inclusionRule of [0, 1, 2, 3]) {
    const data = Object.fromEntries(partialReportRows({ ...partial, inclusionRule }));
    assert.equal(data['Сдвиг времени'], inclusionRule === 0 ? '15 мин' : undefined);
    assert.equal(data['Сдвиг даты'], inclusionRule === 1 ? '0 дн.' : undefined);
    assert.equal(data['Начало'], '00:00');
    assert.equal(data['Интервал'], '1 ч 30 мин');
    assert.equal(data['Ручное формирование'], 'Запрещено');
    assert.equal(data['Последний автоматический отчёт'], undefined);
    assert.equal(data['Последний ручной отчёт'], undefined);
    assert.ok(!Object.values(data).includes('private'));
  }
});

test('Если ручные отчёты разрешены, видны запрос и последняя известная дата', () => {
  const data = Object.fromEntries(partialReportRows({ ...partial, allowManual: true }));
  assert.equal(data['Ручное формирование'], 'Отчёт запрошен');
  assert.equal(data['Последний ручной отчёт'], dateText(partial.lastTimeManual));
});

test('Текущая дата, сдвиг и фиксированная дата не смешиваются', () => {
  const saved = { fixedProductionDate: '2026-12-01T00:00:00Z', shiftAmount: -4, shiftUnit: 4 };
  const rows = calculationMethod => Object.fromEntries(productionRows({ ...saved, calculationMethod }));
  assert.deepEqual(Object.keys(rows(0)), ['Способ расчёта']);
  assert.equal(rows(1)['Сдвиг'], '-4 ч');
  assert.equal(rows(1)['Дата и время'], undefined);
  assert.equal(rows(2)['Сдвиг'], undefined);
  assert.equal(rows(2)['Дата и время'], dateText(saved.fixedProductionDate));
  for (const value of [null, '', '0001-01-01T00:00:00Z', 'invalid']) assert.equal(dateText(value), undefined);
});

test('Числовые ключи и имена уровней объединяются, нулевой резерв не теряется', () => {
  const rows = packageRows({
    packageMetadata: { BOX: { totalDemandQty: 20 }, UNIT: { reservedQty: 50 } },
    counters: { byLevel: {
      10: { total_demand_qty: 500000, reserved_qty: 0, sent_to_line: 20, internal: { code: 1 } },
      40: { read: 10 },
    } },
  });
  assert.deepEqual(rows.map(row => row.level), ['10', '30', '40']);
  assert.equal(rows[0].demand, 500000);
  assert.equal(rows[0].reserved, 0);
  assert.deepEqual(rows[0].metrics, [['sent_to_line', 20]]);
  assert.equal(rows[1].demand, 20);
  assert.deepEqual(rows[2].metrics, [['read', 10]]);
});

test('У отключённых уровней сохраняются движение кодов и резерв компонентов', () => {
  const inactive = { level: '25', metadata: { isActive: false }, metrics: [['sent_to_line', 0]] };
  assert.ok(inactiveWithoutActivity(inactive));
  assert.ok(!inactiveWithoutActivity({ ...inactive, reserved: 3 }));
  assert.ok(!inactiveWithoutActivity({ ...inactive, metrics: [['read', 11]] }));
  assert.ok(!inactiveWithoutActivity({ ...inactive, metadata: { isActive: false, components: [{ reservedQty: 2 }] } }));
  assert.ok(!inactiveWithoutActivity({ ...inactive, metadata: { isActive: true } }));
});

test('Расписание и критерии отбора не перемешиваются при отсутствии дат отчётов', () => {
  const { schedule, selection } = partialReportSections({ ...partial, inclusionRule: 0, packageLevelRule: 8 });
  assert.deepEqual(schedule.map(([label]) => label), ['Начало', 'Интервал', 'Ручное формирование']);
  assert.deepEqual(selection.map(([label]) => label), ['Уровни упаковки', 'Правило включения', 'Сдвиг времени']);
});

test('Показатели уровня идут от потребности и резерва до отчёта, нулевой резерв сохраняется', () => {
  const row = {
    level: '10', demand: 500000, reserved: 0,
    metrics: [['produced_reported', 7], ['received_from_line', 12], ['sent_to_line', 25], ['dropout', 0]],
  };
  assert.deepEqual(levelMetrics(row, false), [
    ['total_demand_qty', 500000], ['reserved_qty', 0], ['sent_to_line', 25],
    ['received_from_line', 12], ['produced_reported', 7],
  ]);
  assert.deepEqual(levelMetrics(row, true).at(-1), ['dropout', 0]);
});

test('Предварительная печать не создаёт ложного нулевого резерва', () => {
  const row = { level: '10', demand: 900, reserved: 0, metadata: { preprinted: true }, metrics: [] };
  assert.deepEqual(levelMetrics(row, false), [['total_demand_qty', 900]]);
  assert.deepEqual(levelMetrics(row, true), [['total_demand_qty', 900], ['reserved_qty', 0]]);
});
