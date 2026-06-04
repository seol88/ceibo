import { Link, useMatchRoute, useParams } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import { getTributosList } from "@lib/tributos.functions";
import { tributosQueryKeys } from "@lib/tributos.queries";

export default function TributoSidebar() {
  const matchRoute = useMatchRoute();
  const params = useParams({ strict: false });

  const tributosQuery = createQuery(() => ({
    queryKey: tributosQueryKeys.list(),
    queryFn: () => getTributosList(),
  }));

  const isNuevoActive = () => Boolean(matchRoute({ to: "/app/tributos/nuevo" }));
  const selectedId = () => {
    const id = params().tributoId;
    return id ? Number(id) : null;
  };

  return (
    <aside class="flex w-full flex-col border-base-300 bg-base-100 lg:w-72 lg:shrink-0 lg:border-r">
      <div class="border-b border-base-300 p-4">
        <Link
          to="/app/tributos/nuevo"
          class={`btn btn-sm w-full ${isNuevoActive() ? "btn-primary" : "btn-outline"}`}
        >
          + Nuevo tributo
        </Link>
      </div>

      <div class="flex-1 overflow-y-auto p-2">
        <Show
          when={!tributosQuery.isLoading}
          fallback={
            <div class="flex justify-center p-4">
              <span class="loading loading-spinner" />
            </div>
          }
        >
          <Show
            when={tributosQuery.data && tributosQuery.data.length > 0}
            fallback={<p class="p-4 text-sm text-base-content/60">No hay tributos cargados.</p>}
          >
            <ul class="menu menu-sm w-full gap-1 p-0">
              <For each={tributosQuery.data}>
                {(tributo) => {
                  const isActive = () => selectedId() === tributo.idTributo;
                  return (
                    <li>
                      <Link
                        to="/app/tributos/$tributoId"
                        params={{ tributoId: String(tributo.idTributo) }}
                        class={isActive() ? "active font-medium" : undefined}
                      >
                        <span class="flex-1 truncate">{tributo.nombre}</span>
                        <Show when={!tributo.activo}>
                          <span class="badge badge-ghost badge-xs">Inactivo</span>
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
