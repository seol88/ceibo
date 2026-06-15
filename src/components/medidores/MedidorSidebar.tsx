import { Link, useMatchRoute, useParams } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";

import { getMedidoresList, searchMedidores } from "@lib/medidores.functions";
import { ESTADO_MEDIDOR_LABELS } from "@lib/medidores.schemas";
import { medidoresQueryKeys } from "@lib/medidores.queries";

const DEBOUNCE_MS = 300;

function formatMedidorSubtitle(item: { marca: string | null; modelo: string | null }) {
  const parts: string[] = [];
  if (item.marca) parts.push(item.marca);
  if (item.modelo) parts.push(item.modelo);
  return parts.join(" · ");
}

export default function MedidorSidebar() {
  const matchRoute = useMatchRoute();
  const params = useParams({ strict: false });

  const [searchTerm, setSearchTerm] = createSignal("");
  const [debouncedQuery, setDebouncedQuery] = createSignal("");

  createEffect(() => {
    const term = searchTerm();
    const timer = setTimeout(() => {
      setDebouncedQuery(term.trim());
    }, DEBOUNCE_MS);

    onCleanup(() => clearTimeout(timer));
  });

  const listQuery = createQuery(() => ({
    queryKey: medidoresQueryKeys.list(),
    queryFn: () => getMedidoresList(),
    enabled: debouncedQuery().length === 0,
  }));

  const searchQuery = createQuery(() => {
    const q = debouncedQuery();

    return {
      queryKey: medidoresQueryKeys.search(q),
      queryFn: () => searchMedidores({ data: { q } }),
      enabled: q.length > 0,
    };
  });

  const isSearching = () => debouncedQuery().length > 0;
  const isLoading = () => (isSearching() ? searchQuery.isLoading : listQuery.isLoading);
  const items = () => (isSearching() ? searchQuery.data : listQuery.data);

  const isNuevoActive = () => Boolean(matchRoute({ to: "/app/agua/medidores/nuevo" }));
  const selectedId = () => {
    const id = params().medidorId;
    return id ? Number(id) : null;
  };

  return (
    <aside class="flex w-full flex-col border-base-300 bg-base-100 lg:w-72 lg:shrink-0 lg:border-r">
      <div class="flex flex-col gap-3 border-b border-base-300 p-4">
        <Link
          to="/app/agua/medidores/nuevo"
          class={`btn btn-sm w-full ${isNuevoActive() ? "btn-primary" : "btn-outline"}`}
        >
          + Nuevo medidor
        </Link>

        <label class="form-control w-full">
          <input
            type="search"
            class="input input-sm input-bordered w-full"
            placeholder="Buscar por serie, marca..."
            value={searchTerm()}
            onInput={(e) => setSearchTerm(e.currentTarget.value)}
          />
        </label>
      </div>

      <div class="flex-1 overflow-y-auto p-2">
        <Show
          when={!isLoading()}
          fallback={
            <div class="flex justify-center p-4">
              <span class="loading loading-spinner" />
            </div>
          }
        >
          <Show
            when={items() && items()!.length > 0}
            fallback={
              <p class="p-4 text-sm text-base-content/60">
                {isSearching() ? "Sin resultados." : "No hay medidores cargados."}
              </p>
            }
          >
            <ul class="menu menu-sm w-full gap-1 p-0">
              <For each={items()}>
                {(medidor) => {
                  const isActive = () => selectedId() === medidor.idMedidor;
                  const subtitle = formatMedidorSubtitle(medidor);

                  return (
                    <li>
                      <Link
                        to="/app/agua/medidores/$medidorId"
                        params={{ medidorId: String(medidor.idMedidor) }}
                        class={isActive() ? "active font-medium" : undefined}
                      >
                        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span class="truncate">{medidor.numeroSerie}</span>
                          <Show when={subtitle}>
                            <span class="truncate text-xs opacity-70">{subtitle}</span>
                          </Show>
                        </span>
                        <Show
                          when={medidor.estado !== "INSTALADO" && medidor.estado !== "EN_STOCK"}
                        >
                          <span class="badge badge-ghost badge-xs">
                            {ESTADO_MEDIDOR_LABELS[
                              medidor.estado as keyof typeof ESTADO_MEDIDOR_LABELS
                            ] ?? medidor.estado}
                          </span>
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
