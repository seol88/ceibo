import { createFileRoute, Outlet, redirect } from "@tanstack/solid-router";

import UsuarioSidebar from "@cmp/usuarios/UsuarioSidebar";
import { getSession } from "@lib/auth.functions";

export const Route = createFileRoute("/app/usuarios")({
  beforeLoad: async () => {
    const session = await getSession();

    if (session?.user?.role !== "admin") {
      throw redirect({ to: "/app" });
    }
  },
  component: UsuariosLayout,
});

function UsuariosLayout() {
  return (
    <div class="mx-auto flex h-full min-h-[calc(100vh-4rem)] max-w-7xl flex-col">
      <div class="border-b border-base-300 bg-base-100 px-4 py-4 lg:px-6">
        <h1 class="text-2xl font-bold">Usuarios</h1>
        <p class="text-sm text-base-content/70">
          Administrá cuentas de acceso, roles y suspensiones.
        </p>
      </div>

      <div class="flex flex-1 flex-col lg:flex-row">
        <UsuarioSidebar />
        <main class="flex-1 overflow-y-auto bg-base-200 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
