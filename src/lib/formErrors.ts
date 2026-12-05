import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ApiErrorPayload } from './types';

const DEFAULT_FALLBACK = 'Não foi possível concluir a ação. Tente novamente.';

/**
 * Trechos que denunciam um erro técnico. Mensagens que caem aqui nunca vão
 * para a tela: o usuário final não precisa saber de API, servidor, CORS ou
 * stack trace — e, na maioria das vezes, não pode fazer nada com isso.
 */
const TECHNICAL_MESSAGE_MARKERS: RegExp[] = [
  /\bapi\b/i,
  /\bback-?end\b/i,
  /\bcors\b/i,
  /\bservidor(es)?\b/i,
  /\bserver\b/i,
  /\bsql(state)?\b/i,
  /\bexception\b/i,
  /\bstack\s?trace\b/i,
  /\bundefined\b/i,
  /\bnull\b/i,
  /\bhttp\b/i,
  /\bendpoint\b/i,
  /\bnetwork\b/i,
  /\btimeout\b/i,
  /\baxios\b/i,
  /\bdatabase\b/i,
  /\bquery\b/i,
  /\bdebug\b/i,
  /https?:\/\//i,
];

/**
 * Alguns erros conhecidos do backend chegam em inglês ou como frase pronta
 * de regra de negócio. Aqui eles ganham a versão que o cliente entende.
 */
const FRIENDLY_MESSAGE_OVERRIDES: Array<[RegExp, string]> = [
  [/^invalid credentials\.?$/i, 'E-mail ou senha incorretos. Verifique e tente novamente.'],
  [/^user is inactive\.?$/i, 'Sua conta está inativa. Fale com o administrador da empresa.'],
  [/^email already registered\.?$/i, 'Este e-mail já está cadastrado.'],
  [/^forbidden\b.*$/i, 'Você não tem permissão para fazer isso.'],
  [/^unauthorized\.?$/i, 'Sua sessão expirou. Entre novamente para continuar.'],
  [/^unauthenticated\.?$/i, 'Sua sessão expirou. Entre novamente para continuar.'],
  [
    /^the given data was invalid\.?$/i,
    'Algumas informações precisam ser corrigidas. Revise os campos e tente novamente.',
  ],
  [/^validation failed\.?$/i, 'Algumas informações precisam ser corrigidas. Revise os campos e tente novamente.'],
  [/^you cannot delete your own account\.?$/i, 'Você não pode excluir a própria conta.'],
  [/^role must be one of.*$/i, 'Perfil de usuário inválido.'],
  [/^not found\.?$/i, 'Não encontramos o que você procura.'],
  [/^server error\.?$/i, 'Algo deu errado do nosso lado. Tente novamente em instantes.'],
  [/^too many (requests|attempts)\.?$/i, 'Muitas tentativas em pouco tempo. Aguarde um instante e tente novamente.'],
  [/^subscription is already canceled\.?$/i, 'A assinatura já está cancelada.'],
  [/^invalid phone\b.*$/i, 'Telefone inválido. Confira o número e tente novamente.'],
  [/^invalid email\b.*$/i, 'E-mail inválido. Confira o endereço e tente novamente.'],
  [/^invalid zip code\b.*$/i, 'CEP inválido. Confira o número e tente novamente.'],
  [/^invalid document number\b.*$/i, 'CPF ou CNPJ inválido. Confira os números e tente novamente.'],
  [/^money amount cannot be negative\.?$/i, 'O valor não pode ser negativo.'],
  [/^currency must be a 3-letter iso code\.?$/i, 'Moeda inválida.'],
];

function looksTechnical(message: string): boolean {
  return TECHNICAL_MESSAGE_MARKERS.some((pattern) => pattern.test(message));
}

/**
 * Devolve a mensagem só quando ela é segura e útil para o usuário final.
 * Mensagens técnicas ou vazias retornam `null` para cair no texto padrão.
 */
function safeApiMessage(message: unknown): string | null {
  if (typeof message !== 'string') {
    return null;
  }

  const trimmed = message.trim();
  if (!trimmed) {
    return null;
  }

  for (const [pattern, friendly] of FRIENDLY_MESSAGE_OVERRIDES) {
    if (pattern.test(trimmed)) {
      return friendly;
    }
  }

  if (looksTechnical(trimmed)) {
    return null;
  }

  return trimmed;
}

/** Texto amigável por status HTTP, sem termos técnicos. */
function messageForStatus(status: number | undefined): string {
  switch (status) {
    case 400:
      return 'Algumas informações não estão corretas. Revise os dados e tente novamente.';
    case 401:
      return 'Sua sessão expirou. Entre novamente para continuar.';
    case 403:
      return 'Você não tem permissão para fazer isso.';
    case 404:
      return 'Não encontramos o que você procura. Talvez tenha sido removido.';
    case 409:
      return 'Os dados foram alterados enquanto você editava. Atualize a página e tente novamente.';
    case 422:
      return 'Algumas informações precisam ser corrigidas. Revise os campos e tente novamente.';
    case 429:
      return 'Muitas tentativas em pouco tempo. Aguarde um instante e tente novamente.';
    default:
      return status !== undefined && status >= 500
        ? 'Algo deu errado do nosso lado. Tente novamente em instantes.'
        : DEFAULT_FALLBACK;
  }
}

export function getApiErrorMessage(error: unknown, fallback = DEFAULT_FALLBACK): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const status = error.response?.status;

    // Sem resposta não é "erro do servidor": é conexão. E o usuário só precisa
    // saber o que fazer, não o que é CORS.
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'A solicitação demorou mais que o esperado. Verifique sua conexão e tente novamente.';
    }
    if (error.code === 'ERR_NETWORK' || !error.response) {
      return 'Não conseguimos conectar. Verifique sua internet e tente novamente.';
    }

    // Erros internos nunca exibem a mensagem crua da API.
    if (status !== undefined && status >= 500) {
      return messageForStatus(status);
    }

    // Validação de formulário: os detalhes já aparecem nos campos, então o
    // aviso geral pode ser curto e amigável.
    const fieldErrors = error.response?.data?.errors;
    if (status === 422 && fieldErrors && Object.keys(fieldErrors).length > 0) {
      return messageForStatus(status);
    }

    // Nos demais 4xx a mensagem costuma explicar a ação (cartão recusado,
    // e-mail já cadastrado). Mantemos desde que não seja técnica.
    return safeApiMessage(error.response?.data?.message) ?? messageForStatus(status);
  }

  // Erros locais (não vindos da API) também podem carregar texto técnico.
  const localMessage = error instanceof Error ? safeApiMessage(error.message) : null;
  return localMessage ?? fallback;
}

export function getApiStatus(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  return undefined;
}

/**
 * Maps Laravel FormRequest 422 `{ errors: { field: [msg] } }` onto react-hook-form fields.
 * Supports dot-notation nested fields (e.g. `address.zip_code`).
 * Returns true if at least one field error was mapped.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldMap?: Record<string, Path<T>>,
): boolean {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) return false;
  const errors = error.response?.data?.errors;
  if (!errors || typeof errors !== 'object') return false;

  let mapped = false;
  for (const [rawKey, messages] of Object.entries(errors)) {
    if (!Array.isArray(messages) || messages.length === 0) continue;
    const targetField = (fieldMap?.[rawKey] ?? rawKey) as Path<T>;
    setError(targetField, {
      type: 'server',
      message: messages[0],
    });
    mapped = true;
  }
  return mapped;
}
