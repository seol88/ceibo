import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal } from "solid-js";

import UsuarioFormSection, { type UsuarioFormData } from "@cmp/usuarios/UsuarioFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { createUsuario } from "@lib/usuarios.functions";
import { invalidateUsuariosQueries } from "@lib/usuarios.queries";
import { parseCreateUsuarioForm } from "@lib/usuarios.schemas";

export const Route = createFileRoute("/app/usuarios/nuevo")({
  component: NuevoUsuarioPage,
});

function NuevoUsuarioPage() {
  const navigate = useNavigate();

  const [form, setForm] = createSignal<UsuarioFormData>({
    name: "",
    email: "",
    password: "",
    role: "user",
  });

  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = parseCreateUsuarioForm(form());
      const result = await createUsuario({ data });
      await invalidateUsuariosQueries();

      void navigate({
        to: "/app/usuarios/$userId",
        params: { userId: result.id },
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al crear el usuario.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-2xl">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <h2 class="card-title">Nuevo usuario</h2>
          <p class="text-sm text-base-content/70">
            Creá la cuenta y compartí el email y la contraseña con la persona.
          </p>

          <Alert type="error" message={error() || ""} />

          <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
            <UsuarioFormSection value={form()} onChange={setForm} mode="create" />

            <div class="card-actions justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate({ to: "/app/usuarios" })}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                Guardar
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
