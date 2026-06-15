import Field from "@cmp/ui/Field";

interface VencimientosSectionProps {
  fechaVencimiento1: string;
  fechaVencimiento2: string;
  usarMismaFechaVencimiento2: boolean;
  onChange: (patch: {
    fechaVencimiento1?: string;
    fechaVencimiento2?: string;
    usarMismaFechaVencimiento2?: boolean;
    fechaVencimiento1EditadaManualmente?: boolean;
  }) => void;
}

export default function VencimientosSection(props: VencimientosSectionProps) {
  return (
    <div class="flex flex-col gap-4">
      <Field
        label="Vencimiento 1"
        type="date"
        required
        value={props.fechaVencimiento1}
        onInput={(value) => {
          const patch: Parameters<VencimientosSectionProps["onChange"]>[0] = {
            fechaVencimiento1: value,
            fechaVencimiento1EditadaManualmente: true,
          };
          if (props.usarMismaFechaVencimiento2) {
            patch.fechaVencimiento2 = value;
          }
          props.onChange(patch);
        }}
      />

      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          class="checkbox checkbox-sm"
          checked={props.usarMismaFechaVencimiento2}
          onChange={(e) => {
            const checked = e.currentTarget.checked;
            props.onChange({
              usarMismaFechaVencimiento2: checked,
              fechaVencimiento2: checked ? props.fechaVencimiento1 : props.fechaVencimiento2,
            });
          }}
        />
        <span class="label-text">Vencimiento 2 igual al vencimiento 1</span>
      </label>

      {!props.usarMismaFechaVencimiento2 && (
        <Field
          label="Vencimiento 2"
          type="date"
          value={props.fechaVencimiento2}
          onInput={(value) => props.onChange({ fechaVencimiento2: value })}
        />
      )}
    </div>
  );
}
