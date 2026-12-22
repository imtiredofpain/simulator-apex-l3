import type { AppSetting } from "./endpoints";

export const categories = {
  workers: "Фоновые сервисы",
  production: "Производство",
  access: "Доступ и API",
  logs: "Журналы",
  server: "Сервер",
  other: "Прочее",
};

export type Category = keyof typeof categories;

export interface SettingsSection {
  id: string;
  title: string;
  category: Category;
  heading: string;
  rows: AppSetting[];
}

const processing = ["JobProcessing", "DocumentProcessing", "BufferControl", "AutoImportProductCatalog", "IntegrationLogsBatchProcessing"];
const cleanup = ["UnproducedCodeCleanup", "ValidatedCodeCleanup", "PackHistoryCleanup", "ApiLogsCleanup", "AuditLogCleanup"];

function classify(item: AppSetting): Omit<SettingsSection, "rows"> {
  const [root, field, index] = item.key.split(":");
  function section(category: Category, heading = categories[category], title = item.section, id = title) {
    return { category, heading, title, id: [category, heading, id].join(":") };
  }

  if (processing.includes(root)) return section("workers", "Обработка и обмен");
  if (cleanup.includes(root)) return section("workers", "Очистка данных");
  if (root === "AdminPanel" && field === "JobTemplates" && index) {
    return section("production", "Шаблоны заданий", `Шаблон №${Number(index) + 1}`, index);
  }
  if ((root === "DocumentNavigation" && field === "States" || root === "DocumentEditor" && field === "Documents") && index) {
    const title = item.name.split(" — ")[0] || index;
    return section("production", "Доступность документов", title, index);
  }

  switch (root) {
    case "CodeReservation":
      return section("production", "Коды маркировки");
    case "SwaggerAuth":
    case "AdminPanel":
    case "Auth":
      return section("access", "Доступ и API", "Административный доступ");
    case "ExternalAuth":
    case "ExternalApi":
    case "EXTERNAL_API_TOKEN_SECRET":
    case "Integrations":
      return section("access");
    case "DataSanitazer":
      return section("logs", "Журналы", "Скрытие данных");
    case "IntegrationLogs":
    case "Serilog":
    case "Logging":
      return section("logs");
    case "ConnectionStrings":
    case "DatabaseMigration":
      return section("server", "Сервер", "База данных");
    case "BusinessTime":
      return section("server", "Сервер", "Рабочее время");
    case "AllowedHosts":
    case "Urls":
    case "Https":
    case "FrontendConfig":
    case "SignerDefaults":
    case "Cors":
    case "Kestrel":
      return section("server", "Сервер", "Сеть и адреса");
    case "License":
      return section("server");
    default:
      return section("other");
  }
}

export function groupSettings(items: AppSetting[]) {
  const sections = new Map<string, SettingsSection>();
  for (const item of items) {
    const info = classify(item);
    const existing = sections.get(info.id);
    if (existing) existing.rows.push(item);
    else sections.set(info.id, { ...info, rows: [item] });
  }
  const order = [...processing, ...cleanup];
  const rank = (section: SettingsSection) => order.indexOf(section.rows[0].key.split(":")[0]);
  return [...sections.values()].sort((a, b) => rank(a) - rank(b));
}

export function normalize(text: string) {
  return text.toLowerCase().replaceAll("ё", "е").trim();
}

export function searchSettings(sections: SettingsSection[], search: string) {
  const terms = normalize(search).split(/\s+/);
  if (!terms[0]) return sections;
  return sections.map(section => {
    const context = [categories[section.category], section.heading, section.title];
    const rows = section.rows.filter(row => {
      const haystack = normalize([...context, row.section, row.name, row.description, row.key, row.value, row.source].join(" "));
      return terms.every(term => haystack.includes(term));
    });
    return { ...section, rows };
  }).filter(section => section.rows.length);
}

export function sectionPreview({ rows }: SettingsSection) {
  const values = new Map(rows.filter(item => !item.isSensitive).map(item => [item.key.split(":").at(-1), item.value]));
  const enabled = values.get("Enabled");
  const parts: string[] = [];
  function add(key: string, label: string) {
    const value = values.get(key);
    if (value) parts.push(`${label} ${value}`);
  }
  add("PollingIntervalSeconds", "Опрос");
  add("IntervalHours", "Интервал");
  add("FlushIntervalMs", "Запись каждые");
  add("RetentionDays", "Хранение");
  add("Retention", "Хранение");
  add("RetentionDaysAfterCodeExpiry", "После истечения срока");
  add("BatchSize", "Партия");
  add("MaxPackageBufferSize", "Лимит");
  add("Name", "");
  add("TimeZoneId", "");
  if (rows[0].key.startsWith("AutoImportProductCatalog:Times:")) {
    parts.push(...rows.filter(row => !row.isSensitive).slice(0, 3).map(row => row.value));
  }
  return { enabled, summary: parts.slice(0, 2).join(" · ").trim() };
}
