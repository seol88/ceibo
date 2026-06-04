import { createFileRoute, Outlet } from "@tanstack/solid-router";

import TributoSidebar from "@cmp/tributos/TributoSidebar";

export const Route = createFileRoute("/app/tributos")({
  component: TributosLayout,
});

function TributosLayout() {
  return (
    <div class="mx-auto flex h-full min-h-[calc(100vh-4rem)] max-w-7xl flex-col">
      <div class="border-b border-base-300 bg-base-100 px-4 py-4 lg:px-6">
        <h1 class="text-2xl font-bold">Tributos</h1>
        <p class="text-sm text-base-content/70">Administrá tributos y sus conceptos asociados.</p>
      </div>

      <div class="flex flex-1 flex-col lg:flex-row">
        <TributoSidebar />
        <main class="flex-1 overflow-y-auto bg-base-200 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
