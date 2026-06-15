import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";

import { searchPersonas } from "@lib/personas.functions";
import { formatDenominacion, formatDocumento } from "@lib/personas.display";
import { personasQueryKeys } from "@lib/personas.queries";

const MIN_SEARCH_LENGTH = 2;
const DEBOUNCE_MS = 300;

interface PersonaSearchSelectorProps {
  personaId: number | null | undefined;
  personaLabel: string;
  onSelect: (persona: { idPersona: number; label: string }) => void;
  onClear: () => void;
}

export default function PersonaSearchSelector(props: PersonaSearchSelectorProps) {
  const [searchTerm, setSearchTerm] = createSignal("");
  const [debouncedQuery, setDebouncedQuery] = createSignal("");
  const [isOpen, setIsOpen] = createSignal(false);

  createEffect(() => {
    const term = searchTerm();
    const timer = setTimeout(() => {
      setDebouncedQuery(term.trim());
    }, DEBOUNCE_MS);

    onCleanup(() => clearTimeout(timer));
  });

  const searchQuery = createQuery(() => {
    const q = debouncedQuery();
    const enabled = q.length >= MIN_SEARCH_LENGTH && isOpen();

    return {
      queryKey: personasQueryKeys.search(q),
      queryFn: () => searchPersonas({ data: { q } }),
      enabled,
    };
  });

  const handleSelect = (persona: {
    idPersona: number;
    tipoPersona: string;
    apellido: string | null;
    nombre: string | null;
    razonSocial: string | null;
    numeroDocumento: string | null;
    tipoDocumento: string | null;
  }) => {
    const documento = formatDocumento(persona);
    const label = documento
      ? `${formatDenominacion(persona)} (${documento})`
      : formatDenominacion(persona);

    props.onSelect({ idPersona: persona.idPersona, label });
    setSearchTerm("");
    setIsOpen(false);
  };

  return (
    <div class="flex flex-col gap-2">
      <Show
        when={props.personaId}
        fallback={
          <div class="relative">
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Persona</legend>
              <input
                type="search"
                class="input input-bordered w-full"
                placeholder="Buscar por nombre, documento..."
                value={searchTerm()}
                onFocus={() => setIsOpen(true)}
                onInput={(e) => {
                  setSearchTerm(e.currentTarget.value);
                  setIsOpen(true);
                }}
              />
            </fieldset>

            <Show when={isOpen() && debouncedQuery().length >= MIN_SEARCH_LENGTH}>
              <div class="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-base-300 bg-base-100 shadow-lg">
                <Show
                  when={!searchQuery.isLoading}
                  fallback={
                    <div class="flex justify-center p-4">
                      <span class="loading loading-spinner loading-sm" />
                    </div>
                  }
                >
                  <Show
                    when={searchQuery.data && searchQuery.data.length > 0}
                    fallback={<p class="p-3 text-sm text-base-content/60">Sin resultados.</p>}
                  >
                    <ul class="menu menu-sm p-1">
                      <For each={searchQuery.data}>
                        {(persona) => {
                          const documento = formatDocumento(persona);
                          return (
                            <li>
                              <button
                                type="button"
                                class="flex flex-col items-start gap-0.5"
                                onClick={() => handleSelect(persona)}
                              >
                                <span>{formatDenominacion(persona)}</span>
                                <Show when={documento}>
                                  <span class="text-xs opacity-70">{documento}</span>
                                </Show>
                              </button>
                            </li>
                          );
                        }}
                      </For>
                    </ul>
                  </Show>
                </Show>
              </div>
            </Show>

            <Show
              when={
                isOpen() &&
                debouncedQuery().length > 0 &&
                debouncedQuery().length < MIN_SEARCH_LENGTH
              }
            >
              <p class="mt-1 text-sm text-base-content/60">
                Escribí al menos 2 caracteres para buscar.
              </p>
            </Show>
          </div>
        }
      >
        <div class="flex items-center justify-between gap-3 rounded-lg border border-base-300 bg-base-200/50 px-4 py-3">
          <div>
            <p class="text-sm text-base-content/60">Persona seleccionada</p>
            <p class="font-medium">{props.personaLabel}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" onClick={() => props.onClear()}>
            Cambiar
          </button>
        </div>
      </Show>
    </div>
  );
}
