import Field from "@cmp/ui/Field";
import type { TributoFormData } from "@lib/tributos.schemas";

interface TributoFormSectionProps {
  value: TributoFormData;
  onChange: (value: TributoFormData) => void;
}

export default function TributoFormSection(props: TributoFormSectionProps) {
  const update = (patch: Partial<TributoFormData>) => {
    props.onChange({ ...props.value, ...patch });
  };

  return (
    <div class="flex flex-col gap-4">
      <Field
        label="Nombre"
        value={props.value.nombre}
        onInput={(nombre) => update({ nombre })}
        required
      />

      <Field
        label="Abreviatura"
        value={props.value.abreviatura}
        onInput={(abreviatura) => update({ abreviatura })}
        required
      />

      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          class="checkbox checkbox-primary"
          checked={props.value.activo}
          onChange={(e) => update({ activo: e.currentTarget.checked })}
        />
        <span class="label-text">Activo</span>
      </label>

      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          class="checkbox checkbox-primary"
          checked={props.value.pagoElectronicoLink}
          onChange={(e) => update({ pagoElectronicoLink: e.currentTarget.checked })}
        />
        <span class="label-text">Pago electrónico Link</span>
      </label>

      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          class="checkbox checkbox-primary"
          checked={props.value.pagoElectronicoBanelco}
          onChange={(e) => update({ pagoElectronicoBanelco: e.currentTarget.checked })}
        />
        <span class="label-text">Pago electrónico Banelco</span>
      </label>
    </div>
  );
}
