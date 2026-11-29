import type { WebhookEventType } from '../types';

/**
 * Ordem e strings idênticas a `Core\Domain\Webhook\WebhookEvents::all()`.
 * `appointment.confirmed` está no catálogo, mas a entidade AgendaEvent ainda
 * não tem a transição que o emite (OQ-1 da spec) — por isso aparece marcado.
 */
export const WEBHOOK_EVENT_OPTIONS: {
  value: WebhookEventType;
  label: string;
  group: 'Leads' | 'Agendamentos' | 'Todos';
  note?: string;
}[] = [
  { value: 'lead.created', label: 'Lead criado', group: 'Leads' },
  { value: 'lead.updated', label: 'Lead atualizado', group: 'Leads' },
  { value: 'lead.stage_changed', label: 'Lead mudou de etapa', group: 'Leads' },
  { value: 'lead.deleted', label: 'Lead excluído', group: 'Leads' },
  { value: 'appointment.created', label: 'Agendamento criado', group: 'Agendamentos' },
  { value: 'appointment.updated', label: 'Agendamento atualizado', group: 'Agendamentos' },
  { value: 'appointment.rescheduled', label: 'Agendamento remarcado', group: 'Agendamentos' },
  {
    value: 'appointment.confirmed',
    label: 'Agendamento confirmado',
    group: 'Agendamentos',
    note: 'Reservado: ainda não é emitido',
  },
  { value: 'appointment.canceled', label: 'Agendamento cancelado', group: 'Agendamentos' },
  { value: 'appointment.completed', label: 'Agendamento concluído', group: 'Agendamentos' },
  { value: 'appointment.no_show', label: 'Agendamento não compareceu', group: 'Agendamentos' },
  {
    value: '*',
    label: 'Todos os eventos',
    group: 'Todos',
    note: 'Recebe todos os eventos',
  },
];

const LABELS: Record<string, string> = Object.fromEntries(
  WEBHOOK_EVENT_OPTIONS.map((option) => [option.value, option.label]),
);

export function webhookEventLabel(event: string): string {
  return LABELS[event] ?? event;
}
