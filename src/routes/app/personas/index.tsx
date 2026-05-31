import { createFileRoute, Link, useNavigate } from "@tanstack/solid-router";
import { createQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import Button from "@cmp/ui/Button";
import { getPersonasPaginated } from "@lib/personas.functions";
import { DEFAULT_PAGE_SIZE, parseInput, personasListSearchSchema } from "@lib/personas.schemas";

export const Route = createFileRoute("/app/personas/")({
  validateSearch: (search) => parseInput(personasListSearchSchema, search),
  component: PersonasListPage,
});

type PersonaListItem = Awaited<ReturnType<typeof getPersonasPaginated>>["items"][number];

function formatDenominacion(persona: PersonaListItem) {
  if (persona.tipoPersona === "J") {
    return persona.razonSocial ?? "—";
  }

  const partes = [persona.apellido, persona.nombre].filter(Boolean);
  return partes.length > 0 ? partes.join(", ") : "—";
}

function formatDocumento(persona: PersonaListItem) {
  if (!persona.numeroDocumento) {
    return "—";
  }

  return persona.tipoDocumento
    ? `${persona.tipoDocumento} ${persona.numeroDocumento}`
    : persona.numeroDocumento;
}

function PersonasListPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const personasQuery = createQuery(() => ({
    queryKey: ["personas", search().page],
    queryFn: () =>
      getPersonasPaginated({
        data: { page: search().page, pageSize: DEFAULT_PAGE_SIZE },
      }),
  }));

  const goToPage = (page: number) => {
    void navigate({ to: "/app/personas", search: { page } });
  };

  const pageNumbers = (page: number, totalPages: number) => {
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    const pages: number[] = [];

    for (let current = start; current <= end; current += 1) {
      pages.push(current);
    }

    return pages;
  };

  return (
    <div class="mx-auto max-w-6xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body gap-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 class="card-title text-2xl">Personas</h1>
              <Show when={personasQuery.data}>
                {(data) => (
                  <p class="text-sm text-base-content/70">
                    {data().total}{" "}
                    {data().total === 1 ? "persona registrada" : "personas registradas"}
                  </p>
                )}
              </Show>
            </div>
            <Link to="/app/personas/nuevo" class="btn btn-primary">
              Nueva persona
            </Link>
          </div>

          <Show
            when={!personasQuery.isLoading}
            fallback={
              <div class="flex items-center justify-center py-12">
                <span class="loading loading-spinner loading-lg" />
              </div>
            }
          >
            <Show
              when={personasQuery.data}
              fallback={
                <div class="flex flex-col items-center gap-4 py-12 text-center">
                  <p class="text-base-content/70">No hay personas registradas.</p>
                  <Link to="/app/personas/nuevo" class="btn btn-primary btn-sm">
                    Crear la primera persona
                  </Link>
                </div>
              }
            >
              {(result) => {
                const data = result();

                return (
                  <Show
                    when={data.items.length > 0}
                    fallback={
                      <div class="flex flex-col items-center gap-4 py-12 text-center">
                        <p class="text-base-content/70">No hay personas registradas.</p>
                        <Link to="/app/personas/nuevo" class="btn btn-primary btn-sm">
                          Crear la primera persona
                        </Link>
                      </div>
                    }
                  >
                    <>
                      <div class="overflow-x-auto">
                        <table class="table table-zebra">
                          <thead>
                            <tr>
                              <th>Tipo</th>
                              <th>Denominación</th>
                              <th>CUIT/CUIL</th>
                              <th>Documento</th>
                              <th>Condición IVA</th>
                            </tr>
                          </thead>
                          <tbody>
                            <For each={data.items}>
                              {(persona) => (
                                <tr>
                                  <td>
                                    <span class="badge badge-ghost">
                                      {persona.tipoPersona === "F" ? "Física" : "Jurídica"}
                                    </span>
                                  </td>
                                  <td>
                                    <div class="font-medium">{formatDenominacion(persona)}</div>
                                    <Show when={persona.nombreFantasia}>
                                      <div class="text-sm text-base-content/60">
                                        {persona.nombreFantasia}
                                      </div>
                                    </Show>
                                  </td>
                                  <td>{persona.cuitCuil ?? "—"}</td>
                                  <td>{formatDocumento(persona)}</td>
                                  <td>{persona.condicionIva}</td>
                                </tr>
                              )}
                            </For>
                          </tbody>
                        </table>
                      </div>

                      <Show when={data.totalPages > 1}>
                        <div class="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                          <p class="text-sm text-base-content/70">
                            Página {data.page} de {data.totalPages}
                          </p>
                          <div class="join">
                            <Button
                              variant="outline"
                              class="join-item btn-sm"
                              disabled={data.page <= 1}
                              onClick={() => goToPage(data.page - 1)}
                            >
                              Anterior
                            </Button>
                            <For each={pageNumbers(data.page, data.totalPages)}>
                              {(pageNumber) => (
                                <button
                                  type="button"
                                  class={`join-item btn btn-sm ${pageNumber === data.page ? "btn-active" : ""}`}
                                  onClick={() => goToPage(pageNumber)}
                                >
                                  {pageNumber}
                                </button>
                              )}
                            </For>
                            <Button
                              variant="outline"
                              class="join-item btn-sm"
                              disabled={data.page >= data.totalPages}
                              onClick={() => goToPage(data.page + 1)}
                            >
                              Siguiente
                            </Button>
                          </div>
                        </div>
                      </Show>
                    </>
                  </Show>
                );
              }}
            </Show>
          </Show>

          <Show when={personasQuery.isError}>
            <div role="alert" class="alert alert-error">
              <span>No se pudo cargar el listado de personas.</span>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}
