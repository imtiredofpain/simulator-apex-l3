import type { AxiosInstance } from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router-dom';
import { memo, useCallback, useEffect, useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import type { LoadStep } from '../types';
import STEPS from '../steps';
import LoginHeader from './LoginHeader';
import FieldLogin from './FieldLogin';
import FieldPassword from './FieldPassword';
import LoadingStepsPanel from './LoadingStepsPanel';
import SubmitRow from './SubmitRow';
import { endpoints } from '@shared/api/endpoints';
import useAxios from '@shared/api/hooks/useAxios';
import useLogin from '../hooks/useLogin';
import extractApiError from '@shared/api/extractApiError';
import type { IUser, IUserLogin } from '@shared/types/users';
import useHasLogin from '../hooks/useHasLogin';
import { PATHS } from '@shared/config/pathRoute';

async function prefetchProfile(
  qc: ReturnType<typeof useQueryClient>,
  http: AxiosInstance
) {
  await qc.fetchQuery({
    queryKey: ['current'],
    queryFn: async () => {
      const res = await endpoints.auth.current.call<IUser>(http);
      const data = res.data;
      if (
        data == null ||
        (typeof data === 'object' && Object.keys(data).length === 0)
      ) {
        throw new Error('Сервер не вернул данные профиля');
      }
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

const ERROR_MESSAGES = {
  LOGIN_FAILED: 'Ошибка авторизации. Проверьте логин или пароль.',
};

function LoginForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);

  const [progress, setProgress] = useState<LoadStep>(STEPS[0]);
  const [attempt, setAttempt] = useState(0);

  const navigate = useNavigate();

  const { data: dataHasLogin, isPending: isPendingHasLogin } = useHasLogin();

  const { t } = useTranslation();

  const qc = useQueryClient();
  const http = useAxios();
  const loginMutation = useLogin();

  const methods = useForm<IUserLogin>({
    mode: 'onBlur',
    reValidateMode: 'onChange',
    delayError: 400,
    defaultValues: {
      login: (import.meta.env.DEV && import.meta.env.VITE_APP_LOGIN) || '',
      password: (import.meta.env.DEV && import.meta.env.VITE_APP_PASSWORD) || '',
    },
  });

  const {
    handleSubmit,
    formState: { isValid },
  } = methods;

  const onSubmit = useCallback(
    async (payload: IUserLogin) => {
      setIsLoading(true);
      try {
        await loginMutation.mutateAsync(payload);
        setStep(2);
      } catch (error) {
        const api = extractApiError(error);
        const errorMessage = api.message || ERROR_MESSAGES.LOGIN_FAILED;
        toast.error(errorMessage, { duration: 5000 });
      } finally {
        setIsLoading(false);
      }
    },
    [loginMutation]
  );

  useEffect(() => {
    let isCancelled = false;
    async function runSteps() {
      if (step !== 2) return;
      for (const task of STEPS) {
        if (isCancelled) return;
        setProgress({ ...task, status: 'running' });
        try {
          if (task.key === 'profile') await prefetchProfile(qc, http);
        } catch (error) {
          if (isCancelled) return;
          setProgress({ ...task, status: 'error' });
          toast.error(extractApiError(error).message || 'Ошибка загрузки данных');
          return;
        }
      }
      if (!isCancelled) navigate(PATHS.home, { replace: true });
    }
    void runSteps();
    return () => {
      isCancelled = true;
    };
  }, [step, attempt, navigate, qc, http]);

  if (dataHasLogin?.isValid && step === 1) {
    return <Navigate to={PATHS.home} replace />;
  }

  const busy = isLoading || isPendingHasLogin;
  return (
    <div className="reveal flex flex-col gap-8">
      <LoginHeader
        title={t('signIn.title')}
        description={t('signIn.description')}
        showDescription={step === 1}
      />
      <FormProvider {...methods}>
        <form noValidate onSubmit={handleSubmit(onSubmit)} aria-busy={busy}>
          <div className="reveal flex min-h-60 flex-col gap-5" key={step}>
            {step === 1 ? (
              <>
                <FieldLogin
                  isLoading={busy}
                  label={t('signIn.login')}
                  requiredMsg={t('signIn.error.loginRequired')}
                  invalidMsg={t('signIn.error.loginInvalid')}
                />
                <FieldPassword
                  isLoading={busy}
                  label={t('signIn.password')}
                  requiredMsg={t('signIn.error.passwordRequired')}
                  minLenMsg={t('signIn.error.passwordMinLength')}
                />
                <SubmitRow isLoading={busy} isValid={isValid} submitText={t('signIn.submit')} />
              </>
            ) : (
              <LoadingStepsPanel step={progress} retry={() => setAttempt((value) => value + 1)} />
            )}
          </div>
        </form>
      </FormProvider>
    </div>
  );
}

export default memo(LoginForm);
