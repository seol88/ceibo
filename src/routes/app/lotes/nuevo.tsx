import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createSignal, Show } from "solid-js";

import LoteFormSection from "@cmp/lotes/LoteFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { createLote, getLotesCatalogos } from "@lib/lotes.functions";
import { invalidateLotesQueries, lotesQueryKeys } from "@lib/lotes.queries";
import { emptyLoteForm, parseCreateLoteForm, type LoteFormData } from "@lib/lotes.schemas";

export const Route = createFileRoute("/app/lotes/nuevo")({
  component: NuevoLotePage,
});

function NuevoLotePage() {
  const navigate = useNavigate();

  const catalogosQuery = createQuery(() => ({
    queryKey: lotesQueryKeys.catalogos(),
    queryFn: () => getLotesCatalogos(),
    staleTime: 1000 * 60 * 60,
  }));

  const [form, setForm] = createSignal<LoteFormData>(emptyLoteForm());
  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = parseCreateLoteForm(form());
      const result = await createLote({ data });
      await invalidateLotesQueries();

      void navigate({
        to: "/app/lotes/$loteId",
        params: { loteId: String(result.idLote) },
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al crear el lote.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-2xl">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <h2 class="card-title">Nuevo lote</h2>

          <Alert type="error" message={error() || ""} />

          <Show
            when={catalogosQuery.data}
            fallback={
              <div class="flex justify-center p-8">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
              <LoteFormSection
                value={form()}
                onChange={setForm}
                barrios={catalogosQuery.data!.barrios}
              />

              <div class="card-actions justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => navigate({ to: "/app/lotes" })}
                >
                  Cancelar
                </Button>
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Crear lote
                </Button>
              </div>
            </form>
          </Show>
        </div>
      </div>
    </div>
  );
}
