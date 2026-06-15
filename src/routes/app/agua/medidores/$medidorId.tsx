import { createFileRoute } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, on, Show } from "solid-js";

import MedidorFormSection from "@cmp/medidores/MedidorFormSection";
import MedidorLotesSection from "@cmp/medidores/MedidorLotesSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { getMedidor, updateMedidor } from "@lib/medidores.functions";
import { invalidateMedidoresQueries, medidoresQueryKeys } from "@lib/medidores.queries";
import { parseUpdateMedidorForm, type MedidorFormData } from "@lib/medidores.schemas";

export const Route = createFileRoute("/app/agua/medidores/$medidorId")({
  component: EditarMedidorPage,
});

function EditarMedidorPage() {
  const params = Route.useParams();
  const medidorId = () => Number(params().medidorId);

  const medidorQuery = createQuery(() => ({
    queryKey: medidoresQueryKeys.detail(medidorId()),
    queryFn: () => getMedidor({ data: { idMedidor: medidorId() } }),
    enabled: Number.isFinite(medidorId()) && medidorId() > 0,
  }));

  const [form, setForm] = createSignal<MedidorFormData>({
    numeroSerie: "",
    marca: "",
    modelo: "",
    estado: "EN_STOCK",
    observaciones: "",
  });
  const [initialized, setInitialized] = createSignal(false);

  createEffect(() => {
    const data = medidorQuery.data;
    if (data && !initialized()) {
      setForm({
        numeroSerie: data.numeroSerie,
        marca: data.marca ?? "",
        modelo: data.modelo ?? "",
        estado: data.estado as MedidorFormData["estado"],
        observaciones: data.observaciones ?? "",
      });
      setInitialized(true);
    }
  });

  createEffect(
    on(
      () => params().medidorId,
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
      const data = parseUpdateMedidorForm({
        idMedidor: medidorId(),
        ...form(),
      });
      await updateMedidor({ data });
      await invalidateMedidoresQueries({ idMedidor: medidorId() });
      await medidorQuery.refetch();
      setSuccess("Medidor actualizado correctamente.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al actualizar el medidor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto flex max-w-3xl flex-col gap-6">
      <Show
        when={!medidorQuery.isLoading && !medidorQuery.isError && medidorQuery.data}
        fallback={
          <Show
            when={medidorQuery.isError}
            fallback={
              <div class="flex justify-center p-8">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Alert type="error" message="No se pudo cargar el medidor." />
          </Show>
        }
      >
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <h2 class="card-title">Editar medidor</h2>

            <Alert type="error" message={error() || ""} />
            <Alert type="success" message={success() || ""} />

            <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
              <MedidorFormSection
                mode="edit"
                value={form()}
                onChange={setForm}
                fechaInstalacion={medidorQuery.data!.fechaInstalacion}
                fechaRetiro={medidorQuery.data!.fechaRetiro}
              />

              <div class="card-actions justify-end">
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Guardar
                </Button>
              </div>
            </form>
          </div>
        </div>

        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <MedidorLotesSection
              medidorId={medidorId()}
              asociaciones={medidorQuery.data!.asociaciones}
              onUpdated={async () => {
                await medidorQuery.refetch();
              }}
            />
          </div>
        </div>
      </Show>
    </div>
  );
}
