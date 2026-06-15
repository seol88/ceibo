import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, Show } from "solid-js";

import Select from "@cmp/ui/Select";
import Button from "@cmp/ui/Button";
import { getConceptosParaEmision } from "@lib/comprobantes.functions";
import { comprobantesQueryKeys } from "@lib/comprobantes.queries";
import { getTributosList } from "@lib/tributos.functions";
import { tributosQueryKeys } from "@lib/tributos.queries";
import type { ComprobanteLineaFormData } from "@lib/comprobantes.schemas";

interface ConceptosLineasSectionProps {
  lineas: ComprobanteLineaFormData[];
  onChange: (lineas: ComprobanteLineaFormData[]) => void;
}

export default function ConceptosLineasSection(props: ConceptosLineasSectionProps) {
  const [filtroTributoId, setFiltroTributoId] = createSignal<string>("");
  const [conceptoSeleccionado, setConceptoSeleccionado] = createSignal<string>("");
  const [importeNuevo, setImporteNuevo] = createSignal("");

  const tributosQuery = createQuery(() => ({
    queryKey: tributosQueryKeys.list(),
    queryFn: () => getTributosList(),
  }));

  const conceptosQuery = createQuery(() => {
    const tributoId = filtroTributoId() ? Number(filtroTributoId()) : undefined;
    return {
      queryKey: comprobantesQueryKeys.conceptos(tributoId),
      queryFn: () => getConceptosParaEmision({ data: { tributoId } }),
      placeholderData: (previousData) => previousData,
    };
  });

  createEffect(() => {
    filtroTributoId();
    setConceptoSeleccionado("");
  });

  const tributos = () => {
    if (tributosQuery.isPending) return [];
    return tributosQuery.data ?? [];
  };

  const conceptos = () => {
    if (conceptosQuery.isPending) return [];
    return conceptosQuery.data ?? [];
  };

  const conceptosDisponibles = () => {
    const usados = new Set(props.lineas.map((l) => l.conceptoId));
    return conceptos().filter((c) => !usados.has(c.idConcepto));
  };

  const handleAgregar = () => {
    const conceptoId = Number(conceptoSeleccionado());
    const importe = Number(importeNuevo());

    if (!conceptoId || !Number.isFinite(importe) || importe < 0) {
      return;
    }

    const concepto = conceptos().find((c) => c.idConcepto === conceptoId);
    if (!concepto) return;

    props.onChange([
      ...props.lineas,
      {
        conceptoId: concepto.idConcepto,
        importeNominal: importe,
        tributoId: concepto.tributoId,
        tributoNombre: concepto.tributoNombre,
        conceptoNombre: concepto.nombre,
      },
    ]);

    setConceptoSeleccionado("");
    setImporteNuevo("");
  };

  const handleQuitar = (conceptoId: number) => {
    props.onChange(props.lineas.filter((l) => l.conceptoId !== conceptoId));
  };

  const handleImporteChange = (conceptoId: number, value: string) => {
    props.onChange(
      props.lineas.map((l) => (l.conceptoId === conceptoId ? { ...l, importeNominal: value } : l)),
    );
  };

  const queriesReady = () => !tributosQuery.isPending && !conceptosQuery.isPending;

  return (
    <div class="flex flex-col gap-4">
      <Show
        when={queriesReady()}
        fallback={
          <div class="flex justify-center py-6">
            <span class="loading loading-spinner loading-md" />
          </div>
        }
      >
        <div class="grid gap-4 sm:grid-cols-3">
          <Select
            label="Filtrar por tributo"
            value={filtroTributoId()}
            placeholder="Todos los tributos"
            options={tributos().map((t) => ({
              value: t.idTributo,
              label: t.nombre,
            }))}
            onChange={setFiltroTributoId}
          />

          <Select
            label="Concepto"
            value={conceptoSeleccionado()}
            placeholder="Seleccionar concepto"
            options={conceptosDisponibles().map((c) => ({
              value: c.idConcepto,
              label: `${c.tributoAbreviatura} — ${c.nombre}`,
            }))}
            onChange={setConceptoSeleccionado}
          />

          <fieldset class="fieldset">
            <legend class="fieldset-legend">Importe</legend>
            <div class="flex gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                class="input input-bordered w-full"
                placeholder="0.00"
                value={importeNuevo()}
                onInput={(e) => setImporteNuevo(e.currentTarget.value)}
              />
              <Button type="button" variant="outline" onClick={handleAgregar}>
                Agregar
              </Button>
            </div>
          </fieldset>
        </div>
      </Show>

      <Show
        when={props.lineas.length > 0}
        fallback={
          <p class="text-sm text-base-content/60">Agregá al menos un concepto con su importe.</p>
        }
      >
        <div class="overflow-x-auto">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>Tributo</th>
                <th>Concepto</th>
                <th class="text-right">Importe</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <For each={props.lineas}>
                {(linea) => (
                  <tr>
                    <td>{linea.tributoNombre}</td>
                    <td>{linea.conceptoNombre}</td>
                    <td class="text-right">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        class="input input-bordered input-sm w-32 text-right"
                        value={linea.importeNominal}
                        onInput={(e) =>
                          handleImporteChange(linea.conceptoId, e.currentTarget.value)
                        }
                      />
                    </td>
                    <td class="text-right">
                      <button
                        type="button"
                        class="btn btn-ghost btn-xs text-error"
                        onClick={() => handleQuitar(linea.conceptoId)}
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </div>
  );
}
