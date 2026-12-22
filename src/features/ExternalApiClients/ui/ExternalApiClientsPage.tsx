import { useContext, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Power, RefreshCw, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminDeadline } from "@features/Auth/adminDeadline";
import { AdminAccessGate } from "@features/Auth/ui/AdminAccessGate";
import { endpoints } from "@shared/api/endpoints";
import { SimplePage } from "@shared/components/SimplePage";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";
import { useClients, useClientOrganizations } from "../hooks";
import type { Client } from "../types";
import { CreateDialog, StatusDialog } from "./ClientDialogs";

export default function ExternalApiClientsPage() {
  const deadline = useContext(AdminDeadline);
  return deadline ? <Clients /> : <AdminAccessGate><Clients /></AdminAccessGate>;
}

const dates = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short" });
const selectClass = "h-9 min-w-0 max-w-full rounded-md border bg-background px-2 text-sm sm:max-w-72";

function Clients() {
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [organization, setOrganization] = useState("");
  const [status, setStatus] = useState("");
  const [text, setText] = useState("");
  const [creating, setCreating] = useState(false);
  const [target, setTarget] = useState<Client>();
  const search = useDebouncedValue(text.trim(), 300);
  const waiting = search !== text.trim();
  const organizationId = organization ? Number(organization) : undefined;
  const organizations = useClientOrganizations();
  const clients = useClients({
    pageNumber: page, pageSize: 25, organizationId,
    isActive: status ? status === "active" : undefined, search: search || undefined,
  }, waiting);
  const rows = clients.data?.data ?? [];
  const pagination = clients.data?.pagination;
  const busy = clients.isFetching || waiting;
  const refresh = () => {
    void cache.invalidateQueries({ queryKey: endpoints.externalApiClients.list.__tags });
  };
  const reset = () => {
    setText("");
    setOrganization("");
    setStatus("");
    setPage(1);
  };

  return (
    <SimplePage title="Внешние API-клиенты"
      headerAction={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => { refresh(); void organizations.refetch(); }}>
            <RefreshCw className={busy ? "animate-spin" : ""} /> Обновить
          </Button>
          <Button size="sm" disabled={!organizations.data?.length} onClick={() => setCreating(true)}>
            <Plus /> Создать клиента
          </Button>
        </div>
      }
      contentComponent={
        <div className="min-w-0 space-y-4">
          <div className="app-surface flex flex-wrap items-center gap-3 p-4">
            <div className="relative min-w-48 flex-1">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input aria-label="Поиск по названию или Client ID" className="pl-9" placeholder="Название или Client ID"
                maxLength={200} value={text} onChange={event => { setText(event.target.value); setPage(1); }} />
            </div>
            <select className={selectClass} value={organization} aria-label="Организация"
              onChange={event => { setOrganization(event.target.value); setPage(1); }}>
              <option value="">Все организации</option>
              {organizations.data?.map(org => <option key={org.id} value={org.id}>{org.name} · {org.inn}</option>)}
            </select>
            <select className={selectClass} value={status} aria-label="Статус"
              onChange={event => { setStatus(event.target.value); setPage(1); }}>
              <option value="">Все статусы</option>
              <option value="active">Активные</option>
              <option value="inactive">Неактивные</option>
            </select>
            {(text || organization || status) && <Button variant="ghost" size="sm" onClick={reset}>Сбросить</Button>}
          </div>
          {organizations.isError && <p role="alert" className="text-sm">Не удалось загрузить организации.
            <Button variant="link" onClick={() => void organizations.refetch()}>Повторить</Button></p>}
          {organizations.data?.length === 0 && <p className="text-sm">Для создания клиента сначала добавьте организацию.</p>}
          <section aria-label="Список клиентов" aria-busy={busy} className="app-surface overflow-hidden text-sm">
            {clients.isError ? <div role="alert" className="p-8 text-center">Не удалось загрузить клиентов.
              <Button variant="link" onClick={refresh}>Повторить</Button></div>
              : clients.isPending || waiting ? <p role="status" className="p-10 text-center text-muted-foreground">Загружаем клиентов…</p>
              : !rows.length ? <div className="p-10 text-center text-muted-foreground">
                {text || organization || status ? "По этим фильтрам клиентов нет." : "Внешних API-клиентов пока нет."}
                {page > 1 && <Button variant="link" onClick={() => setPage(1)}>На первую страницу</Button>}
              </div> : <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
                      <tr>{["Клиент / Client ID", "ИНН", "Статус", "Создан", "Последнее использование", "Действие"].map(title =>
                        <th key={title} className="px-4 py-3 font-medium">{title}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y">
                      {rows.map(client => (
                        <tr key={client.id} className="hover:bg-muted/30">
                          <td className="min-w-48 max-w-80 [overflow-wrap:anywhere] px-4 py-3">
                            {client.name && <div className="mb-1 font-medium">{client.name}</div>}
                            <code className="select-all break-all text-xs text-muted-foreground">{client.clientId}</code>
                          </td>
                          <td className="px-4 py-3 tabular-nums">{client.organizationInn}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-2 whitespace-nowrap">
                              <span className={"size-2 rounded-full " + (client.isActive ? "bg-emerald-500" : "bg-muted-foreground")} />
                              {client.isActive ? "Активен" : "Неактивен"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 tabular-nums">{dates.format(new Date(client.createdAt))}</td>
                          <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                            {client.lastUsedAt ? dates.format(new Date(client.lastUsedAt)) : "Не использовался"}
                          </td>
                          <td className="px-4 py-3">
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => setTarget(client)}>
                              <Power /> {client.isActive ? "Деактивировать" : "Активировать"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pagination && <footer className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                  <span className="text-muted-foreground">Всего клиентов — {pagination.total}</span>
                  <div className="flex items-center gap-3">
                    <Button size="icon-sm" variant="outline" aria-label="Назад" disabled={page === 1 || busy} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
                    {page} из {pagination.pages}
                    <Button size="icon-sm" variant="outline" aria-label="Вперёд" disabled={page >= pagination.pages || busy} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
                  </div>
                </footer>}
              </>}
          </section>
          {creating && <CreateDialog organizations={organizations.data ?? []} initialOrganization={organizationId}
            close={() => setCreating(false)} refresh={() => { reset(); refresh(); }} />}
          {target && <StatusDialog client={target} close={() => setTarget(undefined)}
            refresh={() => { if (status && page > 1 && rows.length === 1) setPage(page - 1); refresh(); }} />}
        </div>
      }
    />
  );
}
