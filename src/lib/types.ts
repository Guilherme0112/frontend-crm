export interface ApiResponse<T> {
  data: T;
}

export interface ApiErrorPayload {
  message?: string;
  errors?: Record<string, string[]>;
}

export interface Address {
  id?: number;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zip_code?: string | null;
  ibge_code?: string | null;
}

export interface Company {
  id: number;
  name: string;
  document_number?: string | null;
  description?: string | null;
  website?: string | null;
  address?: Address | null;
  created_at?: string;
  updated_at?: string;
}

export type UserRole = 'owner' | 'admin' | 'member';

export interface User {
  id: number;
  name: string;
  email: string;
  /** Já vinha do `/auth/me` (UserResource); faltava só no tipo. */
  role?: UserRole;
  phone?: string | null;
  is_active: boolean;
  address_id?: number | null;
  address?: Address | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuthSessionData {
  user: User;
  company: Company;
  token: string;
  token_type: string;
}

export interface MeData {
  user: User;
  company: Company;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  company_name: string;
  company_document?: string | null;
  company_website?: string | null;
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  phone?: string | null;
}

export interface UpdateCompanyPayload {
  name?: string;
  description?: string | null;
  website?: string | null;
  document_number?: string | null;
  address?: Address | null;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  /** Backend aceita somente `admin|member`; `owner` é criado no cadastro. */
  role?: Extract<UserRole, 'admin' | 'member'>;
  phone?: string | null;
  is_active?: boolean;
  address?: Address | null;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  password_confirmation?: string;
  /** `owner` não pode ser atribuído nem removido pela API. */
  role?: Extract<UserRole, 'admin' | 'member'>;
  phone?: string | null;
  is_active?: boolean;
  address?: Address | null;
}

export interface Crm {
  id: number;
  name: string;
  description?: string | null;
  token: string;
  color: string;
  public_step_id?: number | null;
  created_by: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCrmPayload {
  name: string;
  description?: string | null;
  color?: string | null;
}

export interface UpdateCrmPayload {
  name?: string;
  description?: string | null;
  color?: string | null;
  public_step_id?: number | null;
}

export interface Step {
  id: number;
  crm_id: number;
  name: string;
  description?: string | null;
  position: number;
  /**
   * `open` por padrão. Só `won`/`lost` carimbam `closed_at` no lead e fazem o
   * funil existir — sem nenhuma etapa marcada, metade do dashboard fica vazia.
   */
  kind: StepKind;
  /** Soma dos valores dos leads da etapa, em centavos. */
  leads_value_total_cents: number;
  currency?: string;
  created_by: number;
  created_at?: string;
  updated_at?: string;
}

export type StepKind = 'open' | 'won' | 'lost';

export interface CreateStepPayload {
  name: string;
  description?: string | null;
  position?: number;
  kind?: StepKind;
}

export interface UpdateStepPayload {
  name?: string;
  description?: string | null;
  position?: number;
  kind?: StepKind;
}

/**
 * Motivo de perda, cadastrado por empresa (não por pipeline).
 *
 * O motivo padrão "Outro" existe para o campo poder ser obrigatório sem travar
 * quem ainda não cadastrou os seus — e por isso o backend recusa excluí-lo ou
 * desativá-lo.
 */
export interface LostReason {
  id: number;
  name: string;
  position: number;
  is_active: boolean;
  is_default: boolean;
}

export interface Lead {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  website?: string | null;
  step_id: number;
  position: number;
  step_name?: string | null;
  crm_id?: number | null;
  crm_name?: string | null;
  description?: string | null;
  /** Valor do lead em centavos. `null` != 0: sem valor, fica fora da soma da etapa. */
  value_cents?: number | null;
  currency?: string;
  address_id?: number | null;
  /** Só vem preenchido em `show`/`update`; nas listagens é `null` (evita N+1). */
  address?: Address | null;
  created_by: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateLeadPayload {
  name: string;
  email: string;
  phone?: string | null;
  website?: string | null;
  step_id: number;
  description?: string | null;
  value_cents?: number | null;
}

export interface UpdateLeadPayload {
  name?: string;
  email?: string;
  phone?: string | null;
  website?: string | null;
  step_id?: number;
  description?: string | null;
  value_cents?: number | null;
  /** O endereço só existe no update — não faz parte do cadastro principal. */
  address?: Address | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
  utm_device?: string | null;
  referrer?: string | null;
  landing_page?: string | null;
}

export interface SendingTemplate {
  id: number;
  name: string;
  description?: string | null;
  body: string;
  created_by?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateSendingTemplatePayload {
  name: string;
  description?: string | null;
  body: string;
}

export interface UpdateSendingTemplatePayload {
  name?: string;
  description?: string | null;
  body?: string;
}

export interface Group {
  id: number;
  name: string;
  description?: string | null;
  template_id?: number | null;
  email_config_id?: number | null;
  created_by: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateGroupPayload {
  name: string;
  description?: string | null;
  template_id?: number | null;
  email_config_id?: number | null;
}

export interface UpdateGroupPayload {
  name?: string;
  description?: string | null;
  template_id?: number | null;
  email_config_id?: number | null;
}

export type GroupSendStatus = 'processing' | 'completed' | 'completed_with_errors' | 'failed';
export type GroupRecipientStatus = 'queued' | 'sent' | 'failed';

export interface GroupSend {
  id: number;
  group_id: number;
  subject: string;
  template_name: string;
  from_address: string;
  from_name: string;
  total: number;
  sent: number;
  failed: number;
  status: GroupSendStatus;
  created_at: string;
}

export interface GroupSendPage {
  total: number;
  page: number;
  per_page: number;
  items: GroupSend[];
}

export interface GroupSendRecipient {
  id: number;
  lead_id: number | null;
  lead_name: string;
  lead_email: string;
  status: GroupRecipientStatus;
  attempts: number;
  error_message: string | null;
  sent_at: string | null;
}

export interface GroupSendRecipientsPage {
  total: number;
  page: number;
  per_page: number;
  items: GroupSendRecipient[];
}

export interface LeadStepChange {
  id: number;
  lead: {
    id: number;
    name: string;
    email: string | null;
  };
  from_step: { id: number; name: string | null } | null;
  to_step: { id: number; name: string | null } | null;
  changed_by: { id: number; name: string | null } | null;
  source: 'manual' | 'public' | 'system';
  created_at: string;
}

export interface LeadStepChangePage {
  total: number;
  page: number;
  per_page: number;
  items: LeadStepChange[];
}

export interface LeadHistoryMovement {
  id: number;
  from_step_name: string | null;
  to_step_name: string | null;
  changed_by_name: string | null;
  source: 'manual' | 'public' | 'system' | string;
}

export interface LeadHistoryEmail {
  id: number;
  status: GroupRecipientStatus;
  attempts: number;
  error_message: string | null;
  sent_at: string | null;
  lead_email: string | null;
  send_id: number | null;
  send_subject: string | null;
  template_name: string | null;
  group_id: number | null;
  group_name: string | null;
}

export interface LeadHistoryEntry {
  id: string;
  type: 'movement' | 'email' | 'agenda';
  created_at: string;
  data: LeadHistoryMovement | LeadHistoryEmail | AgendaEventActivity;
}

export interface LeadHistory {
  lead: {
    id: number;
    name: string;
    email: string;
  };
  source: LeadSource | null;
  timeline: LeadHistoryEntry[];
  counts: {
    movements: number;
    emails: number;
    agenda: number;
  };
}

export interface LeadSource {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  utm_device: string | null;
  referrer: string | null;
  landing_page: string | null;
}

export interface LeadSourceReportRow {
  source: string;
  leads: number;
  last_captured_at: string | null;
}

export interface LeadSourcesReport {
  total_attributed_leads: number;
  rows: LeadSourceReportRow[];
}

export interface CrmDashboardStepRow {
  step_id: number;
  name: string;
  position: number;
  leads: number;
}

export interface CrmDashboardChange {
  id: number;
  lead: { name: string; email: string | null };
  from_step_name: string | null;
  to_step_name: string | null;
  changed_by_name: string | null;
  source: 'manual' | 'public' | 'system';
  created_at: string;
}

export interface CrmDashboardDwellRow {
  step_id: number;
  name: string;
  position: number;
  avg_seconds: number | null;
  observations: number;
}

export interface CrmDashboardReport {
  window_days: number;
  leads_total: number;
  leads_last_30_days: number;
  /**
   * Servido pela API, **não renderizado**: o detalhamento por etapa virou o
   * bloco de mediana do funil, que usa só passagens concluídas. Este aqui é
   * média e inclui quem está parado na etapa agora — dois números para a
   * mesma pergunta na mesma tela confundiam mais do que informavam.
   *
   * O campo fica no contrato (`LegacyReportContractTest`) e o cálculo é o
   * mesmo de `general_avg_dwell_seconds`, que ainda alimenta o cartão de
   * resumo — remover daqui não economizaria consulta nenhuma.
   */
  avg_dwell_per_step: CrmDashboardDwellRow[];
  general_avg_dwell_seconds: number | null;
  dwell_observations: number;
  leads_by_step: CrmDashboardStepRow[];
  leads_by_source_last_30_days: { source: string; leads: number }[];
  leads_by_device_last_30_days: CrmDeviceRow[];
  recent_step_changes: CrmDashboardChange[];
}

export interface CrmDeviceRow {
  device: string;
  leads: number;
}

export interface CrmsComparisonStepRow {
  position: number;
  name: string;
  leads: number;
}

export interface CrmsComparisonSourceRow {
  source: string;
  leads: number;
}

export interface CrmsComparisonRow {
  crm_id: number;
  name: string;
  color: string;
  steps_count: number;
  leads_total: number;
  leads_last_30_days: number;
  step_changes_last_30_days: number;
  top_source: string | null;
  leads_by_step: CrmsComparisonStepRow[];
  sources_last_30_days: CrmsComparisonSourceRow[];
}

export interface CrmsComparisonReport {
  window_days: number;
  totals: {
    leads_total: number;
    leads_last_30_days: number;
    step_changes_last_30_days: number;
  };
  sources_last_30_days: CrmsComparisonSourceRow[];
  devices_last_30_days: CrmDeviceRow[];
  rows: CrmsComparisonRow[];
}

export type EmailEncryption = 'tls' | 'ssl' | 'none';

export interface EmailConfig {
  id: number;
  name: string;
  host: string;
  port: number;
  encryption: EmailEncryption;
  username: string;
  has_password: boolean;
  from_address: string;
  from_name: string;
  created_by: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateEmailConfigInput {
  name: string;
  host: string;
  port: number;
  encryption: EmailEncryption;
  username: string;
  password: string;
  from_address: string;
  from_name: string;
}

export type UpdateEmailConfigInput = Partial<Omit<CreateEmailConfigInput, 'password'>> & {
  password?: string; // omit/empty -> keep stored password
};

export type PlanInterval = 'monthly' | 'yearly';

/**
 * O que o plano inclui, servido pelo backend (`PlanFeatureGate::planAllowance`).
 *
 * `null` é ilimitado — e é diferente de `0`, que seria "nada liberado". Vem da
 * API de propósito: repetir os números aqui faria a vitrine prometer um limite
 * que o backend já não aplica mais.
 */
export interface PlanLimits {
  max_leads: number | null;
  max_crms: number | null;
  max_users: number | null;
  sending_enabled: boolean;
  agenda_enabled: boolean;
}

export interface Plan {
  id: number;
  name: string;
  /** Identificador usado no checkout (o backend cobra por slug, não por id). */
  slug: string | null;
  description?: string | null;
  price: number;
  currency: string;
  interval: PlanInterval;
  is_active: boolean;
  /** Planos internos (ex.: suporte) não aparecem na vitrine nem no checkout. */
  is_internal?: boolean;
  /** Ausente em respostas antigas em cache: a vitrine trata como desconhecido. */
  limits?: PlanLimits;
  created_at?: string;
}

export interface CreatePlanPayload {
  name: string;
  description?: string | null;
  price: number;
  currency?: string;
  interval?: PlanInterval;
  is_active?: boolean;
}

export interface UpdatePlanPayload {
  name?: string;
  description?: string | null;
  price?: number;
  currency?: string;
  interval?: PlanInterval;
  is_active?: boolean;
}

export type SubscriptionStatus =
  | 'active'
  | 'canceled'
  | 'past_due'
  | 'trialing'
  | 'pending';

/** Cartão debitado automaticamente pelo Mercado Pago, via preapproval. */
export type BillingMethod = 'card';

export interface Subscription {
  id: number;
  plan_id: number;
  status: SubscriptionStatus;
  billing_method?: BillingMethod;
  starts_at: string;
  external_id?: string | null;
  /** Troca de plano: a assinatura que esta substitui quando o pagamento entrar. */
  replaces_subscription_id?: number | null;
  /** Inadimplência: até quando o acesso continua valendo com a parcela em aberto. */
  grace_until?: string | null;
  ends_at?: string | null;
  canceled_at?: string | null;
  created_at?: string;
}

export interface CreateCheckoutPayload {
  plan_slug: string;
  billing_method: BillingMethod;
  /**
   * Cartão tokenizado pelo SDK do Mercado Pago no navegador. Só o token sai
   * daqui — número, CVV e validade nunca chegam ao backend.
   *
   * Ausente: o backend devolve `init_point` e o pagamento vai por redirect.
   */
  card_token_id?: string;
}

/** Resposta de POST /subscriptions/checkout. */
export interface CheckoutSession {
  subscription_id: number;
  plan_slug: string;
  status: SubscriptionStatus;
  billing_method: BillingMethod;
  external_id: string | null;
  /** Preenchido quando é troca de plano: a assinatura que será substituída. */
  replaces_subscription_id: number | null;
  /** URL do Checkout Pro para onde redirecionar. */
  init_point: string | null;
}

// O backend (DemoDataSeeder) grava 'overdue' para faturas vencidas e não pagas;
// a API devolve o status como string, então cobrimos também esse valor.
export type InvoiceStatus = 'open' | 'paid' | 'void' | 'overdue';

export interface Invoice {
  id: number;
  subscription_id: number;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  due_date: string;
  paid_at?: string | null;
  created_at?: string;
}


export interface DashboardRecentLead {
  id: number;
  name: string;
  email: string | null;
  step_name: string;
  crm_id: number;
  crm_name: string;
  crm_color: string | null;
  created_at: string;
}

export interface DashboardRecentAuditChange {
  id: number;
  source: 'manual' | 'public' | 'system';
  lead_id: number;
  lead_name: string | null;
  lead_email: string | null;
  from_step_name: string | null;
  to_step_name: string | null;
  changed_by_name: string | null;
  crm_id: number | null;
  crm_name: string | null;
  crm_color: string | null;
  created_at: string;
}

export interface DashboardSummary {
  window_days: number;
  metrics: {
    total_leads: number;
    total_crms: number;
    leads_created_last_30_days: number;
  };
  recent_crms: Crm[];
  recent_leads: DashboardRecentLead[];
  recent_audit: DashboardRecentAuditChange[];
  billing: {
    open_invoices_total: number;
    open_invoices_count: number;
    recent_invoices: Invoice[];
  };
  subscription?: {
    status: string;
    plan_name?: string;
    amount?: number;
    currency?: string;
    ends_at?: string;
    plan_id?: number;
  } | null;
}

// --- WhatsApp ---
export interface WhatsappSender {
  id: number;
  name: string;
  phone_number: string | null;
  phone_number_id: string;
  has_access_token: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateWhatsappSenderInput {
  name: string;
  phone_number?: string | null;
  phone_number_id: string;
  access_token: string;
  is_active?: boolean;
}

export type UpdateWhatsappSenderInput = Partial<Omit<CreateWhatsappSenderInput, 'access_token'>> & {
  access_token?: string; // omit/empty -> keep stored token
};

export interface WhatsappTemplate {
  id: number;
  name: string;
  language: string;
  category?: string | null;
  variable_mapping: Record<string, unknown> | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateWhatsappTemplateInput {
  name: string;
  language: string;
  category?: string | null;
  variable_mapping?: Record<string, unknown> | null;
  is_active?: boolean;
}

export type UpdateWhatsappTemplateInput = Partial<CreateWhatsappTemplateInput>;

export type WhatsappDispatchStatus = 'pending' | 'sent' | 'failed';

export interface WhatsappDispatchLog {
  id: number;
  company_id: number;
  group_id: number | null;
  lead_id: number | null;
  whatsapp_sender_id: number;
  whatsapp_template_id: number;
  recipient_phone: string;
  status: WhatsappDispatchStatus;
  wamid: string | null;
  error_message: string | null;
  sent_at: string | null;
  attempts: number;
  created_by: number | null;
  created_at?: string;
  updated_at?: string;
}

/* (pagination removed: API returns only items) */

export interface WhatsappDispatchResult {
  total: number;
  queued: number;
  failed: number;
  logs: number[];
  provider?: 'official' | 'unofficial';
}

export interface WhatsappUnofficialInstance {
  id: number;
  name: string;
  provider: string;
  base_url: string;
  instance_key: string;
  phone_number?: string | null;
  status: string;
  last_status_checked_at?: string | null;
  is_active: boolean;
  has_api_key: boolean;
  settings?: Record<string, unknown> | null;
  created_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateWhatsappUnofficialInstanceInput {
  name: string;
  provider?: string;
  base_url?: string | null;
  api_key?: string | null;
  instance_key: string;
  phone_number?: string | null;
  is_active?: boolean;
  settings?: Record<string, unknown> | null;
}

export type UpdateWhatsappUnofficialInstanceInput = Partial<Omit<CreateWhatsappUnofficialInstanceInput, 'api_key'>> & {
  api_key?: string;
};

export interface WhatsappUnofficialTemplate {
  id: number;
  name: string;
  body: string;
  variable_mapping: Record<string, unknown> | null;
  is_active: boolean;
  created_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateWhatsappUnofficialTemplateInput {
  name: string;
  body: string;
  variable_mapping?: Record<string, unknown> | null;
  is_active?: boolean;
}

export type UpdateWhatsappUnofficialTemplateInput = Partial<CreateWhatsappUnofficialTemplateInput>;

// --- Agenda de leads ---

export type AgendaEventType = 'meeting' | 'call' | 'follow_up';
export type AgendaEventStatus = 'scheduled' | 'completed' | 'canceled' | 'no_show';
export type AgendaReminderChannel = 'email' | 'whatsapp';

export interface AgendaEvent {
  id: number;
  lead_id: number;
  assigned_to: number;
  title: string;
  type: AgendaEventType;
  /** ISO-8601 com offset, ex.: `2026-12-10T10:00:00+00:00` (UTC no banco). */
  starts_at: string;
  ends_at: string;
  meeting_url: string | null;
  /** Campo interno: nunca entra em notificação nem no histórico do lead. */
  notes: string | null;
  status: AgendaEventStatus;
  send_reminder: boolean;
  reminder_channel: AgendaReminderChannel | null;
  reminder_sent_at: string | null;
  reminder_version: number;
  lead: { name: string; email: string } | null;
  assignee: { name: string } | null;
  created_at: string | null;
}

export type AgendaActivityAction =
  | 'scheduled'
  | 'rescheduled'
  | 'completed'
  | 'canceled'
  | 'no_show'
  | 'reminder_failed';

/** Item `type === 'agenda'` do histórico — sem `notes`, por decisão de RN04. */
export interface AgendaEventActivity {
  id: number;
  event_id: number;
  action: AgendaActivityAction | string;
  title: string | null;
  type: string | null;
  from_starts_at: string | null;
  to_starts_at: string | null;
  status: string | null;
  changed_by_name: string | null;
}

export interface AgendaReminderConfigIds {
  reminder_email_config_id?: number | null;
  reminder_sending_template_id?: number | null;
  reminder_whatsapp_sender_id?: number | null;
  reminder_whatsapp_template_id?: number | null;
}

export interface CreateAgendaEventPayload extends AgendaReminderConfigIds {
  lead_id: number;
  assigned_to: number;
  title: string;
  type: AgendaEventType;
  starts_at: string;
  ends_at: string;
  meeting_url?: string | null;
  notes?: string | null;
  send_reminder: boolean;
  reminder_channel?: AgendaReminderChannel | null;
}

export interface UpdateAgendaEventPayload extends AgendaReminderConfigIds {
  lead_id?: number;
  assigned_to?: number;
  title?: string;
  type?: AgendaEventType;
  starts_at?: string;
  ends_at?: string;
  meeting_url?: string | null;
  notes?: string | null;
  status?: AgendaEventStatus;
  send_reminder?: boolean;
  reminder_channel?: AgendaReminderChannel | null;
}

export type ListAgendaEventsParams = {
  lead_id?: number | null;
  assigned_to?: number | null;
  status?: AgendaEventStatus | null;
  page?: number;
  per_page?: number;
} & (
  | { date: string; from?: never; to?: never; view?: never }
  | { from: string; to: string; date?: never; view?: never }
  /** Sem janela: eventos passados ainda aguardando desfecho. */
  | { view: 'pending'; date?: never; from?: never; to?: never }
);

/** `AgendaEventListResource`: `{ data: [...], meta: {...} }`. */
export interface AgendaEventPage {
  data: AgendaEvent[];
  meta: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number | null;
    to: number | null;
  };
}

export interface WhatsappUnofficialDispatchLog {
  id: number;
  company_id: number;
  group_id: number | null;
  lead_id: number | null;
  whatsapp_unofficial_instance_id: number;
  whatsapp_unofficial_template_id: number | null;
  recipient_phone: string;
  message_body?: string | null;
  status: WhatsappDispatchStatus | 'skipped';
  external_message_id: string | null;
  error_code?: string | null;
  error_message: string | null;
  attempts: number;
  sent_at: string | null;
  created_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

// --- Dashboards analíticos (docs/specs/dashboards) ---

/**
 * Toda razão da API vem assim. `value` nulo com `suppressed: true` significa
 * "amostra pequena demais para o número significar algo" — e não zero.
 * Renderizar sempre por `<RatioValue>`, nunca formatar à mão.
 */
export interface RatioMetric {
  value: number | null;
  n: number;
  suppressed: boolean;
}

export type SetupRequirement = 'steps_kind' | 'owner' | 'lost_reasons';

export interface DashboardMeta {
  company_timezone: string;
  currency: string;
  generated_at: string;
  window: {
    from: string;
    to: string;
    from_utc: string;
    to_utc: string;
    days: number;
  };
  denominator: { label: string; n: number } | null;
  coverage: Record<string, RatioMetric>;
  /** Faixas, amostra mínima e limites vêm daqui — nunca de constantes no front. */
  thresholds: Record<string, number | number[]>;
  setup_required: SetupRequirement[];
}

export interface StalledBand {
  label: string;
  min_days: number;
  max_days: number | null;
  count: number;
}

export interface MyDayLead {
  id: number;
  name: string;
  email: string;
  value_cents: number | null;
  step_id: number | null;
  step_name: string | null;
  crm_id: number | null;
  crm_name: string | null;
  in_step_since: string;
}

export interface MyDayEvent {
  id: number;
  title: string;
  type: string;
  status?: string;
  starts_at: string;
  ends_at?: string;
  meeting_url?: string | null;
  lead_id: number;
  lead_name: string | null;
}

/** Bloco de lista paginado. `total` é a fila inteira, não a página. */
export interface PaginatedBlock<T> {
  total: number;
  page: number;
  per_page: number;
  items: T[];
}

export interface MyDayDashboard {
  leads_without_next_step: PaginatedBlock<MyDayLead>;
  stalled_bands: StalledBand[];
  day_agenda: PaginatedBlock<MyDayEvent>;
  overdue_events: PaginatedBlock<MyDayEvent>;
  /** `true` quando o usuário é `member`: a tela mostra a carteira própria. */
  scoped_to_own_leads: boolean;
}


export interface EmailSendHealth {
  id: number;
  subject: string;
  template_name: string;
  status: GroupSendStatus;
  created_at: string;
  sent: number;
  failed: number;
  queued: number;
  total: number;
  failure_rate: RatioMetric;
}

export interface WhatsappChannelHealth {
  sent: number;
  failed: number;
  pending: number;
  skipped: number;
  failure_rate: RatioMetric;
}

export interface DispatchHealthDashboard {
  email: {
    sent: number;
    failed: number;
    queued: number;
    failure_rate: RatioMetric;
    sends: EmailSendHealth[];
    top_errors: { message: string; count: number }[];
  };
  whatsapp: {
    channels: Record<'official' | 'unofficial', WhatsappChannelHealth>;
    top_errors: { channel: string; message: string; count: number }[];
  };
}

export interface FunnelStepDwell {
  step_id: number;
  name: string;
  position: number;
  kind: 'open' | 'won' | 'lost';
  median_seconds: number | null;
  p90_seconds: number | null;
  n: number;
}

export interface FunnelDashboard {
  crm_id: number;
  new_leads: { total: number; manual: number; public: number; system: number };
  closing: {
    won: number;
    lost: number;
    win_rate: RatioMetric;
    revenue_cents: number;
    /** Divisor do ticket médio: ganho sem valor não é ganho de valor zero. */
    won_with_value: number;
    avg_ticket_cents: number | null;
    cycle_seconds_median: number | null;
    cycle_sample_size: number;
    /** Ganhos fora do ciclo por terem data aproximada vinda do backfill. */
    cycle_approximated: number;
  };
  /** Recorte por entrada — diferente de `closing`, que é por fechamento. */
  cohort: { entered: number; won: number; lost: number; open: number; is_mature: boolean };
  progression: { step_id: number; name: string; position: number; kind: string; reached: number }[];
  dwell_closed: FunnelStepDwell[];
  lost_reasons: { id: number | null; name: string; count: number }[];
  /** Janela de FECHAMENTO, não de criação. Vazio até marcar ganho e perda. */
  conversion_by_source: SourceConversion[];
  /** O que sobrou da antiga "Saúde dos dados": quanto do que está acima é confiável. */
  coverage: { live_leads: number; value: RatioMetric; source: RatioMetric };
}

export interface TeamPortfolioRow {
  /** `null` é o bucket "(sem responsável)", que sempre existe. */
  user_id: number | null;
  name: string | null;
  open_leads: number;
  open_value_cents: number;
  won: number;
  lost: number;
  revenue_cents: number;
  won_with_value: number;
  win_rate: RatioMetric;
  avg_ticket_cents: number | null;
}

export interface TeamActivityRow {
  user_id: number;
  name: string | null;
  manual_moves: number;
  leads_touched: number;
  meetings_completed: number;
  meetings_no_show: number;
  show_rate: RatioMetric;
}

export interface TeamDashboard {
  portfolio: TeamPortfolioRow[];
  activity: TeamActivityRow[];
  has_any_owner: boolean;
}

export interface SourceConversion {
  source: string | null;
  label: string;
  won: number;
  lost: number;
  win_rate: RatioMetric;
}

// --- Relatório exportável (docs/specs/relatorios) ---

/**
 * Bloco que **não** entrou no documento, com o motivo.
 *
 * O front mostra esta lista **antes** de o usuário exportar: descobrir que o
 * funil ficou de fora depois de mandar o PDF para o chefe é o pior momento
 * possível. Bloco ausente sem explicação é lido como "não houve nada no
 * período".
 */
export interface OmittedBlock {
  block: 'funnel' | 'progression' | 'money' | 'loss_reasons';
  reason: 'requires_crm_id' | 'setup_required' | 'cohort_not_mature';
}

export interface ReportMeta extends DashboardMeta {
  omitted_blocks: OmittedBlock[];
}

/** Ganho e perdido são fluxo da janela; aberto é estoque, com `as_of`. */
export interface ReportMoneyBucket {
  count: number;
  value_cents: number;
  with_value: number;
  as_of?: string;
}

export interface ReportMoney {
  won: ReportMoneyBucket;
  lost: ReportMoneyBucket;
  open: ReportMoneyBucket & { as_of: string };
  win_rate: RatioMetric;
  avg_ticket_cents: number | null;
  cycle_seconds_median: number | null;
  cycle_sample_size: number;
  cycle_approximated: number;
}

export interface ReportCohortMonth {
  month: string;
  entered: number;
  won: number;
  lost: number;
  open: number;
  win_rate: RatioMetric;
}

export interface ReportCohort {
  entered: number;
  won: number;
  lost: number;
  open: number;
  is_mature: boolean;
  win_rate: RatioMetric;
  by_month: ReportCohortMonth[];
}

export interface ReportChannel {
  source: string | null;
  leads: number;
  with_value: number;
  value_cents: number;
}

export interface ReportEntry {
  total: number;
  by_entry: { manual: number; public: number; system: number; unknown: number };
  by_channel: ReportChannel[];
}

export interface ReportScheduling {
  cohort: number;
  with_event: number;
  without_event: number;
  rate: RatioMetric;
  outcome: {
    completed: number;
    no_show: number;
    canceled: number;
    /** Reunião que passou sem desfecho: dívida de registro, fora de toda taxa. */
    pending: number;
    upcoming: number;
  };
  show_rate: RatioMetric;
  reached_step: number | null;
  reached_step_rate: RatioMetric | null;
}

export interface ReportLossReason {
  id: number | null;
  name: string;
  count: number;
  with_value: number;
  value_cents: number;
}

export interface ReportOwnerRow {
  owner_id: number | null;
  owner_name: string | null;
  open: number;
  open_value_cents: number;
  won: number;
  lost: number;
  won_value_cents: number;
}

export interface ReportQuality {
  live_leads: number;
  value: RatioMetric;
  source: RatioMetric;
  owner: RatioMetric;
  without_entry_event: number;
  won_without_value: number;
  cycle_approximated: number;
  /** Ressalvas em texto: as mesmas palavras que o PDF imprime. */
  warnings: string[];
}

export interface ReportComparison {
  current: number;
  previous: number;
  delta: number;
  delta_ratio: number | null;
  suppressed: boolean;
}

export interface LeadsReport {
  company: { name: string; document_number: string | null };
  filter: {
    crm_id: number | null;
    owner_id: number | null;
    source: string | null;
    scheduling_step_id: number | null;
    compare: boolean;
    crm_name: string | null;
    owner_name: string | null;
    scheduling_step_name: string | null;
  };
  money: ReportMoney;
  cohort: ReportCohort;
  entry: ReportEntry;
  scheduling: ReportScheduling;
  loss_reasons: ReportLossReason[];
  owners: ReportOwnerRow[];
  funnel: { progression: unknown[] | null; dwell_closed: unknown[] | null } | null;
  quality: ReportQuality;
  comparison: Record<string, ReportComparison> | null;
}

export interface LeadsReportParams {
  from?: string;
  to?: string;
  crm_id?: number;
  owner_id?: number;
  source?: string;
  scheduling_step_id?: number;
  compare?: boolean;
}
