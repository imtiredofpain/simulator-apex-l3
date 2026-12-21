import { UserRound } from 'lucide-react';
import { memo } from 'react';
import { useFormContext, useController } from 'react-hook-form';
import { Label } from '@shared/components/ui/label';
import { Input } from '@shared/components/ui/input';
import type { IUserLogin } from '@shared/types/users';

const FieldLogin = memo(function FieldLogin({
  isLoading,
  label,
  invalidMsg,
  requiredMsg,
}: {
  isLoading: boolean;
  label: string;
  invalidMsg: string;
  requiredMsg: string;
}) {
  const { control } = useFormContext<IUserLogin>();
  const { field, fieldState } = useController({
    name: 'login',
    control,
    rules: {
      required: requiredMsg,
      validate: (v: string) => {
        const isEmail = /^\S+@\S+\.\S+$/.test(v);
        const isUsername = /^[A-Za-z0-9._-]{3,30}$/.test(v);
        return isEmail || isUsername || invalidMsg;
      },
    },
  });

  return (
    <div className="grid gap-2">
      <Label htmlFor="login">{label}</Label>
      <div className="relative">
        <UserRound className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-muted-foreground" />
        <Input
          id="login"
          type="text"
          autoComplete="username"
          className="h-11 rounded-[10px] bg-card/70 pl-10"
          aria-invalid={fieldState.invalid}
          disabled={isLoading}
          {...field}
        />
      </div>
      {fieldState.error && (
        <p role="alert" className="reveal text-sm text-destructive">{fieldState.error.message}</p>
      )}
    </div>
  );
});

export default FieldLogin;
