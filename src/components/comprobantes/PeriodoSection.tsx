import Field from "@cmp/ui/Field";
import { computeFechaVencimientoDefault } from "@lib/comprobantes.schemas";

interface PeriodoSectionProps {
  periodoAnio: number | string;
  periodoCuota: string;
  fechaVencimiento1EditadaManualmente: boolean;
  onChange: (patch: {
    periodoAnio?: number | string;
    periodoCuota?: string;
    fechaVencimiento1?: string;
    fechaVencimiento1EditadaManualmente?: boolean;
    fechaVencimiento2?: string;
  }) => void;
}

export default function PeriodoSection(props: PeriodoSectionProps) {
  const recalcularVencimiento = (anio: number, cuota: string) => {
    if (props.fechaVencimiento1EditadaManualmente) return;
    const fecha = computeFechaVencimientoDefault(anio, cuota);
    props.onChange({ fechaVencimiento1: fecha, fechaVencimiento2: fecha });
  };

  return (
    <div class="grid gap-4 sm:grid-cols-2">
      <Field
        label="Año"
        type="number"
        required
        value={props.periodoAnio}
        onInput={(value) => {
          const anio = Math.trunc(Number(value)) || new Date().getFullYear();
          props.onChange({ periodoAnio: anio });
          recalcularVencimiento(anio, props.periodoCuota);
        }}
      />
      <Field
        label="Cuota"
        placeholder="Ej: 06"
        required
        value={props.periodoCuota}
        onInput={(value) => {
          props.onChange({ periodoCuota: value });
          const anio = Math.trunc(Number(props.periodoAnio)) || new Date().getFullYear();
          recalcularVencimiento(anio, value);
        }}
      />
    </div>
  );
}
