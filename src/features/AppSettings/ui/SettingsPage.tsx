import { useContext, useMemo, useState } from "react";
import {
  Activity, ChevronRight, CodeXml, Factory, Files, Layers, LockKeyhole, RefreshCw, Search, Server, ShieldCheck, X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AdminDeadline } from "@features/Auth/adminDeadline";
import { AdminAccessGate } from "@features/Auth/ui/AdminAccessGate";
import { endpoints, http } from "@shared/api/endpoints";
import type { ApiEnvelope } from "@shared/api/contracts";
import { SimplePage } from "@shared/components/SimplePage";
import { Button } from "@shared/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@shared/components/ui/collapsible";
import { Input } from "@shared/components/ui/input";
import { cn } from "@shared/lib/utils";
import type { AppSetting } from "../endpoints";
import {
  categories, groupSettings, normalize, searchSettings, sectionPreview, type Category, type SettingsSection,
} from "../grouping";

export default function AppSettingsPage() {
  const deadline = useContext(AdminDeadline);
  return deadline ? <Settings /> : <AdminAccessGate><Settings /></AdminAccessGate>;
}

const icons = { workers: Activity, production: Factory, access: ShieldCheck, logs: Files, server: Server, other: Layers };
const order = Object.keys(categories) as Category[];

function Settings() {
  const api = endpoints.appSettings.list;
  const query = useQuery({
    queryKey: api.__tags,
    queryFn: async ({ signal }) => {
      const result = await http.get<ApiEnvelope<AppSetting[]>>(api.url({}), { signal });
      if (!Array.isArray(result.data.data)) throw new Error("Некорректный ответ API");
      return result.data.data;
    },
    gcTime: 0,
    refetchOnMount: "always",
    networkMode: "always",
    retry: false,
    refetchOnWindowFocus: false,
  });

  return (
    <SimplePage title="Настройки L3"
      headerAction={
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <LockKeyhole size={14} /> Только чтение
          </span>
          <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} /> Обновить
          </Button>
        </div>
      }
      contentComponent={
        query.isLoading ? <p role="status">Загрузка настроек…</p>
          : query.isError ? <p role="alert">Не удалось загрузить настройки. Повторите запрос.</p>
          : query.data?.length ? <Catalog items={query.data} />
          : <p>Нет заданных параметров.</p>
      }
    />
  );
}

function Catalog({ items }: { items: AppSetting[] }) {
  const [category, setCategory] = useState<Category>("workers");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [technical, setTechnical] = useState(false);
  const [text, setText] = useState("");
  const sections = useMemo(() => groupSettings(items), [items]);
  const search = normalize(text);
  const matches = searchSettings(sections, search);
  const count = matches.reduce((total, section) => total + section.rows.length, 0);
  const available = order.filter(id => sections.some(section => section.category === id));
  const selected = available.includes(category) ? category : available[0];
  const visible = search ? order : [selected];
  const blocks = new Map<string, SettingsSection[]>();
  for (const id of visible) {
    for (const section of matches) {
      if (section.category !== id) continue;
      const heading = search ? categories[id] : section.heading;
      const block = blocks.get(heading);
      if (block) block.push(section);
      else blocks.set(heading, [section]);
    }
  }

  function choose(id: Category) {
    setText("");
    setCategory(id);
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-[1_1_16rem]">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input className="bg-card px-9" placeholder="Поиск по всем настройкам" aria-label="Поиск настроек"
            value={text} onChange={event => setText(event.target.value)}
            onKeyDown={event => { if (event.key === "Escape") setText(""); }} />
          {text && (
            <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground hover:text-foreground"
              aria-label="Очистить поиск" onClick={() => setText("")}><X size={16} /></button>
          )}
        </div>
        <Button type="button" variant="outline" aria-pressed={technical} onClick={() => setTechnical(!technical)}
          className="aria-pressed:border-primary/40 aria-pressed:bg-accent aria-pressed:text-accent-foreground">
          <CodeXml /> Ключи и источники
        </Button>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:gap-7">
        <nav className="app-surface hidden p-2 lg:block" aria-label="Категории настроек">
          <div className="flex items-center justify-between px-3 pb-2 pt-1.5 text-xs text-muted-foreground">
            <span>Все параметры</span><span>{items.length}</span>
          </div>
          {available.map(id => {
            const Icon = icons[id];
            const total = sections.reduce((sum, section) => sum + (section.category === id ? section.rows.length : 0), 0);
            return (
              <button key={id} type="button" aria-pressed={!search && selected === id} onClick={() => choose(id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-3 text-left text-sm hover:bg-muted/70 aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-accent-foreground">
                <Icon size={17} /> {categories[id]}
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">{total}</span>
              </button>
            );
          })}
        </nav>
        <select className="h-10 w-full rounded-md border bg-card px-3 text-sm lg:hidden" aria-label="Категория настроек"
          value={search ? "" : selected} onChange={event => choose(event.target.value as Category)}>
          {search && <option value="" disabled>Все результаты поиска</option>}
          {available.map(id => <option key={id} value={id}>{categories[id]}</option>)}
        </select>
        <div className="min-w-0 space-y-5">
          {search && <div role="status" className="text-sm text-muted-foreground">
            {count ? `Найдено параметров — ${count} из ${items.length}` : "Ничего не найдено. Попробуйте другое название или ключ."}
          </div>}
          {Array.from(blocks, ([heading, entries]) => (
            <section key={heading}>
              <h2 className="mb-2.5 text-base font-semibold">{heading}</h2>
              <div className="app-surface divide-y overflow-hidden">
                {entries.map(section => (
                  <Section key={section.id} section={section} technical={technical} search={search}
                    initiallyOpen={search ? count <= 20 : Boolean(expanded[section.id])}
                    onToggle={open => {
                      if (!search) setExpanded(current => ({ ...current, [section.id]: open }));
                    }} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function Section({ section, technical, search, initiallyOpen, onToggle }: {
  section: SettingsSection;
  technical: boolean;
  search: string;
  initiallyOpen: boolean;
  onToggle: (open: boolean) => void;
}) {
  const { enabled, summary } = sectionPreview(section);
  return (
    <Collapsible key={search} defaultOpen={Boolean(initiallyOpen)} onOpenChange={onToggle}>
      <CollapsibleTrigger className="group/settings flex w-full items-center gap-3 px-4 py-3 text-left text-sm outline-offset-[-3px] hover:bg-muted/50 data-[state=open]:bg-muted/50">
        <ChevronRight className="size-4 shrink-0 text-muted-foreground group-data-[state=open]/settings:rotate-90" />
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <span className="font-medium">{section.title}</span>
          {!search && summary && <span className="mt-0.5 block text-xs text-muted-foreground">{summary}</span>}
        </span>
        {!search && (enabled === "Да" || enabled === "Нет") && (
          <span className={cn("rounded-md px-2 py-1 text-xs", enabled === "Да" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground")}>
            {enabled === "Да" ? "Включено" : "Выключено"}
          </span>
        )}
        <span className="min-w-5 text-right text-xs text-muted-foreground" aria-label={`Параметров — ${section.rows.length}`}>
          {section.rows.length}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <dl className="divide-y border-t px-4 sm:pl-11">
          {section.rows.map(item => {
            const showDetails = technical || (search && search.split(/\s+/).some(term =>
              normalize(item.key).includes(term) || normalize(item.source).includes(term)));
            return (
              <div key={item.key} className="grid min-w-0 gap-1 py-3 text-sm [overflow-wrap:anywhere] sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:gap-4">
                <dt>
                  {item.name}
                  {item.description && <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>}
                  {showDetails && <code className="mt-1 block text-xs text-muted-foreground">{item.key}</code>}
                </dt>
                <dd className="sm:text-right">
                  <span className="font-medium">
                    {item.isSensitive && <LockKeyhole className="mr-1 inline size-3.5" />}
                    {item.value}
                  </span>
                  {showDetails && <p className="mt-1 text-xs text-muted-foreground">Источник — {item.source}</p>}
                </dd>
              </div>
            );
          })}
        </dl>
      </CollapsibleContent>
    </Collapsible>
  );
}
