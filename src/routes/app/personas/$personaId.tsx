import { createFileRoute } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, on, Show } from "solid-js";

import PersonaFormSection, { type PersonaFormData } from "@cmp/personas/PersonaFormSection";
import DomicilioFormSection, { type DomicilioFormData } from "@cmp/personas/DomicilioFormSection";
import ContactoFormSection, { type ContactoFormData } from "@cmp/personas/ContactoFormSection";
import Alert from "@cmp/ui/Alert";
import Button from "@cmp/ui/Button";
import { getCatalogos, getPersonaCompleta, updatePersonaCompleta } from "@lib/personas.functions";
import { invalidatePersonasQueries, personasQueryKeys } from "@lib/personas.queries";
import { parseUpdatePersonaCompletaForm } from "@lib/personas.schemas";

export const Route = createFileRoute("/app/personas/$personaId")({
  component: EditarPersonaPage,
});

function emptyPersonaForm(): PersonaFormData {
  return {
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
  };
}

function emptyDomicilioForm(): DomicilioFormData {
  return {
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
  };
}

function emptyContactoForm(): ContactoFormData {
  return {
    tipoContactoId: "",
    valor: "",
    esPrincipal: true,
    recibeNotificaciones: false,
    observaciones: "",
  };
}

function EditarPersonaPage() {
  const params = Route.useParams();
  const personaId = () => Number(params().personaId);

  const catalogosQuery = createQuery(() => ({
    queryKey: personasQueryKeys.catalogos(),
    queryFn: () => getCatalogos(),
    staleTime: 1000 * 60 * 60,
  }));

  const personaQuery = createQuery(() => ({
    queryKey: personasQueryKeys.detail(personaId()),
    queryFn: () => getPersonaCompleta({ data: { idPersona: personaId() } }),
    enabled: Number.isFinite(personaId()) && personaId() > 0,
  }));

  const [persona, setPersona] = createSignal<PersonaFormData>(emptyPersonaForm());
  const [domicilio, setDomicilio] = createSignal<DomicilioFormData>(emptyDomicilioForm());
  const [contacto, setContacto] = createSignal<ContactoFormData>(emptyContactoForm());
  const [initialized, setInitialized] = createSignal(false);

  createEffect(() => {
    const data = personaQuery.data;
    if (data && !initialized()) {
      const p = data.persona;
      setPersona({
        tipoPersona: p.tipoPersona as "F" | "J",
        cuitCuil: p.cuitCuil ?? "",
        condicionIvaId: p.condicionIvaId,
        tipoDocumentoId: p.tipoDocumentoId ?? "",
        numeroDocumento: p.numeroDocumento ?? "",
        apellido: p.apellido ?? "",
        nombre: p.nombre ?? "",
        razonSocial: p.razonSocial ?? "",
        nombreFantasia: p.nombreFantasia ?? "",
        sexo: (p.sexo as PersonaFormData["sexo"]) ?? "",
        fechaNacimientoConstitucion: p.fechaNacimientoConstitucion ?? "",
        jubilado: p.jubilado,
      });

      if (data.domicilio) {
        const d = data.domicilio;
        setDomicilio({
          calleNombreAlternativo: d.calleNombreAlternativo ?? "",
          altura: d.altura != null ? String(d.altura) : "",
          piso: d.piso ?? "",
          depto: d.depto ?? "",
          bloque: d.bloque ?? "",
          manzana: d.manzana ?? "",
          lote: d.lote ?? "",
          localidadId: d.localidadId,
          codigoPostal: d.codigoPostal,
          tipoDomicilio: d.tipoDomicilio as DomicilioFormData["tipoDomicilio"],
          principal: d.principal,
          observaciones: d.observaciones ?? "",
        });
      } else {
        setDomicilio(emptyDomicilioForm());
      }

      if (data.contacto) {
        const c = data.contacto;
        setContacto({
          tipoContactoId: c.tipoContactoId,
          valor: c.valor,
          esPrincipal: c.esPrincipal,
          recibeNotificaciones: c.recibeNotificaciones,
          observaciones: c.observaciones ?? "",
        });
      } else {
        setContacto(emptyContactoForm());
      }

      setInitialized(true);
    }
  });

  createEffect(
    on(
      () => params().personaId,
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
      const data = parseUpdatePersonaCompletaForm({
        idPersona: personaId(),
        persona: persona(),
        domicilio: domicilio(),
        contacto: contacto(),
      });

      await updatePersonaCompleta({ data });
      await invalidatePersonasQueries(personaId());
      setSuccess("Persona actualizada correctamente.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al actualizar la persona.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="mx-auto max-w-3xl">
      <Show
        when={!personaQuery.isLoading && !personaQuery.isError && catalogosQuery.data}
        fallback={
          <Show
            when={personaQuery.isError}
            fallback={
              <div class="flex justify-center p-8">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Alert type="error" message="No se pudo cargar la persona." />
          </Show>
        }
      >
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h2 class="card-title text-2xl">Datos de la persona</h2>

            <Alert type="error" message={error() || ""} />
            <Alert type="success" message={success() || ""} />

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

              <div class="card-actions justify-end">
                <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
                  Guardar
                </Button>
              </div>
            </form>
          </div>
        </div>
      </Show>
    </div>
  );
}
