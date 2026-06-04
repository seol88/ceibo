import { Link, useMatchRoute, useParams } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";

import { searchPersonas } from "@lib/personas.functions";
import { formatDenominacion, formatDocumento } from "@lib/personas.display";
import { personasQueryKeys } from "@lib/personas.queries";

const MIN_SEARCH_LENGTH = 2;
const DEBOUNCE_MS = 300;

export default function PersonaSidebar() {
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

  const searchQuery = createQuery(() => {
    const q = debouncedQuery();
    const enabled = q.length >= MIN_SEARCH_LENGTH;

    return {
      queryKey: personasQueryKeys.search(q),
      queryFn: () => searchPersonas({ data: { q } }),
      enabled,
    };
  });

  const isNuevoActive = () => Boolean(matchRoute({ to: "/app/personas/nuevo" }));
  const selectedId = () => {
    const id = params().personaId;
    return id ? Number(id) : null;
  };

  const showHint = () => debouncedQuery().length < MIN_SEARCH_LENGTH;
  const showNoResults = () =>
    debouncedQuery().length >= MIN_SEARCH_LENGTH &&
    !searchQuery.isLoading &&
    searchQuery.data?.length === 0;

  return (
    <aside class="flex w-full flex-col border-base-300 bg-base-100 lg:w-72 lg:shrink-0 lg:border-r">
      <div class="flex flex-col gap-3 border-b border-base-300 p-4">
        <Link
          to="/app/personas/nuevo"
          class={`btn btn-sm w-full ${isNuevoActive() ? "btn-primary" : "btn-outline"}`}
        >
          + Nueva persona
        </Link>

        <label class="form-control w-full">
          <input
            type="search"
            class="input input-sm input-bordered w-full"
            placeholder="Buscar por nombre, documento..."
            value={searchTerm()}
            onInput={(e) => setSearchTerm(e.currentTarget.value)}
          />
        </label>
      </div>

      <div class="flex-1 overflow-y-auto p-2">
        <Show when={showHint()}>
          <p class="p-4 text-sm text-base-content/60">Escribí al menos 2 caracteres para buscar.</p>
        </Show>

        <Show when={!showHint()}>
          <Show
            when={!searchQuery.isLoading}
            fallback={
              <div class="flex justify-center p-4">
                <span class="loading loading-spinner" />
              </div>
            }
          >
            <Show
              when={!showNoResults()}
              fallback={<p class="p-4 text-sm text-base-content/60">Sin resultados.</p>}
            >
              <ul class="menu menu-sm w-full gap-1 p-0">
                <For each={searchQuery.data}>
                  {(persona) => {
                    const isActive = () => selectedId() === persona.idPersona;
                    const documento = formatDocumento(persona);

                    return (
                      <li>
                        <Link
                          to="/app/personas/$personaId"
                          params={{ personaId: String(persona.idPersona) }}
                          class={isActive() ? "active font-medium" : undefined}
                        >
                          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span class="truncate">{formatDenominacion(persona)}</span>
                            <Show when={documento}>
                              <span class="truncate text-xs opacity-70">{documento}</span>
                            </Show>
                          </span>
                        </Link>
                      </li>
                    );
                  }}
                </For>
              </ul>
            </Show>
          </Show>
        </Show>
      </div>
    </aside>
  );
}
