import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";

import PersonaSearchSelector from "@cmp/comprobantes/PersonaSearchSelector";
import PeriodoSection from "@cmp/comprobantes/PeriodoSection";
import VencimientosSection from "@cmp/comprobantes/VencimientosSection";
import ConceptosLineasSection from "@cmp/comprobantes/ConceptosLineasSection";
import CuentasTributariasSection from "@cmp/comprobantes/CuentasTributariasSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { generarComprobantes } from "@lib/comprobantes.functions";
import { invalidateComprobantesQueries } from "@lib/comprobantes.queries";
import {
  emptyGenerarComprobanteForm,
  parseGenerarComprobanteForm,
  type GenerarComprobanteFormData,
} from "@lib/comprobantes.schemas";

export const Route = createFileRoute("/app/comprobantes/nuevo")({
  component: NuevoComprobantePage,
});

function NuevoComprobantePage() {
  const [form, setForm] = createSignal<GenerarComprobanteFormData>(emptyGenerarComprobanteForm());
  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const updateForm = (patch: Partial<GenerarComprobanteFormData>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const data = parseGenerarComprobanteForm(form());
      const result = await generarComprobantes({ data });
      await invalidateComprobantesQueries();
      setSuccess(
        result.comprobanteIds.length === 1
          ? `Comprobante #${result.comprobanteIds[0]} generado correctamente.`
          : `Comprobantes #${result.comprobanteIds.join(", ")} generados correctamente.`,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al generar el comprobante.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerarOtro = () => {
    setForm(emptyGenerarComprobanteForm());
    setSuccess(null);
    setError(null);
  };

  return (
    <div class="mx-auto max-w-3xl">
      <div class="card bg-base-100 shadow">
        <div class="card-body gap-6">
          <Alert type="error" message={error() || ""} />
          <Alert type="success" message={success() || ""} />

          <Show when={success()}>
            <div class="flex justify-end">
              <Button type="button" variant="outline" onClick={handleGenerarOtro}>
                Generar otro
              </Button>
            </div>
          </Show>

          <Show when={!success()}>
            <form class="flex flex-col gap-8" onSubmit={handleSubmit}>
              <section class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold">Persona</h3>
                <PersonaSearchSelector
                  personaId={form().personaId}
                  personaLabel={form().personaLabel}
                  onSelect={({ idPersona, label }) =>
                    updateForm({
                      personaId: idPersona,
                      personaLabel: label,
                      cuentasTributarias: [],
                    })
                  }
                  onClear={() =>
                    updateForm({
                      personaId: null,
                      personaLabel: "",
                      cuentasTributarias: [],
                    })
                  }
                />
              </section>

              <section class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold">Periodo</h3>
                <PeriodoSection
                  periodoAnio={form().periodoAnio}
                  periodoCuota={form().periodoCuota}
                  fechaVencimiento1EditadaManualmente={form().fechaVencimiento1EditadaManualmente}
                  onChange={(patch) => updateForm(patch)}
                />
              </section>

              <section class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold">Vencimientos</h3>
                <VencimientosSection
                  fechaVencimiento1={form().fechaVencimiento1}
                  fechaVencimiento2={form().fechaVencimiento2}
                  usarMismaFechaVencimiento2={form().usarMismaFechaVencimiento2}
                  onChange={(patch) => updateForm(patch)}
                />
              </section>

              <section class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold">Conceptos e importes</h3>
                <ConceptosLineasSection
                  lineas={form().lineas}
                  onChange={(lineas) => updateForm({ lineas })}
                />
              </section>

              <section class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold">Cuentas tributarias</h3>
                <CuentasTributariasSection
                  personaId={form().personaId}
                  lineas={form().lineas}
                  cuentasTributarias={form().cuentasTributarias}
                  onChange={(cuentasTributarias) => updateForm({ cuentasTributarias })}
                />
              </section>

              <div class="card-actions justify-end gap-2">
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Generar comprobante
                </Button>
              </div>
            </form>
          </Show>
        </div>
      </div>
    </div>
  );
}
