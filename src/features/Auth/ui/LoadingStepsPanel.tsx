import { CircleAlert, CircleCheck, Loader2, RotateCw } from 'lucide-react';
import type { LoadStep } from '../types';
import { Button } from '@shared/components/ui/button';

function LoadingStepsPanel({ step, retry }: { step: LoadStep; retry: () => void }) {
  const failed = step.status === 'error';
  const Icon = failed ? CircleAlert : step.status === 'done' ? CircleCheck : Loader2;

  return (
    <div role="status" className="app-surface flex items-start gap-3 p-5">
      <Icon
        className={failed ? 'size-5 text-destructive' : 'size-5 text-primary data-[status=running]:animate-spin'}
        aria-hidden
        data-status={step.status}
      />
      <div className="flex-1 space-y-1">
        <p className="font-medium">{failed ? 'Не удалось загрузить профиль' : step.title}</p>
        {!failed && <p className="text-sm text-muted-foreground">{step.description}</p>}
        {failed && (
          <Button type="button" className="mt-3" size="sm" onClick={retry}>
            <RotateCw />Повторить
          </Button>
        )}
      </div>
    </div>
  );
}

export default LoadingStepsPanel;
