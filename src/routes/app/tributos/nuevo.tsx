import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal } from "solid-js";

import TributoFormSection from "@cmp/tributos/TributoFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { createTributo } from "@lib/tributos.functions";
import { invalidateTributosQueries } from "@lib/tributos.queries";
import {
  emptyTributoForm,
  parseCreateTributoForm,
  type TributoFormData,
} from "@lib/tributos.schemas";

export const Route = createFileRoute("/app/tributos/nuevo")({
  component: NuevoTributoPage,
});

function NuevoTributoPage() {
  const navigate = useNavigate();

  const [form, setForm] = createSignal<TributoFormData>(emptyTributoForm());
  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = parseCreateTributoForm(form());
      const result = await createTributo({ data });
      await invalidateTributosQueries();

      void navigate({
        to: "/app/tributos/$tributoId",
        params: { tributoId: String(result.idTributo) },
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al crear el tributo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-2xl">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <h2 class="card-title">Nuevo tributo</h2>

          <Alert type="error" message={error() || ""} />

          <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
            <TributoFormSection value={form()} onChange={setForm} />

            <div class="card-actions justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate({ to: "/app/tributos" })}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                Crear tributo
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
