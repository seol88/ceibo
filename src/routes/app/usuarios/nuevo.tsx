import { createFileRoute, redirect, useNavigate } from "@tanstack/solid-router";
import { createSignal } from "solid-js";

import UsuarioFormSection, { type UsuarioFormData } from "@cmp/usuarios/UsuarioFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { getSession } from "@lib/auth.functions";
import { createUsuario } from "@lib/usuarios.functions";
import { invalidateUsuariosQueries } from "@lib/usuarios.queries";
import { parseCreateUsuarioForm } from "@lib/usuarios.schemas";

export const Route = createFileRoute("/app/usuarios/nuevo")({
  beforeLoad: async () => {
    const session = await getSession();

    if (session?.user?.role !== "admin") {
      throw redirect({ to: "/app" });
    }
  },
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
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const data = parseCreateUsuarioForm(form());
      await createUsuario({ data });
      await invalidateUsuariosQueries();

      setSuccess("Usuario creado correctamente.");
      setTimeout(() => {
        void navigate({ to: "/app/usuarios", search: { page: 1 } });
      }, 1200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al crear el usuario.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-3xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h1 class="card-title text-2xl">Alta de usuario</h1>
          <p class="text-sm text-base-content/70">
            Creá la cuenta y compartí el email y la contraseña con la persona.
          </p>

          <Alert type="error" message={error() || ""} />
          <Alert type="success" message={success() || ""} />

          <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
            <UsuarioFormSection value={form()} onChange={setForm} mode="create" />

            <div class="card-actions justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate({ to: "/app/usuarios", search: { page: 1 } })}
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
