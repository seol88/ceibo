import { createFileRoute, Outlet } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/comprobantes")({
  component: ComprobantesLayout,
});

function ComprobantesLayout() {
  return (
    <div class="mx-auto flex h-full min-h-[calc(100vh-4rem)] max-w-4xl flex-col">
      <div class="border-b border-base-300 bg-base-100 px-4 py-4 lg:px-6">
        <h1 class="text-2xl font-bold">Generar comprobante</h1>
        <p class="text-sm text-base-content/70">
          Emití comprobantes de pago para una persona con sus conceptos e importes.
        </p>
      </div>

      <main class="flex-1 overflow-y-auto bg-base-200 p-4 lg:p-6">
        <Outlet />
      </main>
    </div>
  );
}
