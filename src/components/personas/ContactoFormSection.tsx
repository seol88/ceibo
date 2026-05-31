import Field from "../ui/Field";
import Select from "../ui/Select";

export interface ContactoFormData {
  tipoContactoId: number | "";
  valor: string;
  esPrincipal: boolean;
  recibeNotificaciones: boolean;
  observaciones: string;
}

interface Props {
  value: ContactoFormData;
  onChange: (data: ContactoFormData) => void;
  tiposContacto: { idTipoContacto: number; nombre: string }[];
}

export default function ContactoFormSection(props: Props) {
  const update = (partial: Partial<ContactoFormData>) => {
    props.onChange({ ...props.value, ...partial });
  };

  return (
    <div class="flex flex-col gap-4">
      <h2 class="card-title text-lg">Contacto</h2>

      <Select
        label="Tipo de contacto"
        value={props.value.tipoContactoId}
        required
        placeholder="Seleccionar..."
        options={props.tiposContacto.map((t) => ({ value: t.idTipoContacto, label: t.nombre }))}
        onChange={(v) => update({ tipoContactoId: Number(v) })}
      />

      <Field
        label="Valor"
        value={props.value.valor}
        required
        placeholder="ej. 3434123456 / juan@mail.com"
        onInput={(v) => update({ valor: v })}
      />

      <div class="flex flex-wrap gap-6">
        <label class="label cursor-pointer justify-start gap-3">
          <input
            type="checkbox"
            class="checkbox checkbox-primary"
            checked={props.value.esPrincipal}
            onChange={(e) => update({ esPrincipal: e.currentTarget.checked })}
          />
          <span class="label-text">Principal</span>
        </label>

        <label class="label cursor-pointer justify-start gap-3">
          <input
            type="checkbox"
            class="checkbox checkbox-primary"
            checked={props.value.recibeNotificaciones}
            onChange={(e) => update({ recibeNotificaciones: e.currentTarget.checked })}
          />
          <span class="label-text">Recibe notificaciones</span>
        </label>
      </div>

      <Field
        label="Observaciones"
        value={props.value.observaciones}
        onInput={(v) => update({ observaciones: v })}
      />
    </div>
  );
}
