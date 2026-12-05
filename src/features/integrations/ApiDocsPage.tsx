import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  KeyRound,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { PageHeader } from '@/src/components/layout/PageHeader';
import ActionButton from '@/src/components/common/Button';
import { useToast } from '@/src/components/common/Toast';
import { cn } from '@/src/lib/cn';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface ParamRow {
  name: string;
  type: string;
  required?: boolean;
  description: React.ReactNode;
}

const METHOD_TONES: Record<HttpMethod, string> = {
  GET: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  POST: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  PATCH: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  DELETE: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
};

const METHOD_BORDERS: Record<HttpMethod, string> = {
  GET: 'border-l-sky-400 dark:border-l-sky-500',
  POST: 'border-l-emerald-400 dark:border-l-emerald-500',
  PATCH: 'border-l-amber-400 dark:border-l-amber-500',
  DELETE: 'border-l-red-400 dark:border-l-red-500',
};

function Method({ method }: { method: HttpMethod }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide',
        METHOD_TONES[method],
      )}
    >
      {method}
    </span>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-1 font-mono text-[11px] text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">
      {children}
    </span>
  );
}

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
      toast.success('Código copiado');
    });
  };

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-950/[0.08] dark:border-white/[0.08]">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-950/[0.06] bg-zinc-50 px-3 py-1.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
        <span className="font-mono text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {label ?? 'json'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="overflow-x-auto bg-[#161618] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function ParamTable({ rows }: { rows: ParamRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-[12px]">
        <thead className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          <tr>
            <th className="pb-1.5 pr-3 font-semibold">Campo</th>
            <th className="pb-1.5 pr-3 font-semibold">Tipo</th>
            <th className="pb-1.5 pr-3 font-semibold">Obrigatório</th>
            <th className="pb-1.5 font-semibold">Descrição</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-950/[0.05] dark:divide-white/[0.05]">
          {rows.map((row) => (
            <tr key={row.name}>
              <td className="py-1.5 pr-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">{row.name}</td>
              <td className="py-1.5 pr-3 text-zinc-500 dark:text-zinc-400">{row.type}</td>
              <td className="py-1.5 pr-3 text-zinc-500 dark:text-zinc-400">{row.required ? 'Sim' : 'Não'}</td>
              <td className="py-1.5 text-zinc-600 dark:text-zinc-300">{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ParamBlock({ title, rows }: { title: string; rows: ParamRow[] }) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
        {title}
      </p>
      <ParamTable rows={rows} />
    </div>
  );
}

interface EndpointCardProps {
  method: HttpMethod;
  path: string;
  title: string;
  description?: React.ReactNode;
  scope?: string;
  pathParams?: ParamRow[];
  queryParams?: ParamRow[];
  bodyParams?: ParamRow[];
  request?: { label?: string; code: string };
  response?: { label: string; code?: string; note?: React.ReactNode };
  notes?: React.ReactNode;
}

function EndpointCard({
  method,
  path,
  title,
  description,
  scope,
  pathParams,
  queryParams,
  bodyParams,
  request,
  response,
  notes,
}: EndpointCardProps) {
  return (
    <details
      className={cn(
        'group overflow-hidden rounded-xl border border-l-[3px] border-zinc-950/[0.07] bg-white dark:border-white/[0.07] dark:bg-[#17171a]',
        METHOD_BORDERS[method],
      )}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.02] [&::-webkit-details-marker]:hidden">
        <Method method={method} />
        <code className="font-mono text-[12px] text-zinc-800 dark:text-zinc-200">{path}</code>
        <span className="text-[12px] text-zinc-500 dark:text-zinc-400">{title}</span>
        <span className="ml-auto flex items-center gap-2">
          {scope && (
            <span className="hidden items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 sm:inline-flex dark:bg-white/[0.06] dark:text-zinc-300">
              <ShieldCheck className="h-3 w-3" />
              {scope}
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-zinc-400 transition-transform group-open:rotate-180" />
        </span>
      </summary>

      <div className="space-y-4 border-t border-zinc-950/[0.06] bg-zinc-50/50 px-4 py-4 dark:border-white/[0.06] dark:bg-white/[0.01]">
        {description && (
          <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">{description}</p>
        )}

        {notes}

        {pathParams && pathParams.length > 0 && <ParamBlock title="Parâmetros de rota" rows={pathParams} />}
        {queryParams && queryParams.length > 0 && <ParamBlock title="Parâmetros de consulta" rows={queryParams} />}
        {bodyParams && bodyParams.length > 0 && <ParamBlock title="Corpo da requisição" rows={bodyParams} />}

        {request && <CodeBlock label={request.label ?? 'request'} code={request.code} />}

        {response && (
          <div>
            <CodeBlock label={response.label} code={response.code ?? ''} />
            {response.note && (
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">{response.note}</p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}

function ResourceSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">{title}</h2>
        <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">{description}</p>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-950/[0.07] bg-white p-5 dark:border-white/[0.07] dark:bg-[#17171a]">
      <h2 className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">
        {icon}
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function ApiDocsPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <PageHeader
        trail={[{ to: '/integrations', label: 'Integrações' }, { label: 'Documentação' }]}
        title="Documentação da API pública"
        icon={<BookOpen className="h-6 w-6 text-zinc-500" />}
        description="Contratos da API Pública v1 para integração com sistemas externos: leads, grupos e agendamentos."
        actions={
          <ActionButton
            variant="outlined"
            color="inherit"
            onClick={() => navigate('/integrations')}
            startIcon={<KeyRound className="h-4 w-4" />}
          >
            Gerenciar tokens
          </ActionButton>
        }
      />

      <Section title="Visão geral" icon={<KeyRound className="h-4 w-4 text-zinc-400" />}>
        <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          A API Pública v1 permite criar, consultar, editar e excluir <strong>leads</strong>,{' '}
          <strong>grupos</strong> e <strong>agendamentos</strong> de uma empresa. O isolamento é feito
          pelo token: o <code className="font-mono text-[12px]">tenant</code> é resolvido a partir do
          token autenticado e nunca deve ser informado na requisição.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-zinc-950/[0.07] p-3 dark:border-white/[0.07]">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Base URL
            </p>
            <code className="mt-1 block break-all font-mono text-[12px] text-zinc-800 dark:text-zinc-200">
              /api/v1/public/v1
            </code>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Nesta instalação o prefixo é <code className="font-mono">/api/v1/public/v1</code>; em
              produção, conforme a especificação,{' '}
              <code className="font-mono">https://api.saldup.com.br/public/v1</code>.
            </p>
          </div>
          <div className="rounded-lg border border-zinc-950/[0.07] p-3 dark:border-white/[0.07]">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Autenticação
            </p>
            <code className="mt-1 block break-all font-mono text-[12px] text-zinc-800 dark:text-zinc-200">
              Authorization: Bearer sk_live_...
            </code>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Tokens são criados em <strong>Integrações</strong> e exibidos apenas uma vez.
            </p>
          </div>
        </div>
        <CodeBlock
          label="curl"
          code={`curl -X GET "https://api.saldup.com.br/public/v1/leads?page=1&per_page=20" \\
  -H "Authorization: Bearer sk_live_SEU_TOKEN" \\
  -H "Accept: application/json"`}
        />
      </Section>

      <Section title="Escopos e autorização" icon={<ShieldCheck className="h-4 w-4 text-zinc-400" />}>
        <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          Cada token recebe uma lista de escopos. A operação exige o escopo correspondente; caso
          contrário a API responde <Badge>403 INSUFFICIENT_SCOPE</Badge>.
        </p>
        <ParamTable
          rows={[
            { name: 'leads:read', type: 'escopo', description: 'Listar e consultar leads.' },
            { name: 'leads:write', type: 'escopo', description: 'Criar, editar e excluir leads.' },
            { name: 'groups:read', type: 'escopo', description: 'Listar e consultar grupos.' },
            {
              name: 'groups:write',
              type: 'escopo',
              description: 'Criar, editar, excluir e atribuir leads a grupos.',
            },
            { name: 'schedules:read', type: 'escopo', description: 'Listar e consultar agendamentos.' },
            { name: 'schedules:write', type: 'escopo', description: 'Criar, editar e excluir agendamentos.' },
          ]}
        />
      </Section>

      <Section title="Limites, idempotência e erros" icon={<Timer className="h-4 w-4 text-zinc-400" />}>
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          <li>
            <strong>Rate limit:</strong> 60 requisições por minuto por token. Excedeu?{' '}
            <Badge>429 RATE_LIMIT_EXCEEDED</Badge> com headers{' '}
            <code className="font-mono text-[12px]">X-RateLimit-Limit</code>,{' '}
            <code className="font-mono text-[12px]">X-RateLimit-Remaining</code> e{' '}
            <code className="font-mono text-[12px]">Retry-After</code>.
          </li>
          <li>
            <strong>Idempotência:</strong> requisições <code className="font-mono text-[12px]">POST</code>{' '}
            aceitam o header opcional <code className="font-mono text-[12px]">Idempotency-Key</code>.
            Repetir a mesma chave devolve a resposta original sem duplicar o recurso.
          </li>
          <li>
            <strong>Multi-tenant:</strong> recurso de outra empresa retorna{' '}
            <Badge>404 RESOURCE_NOT_FOUND</Badge>; ID referenciado no corpo de outra empresa retorna{' '}
            <Badge>422 VALIDATION_ERROR</Badge>.
          </li>
        </ul>

        <ParamTable
          rows={[
            {
              name: '401',
              type: 'UNAUTHENTICATED / TOKEN_EXPIRED',
              description: 'Token ausente, inválido, revogado ou expirado.',
            },
            {
              name: '403',
              type: 'INSUFFICIENT_SCOPE',
              description: 'Token válido sem o escopo exigido pela rota.',
            },
            {
              name: '404',
              type: 'RESOURCE_NOT_FOUND',
              description: 'Recurso inexistente ou de outra empresa.',
            },
            { name: '409', type: 'CONFLICT', description: 'Conflito de agenda ou regra de negócio.' },
            {
              name: '422',
              type: 'VALIDATION_ERROR',
              description: 'Campos inválidos ou referência de outra empresa.',
            },
            {
              name: '429',
              type: 'RATE_LIMIT_EXCEEDED',
              description: 'Limite de requisições por minuto excedido.',
            },
          ]}
        />
      </Section>

      <ResourceSection
        title="Leads"
        description="Cadastro de contatos do CRM. O lead sempre pertence a uma etapa do pipeline."
      >
        <EndpointCard
          method="GET"
          path="/leads"
          title="Listar leads"
          scope="leads:read"
          description="Retorna uma lista paginada de leads da empresa do token. Aceita filtros por busca, grupo e etapa."
          queryParams={[
            { name: 'page', type: 'integer', description: 'Página a partir de 1. Padrão: 1.' },
            { name: 'per_page', type: 'integer', description: 'Itens por página. Padrão: 20, máximo: 100.' },
            { name: 'search', type: 'string', description: 'Busca por nome ou e-mail.' },
            { name: 'group_id', type: 'integer', description: 'Filtra leads vinculados ao grupo.' },
            { name: 'stage_id', type: 'integer', description: 'Filtra pela etapa. Aceita o alias step_id.' },
          ]}
          response={{
            label: '200 OK',
            code: `{
  "data": [
    {
      "id": 101,
      "name": "Carlos Andrade",
      "email": "carlos@exemplo.com",
      "phone": "5583988887777",
      "website": null,
      "stage_id": 12,
      "step_id": 12,
      "description": "Lead importado do ERP",
      "value_cents": null,
      "owner_id": null,
      "created_at": "2026-12-05T12:30:00-03:00",
      "updated_at": "2026-12-05T12:30:00-03:00"
    }
  ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 }
}`,
          }}
        />

        <EndpointCard
          method="POST"
          path="/leads"
          title="Criar lead"
          scope="leads:write"
          description="Cria um lead na empresa do token. A etapa (stage_id) é obrigatória e deve pertencer à mesma empresa."
          bodyParams={[
            { name: 'name', type: 'string', required: true, description: 'Nome do lead.' },
            { name: 'email', type: 'string', required: true, description: 'E-mail válido.' },
            { name: 'phone', type: 'string', description: 'Telefone do lead.' },
            { name: 'website', type: 'string', description: 'Site do lead.' },
            {
              name: 'stage_id',
              type: 'integer',
              required: true,
              description: 'Etapa do pipeline. Aceita o alias step_id.',
            },
            { name: 'source', type: 'string', description: 'Origem do lead (mapeada para utm_source).' },
            { name: 'description', type: 'string', description: 'Observações.' },
            {
              name: 'custom_fields',
              type: 'object',
              description: 'Aceito por compatibilidade nesta versão; ignorado no momento.',
            },
          ]}
          request={{
            label: 'POST /leads — request',
            code: `{
  "name": "Carlos Andrade",
  "email": "carlos@exemplo.com",
  "phone": "5583988887777",
  "source": "api",
  "stage_id": 12,
  "description": "Lead importado do ERP"
}`,
          }}
          response={{
            label: '201 Created',
            code: `{
  "data": {
    "id": 101,
    "name": "Carlos Andrade",
    "email": "carlos@exemplo.com",
    "phone": "5583988887777",
    "website": null,
    "stage_id": 12,
    "step_id": 12,
    "description": "Lead importado do ERP",
    "value_cents": null,
    "owner_id": null,
    "created_at": "2026-12-05T12:30:00-03:00",
    "updated_at": "2026-12-05T12:30:00-03:00"
  }
}`,
          }}
        />

        <EndpointCard
          method="PATCH"
          path="/leads/{id}"
          title="Atualizar lead"
          scope="leads:write"
          description="Atualiza parcialmente um lead. Envie apenas os campos que deseja alterar."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do lead.' }]}
          bodyParams={[
            { name: 'name', type: 'string', description: 'Nome do lead.' },
            { name: 'email', type: 'string', description: 'E-mail válido.' },
            { name: 'phone', type: 'string', description: 'Telefone do lead.' },
            { name: 'website', type: 'string', description: 'Site do lead.' },
            { name: 'stage_id', type: 'integer', description: 'Nova etapa. Aceita o alias step_id.' },
            { name: 'source', type: 'string', description: 'Origem do lead (mapeada para utm_source).' },
            { name: 'description', type: 'string', description: 'Observações.' },
          ]}
          request={{
            label: 'PATCH /leads/{id} — request',
            code: `{
  "stage_id": 15,
  "description": "Cliente respondeu a proposta"
}`,
          }}
          response={{
            label: '200 OK',
            code: `{
  "data": {
    "id": 101,
    "name": "Carlos Andrade",
    "email": "carlos@exemplo.com",
    "phone": "5583988887777",
    "website": null,
    "stage_id": 15,
    "step_id": 15,
    "description": "Cliente respondeu a proposta",
    "value_cents": null,
    "owner_id": null,
    "created_at": "2026-12-05T12:30:00-03:00",
    "updated_at": "2026-12-05T14:10:00-03:00"
  }
}`,
          }}
        />

        <EndpointCard
          method="DELETE"
          path="/leads/{id}"
          title="Excluir lead"
          scope="leads:write"
          description="Exclui um lead da empresa do token."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do lead.' }]}
          response={{ label: '204 No Content', note: 'A resposta não possui corpo.' }}
        />
      </ResourceSection>

      <ResourceSection
        title="Grupos"
        description="Agrupamento de leads usado nos disparos. A atribuição de leads é aditiva e idempotente."
      >
        <EndpointCard
          method="GET"
          path="/groups"
          title="Listar grupos"
          scope="groups:read"
          description="Retorna uma lista paginada de grupos da empresa do token."
          queryParams={[
            { name: 'page', type: 'integer', description: 'Página a partir de 1. Padrão: 1.' },
            { name: 'per_page', type: 'integer', description: 'Itens por página. Padrão: 20, máximo: 100.' },
          ]}
          response={{
            label: '200 OK',
            code: `{
  "data": [
    {
      "id": 7,
      "name": "Leads inbound",
      "description": "Contatos vindos do site",
      "template_id": null,
      "email_config_id": null,
      "created_at": "2026-12-05T12:30:00-03:00",
      "updated_at": "2026-12-05T12:30:00-03:00"
    }
  ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 }
}`,
          }}
        />

        <EndpointCard
          method="POST"
          path="/groups"
          title="Criar grupo"
          scope="groups:write"
          description="Cria um grupo na empresa do token."
          bodyParams={[
            { name: 'name', type: 'string', required: true, description: 'Nome do grupo.' },
            { name: 'description', type: 'string', description: 'Descrição.' },
            {
              name: 'color',
              type: 'string',
              description: 'Aceito por compatibilidade nesta versão; ignorado no momento.',
            },
          ]}
          request={{
            label: 'POST /groups — request',
            code: `{
  "name": "Leads inbound",
  "description": "Contatos vindos do site"
}`,
          }}
          response={{
            label: '201 Created',
            code: `{
  "data": {
    "id": 7,
    "name": "Leads inbound",
    "description": "Contatos vindos do site",
    "template_id": null,
    "email_config_id": null,
    "created_at": "2026-12-05T12:30:00-03:00",
    "updated_at": "2026-12-05T12:30:00-03:00"
  }
}`,
          }}
        />

        <EndpointCard
          method="PATCH"
          path="/groups/{id}"
          title="Atualizar grupo"
          scope="groups:write"
          description="Atualiza parcialmente um grupo."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do grupo.' }]}
          bodyParams={[
            { name: 'name', type: 'string', description: 'Nome do grupo.' },
            { name: 'description', type: 'string', description: 'Descrição.' },
          ]}
          request={{
            label: 'PATCH /groups/{id} — request',
            code: `{
  "description": "Contatos vindos do site e do formulário"
}`,
          }}
          response={{
            label: '200 OK',
            code: `{
  "data": {
    "id": 7,
    "name": "Leads inbound",
    "description": "Contatos vindos do site e do formulário",
    "template_id": null,
    "email_config_id": null,
    "created_at": "2026-12-05T12:30:00-03:00",
    "updated_at": "2026-12-05T14:10:00-03:00"
  }
}`,
          }}
        />

        <EndpointCard
          method="DELETE"
          path="/groups/{id}"
          title="Excluir grupo"
          scope="groups:write"
          description="Exclui um grupo da empresa do token."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do grupo.' }]}
          response={{ label: '204 No Content', note: 'A resposta não possui corpo.' }}
        />

        <EndpointCard
          method="POST"
          path="/groups/{id}/leads"
          title="Atribuir leads ao grupo"
          scope="groups:write"
          description="Vincula leads ao grupo. A operação é aditiva e idempotente: leads já vinculados não são duplicados."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do grupo.' }]}
          bodyParams={[
            {
              name: 'lead_ids',
              type: 'integer[]',
              required: true,
              description: 'Lista de IDs de leads da mesma empresa. Deve conter ao menos um item.',
            },
          ]}
          request={{
            label: 'POST /groups/{id}/leads — request',
            code: `{
  "lead_ids": [101, 102]
}`,
          }}
          response={{
            label: '200 OK',
            code: `{
  "data": {
    "group_id": 7,
    "assigned_count": 2
  }
}`,
          }}
        />
      </ResourceSection>

      <ResourceSection
        title="Agendamentos"
        description="Compromissos vinculados a leads. O status público pending corresponde ao status interno scheduled."
      >
        <EndpointCard
          method="GET"
          path="/schedules"
          title="Listar agendamentos"
          scope="schedules:read"
          description="Retorna uma lista paginada de agendamentos da empresa do token, com filtros por lead, status e período."
          queryParams={[
            { name: 'page', type: 'integer', description: 'Página a partir de 1. Padrão: 1.' },
            { name: 'per_page', type: 'integer', description: 'Itens por página. Padrão: 20, máximo: 100.' },
            { name: 'lead_id', type: 'integer', description: 'Filtra pelo lead.' },
            {
              name: 'status',
              type: 'string',
              description: 'pending, completed ou canceled. No filtro, pending busca os agendados.',
            },
            { name: 'start_from', type: 'ISO-8601', description: 'Início do período.' },
            { name: 'start_to', type: 'ISO-8601', description: 'Fim do período.' },
          ]}
          response={{
            label: '200 OK',
            code: `{
  "data": [
    {
      "id": 55,
      "lead_id": 101,
      "assigned_user_id": 3,
      "title": "Reunião Comercial",
      "description": "Alinhamento de proposta",
      "scheduled_at": "2026-12-10T15:00:00-03:00",
      "duration_minutes": 30,
      "status": "pending",
      "created_at": "2026-12-05T12:30:00-03:00",
      "updated_at": "2026-12-05T12:30:00-03:00"
    }
  ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 }
}`,
          }}
        />

        <EndpointCard
          method="POST"
          path="/schedules"
          title="Criar agendamento"
          scope="schedules:write"
          description="Cria um agendamento para um lead. A API pública não dispara lembretes automáticos."
          bodyParams={[
            {
              name: 'lead_id',
              type: 'integer',
              required: true,
              description: 'Lead do agendamento (mesma empresa do token).',
            },
            {
              name: 'assigned_user_id',
              type: 'integer',
              description: 'Responsável. Se omitido, usa o criador do token.',
            },
            { name: 'title', type: 'string', required: true, description: 'Título do agendamento.' },
            { name: 'description', type: 'string', description: 'Observações (mapeado para notes).' },
            { name: 'scheduled_at', type: 'ISO-8601', required: true, description: 'Início do agendamento.' },
            {
              name: 'duration_minutes',
              type: 'integer',
              description: 'Duração em minutos. Padrão: 30, mínimo: 15, máximo: 1440.',
            },
            {
              name: 'status',
              type: 'string',
              description: 'pending, completed ou canceled. Padrão: pending.',
            },
            {
              name: 'type',
              type: 'string',
              description: 'meeting, call ou follow_up. Padrão: meeting.',
            },
          ]}
          request={{
            label: 'POST /schedules — request',
            code: `{
  "lead_id": 101,
  "assigned_user_id": 3,
  "title": "Reunião Comercial",
  "description": "Alinhamento de proposta",
  "scheduled_at": "2026-12-10T15:00:00-03:00",
  "duration_minutes": 30,
  "status": "pending"
}`,
          }}
          response={{
            label: '201 Created',
            code: `{
  "data": {
    "id": 55,
    "lead_id": 101,
    "assigned_user_id": 3,
    "title": "Reunião Comercial",
    "description": "Alinhamento de proposta",
    "scheduled_at": "2026-12-10T15:00:00-03:00",
    "duration_minutes": 30,
    "status": "pending",
    "created_at": "2026-12-05T12:30:00-03:00",
    "updated_at": "2026-12-05T12:30:00-03:00"
  }
}`,
          }}
        />

        <EndpointCard
          method="PATCH"
          path="/schedules/{id}"
          title="Atualizar agendamento"
          scope="schedules:write"
          description="Atualiza parcialmente um agendamento. Alterar scheduled_at mantém a duração atual, salvo se duration_minutes for enviado."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do agendamento.' }]}
          bodyParams={[
            { name: 'lead_id', type: 'integer', description: 'Novo lead do agendamento.' },
            { name: 'assigned_user_id', type: 'integer', description: 'Novo responsável.' },
            { name: 'title', type: 'string', description: 'Título do agendamento.' },
            { name: 'description', type: 'string', description: 'Observações (mapeado para notes).' },
            { name: 'scheduled_at', type: 'ISO-8601', description: 'Novo início.' },
            { name: 'duration_minutes', type: 'integer', description: 'Nova duração em minutos.' },
            { name: 'status', type: 'string', description: 'pending, completed ou canceled.' },
            { name: 'type', type: 'string', description: 'meeting, call ou follow_up.' },
          ]}
          request={{
            label: 'PATCH /schedules/{id} — request',
            code: `{
  "status": "completed"
}`,
          }}
          response={{
            label: '200 OK',
            code: `{
  "data": {
    "id": 55,
    "lead_id": 101,
    "assigned_user_id": 3,
    "title": "Reunião Comercial",
    "description": "Alinhamento de proposta",
    "scheduled_at": "2026-12-10T15:00:00-03:00",
    "duration_minutes": 30,
    "status": "completed",
    "created_at": "2026-12-05T12:30:00-03:00",
    "updated_at": "2026-12-10T16:05:00-03:00"
  }
}`,
          }}
        />

        <EndpointCard
          method="DELETE"
          path="/schedules/{id}"
          title="Excluir agendamento"
          scope="schedules:write"
          description="Exclui um agendamento da empresa do token."
          pathParams={[{ name: 'id', type: 'integer', required: true, description: 'ID do agendamento.' }]}
          response={{ label: '204 No Content', note: 'A resposta não possui corpo.' }}
        />
      </ResourceSection>

      <Section title="Observações de contrato" icon={<ShieldCheck className="h-4 w-4 text-zinc-400" />}>
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          <li>Os IDs são numéricos, seguindo o padrão desta instalação.</li>
          <li>
            <code className="font-mono text-[12px]">stage_id</code> é o nome público da etapa;{' '}
            <code className="font-mono text-[12px]">step_id</code> também é aceito no envio.
          </li>
          <li>
            O lead sempre pertence a uma etapa; por isso{' '}
            <code className="font-mono text-[12px]">stage_id</code> é obrigatório na criação.
          </li>
          <li>
            <code className="font-mono text-[12px]">custom_fields</code> e{' '}
            <code className="font-mono text-[12px]">color</code> são aceitos, mas descartados nesta versão.
          </li>
          <li>O valor do lead não é editável pela API pública nesta versão.</li>
          <li>Datas são aceitas e devolvidas em ISO-8601.</li>
        </ul>
      </Section>
    </div>
  );
}
