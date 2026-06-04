import { For, Show } from "solid-js";

import Button from "@cmp/ui/Button";
import type { ConceptoListItem } from "./ConceptoModal";
import { updateConcepto } from "@lib/tributos.functions";
import { parseUpdateConceptoForm } from "@lib/tributos.schemas";
import { invalidateTributoDetail } from "@lib/tributos.queries";

interface ConceptosTableProps {
  tributoId: number;
  conceptos: ConceptoListItem[];
  onEdit: (concepto: ConceptoListItem) => void;
  onAdd: () => void;
  onError: (message: string) => void;
}

function tipoLabel(tipo: string) {
  return tipo === "CREDITO" ? "Crédito" : "Débito";
}

export default function ConceptosTable(props: ConceptosTableProps) {
  const handleDarDeBaja = async (concepto: ConceptoListItem) => {
    if (concepto.baja) return;

    const confirmed = window.confirm(`¿Dar de baja el concepto "${concepto.nombre}"?`);
    if (!confirmed) return;

    try {
      const data = parseUpdateConceptoForm({
        idConcepto: concepto.idConcepto,
        tributoId: props.tributoId,
        nombre: concepto.nombre,
        abreviatura: concepto.abreviatura ?? "",
        tipoConcepto: concepto.tipoConcepto,
        obligatorioEmision: concepto.obligatorioEmision,
        codigoLink: concepto.codigoLink ?? "",
        cuentaContable: concepto.cuentaContable ?? "",
        baja: true,
      });
      await updateConcepto({ data });
      await invalidateTributoDetail(props.tributoId);
    } catch (err: unknown) {
      props.onError(err instanceof Error ? err.message : "No se pudo dar de baja el concepto.");
    }
  };

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-lg font-semibold">Conceptos</h2>
        <Button type="button" variant="outline" class="btn-sm" onClick={() => props.onAdd()}>
          + Agregar
        </Button>
      </div>

      <Show
        when={props.conceptos.length > 0}
        fallback={<p class="text-sm text-base-content/60">Este tributo no tiene conceptos.</p>}
      >
        <div class="overflow-x-auto">
          <table class="table table-zebra table-sm">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Abreviatura</th>
                <th>Tipo</th>
                <th>Obligatorio</th>
                <th>Cód. Link</th>
                <th>Cuenta contable</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <For each={props.conceptos}>
                {(concepto) => (
                  <tr class={concepto.baja ? "opacity-50" : undefined}>
                    <td>
                      {concepto.nombre}
                      <Show when={concepto.baja}>
                        <span class="badge badge-ghost badge-xs ml-2">Baja</span>
                      </Show>
                    </td>
                    <td>{concepto.abreviatura ?? "—"}</td>
                    <td>{tipoLabel(concepto.tipoConcepto)}</td>
                    <td>{concepto.obligatorioEmision ? "Sí" : "No"}</td>
                    <td>{concepto.codigoLink ?? "—"}</td>
                    <td>{concepto.cuentaContable ?? "—"}</td>
                    <td class="text-right">
                      <div class="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          class="btn-xs"
                          onClick={() => props.onEdit(concepto)}
                        >
                          Editar
                        </Button>
                        <Show when={!concepto.baja}>
                          <Button
                            type="button"
                            variant="ghost"
                            class="btn-xs text-error"
                            onClick={() => void handleDarDeBaja(concepto)}
                          >
                            Dar de baja
                          </Button>
                        </Show>
                      </div>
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
