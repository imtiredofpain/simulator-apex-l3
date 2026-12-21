import { LockKeyhole, Eye, EyeOff } from 'lucide-react';
import { memo, useState } from 'react';
import { useFormContext, useController } from 'react-hook-form';
import { Label } from '@shared/components/ui/label';
import { Input } from '@shared/components/ui/input';
import type { IUserLogin } from '@shared/types/users';

const FieldPassword = memo(function FieldPassword({
  isLoading,
  label,
  requiredMsg,
  minLenMsg,
}: {
  isLoading: boolean;
  label: string;
  requiredMsg: string;
  minLenMsg: string;
}) {
  const [visible, setVisible] = useState(false);
  const { control } = useFormContext<IUserLogin>();
  const { field, fieldState } = useController({
    name: 'password',
    control,
    rules: {
      required: requiredMsg,
      minLength: { value: 3, message: minLenMsg },
    },
  });

  return (
    <div className="grid gap-2">
      <Label htmlFor="password">{label}</Label>
      <div className="relative">
        <LockKeyhole className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-muted-foreground" />
        <Input
          id="password"
          type={visible ? 'text' : 'password'}
          autoComplete="current-password"
          className="h-11 rounded-[10px] bg-card/70 pl-10 pr-11"
          aria-invalid={fieldState.invalid}
          disabled={isLoading}
          {...field}
        />
        <button
          type="button"
          aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
          disabled={isLoading}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {fieldState.error && (
        <p role="alert" className="reveal text-sm text-destructive">{fieldState.error.message}</p>
      )}
    </div>
  );
});

export default FieldPassword;
