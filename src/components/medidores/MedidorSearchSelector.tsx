import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";

import { searchMedidores } from "@lib/medidores.functions";
import { medidoresQueryKeys } from "@lib/medidores.queries";

const MIN_SEARCH_LENGTH = 1;
const DEBOUNCE_MS = 300;

function formatMedidorLabel(medidor: {
  numeroSerie: string;
  marca: string | null;
  modelo: string | null;
}) {
  const parts = [medidor.numeroSerie];
  if (medidor.marca) parts.push(medidor.marca);
  if (medidor.modelo) parts.push(medidor.modelo);
  return parts.join(" · ");
}

interface MedidorSearchSelectorProps {
  medidorId: number | null | undefined;
  medidorLabel: string;
  onSelect: (medidor: { idMedidor: number; label: string }) => void;
  onClear: () => void;
}

export default function MedidorSearchSelector(props: MedidorSearchSelectorProps) {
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
      queryKey: medidoresQueryKeys.search(q),
      queryFn: () => searchMedidores({ data: { q } }),
      enabled,
    };
  });

  const handleSelect = (medidor: {
    idMedidor: number;
    numeroSerie: string;
    marca: string | null;
    modelo: string | null;
  }) => {
    props.onSelect({
      idMedidor: medidor.idMedidor,
      label: formatMedidorLabel(medidor),
    });
    setSearchTerm("");
    setIsOpen(false);
  };

  return (
    <div class="flex flex-col gap-2">
      <Show
        when={props.medidorId}
        fallback={
          <div class="relative">
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Medidor</legend>
              <input
                type="search"
                class="input input-bordered w-full"
                placeholder="Buscar por número de serie..."
                value={searchTerm()}
                onFocus={() => setIsOpen(true)}
                onInput={(e) => {
                  setSearchTerm(e.currentTarget.value);
                  setIsOpen(true);
                }}
                onBlur={() => setTimeout(() => setIsOpen(false), 150)}
              />
            </fieldset>

            <Show when={isOpen() && debouncedQuery().length >= MIN_SEARCH_LENGTH}>
              <div class="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-base-300 bg-base-100 shadow-lg">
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
                        {(medidor) => (
                          <li>
                            <button type="button" onMouseDown={() => handleSelect(medidor)}>
                              {formatMedidorLabel(medidor)}
                            </button>
                          </li>
                        )}
                      </For>
                    </ul>
                  </Show>
                </Show>
              </div>
            </Show>
          </div>
        }
      >
        <fieldset class="fieldset">
          <legend class="fieldset-legend">Medidor seleccionado</legend>
          <div class="flex items-center gap-2">
            <span class="flex-1 text-sm">{props.medidorLabel}</span>
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => props.onClear()}>
              Cambiar
            </button>
          </div>
        </fieldset>
      </Show>
    </div>
  );
}
