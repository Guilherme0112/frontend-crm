
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import * as api from '@/src/lib/api';
import { queryKeys } from '@/src/lib/queryKeys';
import { invalidateDashboards } from '@/src/lib/invalidateDashboards';
import { getApiErrorMessage } from '@/src/lib/formErrors';
import { useToast } from '@/src/components/common/Toast';
import type { CreateLeadPayload, Lead, Step, UpdateLeadPayload } from '@/src/lib/types';

/**
 * O total por etapa (`leads_value_total_cents`) é servido pelo endpoint de etapas,
 * não pelo de leads. Sem invalidar `['crms', *, 'steps']`, o cabeçalho da coluna
 * segue mostrando o total antigo depois de criar, editar, mover ou excluir lead.
 */
function invalidateStepTotals(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] === 'crms' && query.queryKey[2] === 'steps',
  });
}

/**
 * Tudo que muda lead muda a página inicial: a fila "sem próximo passo", as
 * faixas de tempo na etapa e o funil saem dos mesmos registros.
 */
function invalidateAfterLeadChange(queryClient: QueryClient) {
  invalidateStepTotals(queryClient);
  invalidateDashboards(queryClient);
}

export function useLeadSourceQuery(id: number | null) {
  return useQuery({
    queryKey: ['leads', id, 'source'] as const,
    queryFn: () => api.getLeadSource(id as number),
    enabled: Boolean(id && id > 0),
    retry: false,
  });
}

/** Uma página de leads, como a API devolve. Exportado porque a cirurgia de cache mexe nela. */
export type LeadsPage = Awaited<ReturnType<typeof api.listLeadsPaginated>>;

/**
 * Chave da lista de uma coluna do Kanban.
 *
 * Separada numa função porque dois lugares precisam dela: o hook, para ler, e
 * `useMoveLeadStepMutation`, para reescrever o cache sem recarregar nada.
 */
export function leadsInfiniteKey(
  stepId: number | undefined,
  search: string,
  crmId: number,
  perPage: number,
) {
  return [...queryKeys.leads.byStep(stepId), 'infinite', perPage, search, crmId] as const;
}

/**
 * Lista paginada de uma coluna.
 *
 * **Era `useQuery` com as páginas acumuladas em `useState`.** Parecia
 * equivalente e não era: os itens viviam fora do cache, então reescrever o
 * cache não mudava a tela — a única saída era invalidar e recarregar. Com
 * `useInfiniteQuery` as páginas moram no cache, e mover um lead passa a ser
 * edição de duas listas em memória, sem nenhuma requisição de leitura.
 */
export function useLeadsInfiniteQuery(
  stepId: number | undefined,
  search?: string,
  perPage = 15,
  crmId?: number,
  filterStepId?: number,
  enabled = true,
) {
  const effectiveStepId = stepId ?? filterStepId;

  const query = useInfiniteQuery({
    queryKey: leadsInfiniteKey(effectiveStepId, search ?? '', crmId ?? 0, perPage),
    queryFn: ({ pageParam }) =>
      api.listLeadsPaginated(effectiveStepId, search, crmId, pageParam, perPage),
    initialPageParam: 1,
    getNextPageParam: (last: LeadsPage) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
    enabled,
    placeholderData: (prev) => prev,
  });

  const pages = query.data?.pages ?? [];
  const items = pages.flatMap((page) => page.data);

  /*
    O `meta` vem da última página carregada: `total` e `last_page` valem para a
    lista inteira, e `current_page` precisa ser a mais recente para a
    paginação saber onde está.
  */
  const meta = pages.at(-1)?.meta ?? {
    current_page: 1,
    per_page: perPage,
    total: 0,
    last_page: 1,
    from: null as number | null,
    to: null as number | null,
  };

  return {
    ...query,
    items,
    meta,
    total: meta.total,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: async () => {
      if (query.hasNextPage && !query.isFetchingNextPage) {
        await query.fetchNextPage();
      }
    },
  };
}

export function useLeadsPaginatedQuery(
  stepId: number | undefined,
  search?: string,
  perPage = 15,
  crmId?: number,
  enabled = true,
  page = 1,
) {
  const query = useQuery({
    queryKey: [...queryKeys.leads.byStep(stepId), 'paginated', page, perPage, search ?? '', crmId ?? 0] as const,
    queryFn: () => api.listLeadsPaginated(stepId, search, crmId, page, perPage),
    enabled,
    placeholderData: (prev) => prev,
  });
  const items = query.data?.data ?? [];
  const meta = query.data?.meta ?? { current_page: page, per_page: perPage, total: 0, last_page: 1, from: null, to: null };
  return { ...query, items, meta, total: meta.total };
}

export function useLeadQuery(id: number | null) {
  return useQuery({
    queryKey: queryKeys.leads.detail(id ?? 0),
    queryFn: () => api.getLead(id as number),
    enabled: Boolean(id && id > 0),
    retry: false,
  });
}

export function useLeadHistoryQuery(id: number | null, limit = 100) {
  return useQuery({
    queryKey: queryKeys.leads.history(id ?? 0),
    queryFn: () => api.getLeadHistory(id as number, limit),
    enabled: Boolean(id && id > 0),
    retry: false,
  });
}

export function useCreateLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLeadPayload) => api.createLead(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      invalidateAfterLeadChange(queryClient);
    },
  });
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteLead(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.leads.detail(id) });
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      // O cascade lógico remove os agendamentos do lead: sem isso a grade da
      // agenda (staleTime de 30s) continua mostrando eventos já excluídos.
      void queryClient.invalidateQueries({ queryKey: queryKeys.agenda.all });
      invalidateAfterLeadChange(queryClient);
    },
  });
}

export function useMoveLeadStepMutation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      leadId,
      stepId,
      previousId,
      nextId,
      lostReasonId,
    }: {
      leadId: number;
      stepId: number;
      previousId?: number | null;
      nextId?: number | null;
      /** Só na ida para uma etapa de perda; nas demais fica ausente. */
      lostReasonId?: number | null;
    }) => api.updateLeadStep(leadId, stepId, { previousId, nextId, lostReasonId }),

    /*
      Movimento otimista: o card troca de coluna antes da resposta.

      Antes daqui havia um `invalidateQueries(['leads'])` que recarregava
      **todas** as colunas — N requisições para uma mudança que afeta duas
      listas, e o card ficava parado na origem até a última delas voltar.
      Agora as duas listas são editadas em memória e nenhuma leitura sai.
    */
    onMutate: async ({ leadId, stepId, previousId, nextId }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.leads.all });

      const snapshot = queryClient.getQueriesData<InfiniteData<LeadsPage>>({
        queryKey: queryKeys.leads.all,
      });

      const lead = findCachedLead(snapshot, leadId);

      // Lead que não está em nenhuma lista carregada (coluna nunca aberta,
      // filtro de busca ativo): sem o objeto não há o que inserir, então a
      // resposta do servidor resolve em `onSuccess`.
      if (lead) {
        const moved: Lead = { ...lead, step_id: stepId };

        forEachLeadList(queryClient, (key, data) => {
          const listStepId = stepIdOfKey(key);

          if (listStepId === undefined) return data;

          const withoutLead = removeLead(data, leadId);

          return listStepId === stepId
            ? insertLead(withoutLead, moved, previousId ?? null, nextId ?? null)
            : withoutLead;
        });

        patchStepTotals(queryClient, lead, lead.step_id, stepId);
      }

      return { snapshot };
    },

    onError: (error, _variables, context) => {
      // Devolve as listas exatamente como estavam: o card volta para a coluna
      // de origem, na posição de origem.
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));

      toast.error('Não foi possível mover o lead', getApiErrorMessage(error));
    },

    /*
      A resposta traz o lead com `position` definitiva pelo servidor — que
      pode não ser a que o arrasto sugeriu, porque o backend reequilibra as
      posições da etapa. Substituir o objeto otimista e reordenar é o que
      mantém a coluna igual ao que um reload mostraria.
    */
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.leads.detail(updated.id), updated);

      forEachLeadList(queryClient, (key, data) => {
        const listStepId = stepIdOfKey(key);

        if (listStepId === undefined) return data;

        const withoutLead = removeLead(data, updated.id);

        return listStepId === updated.step_id ? insertByPosition(withoutLead, updated) : withoutLead;
      });
    },

    /*
      As colunas do quadro **não** são invalidadas: elas já estão corretas, e
      recarregá-las era o problema que esta mutation veio resolver.

      As outras listas de lead, sim. Os seletores da agenda e dos grupos usam
      `useLeadsPaginatedQuery`, que não passa pela cirurgia acima — sem esta
      invalidação eles ficariam com a etapa antiga até alguém recarregar.

      Totais e dashboards seguem invalidados como rede de segurança: já foram
      corrigidos no cache em `onMutate`, então nada pisca; é só o acerto final
      caso a conta otimista divirja da do servidor.
    */
    onSettled: () => {
      void queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'leads' && !query.queryKey.includes('infinite'),
      });

      invalidateAfterLeadChange(queryClient);
    },
  });
}

// ------------------------------------------------- cirurgia de cache do Kanban

/** `['leads', { stepId }, 'infinite', ...]` → o id da etapa daquela lista. */
function stepIdOfKey(key: readonly unknown[]): number | undefined {
  const scope = key[1];

  return typeof scope === 'object' && scope !== null && 'stepId' in scope
    ? (scope as { stepId?: number }).stepId
    : undefined;
}

/** Percorre toda lista de coluna no cache, trocando-a pelo que o callback devolver. */
function forEachLeadList(
  queryClient: QueryClient,
  update: (key: readonly unknown[], data: InfiniteData<LeadsPage>) => InfiniteData<LeadsPage>,
) {
  queryClient
    .getQueriesData<InfiniteData<LeadsPage>>({ queryKey: queryKeys.leads.all })
    .forEach(([key, data]) => {
      if (!data?.pages) return;

      queryClient.setQueryData(key, update(key, data));
    });
}

function findCachedLead(
  entries: [readonly unknown[], InfiniteData<LeadsPage> | undefined][],
  leadId: number,
): Lead | undefined {
  for (const [, data] of entries) {
    for (const page of data?.pages ?? []) {
      const found = page.data.find((lead) => lead.id === leadId);

      if (found) return found;
    }
  }

  return undefined;
}

/**
 * Tira o lead de todas as páginas e desconta 1 do total.
 *
 * O `total` é o que o cabeçalho da coluna mostra: esquecê-lo deixaria a
 * contagem um número acima até alguém recarregar a tela.
 */
function removeLead(data: InfiniteData<LeadsPage>, leadId: number): InfiniteData<LeadsPage> {
  let removed = false;

  const pages = data.pages.map((page) => {
    if (!page.data.some((lead) => lead.id === leadId)) return page;

    removed = true;

    return { ...page, data: page.data.filter((lead) => lead.id !== leadId) };
  });

  if (!removed) return data;

  return {
    ...data,
    pages: pages.map((page) => ({ ...page, meta: { ...page.meta, total: page.meta.total - 1 } })),
  };
}

/** Insere onde o usuário soltou: depois do vizinho de cima, ou antes do de baixo. */
function insertLead(
  data: InfiniteData<LeadsPage>,
  lead: Lead,
  previousId: number | null,
  nextId: number | null,
): InfiniteData<LeadsPage> {
  const flat = data.pages.flatMap((page) => page.data);

  /*
    Sem vizinho nenhum (soltou fora de qualquer card, ou a coluna está com
    filtro de busca), o padrão é o FIM da lista — é onde o backend coloca:
    `positionBetween` cai em `maxPosition + SPACING` quando não recebe nem
    anterior nem próximo. Chutar o topo aqui faria o card aparecer em cima e
    pular para baixo quando a resposta chegasse.
  */
  let index = flat.length;

  if (previousId !== null) {
    const at = flat.findIndex((item) => item.id === previousId);
    if (at !== -1) index = at + 1;
  } else if (nextId !== null) {
    const at = flat.findIndex((item) => item.id === nextId);
    if (at !== -1) index = at;
  }

  return withFlatList(data, [...flat.slice(0, index), lead, ...flat.slice(index)], +1);
}

/** Reinsere pela `position` que o servidor devolveu. */
function insertByPosition(data: InfiniteData<LeadsPage>, lead: Lead): InfiniteData<LeadsPage> {
  const flat = [...data.pages.flatMap((page) => page.data), lead].sort(
    (a, b) => a.position - b.position || a.id - b.id,
  );

  return withFlatList(data, flat, +1);
}

/**
 * Redistribui a lista achatada de volta nas páginas, mantendo o tamanho de
 * cada uma.
 *
 * Sem redistribuir, um lead inserido na primeira página empurraria o último
 * card dela para fora da lista até alguém paginar — ele sumiria da tela sem
 * ter saído de lugar nenhum.
 */
function withFlatList(
  data: InfiniteData<LeadsPage>,
  flat: Lead[],
  totalDelta: number,
): InfiniteData<LeadsPage> {
  let cursor = 0;

  const pages = data.pages.map((page, index) => {
    const isLast = index === data.pages.length - 1;
    const size = isLast ? flat.length - cursor : page.data.length;
    const slice = flat.slice(cursor, cursor + size);

    cursor += size;

    return { ...page, data: slice, meta: { ...page.meta, total: page.meta.total + totalDelta } };
  });

  return { ...data, pages };
}

/**
 * Acerta o total em dinheiro das duas etapas no cache de `['crms', *, 'steps']`.
 *
 * Sem isso o cabeçalho da coluna ficaria com o valor antigo até a
 * invalidação de `onSettled` voltar — e é justamente o número que o usuário
 * olha depois de arrastar um negócio fechado.
 */
function patchStepTotals(queryClient: QueryClient, lead: Lead, fromStepId: number, toStepId: number) {
  const value = lead.value_cents ?? 0;

  if (value === 0 || fromStepId === toStepId) return;

  queryClient
    .getQueriesData<Step[]>({
      predicate: (query) => query.queryKey[0] === 'crms' && query.queryKey[2] === 'steps',
    })
    .forEach(([key, steps]) => {
      if (!Array.isArray(steps)) return;

      queryClient.setQueryData(
        key,
        steps.map((step) => {
          if (step.id === fromStepId) {
            return { ...step, leads_value_total_cents: (step.leads_value_total_cents ?? 0) - value };
          }

          if (step.id === toStepId) {
            return { ...step, leads_value_total_cents: (step.leads_value_total_cents ?? 0) + value };
          }

          return step;
        }),
      );
    });
}

export function useUpdateLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateLeadPayload }) =>
      api.updateLead(id, payload),
    onSuccess: (updated, { id }) => {
      queryClient.setQueryData(queryKeys.leads.detail(id), updated);
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      void queryClient.invalidateQueries({ queryKey: ['leads', id, 'source'] });
      invalidateAfterLeadChange(queryClient);
    },
  });
}
