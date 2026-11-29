import ActionButton from '@/src/components/common/Button';
import { Autocomplete, type AutocompleteOption } from '@/src/components/common/Autocomplete';
import { ModalActions } from '@/src/components/common/ModalActions';
import { TextInput } from '@/src/components/common/TextInput';
import { FormField, inputClassName } from '@/src/components/common/FormField';
import Switch from '@mui/material/Switch';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { applyServerErrors } from '@/src/lib/formErrors';
import type { WebhookEndpoint, WebhookEventType } from './types';
import { WEBHOOK_EVENT_OPTIONS } from './lib/events';

const HEADER_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const RESERVED_HEADERS = new Set([
  'host', 'content-length', 'content-type', 'user-agent',
  'x-webhook-signature', 'x-webhook-timestamp', 'x-webhook-delivery-id', 'x-webhook-event',
]);

const EVENT_VALUES = WEBHOOK_EVENT_OPTIONS.map((option) => option.value) as [
  WebhookEventType,
  ...WebhookEventType[],
];

const EVENT_AUTOCOMPLETE_OPTIONS: AutocompleteOption[] = WEBHOOK_EVENT_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
  description: option.note ?? option.group,
}));

const schema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome').max(120, 'Máximo de 120 caracteres'),
    url: z.string().trim().min(1, 'Informe a URL de destino').max(2048, 'Máximo de 2048 caracteres')
      .url('Informe uma URL válida, incluindo https://'),
    events: z.array(z.enum(EVENT_VALUES)).min(1, 'Selecione um evento').max(1, 'Selecione apenas um evento'),
    replaceHeaders: z.boolean(),
    headers: z.array(z.object({ key: z.string(), value: z.string() })),
    is_active: z.boolean(),
  })  .superRefine((data, ctx) => {
    if (!data.replaceHeaders) return;

    if (data.headers.length > 20) {
      ctx.addIssue({
        code: 'custom',
        path: ['headers'],
        message: 'Máximo de 20 headers customizados.',
      });
    }

    const seen = new Set<string>();

    data.headers.forEach((header, index) => {
      const key = header.key.trim();
      const value = header.value.trim();
      if (!key && !value) return;

      if (!HEADER_NAME.test(key)) {
        ctx.addIssue({ code: 'custom', path: ['headers', index, 'key'], message: 'Use apenas caracteres permitidos em nomes de header.' });
      } else if (RESERVED_HEADERS.has(key.toLowerCase())) {
        ctx.addIssue({ code: 'custom', path: ['headers', index, 'key'], message: 'Este header é reservado pelo sistema.' });
      } else if (seen.has(key.toLowerCase())) {
        ctx.addIssue({ code: 'custom', path: ['headers', index, 'key'], message: 'Header duplicado.' });
      }
      seen.add(key.toLowerCase());

      if (!value) {
        ctx.addIssue({ code: 'custom', path: ['headers', index, 'value'], message: 'Informe o valor do header.' });
      } else if (/[\r\n\0]/.test(value) || value.length > 1024) {
        ctx.addIssue({ code: 'custom', path: ['headers', index, 'value'], message: 'Valor inválido (máximo 1024 caracteres, sem quebras de linha).' });
      }
    });
  });

export type WebhookFormValues = z.infer<typeof schema>;

interface WebhookFormProps {
  initialEndpoint: WebhookEndpoint | null;
  isSubmitting: boolean;
  submitError: unknown;
  onSubmit: (values: WebhookFormValues) => void;
  onCancel: () => void;
}

export function WebhookForm({ initialEndpoint, isSubmitting, submitError, onSubmit, onCancel }: WebhookFormProps) {
  const isEdit = Boolean(initialEndpoint);
  const { register, handleSubmit, control, setError, watch, formState: { errors } } = useForm<WebhookFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialEndpoint?.name ?? '',
      url: initialEndpoint?.url ?? '',
      events: initialEndpoint?.events.includes('*')
        ? ['*']
        : (initialEndpoint?.events.slice(0, 1) ?? ['lead.created']),
      replaceHeaders: false,
      headers: [],
      is_active: initialEndpoint?.is_active ?? true,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'headers' });
  const replaceHeaders = watch('replaceHeaders');

  // `applyServerErrors` precisa rodar no render: o erro 422 chega depois do submit.
  if (submitError) applyServerErrors(submitError, setError);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <FormField label="Nome" htmlFor="wh-name" required error={errors.name?.message} className="sm:col-span-2">
        <TextInput id="wh-name" type="text" limit={120} placeholder="Ex.: Automação de leads" autoComplete="off" {...register('name')} />
      </FormField>

      <FormField label="URL de destino" htmlFor="wh-url" required error={errors.url?.message}
        className="sm:col-span-2">
        <TextInput id="wh-url" type="url" limit={2048} placeholder="https://hooks.exemplo.com/crm"
          autoComplete="off" autoCapitalize="none" spellCheck={false}
          className={`${inputClassName(Boolean(errors.url))} font-mono`} {...register('url')} />
      </FormField>

      <FormField label="Evento" htmlFor="wh-event" required error={errors.events?.message}
        hint="Selecione um único evento por webhook. Use 'Todos os eventos' para receber todos."
        className="sm:col-span-2">
        <Controller name="events" control={control} render={({ field }) => (
          <Autocomplete
            id="wh-event"
            value={field.value[0] ?? ''}
            onChange={(value) => field.onChange(value ? [value as WebhookEventType] : [])}
            options={EVENT_AUTOCOMPLETE_OPTIONS}
            placeholder="Selecione um evento..."
            ariaLabel="Evento"
            hasError={Boolean(errors.events)}
          />
        )} />
      </FormField>
      <div className="sm:col-span-2">
        {isEdit && !replaceHeaders && (
          <div className="mb-2 rounded-lg border border-zinc-950/[0.07] bg-zinc-50 px-3 py-2 text-xs text-zinc-500 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-zinc-400">
            Headers atuais: <span className="font-mono">{Object.keys(initialEndpoint?.headers ?? {}).join(', ') || 'nenhum'}</span>. Os valores são mascarados e não podem ser recuperados.
          </div>
        )}

        <label className="mb-2 flex w-fit cursor-pointer items-center gap-2 text-[13px] font-medium text-zinc-700 dark:text-zinc-200">
          <Controller name="replaceHeaders" control={control} render={({ field }) => (
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={field.value}
              onChange={(event) => field.onChange(event.target.checked)} />
          )} />
          {isEdit ? 'Substituir headers configurados' : 'Adicionar headers personalizados'}
        </label>

        {replaceHeaders && (
          <div className="space-y-2">
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-[1fr,1fr,auto] items-start gap-2">
                <div>
                  <input aria-label={`Nome do header ${index + 1}`} placeholder="X-Meu-Header"
                    className={`${inputClassName(Boolean(errors.headers?.[index]?.key))} font-mono text-xs`}
                    {...register(`headers.${index}.key`)} />
                  {errors.headers?.[index]?.key && <span role="alert" className="mt-1 block text-xs text-red-600">{errors.headers[index]?.key?.message}</span>}
                </div>
                <div>
                  <input aria-label={`Valor do header ${index + 1}`} placeholder="valor"
                    className={`${inputClassName(Boolean(errors.headers?.[index]?.value))} font-mono text-xs`}
                    {...register(`headers.${index}.value`)} />
                  {errors.headers?.[index]?.value && <span role="alert" className="mt-1 block text-xs text-red-600">{errors.headers[index]?.value?.message}</span>}
                </div>
                <ActionButton type="button" variant="outlined" color="inherit" size="small"
                  aria-label={`Remover header ${index + 1}`} onClick={() => remove(index)} sx={{ minWidth: 40, px: 1 }}>
                  <Trash2 className="h-4 w-4" />
                </ActionButton>
              </div>
            ))}
            <button type="button" onClick={() => append({ key: '', value: '' })}
              className="inline-flex items-center gap-1.5 rounded-md text-[13px] font-medium text-blue-700 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">
              <Plus className="h-4 w-4" />
              Adicionar header
            </button>
          </div>
        )}
      </div>

      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-zinc-950/[0.07] px-3 py-2 dark:border-white/[0.07]">
          <Controller name="is_active" control={control} render={({ field }) => (
            <Switch checked={field.value} onChange={(event) => field.onChange(event.target.checked)}
              slotProps={{ input: { 'aria-label': 'Webhook ativo' } }} />
          )} />
          <span>
            <span className="block text-[13px] font-medium text-zinc-800 dark:text-zinc-100">Webhook ativo</span>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">Inativo não recebe eventos nem novas tentativas automáticas.</span>
          </span>
        </label>
      </div>

      <div className="sm:col-span-2">
        <ModalActions onCancel={onCancel} isPending={isSubmitting}
          submitLabel={isEdit ? 'Salvar alterações' : 'Criar webhook'} pendingLabel="Salvando..." />
      </div>
    </form>
  );
}