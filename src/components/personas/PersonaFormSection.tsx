import { Show } from "solid-js";
import Field from "../ui/Field";
import Select from "../ui/Select";

export interface PersonaFormData {
  tipoPersona: "F" | "J";
  cuitCuil: string;
  condicionIvaId: number | "";
  tipoDocumentoId: number | "";
  numeroDocumento: string;
  apellido: string;
  nombre: string;
  razonSocial: string;
  nombreFantasia: string;
  sexo: "M" | "F" | "X" | "I" | "";
  fechaNacimientoConstitucion: string;
  jubilado: boolean;
}

interface Props {
  value: PersonaFormData;
  onChange: (data: PersonaFormData) => void;
  condicionesIva: { idCondicionIva: number; descripcion: string }[];
  tiposDocumento: { idTipoDocumento: number; descripcion: string }[];
}

export default function PersonaFormSection(props: Props) {
  const update = (partial: Partial<PersonaFormData>) => {
    props.onChange({ ...props.value, ...partial });
  };

  const isFisica = () => props.value.tipoPersona === "F";

  return (
    <div class="flex flex-col gap-4">
      <h2 class="card-title text-lg">Datos de la persona</h2>

      <Select
        label="Tipo de persona"
        value={props.value.tipoPersona}
        required
        options={[
          { value: "F", label: "Física" },
          { value: "J", label: "Jurídica" },
        ]}
        onChange={(v) => update({ tipoPersona: v as "F" | "J" })}
      />

      <Field
        label="CUIT / CUIL"
        value={props.value.cuitCuil}
        placeholder="20123456789"
        onInput={(v) => update({ cuitCuil: v })}
      />

      <Select
        label="Condición frente al IVA"
        value={props.value.condicionIvaId}
        required
        placeholder="Seleccionar..."
        options={props.condicionesIva.map((c) => ({
          value: c.idCondicionIva,
          label: c.descripcion,
        }))}
        onChange={(v) => update({ condicionIvaId: Number(v) })}
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Tipo de documento"
          value={props.value.tipoDocumentoId}
          placeholder="Seleccionar..."
          options={props.tiposDocumento.map((t) => ({
            value: t.idTipoDocumento,
            label: t.descripcion,
          }))}
          onChange={(v) => update({ tipoDocumentoId: Number(v) || "" })}
        />
        <Field
          label="Número de documento"
          value={props.value.numeroDocumento}
          onInput={(v) => update({ numeroDocumento: v })}
        />
      </div>

      <Show when={isFisica()}>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Apellido"
            value={props.value.apellido}
            required={isFisica()}
            onInput={(v) => update({ apellido: v })}
          />
          <Field
            label="Nombre"
            value={props.value.nombre}
            required={isFisica()}
            onInput={(v) => update({ nombre: v })}
          />
        </div>

        <Select
          label="Sexo"
          value={props.value.sexo}
          placeholder="Seleccionar..."
          options={[
            { value: "M", label: "Masculino" },
            { value: "F", label: "Femenino" },
            { value: "X", label: "No binario" },
            { value: "I", label: "Indeterminado" },
          ]}
          onChange={(v) => update({ sexo: v as "M" | "F" | "X" | "I" })}
        />
      </Show>

      <Show when={!isFisica()}>
        <Field
          label="Razón social"
          value={props.value.razonSocial}
          required={!isFisica()}
          onInput={(v) => update({ razonSocial: v })}
        />
        <Field
          label="Nombre de fantasía"
          value={props.value.nombreFantasia}
          onInput={(v) => update({ nombreFantasia: v })}
        />
      </Show>

      <Field
        label={isFisica() ? "Fecha de nacimiento" : "Fecha de constitución"}
        type="date"
        value={props.value.fechaNacimientoConstitucion}
        onInput={(v) => update({ fechaNacimientoConstitucion: v })}
      />

      <Show when={isFisica()}>
        <label class="label cursor-pointer justify-start gap-3">
          <input
            type="checkbox"
            class="checkbox checkbox-primary"
            checked={props.value.jubilado}
            onChange={(e) => update({ jubilado: e.currentTarget.checked })}
          />
          <span class="label-text">Jubilado</span>
        </label>
      </Show>
    </div>
  );
}
