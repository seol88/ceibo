import { Link } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createSignal, For, Show } from "solid-js";

import MedidorSearchSelector from "@cmp/medidores/MedidorSearchSelector";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import Field from "@cmp/ui/Field";
import {
  asociarMedidorLote,
  desasociarMedidorLote,
  getLoteMedidores,
} from "@lib/medidores.functions";
import { invalidateMedidoresQueries, medidoresQueryKeys } from "@lib/medidores.queries";
import {
  emptyAsociarMedidorForm,
  parseAsociarMedidorForm,
  type AsociarMedidorFormData,
} from "@lib/medidores.schemas";

interface LoteMedidoresSectionProps {
  loteId: number;
}

export default function LoteMedidoresSection(props: LoteMedidoresSectionProps) {
  const historialQuery = createQuery(() => ({
    queryKey: medidoresQueryKeys.loteHistorial(props.loteId),
    queryFn: () => getLoteMedidores({ data: { idLote: props.loteId } }),
    enabled: Number.isFinite(props.loteId) && props.loteId > 0,
  }));

  const [form, setForm] = createSignal<AsociarMedidorFormData>(emptyAsociarMedidorForm());
  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [closingId, setClosingId] = createSignal<number | null>(null);

  const medidorId = () => {
    const raw = form().medidorId.trim();
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  const refresh = async () => {
    await historialQuery.refetch();
  };

  const handleAsociar = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const data = parseAsociarMedidorForm(props.loteId, form());
      await asociarMedidorLote({ data });
      await invalidateMedidoresQueries({
        idMedidor: data.medidorId,
        idLote: props.loteId,
      });
      await refresh();
      setForm(emptyAsociarMedidorForm());
      setSuccess("Medidor asociado correctamente.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo asociar el medidor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCerrar = async (
    idLoteMedidor: number,
    medidorIdValue: number,
    retirarMedidor: boolean,
  ) => {
    setError(null);
    setSuccess(null);
    setClosingId(idLoteMedidor);

    try {
      await desasociarMedidorLote({
        data: { idLoteMedidor, retirarMedidor },
      });
      await invalidateMedidoresQueries({
        idMedidor: medidorIdValue,
        idLote: props.loteId,
      });
      await refresh();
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
    <div class="card bg-base-100 shadow">
      <div class="card-body gap-6">
        <div>
          <h3 class="card-title text-lg">Medidores del lote</h3>
          <p class="text-sm text-base-content/70">
            Asociaciones vigentes e historial de medidores vinculados a este lote.
          </p>
        </div>

        <Alert type="error" message={error() || ""} />
        <Alert type="success" message={success() || ""} />

        <Show
          when={!historialQuery.isLoading}
          fallback={
            <div class="flex justify-center p-4">
              <span class="loading loading-spinner" />
            </div>
          }
        >
          <Show
            when={historialQuery.data && historialQuery.data.asociaciones.length > 0}
            fallback={<p class="text-sm text-base-content/60">Sin medidores asociados.</p>}
          >
            <div class="overflow-x-auto rounded-lg border border-base-300">
              <table class="table table-sm">
                <thead>
                  <tr>
                    <th>Serie</th>
                    <th>Marca / modelo</th>
                    <th>Desde</th>
                    <th>Hasta</th>
                    <th>Estado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  <For each={historialQuery.data!.asociaciones}>
                    {(row) => (
                      <tr>
                        <td>
                          <Link
                            to="/app/agua/medidores/$medidorId"
                            params={{ medidorId: String(row.medidorId) }}
                            class="link link-primary"
                          >
                            {row.medidorNumeroSerie}
                          </Link>
                        </td>
                        <td class="text-sm">
                          {[row.medidorMarca, row.medidorModelo].filter(Boolean).join(" · ") || "—"}
                        </td>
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
                                onClick={() =>
                                  void handleCerrar(row.idLoteMedidor, row.medidorId, false)
                                }
                              >
                                Cerrar
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                class="btn-xs"
                                loading={closingId() === row.idLoteMedidor}
                                disabled={closingId() !== null}
                                onClick={() =>
                                  void handleCerrar(row.idLoteMedidor, row.medidorId, true)
                                }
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
        </Show>

        <form
          class="flex flex-col gap-4 rounded-lg border border-base-300 bg-base-200/50 p-4"
          onSubmit={handleAsociar}
        >
          <h4 class="font-medium">Asociar medidor</h4>

          <MedidorSearchSelector
            medidorId={medidorId()}
            medidorLabel={form().medidorLabel}
            onSelect={({ idMedidor, label }) =>
              setForm((current) => ({
                ...current,
                medidorId: String(idMedidor),
                medidorLabel: label,
              }))
            }
            onClear={() =>
              setForm((current) => ({
                ...current,
                medidorId: "",
                medidorLabel: "",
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
              Asociar medidor
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
