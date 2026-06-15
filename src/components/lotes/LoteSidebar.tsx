import { Link, useMatchRoute, useParams } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";

import { getLotesList, searchLotes } from "@lib/lotes.functions";
import { lotesQueryKeys } from "@lib/lotes.queries";

const DEBOUNCE_MS = 300;

function formatLoteSubtitle(item: {
  manzana: string | null;
  lote: string | null;
  barrioNombre: string | null;
}) {
  const parts: string[] = [];
  if (item.barrioNombre) parts.push(item.barrioNombre);
  if (item.manzana) parts.push(`Mz. ${item.manzana}`);
  if (item.lote) parts.push(`Lt. ${item.lote}`);
  return parts.join(" · ");
}

export default function LoteSidebar() {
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
    queryKey: lotesQueryKeys.list(),
    queryFn: () => getLotesList(),
    enabled: debouncedQuery().length === 0,
  }));

  const searchQuery = createQuery(() => {
    const q = debouncedQuery();

    return {
      queryKey: lotesQueryKeys.search(q),
      queryFn: () => searchLotes({ data: { q } }),
      enabled: q.length > 0,
    };
  });

  const isSearching = () => debouncedQuery().length > 0;
  const isLoading = () => (isSearching() ? searchQuery.isLoading : listQuery.isLoading);
  const items = () => (isSearching() ? searchQuery.data : listQuery.data);

  const isNuevoActive = () => Boolean(matchRoute({ to: "/app/lotes/nuevo" }));
  const selectedId = () => {
    const id = params().loteId;
    return id ? Number(id) : null;
  };

  return (
    <aside class="flex w-full flex-col border-base-300 bg-base-100 lg:w-72 lg:shrink-0 lg:border-r">
      <div class="flex flex-col gap-3 border-b border-base-300 p-4">
        <Link
          to="/app/lotes/nuevo"
          class={`btn btn-sm w-full ${isNuevoActive() ? "btn-primary" : "btn-outline"}`}
        >
          + Nuevo lote
        </Link>

        <label class="form-control w-full">
          <input
            type="search"
            class="input input-sm input-bordered w-full"
            placeholder="Buscar por código o ubicación..."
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
                {isSearching() ? "Sin resultados." : "No hay lotes cargados."}
              </p>
            }
          >
            <ul class="menu menu-sm w-full gap-1 p-0">
              <For each={items()}>
                {(lote) => {
                  const isActive = () => selectedId() === lote.idLote;
                  const subtitle = formatLoteSubtitle(lote);

                  return (
                    <li>
                      <Link
                        to="/app/lotes/$loteId"
                        params={{ loteId: String(lote.idLote) }}
                        class={isActive() ? "active font-medium" : undefined}
                      >
                        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span class="truncate">{lote.codigo}</span>
                          <Show when={subtitle}>
                            <span class="truncate text-xs opacity-70">{subtitle}</span>
                          </Show>
                        </span>
                        <Show when={lote.estado !== "ACTIVO"}>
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
