import { useState, type FormEvent } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { endpoints, http } from "@shared/api/endpoints";
import extractApiError from "@shared/api/extractApiError";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@shared/components/ui/dialog";
import { useClientPermissions } from "../hooks";
import type { Client, CreateClient, Credentials, Organization } from "../types";

type Actions = { close: () => void; refresh: () => void };
const api = endpoints.externalApiClients;

export function StatusDialog({ client, close, refresh }: Actions & { client: Client }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const action = client.isActive ? "Деактивировать" : "Активировать";

  async function change() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await api.status.call(http, { params: { id: client.id }, body: { isActive: !client.isActive } });
      refresh();
      close();
    } catch (err) {
      const missing = extractApiError(err).status === 404;
      if (missing) refresh();
      setError(missing ? "Клиент уже удалён." : "Не удалось изменить статус. Проверьте подключение и повторите попытку.");
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{action} клиента?</DialogTitle>
          <DialogDescription className="break-all">{client.name && client.name + " · "}{client.clientId} · ИНН {client.organizationInn}</DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          {client.isActive
            ? "Клиент сразу потеряет доступ к API, в том числе по выданным токенам. Имя, секрет и права сохранятся."
            : "Клиент снова сможет обращаться к API с прежними реквизитами и правами."}
        </p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={close}>Отмена</Button>
          <Button variant={client.isActive ? "destructive" : "default"} disabled={pending} onClick={change}>
            {pending ? "Сохраняем…" : action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [result, setResult] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setResult("Скопировано");
    } catch {
      setResult("Выделите значение и скопируйте вручную");
    }
  }
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <Button size="sm" variant="ghost" aria-label={"Скопировать " + label} onClick={copy}>
          {result === "Скопировано" ? <Check /> : <Copy />} Копировать
        </Button>
      </div>
      <code className="block select-all break-all rounded-md bg-muted p-3 text-sm">{value}</code>
      <span role="status" className="text-xs text-muted-foreground">{result}</span>
    </div>
  );
}

export function CreateDialog({ organizations, initialOrganization, close, refresh }: Actions & {
  organizations: Organization[]; initialOrganization?: number;
}) {
  const [manual, setManual] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const [created, setCreated] = useState<Credentials>();
  const permissions = useClientPermissions(manual && !created);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || created) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim() || undefined;
    const body: CreateClient = {
      organizationId: Number(form.get("organizationId")), name: field("name"), clientId: field("clientId"),
      clientSecret: field("clientSecret"), isActive: form.has("isActive"),
      permissions: manual ? form.getAll("permissions").map(String) : [],
    };
    setDuplicate(false);
    if (body.clientSecret && body.clientSecret.length < 8) return setError("Секрет должен содержать минимум 8 символов.");
    if (manual && !body.permissions.length) return setError("Выберите хотя бы одно право.");
    setPending(true);
    setError("");
    try {
      // Секрет живёт только в этом диалоге и не попадает в кэш мутаций.
      const { data } = await api.create.call<Credentials>(http, { body });
      setCreated({ clientId: data.clientId, clientSecret: data.clientSecret });
      refresh();
    } catch (err) {
      const { code, status } = extractApiError(err);
      setDuplicate(status === 409);
      if (status === 409) setError("Этот Client ID уже занят. Укажите другой.");
      else if (code === "UNKNOWN_PERMISSIONS") setError("Проверьте выбранные права доступа.");
      else if (code === "ORGANIZATION_NOT_FOUND") setError("Организация не найдена. Обновите список организаций.");
      else if (!status || status >= 500) setError("Не удалось подтвердить создание. Проверьте список клиентов перед повторной отправкой.");
      else setError("Не удалось создать клиента. Проверьте поля и права доступа.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !pending && !created) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl" showCloseButton={!pending && !created}>
        {created ? <>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><KeyRound className="size-5" /> Клиент создан</DialogTitle>
            <DialogDescription>Сохраните реквизиты в защищённом месте. После закрытия окна секрет больше не будет доступен.</DialogDescription>
          </DialogHeader>
          <CopyField label="Client ID" value={created.clientId} />
          <CopyField label="Client Secret" value={created.clientSecret} />
          <DialogFooter><Button onClick={close}>Закрыть</Button></DialogFooter>
        </> : <>
          <DialogHeader>
            <DialogTitle>Новый внешний API-клиент</DialogTitle>
            <DialogDescription>Оставьте Client ID и секрет пустыми для автоматической генерации.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} autoComplete="off" className="space-y-5 text-sm">
            <fieldset disabled={pending} className="grid min-w-0 gap-4">
              <label className="grid gap-1.5">Организация
                <select required name="organizationId" defaultValue={initialOrganization ?? ""} className="h-9 w-full rounded-md border bg-background px-2">
                  <option disabled value="">Выберите организацию</option>
                  {organizations.map(org => <option key={org.id} value={org.id}>{org.name} · {org.inn}</option>)}
                </select>
              </label>
              <label className="grid gap-1.5">Название<Input name="name" maxLength={200} placeholder="Например, Склад" /></label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5">Client ID
                  <Input name="clientId" maxLength={100} aria-invalid={duplicate} onChange={() => { if (duplicate) { setDuplicate(false); setError(""); } }} placeholder="Автоматически" />
                </label>
                <label className="grid gap-1.5">Client Secret
                  <Input name="clientSecret" autoComplete="new-password" type="password" placeholder="Автоматически" />
                </label>
              </div>
              <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked /> Активен</label>
              <label className="grid gap-1.5">Права доступа
                <select aria-label="Права доступа" className="h-9 rounded-md border bg-background px-2" value={manual ? "manual" : "default"}
                  onChange={event => setManual(event.target.value === "manual")}>
                  <option value="default">Стандартные</option>
                  <option value="manual">Выбрать вручную</option>
                </select>
              </label>
              {manual && <div className="max-h-48 overflow-auto rounded-md border p-2">
                {permissions.isPending && "Загрузка прав…"}
                {permissions.isError && <Button type="button" variant="link" onClick={() => void permissions.refetch()}>Повторить загрузку прав</Button>}
                {permissions.data?.map(item => (
                  <label key={item.name} className="flex items-start gap-2 rounded p-2 hover:bg-muted">
                    <input type="checkbox" name="permissions" value={item.name} className="mt-1" />
                    <span>{item.title || item.name}{item.title && <small className="block text-muted-foreground">{item.name}</small>}</span>
                  </label>
                ))}
              </div>}
            </fieldset>
            {error && <p role="alert" className="text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={close}>Отмена</Button>
              <Button type="submit" disabled={pending || (manual && !permissions.data?.length)}>{pending ? "Создаём…" : "Создать"}</Button>
            </DialogFooter>
          </form>
        </>}
      </DialogContent>
    </Dialog>
  );
}
