import { DatePicker, type DatePickerProps } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { useFieldMeta } from './FormField';

// Sem o plugin, o segundo argumento de `dayjs(valor, formato)` é ignorado em
// silêncio e a string cai no parser permissivo. `YYYY-MM-DD` até funcionaria
// por acidente — é um dos formatos que o dayjs reconhece sozinho —, mas
// qualquer valor torto entraria como data plausível em vez de inválida.
dayjs.extend(customParseFormat);

/** Formato em que a data entra e sai deste componente — e em que a API a espera. */
const ISO_DAY = 'YYYY-MM-DD';

export interface DateInputProps
  extends Omit<DatePickerProps, 'value' | 'onChange' | 'minDate' | 'maxDate' | 'label'> {
  id?: string;
  /** Data em `YYYY-MM-DD`; string vazia é "sem data". */
  value: string;
  onChange: (value: string) => void;
  /** Primeira data aceitável, em `YYYY-MM-DD`. */
  min?: string;
  /** Última data aceitável, em `YYYY-MM-DD`. */
  max?: string;
  hasError?: boolean;
}

/**
 * Campo de data do sistema: `DatePicker` do MUI X com calendário.
 *
 * **O componente fala `YYYY-MM-DD`, não `Dayjs`.** A conversão acontece aqui, e
 * só aqui, por dois motivos: é o formato que a API espera em `from`/`to`, e
 * deixar um objeto de data vazar para o estado da tela espalharia `dayjs()`
 * por todo lugar que hoje só manipula string. Data inválida enquanto o usuário
 * digita (`31/02`, ano incompleto) **não** é propagada — o `onChange` só
 * dispara com data válida ou com a limpeza do campo, senão o filtro oscilaria
 * a cada tecla e a prévia recarregaria com lixo.
 *
 * O rótulo e o erro vêm do `FormField` por contexto, como no `TextInput`, para
 * o campo se comportar igual aos outros dentro de um formulário.
 *
 * `variant="standard"` no slot de texto: é o que o resto do sistema usa
 * (`TextInput` e `Autocomplete`), e misturar `outlined` numa modal só com
 * `standard` deixa um campo com cara de outro produto.
 */
export function DateInput({
  id,
  value,
  onChange,
  min,
  max,
  hasError,
  slotProps,
  ...props
}: DateInputProps) {
  const field = useFieldMeta();

  const parsed = value ? dayjs(value, ISO_DAY, true) : null;

  return (
    <DatePicker
      {...props}
      value={parsed !== null && parsed.isValid() ? parsed : null}
      onChange={(next) => {
        if (next === null) {
          onChange('');

          return;
        }

        // Enquanto o usuário digita, `next` passa por datas inválidas. Mandar
        // "Invalid Date" para o filtro recarregaria a prévia com lixo.
        if (next.isValid()) {
          onChange(next.format(ISO_DAY));
        }
      }}
      minDate={min ? dayjs(min, ISO_DAY, true) : undefined}
      maxDate={max ? dayjs(max, ISO_DAY, true) : undefined}
      label={field.label}
      slotProps={{
        ...slotProps,
        textField: {
          id,
          fullWidth: true,
          variant: 'standard',
          required: field.required,
          error: hasError ?? Boolean(field.error),
          helperText: field.error ?? field.hint,
          ...(slotProps?.textField as object | undefined),
        },
      }}
    />
  );
}
