import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '@app/layouts/AuthShell';
import { endpoints, http } from '@shared/api/endpoints';
import { apiClientInn } from '@shared/api/httpInn';
import extractApiError from '@shared/api/extractApiError';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { PATHS } from '@shared/config/pathRoute';
import useLogout from '../hooks/useLogout';
import { AdminDeadline } from '../adminDeadline';

type Access = { configured: boolean; active: boolean; remainingSeconds: number };

const errors: Record<string, string> = {
  ROOT_ROLE_REQUIRED: 'Для входа нужна учётная запись с правами root.',
  ADMIN_TOTP_NOT_CONFIGURED: 'В этой сборке нет ключа администратора. Обратитесь к поставщику.',
  ADMIN_TOTP_INVALID: 'Код неверный или уже использован. Запросите новый код.',
  ADMIN_TOTP_LOCKED: 'Слишком много попыток. Повторите через 5 минут.',
};

export function AdminAccessGate({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const logout = useLogout({ onSettled: () => navigate(PATHS.signIn, { replace: true }) });
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const { data, isPending, error, refetch, isFetching } = useQuery({
    queryKey: ['auth', 'admin-access'],
    queryFn: async () => {
      const result = await endpoints.auth.adminAccess.call<Access>(http);
      return { ...result.data, deadline: Date.now() + result.data.remainingSeconds * 1000 };
    },
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (!data?.active) return;
    const timeout = window.setTimeout(() => void refetch(), Math.max(0, data.deadline - Date.now()));
    const clients = [http, apiClientInn];
    const ids = clients.map(client => client.interceptors.response.use(undefined, (err: unknown) => {
      if (extractApiError(err).code === 'ADMIN_TOTP_REQUIRED') void refetch();
      return Promise.reject(err);
    }));
    return () => {
      window.clearTimeout(timeout);
      clients.forEach((client, i) => client.interceptors.response.eject(ids[i]));
    };
  }, [data, refetch]);

  useEffect(() => {
    function changed(event: StorageEvent) {
      if (event.key === 'token' || event.key === null) window.location.reload();
    }
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || code.length !== 6) return;
    setSending(true);
    setCode('');
    setMessage('');
    try {
      await endpoints.auth.verifyAdmin.call<Access>(http, { body: { code } });
      await refetch();
    } catch (err) {
      const api = extractApiError(err);
      if (api.status === 401) logout.mutate();
      else setMessage(errors[api.code ?? ''] ?? 'Не удалось проверить код. Повторите попытку.');
    } finally {
      setSending(false);
    }
  }

  if (isPending) return <AuthShell>Проверяем доступ…</AuthShell>;
  if (!error && data?.active && data.deadline > Date.now()) {
    return <AdminDeadline.Provider value={data.deadline}>{children}</AdminDeadline.Provider>;
  }
  if (isFetching && data?.active) return <AuthShell>Проверяем доступ…</AuthShell>;

  const problem = error
    ? errors[extractApiError(error).code ?? ''] ?? 'Не удалось проверить доступ к панели.'
    : !data?.configured ? errors.ADMIN_TOTP_NOT_CONFIGURED : null;

  return (
    <AuthShell>
      <form className="flex flex-col gap-5" onSubmit={submit}>
        <ShieldCheck className="size-9 text-primary" aria-hidden />
        <h1 className="text-2xl font-semibold tracking-tight">Вход в админ-панель</h1>
        {problem ? (
          <>
            <p role="alert">{problem}</p>
            <Button type="button" onClick={() => void refetch()}>Проверить ещё раз</Button>
          </>
        ) : (
          <>
            <label htmlFor="admin-code" className="text-sm text-muted-foreground">
              Введите 6 цифр из приложения-аутентификатора. Доступ откроется на 5 часов.
            </label>
            <Input id="admin-code" inputMode="numeric" autoComplete="one-time-code"
              className="h-14 text-center font-mono tracking-[0.45em] md:text-2xl"
              value={code} disabled={sending} autoFocus required pattern="[0-9]{6}"
              onChange={event => {
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                setMessage('');
              }} />
            {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
            <Button type="submit" disabled={sending || code.length !== 6}>
              {sending ? 'Проверяем…' : 'Подтвердить'}
            </Button>
          </>
        )}
        <Button type="button" variant="ghost" disabled={sending || logout.isPending}
          onClick={() => logout.mutate()}>Выйти из аккаунта</Button>
      </form>
    </AuthShell>
  );
}
