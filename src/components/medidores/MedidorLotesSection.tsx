import { Link } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";

import LoteSearchSelector from "@cmp/medidores/LoteSearchSelector";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import Field from "@cmp/ui/Field";
import { asociarMedidorLote, desasociarMedidorLote } from "@lib/medidores.functions";
import { invalidateMedidoresQueries } from "@lib/medidores.queries";
import {
  emptyAsociarLoteForm,
  parseAsociarLoteForm,
  type AsociarLoteFormData,
} from "@lib/medidores.schemas";

interface AsociacionRow {
  idLoteMedidor: number;
  loteId: number;
  fechaDesde: string;
  fechaHasta: string;
  observaciones: string | null;
  loteCodigo: string;
  loteManzana: string | null;
  loteNumero: string | null;
  barrioNombre: string | null;
  vigente: boolean;
}

interface MedidorLotesSectionProps {
  medidorId: number;
  asociaciones: AsociacionRow[];
  onUpdated: () => Promise<void>;
}

function formatLoteUbicacion(row: AsociacionRow) {
  const parts: string[] = [];
  if (row.barrioNombre) parts.push(row.barrioNombre);
  if (row.loteManzana) parts.push(`Mz. ${row.loteManzana}`);
  if (row.loteNumero) parts.push(`Lt. ${row.loteNumero}`);
  return parts.join(" · ");
}

export default function MedidorLotesSection(props: MedidorLotesSectionProps) {
  const [form, setForm] = createSignal<AsociarLoteFormData>(emptyAsociarLoteForm());
  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [closingId, setClosingId] = createSignal<number | null>(null);

  const loteId = () => {
    const raw = form().loteId.trim();
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  const handleAsociar = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const data = parseAsociarLoteForm(props.medidorId, form());
      await asociarMedidorLote({ data });
      await invalidateMedidoresQueries({
        idMedidor: props.medidorId,
        idLote: data.loteId,
      });
      await props.onUpdated();
      setForm(emptyAsociarLoteForm());
      setSuccess("Lote asociado correctamente.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo asociar el lote.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCerrar = async (idLoteMedidor: number, retirarMedidor: boolean) => {
    setError(null);
    setSuccess(null);
    setClosingId(idLoteMedidor);

    try {
      const result = await desasociarMedidorLote({
        data: { idLoteMedidor, retirarMedidor },
      });
      await invalidateMedidoresQueries({
        idMedidor: props.medidorId,
        idLote: result.loteId,
      });
      await props.onUpdated();
      setSuccess(
        retirarMedidor
          ? "Asociación cerrada y medidor marcado como retirado."
          : "Asociación cerrada correctamente.",
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo cerrar la asociación.");
    } finally {
      setClosingId(null);
    }
  };

  return (
    <div class="flex flex-col gap-6">
      <div>
        <h3 class="text-lg font-semibold">Lotes asociados</h3>
        <p class="text-sm text-base-content/70">
          Historial de vínculos con lotes. Las filas vigentes no tienen fecha de fin.
        </p>
      </div>

      <Alert type="error" message={error() || ""} />
      <Alert type="success" message={success() || ""} />

      <Show
        when={props.asociaciones.length > 0}
        fallback={<p class="text-sm text-base-content/60">Sin asociaciones registradas.</p>}
      >
        <div class="overflow-x-auto rounded-lg border border-base-300">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>Lote</th>
                <th>Ubicación</th>
                <th>Desde</th>
                <th>Hasta</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <For each={props.asociaciones}>
                {(row) => (
                  <tr>
                    <td>
                      <Link
                        to="/app/lotes/$loteId"
                        params={{ loteId: String(row.loteId) }}
                        class="link link-primary"
                      >
                        {row.loteCodigo}
                      </Link>
                    </td>
                    <td class="text-sm">{formatLoteUbicacion(row) || "—"}</td>
                    <td>{row.fechaDesde}</td>
                    <td>{row.fechaHasta || "—"}</td>
                    <td>
                      <span
                        class={`badge badge-sm ${row.vigente ? "badge-success" : "badge-ghost"}`}
                      >
                        {row.vigente ? "Vigente" : "Cerrada"}
                      </span>
                    </td>
                    <td>
                      <Show when={row.vigente}>
                        <div class="flex flex-wrap gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            class="btn-xs"
                            loading={closingId() === row.idLoteMedidor}
                            disabled={closingId() !== null}
                            onClick={() => void handleCerrar(row.idLoteMedidor, false)}
                          >
                            Cerrar
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            class="btn-xs"
                            loading={closingId() === row.idLoteMedidor}
                            disabled={closingId() !== null}
                            onClick={() => void handleCerrar(row.idLoteMedidor, true)}
                          >
                            Retirar
                          </Button>
                        </div>
                      </Show>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>

      <form
        class="flex flex-col gap-4 rounded-lg border border-base-300 bg-base-100 p-4"
        onSubmit={handleAsociar}
      >
        <h4 class="font-medium">Asociar a un lote</h4>

        <LoteSearchSelector
          loteId={loteId()}
          loteLabel={form().loteLabel}
          onSelect={({ idLote, label }) =>
            setForm((current) => ({
              ...current,
              loteId: String(idLote),
              loteLabel: label,
            }))
          }
          onClear={() =>
            setForm((current) => ({
              ...current,
              loteId: "",
              loteLabel: "",
            }))
          }
        />

        <Field
          label="Fecha de instalación"
          type="date"
          value={form().fechaDesde}
          onInput={(fechaDesde) => setForm((current) => ({ ...current, fechaDesde }))}
          required
        />

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Observaciones</legend>
          <textarea
            class="textarea textarea-bordered w-full"
            rows={2}
            value={form().observaciones}
            onInput={(e) =>
              setForm((current) => ({ ...current, observaciones: e.currentTarget.value }))
            }
          />
        </fieldset>

        <div class="flex justify-end">
          <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
            Asociar lote
          </Button>
        </div>
      </form>
    </div>
  );
}
