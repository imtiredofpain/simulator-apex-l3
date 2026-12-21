import { Button } from '@shared/components/ui/button';
import { ArrowRight, Loader2 } from 'lucide-react';
import { memo } from 'react';

const SubmitRow = memo(function SubmitRow({
  isLoading,
  isValid,
  submitText,
}: {
  isLoading: boolean;
  isValid: boolean;
  submitText: string;
}) {
  return (
    <Button
      type="submit"
      className="mt-2 h-11 w-full rounded-[10px] text-[15px]"
      disabled={isLoading || !isValid}
    >
      {isLoading ? <><Loader2 className="animate-spin" />Вход…</> : <>{submitText}<ArrowRight /></>}
    </Button>
  );
});

export default SubmitRow;
