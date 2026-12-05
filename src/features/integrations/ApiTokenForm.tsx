import { useState } from 'react';
import { Checkbox, FormControlLabel, FormGroup, TextField, Typography } from '@mui/material';
import ActionButton from '@/src/components/common/Button';
import { DateInput } from '@/src/components/common/DateInput';
import { FormField } from '@/src/components/common/FormField';
import type { ApiTokenScope, CreateApiTokenInput } from './types';

const SCOPE_OPTIONS: { value: ApiTokenScope; label: string; description: string }[] = [
  { value: 'leads:read', label: 'Leads (leitura)', description: 'Listar e consultar leads' },
  { value: 'leads:write', label: 'Leads (escrita)', description: 'Criar, editar e excluir leads' },
  { value: 'groups:read', label: 'Grupos (leitura)', description: 'Listar e consultar grupos' },
  { value: 'groups:write', label: 'Grupos (escrita)', description: 'Criar, editar, excluir e atribuir leads' },
  { value: 'schedules:read', label: 'Agendas (leitura)', description: 'Listar e consultar agendamentos' },
  { value: 'schedules:write', label: 'Agendas (escrita)', description: 'Criar, editar e excluir agendamentos' },
];

interface Props {
  isSubmitting: boolean;
  onSubmit: (payload: CreateApiTokenInput) => void;
  onCancel: () => void;
}

export function ApiTokenForm({ isSubmitting, onSubmit, onCancel }: Props) {
  const [name, setName] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [scopes, setScopes] = useState<ApiTokenScope[]>([]);

  const toggleScope = (scope: ApiTokenScope) => {
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));
  };

  const canSubmit = name.trim().length > 0 && scopes.length > 0 && !isSubmitting;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit) return;
        onSubmit({
          name: name.trim(),
          expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
          scopes,
        });
      }}
    >
      <TextField
        label="Nome do token"
        value={name}
        onChange={(e) => setName(e.target.value)}
        fullWidth
        required
        slotProps={{ htmlInput: { maxLength: 120 } }}
        placeholder="Ex.: Integração ERP"
      />

      <FormField label="Expiração (opcional)" hint="Deixe em branco para um token sem expiração.">
        <DateInput value={expiresAt} onChange={setExpiresAt} min={new Date().toISOString().slice(0, 10)} />
      </FormField>

      <div>
        <Typography variant="subtitle2" className="mb-1 text-zinc-800 dark:text-zinc-100">
          Permissões (escopos)
        </Typography>
        <Typography variant="caption" className="block text-zinc-500 dark:text-zinc-400">
          Selecione apenas o que esta integração precisa acessar.
        </Typography>
        <FormGroup
          sx={{
            mt: 1,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            columnGap: 2,
          }}
        >
          {SCOPE_OPTIONS.map((option) => (
            <FormControlLabel
              key={option.value}
              sx={{ mr: 0, alignItems: 'flex-start' }}
              control={
                <Checkbox
                  checked={scopes.includes(option.value)}
                  onChange={() => toggleScope(option.value)}
                />
              }
              label={
                <span className="flex flex-col">
                  <span className="text-[13px] text-zinc-800 dark:text-zinc-100">{option.label}</span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{option.description}</span>
                </span>
              }
            />
          ))}
        </FormGroup>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <ActionButton type="button" variant="outlined" color="inherit" onClick={onCancel}>
          Cancelar
        </ActionButton>
        <ActionButton type="submit" disabled={!canSubmit} loading={isSubmitting}>
          Criar token
        </ActionButton>
      </div>
    </form>
  );
}
