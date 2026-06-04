import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createSignal, Show } from "solid-js";

import { getCatalogos, createPersonaCompleta } from "@lib/personas.functions";
import { invalidatePersonasQueries, personasQueryKeys } from "@lib/personas.queries";
import { parseCreatePersonaCompletaForm } from "@lib/personas.schemas";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import PersonaFormSection, { type PersonaFormData } from "@cmp/personas/PersonaFormSection";
import DomicilioFormSection, { type DomicilioFormData } from "@cmp/personas/DomicilioFormSection";
import ContactoFormSection, { type ContactoFormData } from "@cmp/personas/ContactoFormSection";

export const Route = createFileRoute("/app/personas/nuevo")({
  component: NuevaPersonaPage,
});

function NuevaPersonaPage() {
  const navigate = useNavigate();

  const catalogosQuery = createQuery(() => ({
    queryKey: personasQueryKeys.catalogos(),
    queryFn: () => getCatalogos(),
    staleTime: 1000 * 60 * 60 * 1,
  }));

  const [persona, setPersona] = createSignal<PersonaFormData>({
    tipoPersona: "F",
    cuitCuil: "",
    condicionIvaId: "",
    tipoDocumentoId: "",
    numeroDocumento: "",
    apellido: "",
    nombre: "",
    razonSocial: "",
    nombreFantasia: "",
    sexo: "",
    fechaNacimientoConstitucion: "",
    jubilado: false,
  });

  const [domicilio, setDomicilio] = createSignal<DomicilioFormData>({
    calleNombreAlternativo: "",
    altura: "",
    piso: "",
    depto: "",
    bloque: "",
    manzana: "",
    lote: "",
    localidadId: "",
    codigoPostal: "",
    tipoDomicilio: "REAL",
    principal: true,
    observaciones: "",
  });

  const [contacto, setContacto] = createSignal<ContactoFormData>({
    tipoContactoId: "",
    valor: "",
    esPrincipal: true,
    recibeNotificaciones: false,
    observaciones: "",
  });

  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = parseCreatePersonaCompletaForm({
        persona: persona(),
        domicilio: domicilio(),
        contacto: contacto(),
      });

      const result = await createPersonaCompleta({ data });
      await invalidatePersonasQueries(result.idPersona);

      void navigate({
        to: "/app/personas/$personaId",
        params: { personaId: String(result.idPersona) },
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al guardar la persona.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-3xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title text-2xl">Alta de persona</h2>

          <Alert type="error" message={error() || ""} />

          <Show
            when={catalogosQuery.data}
            fallback={
              <div class="flex items-center justify-center py-12">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <form class="flex flex-col gap-8" onSubmit={handleSubmit}>
              <PersonaFormSection
                value={persona()}
                onChange={setPersona}
                condicionesIva={catalogosQuery.data!.condicionesIva}
                tiposDocumento={catalogosQuery.data!.tiposDocumento}
              />

              <div class="divider" />

              <DomicilioFormSection
                value={domicilio()}
                onChange={setDomicilio}
                localidades={catalogosQuery.data!.localidades}
              />

              <div class="divider" />

              <ContactoFormSection
                value={contacto()}
                onChange={setContacto}
                tiposContacto={catalogosQuery.data!.tiposContacto}
              />

              <div class="card-actions justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => navigate({ to: "/app/personas" })}
                >
                  Cancelar
                </Button>
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Guardar
                </Button>
              </div>
            </form>
          </Show>
        </div>
      </div>
    </div>
  );
}
