import { createFileRoute } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, on, Show } from "solid-js";

import LoteFormSection from "@cmp/lotes/LoteFormSection";
import LoteMedidoresSection from "@cmp/lotes/LoteMedidoresSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { formatDomicilioLabel } from "@lib/domicilios.display";
import { getLote, getLotesCatalogos, updateLote } from "@lib/lotes.functions";
import { invalidateLotesQueries, lotesQueryKeys } from "@lib/lotes.queries";
import { parseUpdateLoteForm, type LoteFormData } from "@lib/lotes.schemas";

export const Route = createFileRoute("/app/lotes/$loteId")({
  component: EditarLotePage,
});

function EditarLotePage() {
  const params = Route.useParams();
  const loteId = () => Number(params().loteId);

  const loteQuery = createQuery(() => ({
    queryKey: lotesQueryKeys.detail(loteId()),
    queryFn: () => getLote({ data: { idLote: loteId() } }),
    enabled: Number.isFinite(loteId()) && loteId() > 0,
  }));

  const catalogosQuery = createQuery(() => ({
    queryKey: lotesQueryKeys.catalogos(),
    queryFn: () => getLotesCatalogos(),
    staleTime: 1000 * 60 * 60,
  }));

  const [form, setForm] = createSignal<LoteFormData>({
    codigo: "",
    barrioId: "",
    manzana: "",
    lote: "",
    domicilioId: "",
    domicilioLabel: "",
    estado: "ACTIVO",
    observaciones: "",
  });
  const [initialized, setInitialized] = createSignal(false);

  createEffect(() => {
    const data = loteQuery.data;
    if (data && !initialized()) {
      setForm({
        codigo: data.codigo,
        barrioId: data.barrioId ? String(data.barrioId) : "",
        manzana: data.manzana ?? "",
        lote: data.lote ?? "",
        domicilioId: data.domicilioId ? String(data.domicilioId) : "",
        domicilioLabel: data.domicilioId
          ? formatDomicilioLabel({
              calleNombreAlternativo: data.domicilioCalle,
              calleOficial: data.domicilioCalleOficial,
              altura: data.domicilioAltura,
              piso: data.domicilioPiso,
              depto: data.domicilioDepto,
              manzana: data.domicilioManzana,
              lote: data.domicilioLote,
              codigoPostal: data.domicilioCodigoPostal,
              localidadNombre: data.domicilioLocalidad,
            })
          : "",
        estado: data.estado as LoteFormData["estado"],
        observaciones: data.observaciones ?? "",
      });
      setInitialized(true);
    }
  });

  createEffect(
    on(
      () => params().loteId,
      () => {
        setInitialized(false);
      },
    ),
  );

  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const data = parseUpdateLoteForm({
        idLote: loteId(),
        ...form(),
      });
      await updateLote({ data });
      await invalidateLotesQueries(loteId());
      setSuccess("Lote actualizado correctamente.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al actualizar el lote.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto flex max-w-3xl flex-col gap-6">
      <Show
        when={!loteQuery.isLoading && !loteQuery.isError && catalogosQuery.data}
        fallback={
          <Show
            when={loteQuery.isError}
            fallback={
              <div class="flex justify-center p-8">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Alert type="error" message="No se pudo cargar el lote." />
          </Show>
        }
      >
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <h2 class="card-title">Editar lote</h2>

            <Alert type="error" message={error() || ""} />
            <Alert type="success" message={success() || ""} />

            <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
              <LoteFormSection
                value={form()}
                onChange={setForm}
                barrios={catalogosQuery.data!.barrios}
              />

              <div class="card-actions justify-end">
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Guardar
                </Button>
              </div>
            </form>
          </div>
        </div>

        <LoteMedidoresSection loteId={loteId()} />
      </Show>
    </div>
  );
}
