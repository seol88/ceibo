import DomicilioSearchSelector from "@cmp/domicilios/DomicilioSearchSelector";
import Field from "@cmp/ui/Field";
import type { LoteFormData } from "@lib/lotes.schemas";

interface BarrioOption {
  idBarrio: number;
  nombre: string;
}

interface LoteFormSectionProps {
  value: LoteFormData;
  onChange: (value: LoteFormData) => void;
  barrios: BarrioOption[];
}

export default function LoteFormSection(props: LoteFormSectionProps) {
  const update = (patch: Partial<LoteFormData>) => {
    props.onChange({ ...props.value, ...patch });
  };

  const domicilioId = () => {
    const raw = props.value.domicilioId.trim();
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  return (
    <div class="flex flex-col gap-4">
      <Field
        label="Código (padrón)"
        value={props.value.codigo}
        onInput={(codigo) => update({ codigo })}
        required
      />

      <fieldset class="fieldset">
        <legend class="fieldset-legend">Barrio</legend>
        <select
          class="select select-bordered w-full"
          value={props.value.barrioId}
          onChange={(e) => update({ barrioId: e.currentTarget.value })}
        >
          <option value="">Sin barrio</option>
          {props.barrios.map((barrio) => (
            <option value={String(barrio.idBarrio)}>{barrio.nombre}</option>
          ))}
        </select>
      </fieldset>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Manzana"
          value={props.value.manzana}
          onInput={(manzana) => update({ manzana })}
        />
        <Field label="Lote" value={props.value.lote} onInput={(lote) => update({ lote })} />
      </div>

      <DomicilioSearchSelector
        domicilioId={domicilioId()}
        domicilioLabel={props.value.domicilioLabel}
        onSelect={({ idDomicilio, label }) =>
          update({
            domicilioId: String(idDomicilio),
            domicilioLabel: label,
          })
        }
        onClear={() =>
          update({
            domicilioId: "",
            domicilioLabel: "",
          })
        }
      />

      <fieldset class="fieldset">
        <legend class="fieldset-legend">Estado</legend>
        <select
          class="select select-bordered w-full"
          value={props.value.estado}
          onChange={(e) => update({ estado: e.currentTarget.value as LoteFormData["estado"] })}
        >
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </select>
      </fieldset>

      <fieldset class="fieldset">
        <legend class="fieldset-legend">Observaciones</legend>
        <textarea
          class="textarea textarea-bordered w-full"
          rows={3}
          value={props.value.observaciones}
          onInput={(e) => update({ observaciones: e.currentTarget.value })}
        />
      </fieldset>
    </div>
  );
}
