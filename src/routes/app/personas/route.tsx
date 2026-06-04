import { createFileRoute, Outlet } from "@tanstack/solid-router";

import PersonaSidebar from "@cmp/personas/PersonaSidebar";

export const Route = createFileRoute("/app/personas")({
  component: PersonasLayout,
});

function PersonasLayout() {
  return (
    <div class="mx-auto flex h-full min-h-[calc(100vh-4rem)] max-w-7xl flex-col">
      <div class="border-b border-base-300 bg-base-100 px-4 py-4 lg:px-6">
        <h1 class="text-2xl font-bold">Personas</h1>
        <p class="text-sm text-base-content/70">
          Buscá personas y administrá sus datos, domicilio y contacto.
        </p>
      </div>

      <div class="flex flex-1 flex-col lg:flex-row">
        <PersonaSidebar />
        <main class="flex-1 overflow-y-auto bg-base-200 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
