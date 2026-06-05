import { Link, useMatchRoute, useParams } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import { formatRol } from "@lib/usuarios.display";
import { getUsuariosList } from "@lib/usuarios.functions";
import { usuariosQueryKeys } from "@lib/usuarios.queries";

export default function UsuarioSidebar() {
  const matchRoute = useMatchRoute();
  const params = useParams({ strict: false });

  const usuariosQuery = createQuery(() => ({
    queryKey: usuariosQueryKeys.list(),
    queryFn: () => getUsuariosList(),
  }));

  const isNuevoActive = () => Boolean(matchRoute({ to: "/app/usuarios/nuevo" }));
  const selectedId = () => params().userId ?? null;

  return (
    <aside class="flex w-full flex-col border-base-300 bg-base-100 lg:w-72 lg:shrink-0 lg:border-r">
      <div class="border-b border-base-300 p-4">
        <Link
          to="/app/usuarios/nuevo"
          class={`btn btn-sm w-full ${isNuevoActive() ? "btn-primary" : "btn-outline"}`}
        >
          + Nuevo usuario
        </Link>
      </div>

      <div class="flex-1 overflow-y-auto p-2">
        <Show
          when={!usuariosQuery.isLoading}
          fallback={
            <div class="flex justify-center p-4">
              <span class="loading loading-spinner" />
            </div>
          }
        >
          <Show
            when={usuariosQuery.data && usuariosQuery.data.length > 0}
            fallback={
              <p class="p-4 text-sm text-base-content/60">No hay otros usuarios registrados.</p>
            }
          >
            <ul class="menu menu-sm w-full gap-1 p-0">
              <For each={usuariosQuery.data}>
                {(usuario) => {
                  const isActive = () => selectedId() === usuario.id;
                  return (
                    <li>
                      <Link
                        to="/app/usuarios/$userId"
                        params={{ userId: usuario.id }}
                        class={isActive() ? "active font-medium" : undefined}
                      >
                        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span class="truncate">{usuario.name}</span>
                          <span class="text-xs text-base-content/60">
                            {formatRol(usuario.role)}
                          </span>
                        </span>
                        <Show when={usuario.banned}>
                          <span class="badge badge-ghost badge-xs">Suspendido</span>
                        </Show>
                      </Link>
                    </li>
                  );
                }}
              </For>
            </ul>
          </Show>
        </Show>
      </div>
    </aside>
  );
}
