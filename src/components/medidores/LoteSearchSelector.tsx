import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";

import { searchLotes } from "@lib/lotes.functions";
import { lotesQueryKeys } from "@lib/lotes.queries";

const MIN_SEARCH_LENGTH = 1;
const DEBOUNCE_MS = 300;

function formatLoteLabel(lote: {
  codigo: string;
  manzana: string | null;
  lote: string | null;
  barrioNombre: string | null;
}) {
  const parts = [lote.codigo];
  if (lote.barrioNombre) parts.push(lote.barrioNombre);
  if (lote.manzana) parts.push(`Mz. ${lote.manzana}`);
  if (lote.lote) parts.push(`Lt. ${lote.lote}`);
  return parts.join(" · ");
}

interface LoteSearchSelectorProps {
  loteId: number | null | undefined;
  loteLabel: string;
  onSelect: (lote: { idLote: number; label: string }) => void;
  onClear: () => void;
}

export default function LoteSearchSelector(props: LoteSearchSelectorProps) {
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
      queryKey: lotesQueryKeys.search(q),
      queryFn: () => searchLotes({ data: { q } }),
      enabled,
    };
  });

  const handleSelect = (lote: {
    idLote: number;
    codigo: string;
    manzana: string | null;
    lote: string | null;
    barrioNombre: string | null;
  }) => {
    props.onSelect({
      idLote: lote.idLote,
      label: formatLoteLabel(lote),
    });
    setSearchTerm("");
    setIsOpen(false);
  };

  return (
    <div class="flex flex-col gap-2">
      <Show
        when={props.loteId}
        fallback={
          <div class="relative">
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Lote</legend>
              <input
                type="search"
                class="input input-bordered w-full"
                placeholder="Buscar por código o ubicación..."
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
                        {(lote) => (
                          <li>
                            <button type="button" onMouseDown={() => handleSelect(lote)}>
                              {formatLoteLabel(lote)}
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
          <legend class="fieldset-legend">Lote seleccionado</legend>
          <div class="flex items-center gap-2">
            <span class="flex-1 text-sm">{props.loteLabel}</span>
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => props.onClear()}>
              Cambiar
            </button>
          </div>
        </fieldset>
      </Show>
    </div>
  );
}
