import Field from "@cmp/ui/Field";
import Select from "@cmp/ui/Select";
import type { UsuarioFormData } from "@lib/usuarios.schemas";

const ROLE_OPTIONS = [
  { value: "user", label: "Usuario" },
  { value: "admin", label: "Administrador" },
];

interface UsuarioFormSectionProps {
  value: UsuarioFormData;
  onChange: (value: UsuarioFormData) => void;
  mode: "create" | "edit";
}

export default function UsuarioFormSection(props: UsuarioFormSectionProps) {
  const update = (patch: Partial<UsuarioFormData>) => {
    props.onChange({ ...props.value, ...patch });
  };

  return (
    <div class="flex flex-col gap-4">
      <Field
        label="Nombre"
        value={props.value.name}
        onInput={(name) => update({ name })}
        required
      />

      <Field
        label="Email"
        type="email"
        value={props.value.email}
        onInput={(email) => update({ email })}
        placeholder="usuario@ejemplo.com"
        required
      />

      <Field
        label="Contraseña"
        type="password"
        value={props.value.password}
        onInput={(password) => update({ password })}
        placeholder={props.mode === "edit" ? "Dejar vacío para no cambiar" : undefined}
        required={props.mode === "create"}
      />

      <Select
        label="Rol"
        value={props.value.role || "user"}
        options={ROLE_OPTIONS}
        onChange={(role) => update({ role: role as UsuarioFormData["role"] })}
        required
      />
    </div>
  );
}

export type { UsuarioFormData };
