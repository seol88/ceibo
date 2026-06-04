import { createFileRoute } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, on, Show } from "solid-js";

import ConceptoModal, { type ConceptoListItem } from "@cmp/tributos/ConceptoModal";
import ConceptosTable from "@cmp/tributos/ConceptosTable";
import TributoFormSection from "@cmp/tributos/TributoFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { getTributoWithConceptos, updateTributo } from "@lib/tributos.functions";
import { invalidateTributosQueries, tributosQueryKeys } from "@lib/tributos.queries";
import { parseUpdateTributoForm, type TributoFormData } from "@lib/tributos.schemas";

export const Route = createFileRoute("/app/tributos/$tributoId")({
  component: EditarTributoPage,
});

function EditarTributoPage() {
  const params = Route.useParams();
  const tributoId = () => Number(params().tributoId);

  const tributoQuery = createQuery(() => ({
    queryKey: tributosQueryKeys.detail(tributoId()),
    queryFn: () => getTributoWithConceptos({ data: { idTributo: tributoId() } }),
    enabled: Number.isFinite(tributoId()) && tributoId() > 0,
  }));

  const [form, setForm] = createSignal<TributoFormData>({
    nombre: "",
    abreviatura: "",
    activo: true,
    pagoElectronicoLink: false,
    pagoElectronicoBanelco: false,
  });
  const [initialized, setInitialized] = createSignal(false);

  createEffect(() => {
    const data = tributoQuery.data;
    if (data && !initialized()) {
      setForm({
        nombre: data.tributo.nombre,
        abreviatura: data.tributo.abreviatura,
        activo: data.tributo.activo,
        pagoElectronicoLink: data.tributo.pagoElectronicoLink,
        pagoElectronicoBanelco: data.tributo.pagoElectronicoBanelco,
      });
      setInitialized(true);
    }
  });

  createEffect(
    on(
      () => params().tributoId,
      () => {
        setInitialized(false);
      },
    ),
  );

  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const [modalOpen, setModalOpen] = createSignal(false);
  const [modalMode, setModalMode] = createSignal<"create" | "edit">("create");
  const [editingConcepto, setEditingConcepto] = createSignal<ConceptoListItem | null>(null);

  const openCreateModal = () => {
    setModalMode("create");
    setEditingConcepto(null);
    setModalOpen(true);
  };

  const openEditModal = (concepto: ConceptoListItem) => {
    setModalMode("edit");
    setEditingConcepto(concepto);
    setModalOpen(true);
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const data = parseUpdateTributoForm({
        idTributo: tributoId(),
        ...form(),
      });
      await updateTributo({ data });
      await invalidateTributosQueries(tributoId());
      setSuccess("Tributo actualizado correctamente.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al actualizar el tributo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto flex max-w-4xl flex-col gap-6">
      <Show
        when={!tributoQuery.isLoading && !tributoQuery.isError}
        fallback={
          <Show
            when={tributoQuery.isError}
            fallback={
              <div class="flex justify-center p-8">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Alert type="error" message="No se pudo cargar el tributo." />
          </Show>
        }
      >
        <div class="card bg-base-100 shadow">
          <div class="card-body">
            <h2 class="card-title">Datos del tributo</h2>

            <Alert type="error" message={error() || ""} />
            <Alert type="success" message={success() || ""} />

            <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
              <TributoFormSection value={form()} onChange={setForm} />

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
            <ConceptosTable
              tributoId={tributoId()}
              conceptos={(tributoQuery.data?.conceptos ?? []) as ConceptoListItem[]}
              onEdit={openEditModal}
              onAdd={openCreateModal}
              onError={setError}
            />
          </div>
        </div>

        <ConceptoModal
          open={modalOpen()}
          mode={modalMode()}
          tributoId={tributoId()}
          concepto={editingConcepto()}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setSuccess("Concepto guardado correctamente.");
            setError(null);
          }}
        />
      </Show>
    </div>
  );
}
