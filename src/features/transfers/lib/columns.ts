import type { ImportFieldDef } from '../fields';

export interface DetectedColumn {
  index: number;
  header: string;
}

/** `0 → A`, `25 → Z`, `26 → AA` — a letra que o usuário vê na planilha. */
export function columnLetter(index: number): string {
  let n = index + 1;
  let letters = '';

  while (n > 0) {
    const rest = (n - 1) % 26;
    letters = String.fromCharCode(65 + rest) + letters;
    n = Math.floor((n - 1) / 26);
  }

  return letters;
}

export function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Divide uma linha CSV respeitando aspas — o suficiente para o cabeçalho. */
export function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      cells.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current);

  return cells.map((cell) => cell.trim());
}

function decodeCsvText(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    // Planilha salva pelo Excel antigo chega em ISO-8859-1; decodificar em UTF-8
    // produziria lixo justamente nos cabeçalhos com acento que dirigem o mapeamento.
    return new TextDecoder('iso-8859-1').decode(buffer);
  }
}

/**
 * Colunas do cabeçalho de um CSV. O backend lê o arquivo de novo no job — aqui a
 * leitura é só para montar o seletor de mapeamento, então basta a primeira linha.
 */
export async function detectCsvColumns(file: File): Promise<DetectedColumn[]> {
  const text = decodeCsvText(await file.arrayBuffer()).replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/).find((line) => line.trim() !== '') ?? '';
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';

  return splitCsvLine(firstLine, delimiter).map((header, index) => ({
    index,
    header,
  }));
}

/** XLSX não é lido no navegador: a tela oferece as letras, como no exemplo da spec. */
export function genericColumns(count = 12): DetectedColumn[] {
  return Array.from({ length: count }, (_, index) => ({ index, header: '' }));
}

/**
 * Sugere o mapeamento pelo cabeçalho (só casa com apelido exato normalizado), sem
 * repetir coluna em dois campos. Nada é obrigatório aqui: o usuário confere e a
 * validação de verdade é a do backend na largada.
 */
export function suggestMapping(
  fields: ImportFieldDef[],
  columns: DetectedColumn[],
): Record<string, string> {
  const used = new Set<number>();
  const byHeader = new Map<string, number>();

  for (const column of columns) {
    const key = normalizeHeader(column.header);
    if (key && !byHeader.has(key)) {
      byHeader.set(key, column.index);
    }
  }

  const mapping: Record<string, string> = {};

  for (const field of fields) {
    const candidates = [field.canonical, ...field.aliases].map(normalizeHeader);

    for (const candidate of candidates) {
      const index = byHeader.get(candidate);

      if (index !== undefined && !used.has(index)) {
        mapping[field.canonical] = String(index);
        used.add(index);
        break;
      }
    }
  }

  return mapping;
}
