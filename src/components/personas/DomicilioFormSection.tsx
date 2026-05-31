import Field from "../ui/Field";
import Select from "../ui/Select";

export interface DomicilioFormData {
  calleNombreAlternativo: string;
  altura: string;
  piso: string;
  depto: string;
  bloque: string;
  manzana: string;
  lote: string;
  localidadId: number | "";
  codigoPostal: string;
  tipoDomicilio: "REAL" | "FISCAL" | "POSTAL" | "LEGAL" | "COMERCIAL";
  principal: boolean;
  observaciones: string;
}

interface Props {
  value: DomicilioFormData;
  onChange: (data: DomicilioFormData) => void;
  localidades: { idLocalidad: number; nombre: string }[];
}

export default function DomicilioFormSection(props: Props) {
  const update = (partial: Partial<DomicilioFormData>) => {
    props.onChange({ ...props.value, ...partial });
  };

  return (
    <div class="flex flex-col gap-4">
      <h2 class="card-title text-lg">Domicilio</h2>

      <Field
        label="Calle"
        value={props.value.calleNombreAlternativo}
        required
        onInput={(v) => update({ calleNombreAlternativo: v })}
      />

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Field label="Altura" value={props.value.altura} onInput={(v) => update({ altura: v })} />
        <Field label="Piso" value={props.value.piso} onInput={(v) => update({ piso: v })} />
        <Field label="Depto" value={props.value.depto} onInput={(v) => update({ depto: v })} />
        <Field label="Bloque" value={props.value.bloque} onInput={(v) => update({ bloque: v })} />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <Field
          label="Manzana"
          value={props.value.manzana}
          onInput={(v) => update({ manzana: v })}
        />
        <Field label="Lote" value={props.value.lote} onInput={(v) => update({ lote: v })} />
      </div>

      <Select
        label="Localidad"
        value={props.value.localidadId}
        required
        placeholder="Seleccionar..."
        options={props.localidades.map((l) => ({ value: l.idLocalidad, label: l.nombre }))}
        onChange={(v) => update({ localidadId: Number(v) })}
      />

      <Field
        label="Código postal"
        value={props.value.codigoPostal}
        required
        onInput={(v) => update({ codigoPostal: v })}
      />

      <Select
        label="Tipo de domicilio"
        value={props.value.tipoDomicilio}
        required
        options={[
          { value: "REAL", label: "Real" },
          { value: "FISCAL", label: "Fiscal" },
          { value: "POSTAL", label: "Postal" },
          { value: "LEGAL", label: "Legal" },
          { value: "COMERCIAL", label: "Comercial" },
        ]}
        onChange={(v) => update({ tipoDomicilio: v as DomicilioFormData["tipoDomicilio"] })}
      />

      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          class="checkbox checkbox-primary"
          checked={props.value.principal}
          onChange={(e) => update({ principal: e.currentTarget.checked })}
        />
        <span class="label-text">Domicilio principal</span>
      </label>

      <Field
        label="Observaciones"
        value={props.value.observaciones}
        onInput={(v) => update({ observaciones: v })}
      />
    </div>
  );
}
