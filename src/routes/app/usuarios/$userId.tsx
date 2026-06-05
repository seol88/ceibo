import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, on, Show } from "solid-js";

import UsuarioFormSection, { type UsuarioFormData } from "@cmp/usuarios/UsuarioFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { formatFechaUsuario, formatRol } from "@lib/usuarios.display";
import { banUsuario, getUsuario, unbanUsuario, updateUsuario } from "@lib/usuarios.functions";
import {
  invalidateUsuarioDetail,
  invalidateUsuariosQueries,
  usuariosQueryKeys,
} from "@lib/usuarios.queries";
import { parseUpdateUsuarioForm } from "@lib/usuarios.schemas";

export const Route = createFileRoute("/app/usuarios/$userId")({
  component: EditarUsuarioPage,
});

function EditarUsuarioPage() {
  const navigate = useNavigate();
  const params = Route.useParams();
  const appContext = Route.useRouteContext({ from: "/app" });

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

  createEffect(
    on(
      () => params().userId,
      () => {
        setInitialized(false);
      },
    ),
  );

  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [isBanning, setIsBanning] = createSignal(false);

  const isSelf = () => appContext().user.id === params().userId;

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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al actualizar el usuario.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBanToggle = async () => {
    const usuario = usuarioQuery.data;
    if (!usuario) return;

    const action = usuario.banned ? "reactivar" : "suspender";
    const confirmed = window.confirm(
      usuario.banned
        ? `¿Reactivar a ${usuario.name}? Podrá iniciar sesión nuevamente.`
        : `¿Suspender a ${usuario.name}? No podrá iniciar sesión hasta que lo reactives.`,
    );

    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setIsBanning(true);

    try {
      if (usuario.banned) {
        await unbanUsuario({ data: { userId: params().userId } });
        setSuccess("Usuario reactivado correctamente.");
      } else {
        await banUsuario({ data: { userId: params().userId } });
        setSuccess("Usuario suspendido correctamente.");
      }

      await invalidateUsuariosQueries();
      await invalidateUsuarioDetail(params().userId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : `Ocurrió un error al ${action} el usuario.`);
    } finally {
      setIsBanning(false);
    }
  };

  return (
    <div class="mx-auto flex max-w-2xl flex-col gap-6">
      <Show
        when={!usuarioQuery.isLoading && !usuarioQuery.isError && usuarioQuery.data}
        fallback={
          <Show
            when={usuarioQuery.isError}
            fallback={
              <div class="flex justify-center p-8">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Alert type="error" message="No se pudo cargar el usuario." />
          </Show>
        }
      >
        {(data) => (
          <>
            <div class="card bg-base-100 shadow">
              <div class="card-body gap-4">
                <h2 class="card-title">{data().name}</h2>

                <dl class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt class="text-base-content/60">Email</dt>
                    <dd class="font-medium">{data().email}</dd>
                  </div>
                  <div>
                    <dt class="text-base-content/60">Rol</dt>
                    <dd>
                      <span
                        class={`badge ${data().role === "admin" ? "badge-primary" : "badge-ghost"}`}
                      >
                        {formatRol(data().role)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt class="text-base-content/60">Email verificado</dt>
                    <dd>
                      <span
                        class={`badge badge-sm ${data().emailVerified ? "badge-success" : "badge-warning"}`}
                      >
                        {data().emailVerified ? "Sí" : "No"}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt class="text-base-content/60">Estado</dt>
                    <dd>
                      <Show
                        when={data().banned}
                        fallback={<span class="badge badge-success badge-sm">Activo</span>}
                      >
                        <span class="badge badge-error badge-sm">Suspendido</span>
                      </Show>
                    </dd>
                  </div>
                  <div class="sm:col-span-2">
                    <dt class="text-base-content/60">Alta</dt>
                    <dd>{formatFechaUsuario(data().createdAt)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div class="card bg-base-100 shadow">
              <div class="card-body">
                <h2 class="card-title text-lg">Editar usuario</h2>

                <Alert type="error" message={error() || ""} />
                <Alert type="success" message={success() || ""} />

                <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
                  <UsuarioFormSection value={form()} onChange={setForm} mode="edit" />

                  <div class="card-actions justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => navigate({ to: "/app/usuarios" })}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                      Guardar cambios
                    </Button>
                  </div>
                </form>
              </div>
            </div>

            <div class="card bg-base-100 shadow">
              <div class="card-body">
                <h2 class="card-title text-lg">Suspensión</h2>
                <p class="text-sm text-base-content/70">
                  {data().banned
                    ? "El usuario no puede iniciar sesión. Podés reactivarlo cuando corresponda."
                    : "Al suspender, se revocan las sesiones activas y no podrá iniciar sesión."}
                </p>

                <Show when={isSelf()}>
                  <p class="text-sm text-warning">No podés suspender tu propia cuenta.</p>
                </Show>

                <div class="card-actions justify-end">
                  <Button
                    type="button"
                    variant={data().banned ? "primary" : "outline"}
                    class={data().banned ? undefined : "btn-error"}
                    loading={isBanning()}
                    disabled={isBanning() || isSelf()}
                    onClick={handleBanToggle}
                  >
                    {data().banned ? "Reactivar usuario" : "Suspender usuario"}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </Show>
    </div>
  );
}
