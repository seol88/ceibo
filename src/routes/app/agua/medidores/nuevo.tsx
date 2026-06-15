import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createSignal } from "solid-js";

import MedidorFormSection from "@cmp/medidores/MedidorFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { createMedidor } from "@lib/medidores.functions";
import { invalidateMedidoresQueries } from "@lib/medidores.queries";
import {
  emptyCreateMedidorForm,
  parseCreateMedidorForm,
  type CreateMedidorFormData,
} from "@lib/medidores.schemas";

export const Route = createFileRoute("/app/agua/medidores/nuevo")({
  component: NuevoMedidorPage,
});

function NuevoMedidorPage() {
  const navigate = useNavigate();

  const [form, setForm] = createSignal<CreateMedidorFormData>(emptyCreateMedidorForm());
  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = parseCreateMedidorForm(form());
      const result = await createMedidor({ data });
      await invalidateMedidoresQueries();

      void navigate({
        to: "/app/agua/medidores/$medidorId",
        params: { medidorId: String(result.idMedidor) },
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al crear el medidor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-2xl">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <h2 class="card-title">Nuevo medidor</h2>

          <Alert type="error" message={error() || ""} />

          <form class="flex flex-col gap-6" onSubmit={handleSubmit}>
            <MedidorFormSection mode="create" value={form()} onChange={setForm} />

            <div class="card-actions justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate({ to: "/app/agua/medidores" })}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                Crear medidor
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
