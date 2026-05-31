import { createFileRoute, redirect, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, Show } from "solid-js";

import UsuarioFormSection, { type UsuarioFormData } from "@cmp/usuarios/UsuarioFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { getSession } from "@lib/auth.functions";
import { getUsuario, updateUsuario } from "@lib/usuarios.functions";
import {
  invalidateUsuarioDetail,
  invalidateUsuariosQueries,
  usuariosQueryKeys,
} from "@lib/usuarios.queries";
import { parseUpdateUsuarioForm } from "@lib/usuarios.schemas";

export const Route = createFileRoute("/app/usuarios/$userId")({
  beforeLoad: async () => {
    const session = await getSession();

    if (session?.user?.role !== "admin") {
      throw redirect({ to: "/app" });
    }
  },
  component: EditarUsuarioPage,
});

function EditarUsuarioPage() {
  const navigate = useNavigate();
  const params = Route.useParams();

  const usuarioQuery = createQuery(() => ({
    queryKey: usuariosQueryKeys.detail(params().userId),
    queryFn: () => getUsuario({ data: { userId: params().userId } }),
  }));

  const [form, setForm] = createSignal<UsuarioFormData>({
    name: "",
    email: "",
    password: "",
    role: "user",
  });

  const [initialized, setInitialized] = createSignal(false);

  createEffect(() => {
    const usuario = usuarioQuery.data;
    if (usuario && !initialized()) {
      setForm({
        name: usuario.name,
        email: usuario.email,
        password: "",
        role: (usuario.role === "admin" ? "admin" : "user") as UsuarioFormData["role"],
      });
      setInitialized(true);
    }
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
      const data = parseUpdateUsuarioForm({
        userId: params().userId,
        ...form(),
      });

      await updateUsuario({ data });
      await invalidateUsuariosQueries();
      await invalidateUsuarioDetail(params().userId);

      setSuccess("Usuario actualizado correctamente.");
      setTimeout(() => {
        void navigate({ to: "/app/usuarios", search: { page: 1 } });
      }, 1200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al actualizar el usuario.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-3xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h1 class="card-title text-2xl">Editar usuario</h1>

          <Alert type="error" message={error() || ""} />
          <Alert type="success" message={success() || ""} />

          <Show
            when={!usuarioQuery.isLoading && !usuarioQuery.isError}
            fallback={
              <Show
                when={usuarioQuery.isError}
                fallback={
                  <div class="flex items-center justify-center py-12">
                    <span class="loading loading-spinner loading-lg" />
                  </div>
                }
              >
                <div role="alert" class="alert alert-error">
                  <span>No se pudo cargar el usuario.</span>
                </div>
              </Show>
            }
          >
            <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
              <UsuarioFormSection value={form()} onChange={setForm} mode="edit" />

              <div class="card-actions justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => navigate({ to: "/app/usuarios", search: { page: 1 } })}
                >
                  Cancelar
                </Button>
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Guardar cambios
                </Button>
              </div>
            </form>
          </Show>
        </div>
      </div>
    </div>
  );
}
