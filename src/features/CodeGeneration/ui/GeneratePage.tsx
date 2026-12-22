import { SimplePage } from '@shared/components/SimplePage';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { Label } from '@shared/components/ui/label';
import { ScriptEditor } from './ScriptEditor';
import { Card, CardContent, CardHeader } from '@shared/components/ui/card';
import { Play, Copy, Download } from 'lucide-react';
import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutationGenerate } from '../hooks/useMutationGenerate';
import { useMutationExecute } from '../hooks/useMutationExecute';
import { useQueryScripts } from '../hooks/useQueryScripts';
import { toast } from 'sonner';
import { ParametersEditor, paramsToRecord, type ParamEntry } from './ParametersEditor';
import { parseScriptMetadata } from '../utils/parseScriptMetadata';

function buildParamsFromMeta(
  required: string[],
  optional: string[],
  existing: ParamEntry[]
): ParamEntry[] {
  const valueMap = new Map(existing.map((p) => [p.key, p]));
  const customParams = existing.filter((p) => p.kind === 'custom');

  const metaParams: ParamEntry[] = [
    ...required.map((key) => ({
      key,
      value: valueMap.get(key)?.value ?? '',
      valueType: valueMap.get(key)?.valueType,
      kind: 'required' as const,
    })),
    ...optional.map((key) => ({
      key,
      value: valueMap.get(key)?.value ?? '',
      valueType: valueMap.get(key)?.valueType,
      kind: 'optional' as const,
    })),
  ];

  return [...metaParams, ...customParams];
}

export function GeneratePage() {
  const [searchParams] = useSearchParams();
  const initialScriptId = searchParams.get('scriptId');

  const [mode, setMode] = useState<'script' | 'custom'>(
    initialScriptId ? 'script' : 'custom'
  );
  const [scriptId, setScriptId] = useState(initialScriptId || '');
  const [quantity, setQuantity] = useState(1);
  const [customCode, setCustomCode] = useState('');
  const [params, setParams] = useState<ParamEntry[]>([]);
  const [results, setResults] = useState<string[]>([]);

  const { data: { data: scripts } = {} } = useQueryScripts();

  const selectedScript = mode === 'script' && scriptId
    ? scripts?.find((s) => String(s.id) === scriptId)
    : undefined;

  // Разбираем код после отрисовки. При смене режима отменяем отложенный разбор.
  const sourceCode = mode === 'script' ? selectedScript?.script : customCode;
  useEffect(() => {
    if (sourceCode === undefined || (mode === 'custom' && !sourceCode)) return;

    const timer = setTimeout(() => {
      const meta = parseScriptMetadata(sourceCode);
      if (!meta && mode === 'custom') return;

      setParams((prev) => meta
        ? buildParamsFromMeta(meta.requiredParameters, meta.optionalParameters, prev)
        : prev.filter((p) => p.kind === 'custom')
      );
    }, mode === 'custom' ? 500 : 0);

    return () => clearTimeout(timer);
  }, [sourceCode, mode, scriptId]);

  const generateMutation = useMutationGenerate((status) => {
    if (status === 'success') toast.success('Коды сгенерированы');
    else toast.error('Ошибка генерации');
  });

  const executeMutation = useMutationExecute((status) => {
    if (status === 'success') toast.success('Коды сгенерированы');
    else toast.error('Ошибка генерации');
  });

  const isLoading = generateMutation.isPending || executeMutation.isPending;

  const handleGenerate = useCallback(async () => {
    // Проверяем обязательные параметры
    const emptyRequired = params.filter(
      (p) => p.kind === 'required' && !p.value.trim()
    );
    if (emptyRequired.length > 0) {
      toast.error(
        `Заполните обязательные параметры: ${emptyRequired.map((p) => p.key).join(', ')}`
      );
      return;
    }

    let parameters: Record<string, unknown> | undefined;
    try {
      parameters = paramsToRecord(params);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Некорректные параметры');
      return;
    }

    if (mode === 'script') {
      if (!scriptId) {
        toast.error('Выберите скрипт');
        return;
      }
      const res = await generateMutation.mutateAsync({
        scriptId: Number(scriptId),
        quantity,
        parameters,
      });
      if (res.data?.codes) setResults(res.data.codes);
      else if (res.data?.error) toast.error(res.data.error);
    } else {
      if (!customCode.trim()) {
        toast.error('Введите код скрипта');
        return;
      }
      const res = await executeMutation.mutateAsync({
        scriptCode: customCode,
        quantity,
        parameters,
      });
      if (res.data?.codes) setResults(res.data.codes);
      else if (res.data?.error) toast.error(res.data.error);
    }
  }, [mode, scriptId, quantity, customCode, params, generateMutation, executeMutation]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(results.join('\n'));
    toast.success('Скопировано в буфер обмена');
  }, [results]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([results.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codes_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [results]);

  return (
    <SimplePage
      titleSubject={selectedScript?.name}
      title="Генерация кодов"
      contentComponent={
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Параметры генерации</h3>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex gap-2">
                <Button
                  variant={mode === 'script' ? 'default' : 'outline'}
                  onClick={() => setMode('script')}
                >
                  Существующий скрипт
                </Button>
                <Button
                  variant={mode === 'custom' ? 'default' : 'outline'}
                  onClick={() => setMode('custom')}
                >
                  Свой скрипт
                </Button>
              </div>

              {mode === 'script' ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="scriptId">Скрипт</Label>
                  <select
                    id="scriptId"
                    value={scriptId}
                    onChange={(e) => setScriptId(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="">Выберите скрипт...</option>
                    {scripts?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (v{s.version})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Label>Код скрипта</Label>
                  <ScriptEditor
                    value={customCode}
                    onChange={setCustomCode}
                    height="300px"
                  />
                </div>
              )}

              <div className="flex flex-col gap-2 max-w-xs">
                <Label htmlFor="quantity">Количество</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                />
              </div>

              <ParametersEditor params={params} onChange={setParams} />

              <div>
                <Button
                  variant="submit"
                  onClick={handleGenerate}
                  disabled={isLoading}
                >
                  <Play className="w-4 h-4 mr-2" />
                  {isLoading ? 'Генерация...' : 'Сгенерировать'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {results.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Результат ({results.length} кодов)
                </h3>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    <Copy className="w-4 h-4 mr-1" />
                    Копировать
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownload}>
                    <Download className="w-4 h-4 mr-1" />
                    Скачать
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-md overflow-auto text-sm max-h-96">
                  {results.join('\n')}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      }
    />
  );
}
