import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useSetting } from '../../model/hooks';
import type { SelectOption } from '@features/Settings/model/types';
import { Label } from '@shared/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shared/components/ui/select';

interface Props {
  id: string;
  i18nKey: string;
  options: ReadonlyArray<SelectOption>;
  description?: string;
}

export const SelectControl: React.FC<Props> = React.memo(
  ({ id, i18nKey, options, description }) => {
    const { t } = useTranslation();
    const { value, set, status } = useSetting<string>(id);

    return (
      <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <Label
          htmlFor={id}
          className="flex min-w-0 flex-col items-start text-left"
        >
          <div>{t('settings.' + i18nKey)}</div>
          {!!description && (
            <div className="mt-1 text-xs font-light text-muted-foreground">
              {description}
            </div>
          )}
        </Label>
        <Select
          value={String(value)}
          onValueChange={(v) => void set(v, { optimistic: true })}
          disabled={status === 'loading'}
        >
          <SelectTrigger id={id} className="w-full sm:w-40 sm:shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {t('settings.' + o.i18nKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }
);
SelectControl.displayName = 'SelectControl';
