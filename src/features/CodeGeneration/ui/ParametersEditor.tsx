import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { Label } from '@shared/components/ui/label';
import { Badge } from '@shared/components/ui/badge';
import { Plus, Trash2 } from 'lucide-react';

export interface ParamEntry {
  key: string;
  value: string;
  valueType?: 'string' | 'json';
  kind?: 'required' | 'optional' | 'custom';
}

interface ParametersEditorProps {
  params: ParamEntry[];
  onChange: (params: ParamEntry[]) => void;
}

export function paramsToRecord(params: ParamEntry[]): Record<string, unknown> | undefined {
  const filled = params.filter((p) => p.key.trim());
  if (filled.length === 0) return undefined;
  const record: Record<string, unknown> = {};
  for (const { key, value, valueType = 'string' } of filled) {
    if (valueType === 'string') {
      record[key] = value;
      continue;
    }
    try {
      record[key] = JSON.parse(value);
    } catch {
      throw new Error(`Параметр «${key}»: введите корректный JSON.`);
    }
  }
  return record;
}

export function ParametersEditor({ params, onChange }: ParametersEditorProps) {
  const addParam = () => {
    onChange([...params, { key: '', value: '', kind: 'custom' }]);
  };

  const removeParam = (index: number) => {
    onChange(params.filter((_, i) => i !== index));
  };

  const updateParam = (index: number, changes: Partial<ParamEntry>) => {
    const next = params.map((p, i) =>
      i === index ? { ...p, ...changes } : p
    );
    onChange(next);
  };

  const kindBadge = (kind?: string) => {
    if (kind === 'required')
      return <Badge variant="destructive" className="text-xs shrink-0">обяз.</Badge>;
    if (kind === 'optional')
      return <Badge variant="secondary" className="text-xs shrink-0">необяз.</Badge>;
    return null;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label>Параметры</Label>
        <Button variant="outline" size="sm" onClick={addParam} type="button">
          <Plus className="w-3 h-3 mr-1" />
          Добавить
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        GLN, GTIN, номера линий и даты вводите как строки, без кавычек.
        Для чисел, логических значений, массивов и объектов выберите JSON.
      </p>

      {params.length === 0 && (
        <span className="text-sm text-muted-foreground">Нет параметров</span>
      )}

      {params.map((param, index) => (
        <div key={index} className="flex items-center gap-2">
          {kindBadge(param.kind)}
          <Input
            placeholder="Ключ"
            value={param.key}
            onChange={(e) => updateParam(index, { key: e.target.value })}
            className="flex-1"
            readOnly={param.kind === 'required' || param.kind === 'optional'}
          />
          <Input
            placeholder="Значение"
            value={param.value}
            onChange={(e) => updateParam(index, { value: e.target.value })}
            className="flex-1"
          />
          <select
            aria-label={`Тип значения ${param.key || 'параметра'}`}
            value={param.valueType ?? 'string'}
            onChange={(e) => updateParam(index, {
              valueType: e.target.value === 'json' ? 'json' : 'string',
            })}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="string">Строка</option>
            <option value="json">JSON</option>
          </select>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => removeParam(index)}
            type="button"
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  );
}
