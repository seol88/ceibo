import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import Button from "@cmp/ui/Button";
import { getSession } from "@lib/auth.functions";
import { getUsuariosPaginated } from "@lib/usuarios.functions";
import { usuariosQueryKeys } from "@lib/usuarios.queries";
import { DEFAULT_PAGE_SIZE, parseInput, usuariosListSearchSchema } from "@lib/usuarios.schemas";

export const Route = createFileRoute("/app/usuarios/")({
  validateSearch: (search) => parseInput(usuariosListSearchSchema, search),
  beforeLoad: async () => {
    const session = await getSession();

    if (session?.user?.role !== "admin") {
      throw redirect({ to: "/app" });
    }
  },
  component: UsuariosListPage,
});

function formatFecha(fecha: Date) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(fecha);
}

function formatRol(role: string | null) {
  if (!role) return "—";
  return role === "admin" ? "Administrador" : role;
}

function UsuariosListPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const usuariosQuery = createQuery(() => ({
    queryKey: usuariosQueryKeys.list(search().page),
    queryFn: () =>
      getUsuariosPaginated({
        data: { page: search().page, pageSize: DEFAULT_PAGE_SIZE },
      }),
  }));

  const goToPage = (page: number) => {
    void navigate({ to: "/app/usuarios", search: { page } });
  };

  const pageNumbers = (page: number, totalPages: number) => {
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    const pages: number[] = [];

    for (let current = start; current <= end; current += 1) {
      pages.push(current);
    }

    return pages;
  };

  return (
    <div class="mx-auto max-w-6xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body gap-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 class="card-title text-2xl">Usuarios</h1>
              <Show when={usuariosQuery.data}>
                {(data) => (
                  <p class="text-sm text-base-content/70">
                    {data().total}{" "}
                    {data().total === 1 ? "usuario registrado" : "usuarios registrados"}
                  </p>
                )}
              </Show>
            </div>
            <Link to="/app/usuarios/nuevo" class="btn btn-primary">
              Nuevo usuario
            </Link>
          </div>

          <Show
            when={!usuariosQuery.isLoading}
            fallback={
              <div class="flex items-center justify-center py-12">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Show
              when={usuariosQuery.data}
              fallback={
                <div class="flex flex-col items-center gap-4 py-12 text-center">
                  <p class="text-base-content/70">No hay usuarios registrados.</p>
                  <Link to="/app/usuarios/nuevo" class="btn btn-primary btn-sm">
                    Crear el primer usuario
                  </Link>
                </div>
              }
            >
              {(result) => {
                const data = result();

                return (
                  <Show
                    when={data.items.length > 0}
                    fallback={
                      <div class="flex flex-col items-center gap-4 py-12 text-center">
                        <p class="text-base-content/70">No hay usuarios registrados.</p>
                        <Link to="/app/usuarios/nuevo" class="btn btn-primary btn-sm">
                          Crear el primer usuario
                        </Link>
                      </div>
                    }
                  >
                    <>
                      <div class="overflow-x-auto">
                        <table class="table table-zebra">
                          <thead>
                            <tr>
                              <th>Nombre</th>
                              <th>Email</th>
                              <th>Rol</th>
                              <th>Email verificado</th>
                              <th>Estado</th>
                              <th>Alta</th>
                              <th />
                            </tr>
                          </thead>
                          <tbody>
                            <For each={data.items}>
                              {(usuario) => (
                                <tr>
                                  <td class="font-medium">{usuario.name}</td>
                                  <td>{usuario.email}</td>
                                  <td>
                                    <span
                                      class={`badge ${usuario.role === "admin" ? "badge-primary" : "badge-ghost"}`}
                                    >
                                      {formatRol(usuario.role)}
                                    </span>
                                  </td>
                                  <td>
                                    <span
                                      class={`badge badge-sm ${usuario.emailVerified ? "badge-success" : "badge-warning"}`}
                                    >
                                      {usuario.emailVerified ? "Sí" : "No"}
                                    </span>
                                  </td>
                                  <td>
                                    <Show
                                      when={usuario.banned}
                                      fallback={
                                        <span class="badge badge-success badge-sm">Activo</span>
                                      }
                                    >
                                      <span class="badge badge-error badge-sm">Suspendido</span>
                                    </Show>
                                  </td>
                                  <td class="text-sm text-base-content/70">
                                    {formatFecha(usuario.createdAt)}
                                  </td>
                                  <td>
                                    <Link
                                      to="/app/usuarios/$userId"
                                      params={{ userId: usuario.id }}
                                      class="btn btn-ghost btn-sm"
                                    >
                                      Editar
                                    </Link>
                                  </td>
                                </tr>
                              )}
                            </For>
                          </tbody>
                        </table>
                      </div>

                      <Show when={data.totalPages > 1}>
                        <div class="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                          <p class="text-sm text-base-content/70">
                            Página {data.page} de {data.totalPages}
                          </p>
                          <div class="join">
                            <Button
                              variant="outline"
                              class="join-item btn-sm"
                              disabled={data.page <= 1}
                              onClick={() => goToPage(data.page - 1)}
                            >
                              Anterior
                            </Button>
                            <For each={pageNumbers(data.page, data.totalPages)}>
                              {(pageNumber) => (
                                <button
                                  type="button"
                                  class={`join-item btn btn-sm ${pageNumber === data.page ? "btn-active" : ""}`}
                                  onClick={() => goToPage(pageNumber)}
                                >
                                  {pageNumber}
                                </button>
                              )}
                            </For>
                            <Button
                              variant="outline"
                              class="join-item btn-sm"
                              disabled={data.page >= data.totalPages}
                              onClick={() => goToPage(data.page + 1)}
                            >
                              Siguiente
                            </Button>
                          </div>
                        </div>
                      </Show>
                    </>
                  </Show>
                );
              }}
            </Show>
          </Show>

          <Show when={usuariosQuery.isError}>
            <div role="alert" class="alert alert-error">
              <span>No se pudo cargar el listado de usuarios.</span>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}
