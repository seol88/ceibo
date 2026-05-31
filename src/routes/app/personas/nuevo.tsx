import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createSignal, Show } from "solid-js";

import { getCatalogos, createPersonaCompleta } from "../../../lib/personas.functions";
import Alert from "../../../components/ui/Alert";
import Button from "../../../components/ui/Button";
import PersonaFormSection, {
  type PersonaFormData,
} from "../../../components/personas/PersonaFormSection";
import DomicilioFormSection, {
  type DomicilioFormData,
} from "../../../components/personas/DomicilioFormSection";
import ContactoFormSection, {
  type ContactoFormData,
} from "../../../components/personas/ContactoFormSection";

export const Route = createFileRoute("/app/personas/nuevo")({
  component: NuevaPersonaPage,
});

function NuevaPersonaPage() {
  const navigate = useNavigate();

  const catalogosQuery = createQuery(() => ({
    queryKey: ["catalogos"],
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
  const [success, setSuccess] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const p = persona();
      const d = domicilio();
      const c = contacto();

      if (!p.condicionIvaId) {
        throw new Error("La condición frente al IVA es obligatoria");
      }

      await createPersonaCompleta({
        data: {
          persona: {
            ...p,
            condicionIvaId: Number(p.condicionIvaId),
            tipoDocumentoId: p.tipoDocumentoId ? Number(p.tipoDocumentoId) : undefined,
          },
          domicilio: {
            ...d,
            localidadId: Number(d.localidadId),
          },
          contacto: c.valor
            ? {
                ...c,
                tipoContactoId: Number(c.tipoContactoId),
              }
            : undefined,
        },
      });

      setSuccess("Persona creada correctamente.");
      setTimeout(() => {
        void navigate({ to: "/app" });
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Ocurrió un error al guardar la persona.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-3xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h1 class="card-title text-2xl">Alta de persona</h1>

          <Alert type="error" message={error() || ""} />
          <Alert type="success" message={success() || ""} />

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
                <Button type="button" variant="ghost" onClick={() => navigate({ to: "/app" })}>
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
