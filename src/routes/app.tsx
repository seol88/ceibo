import { createFileRoute, Link, Outlet, redirect } from "@tanstack/solid-router";
import { QueryClientProvider } from "@tanstack/solid-query";
import { For } from "solid-js";

import { authClient } from "../lib/auth-client";
import { getSession } from "../lib/auth.functions";
import { queryClient } from "../lib/query-client";

const SESSION_STALE_TIME_MS = 1000 * 60 * 60 * 5;

export const Route = createFileRoute("/app")({
  staleTime: SESSION_STALE_TIME_MS,
  beforeLoad: async ({ location }) => {
    const session = await getSession();

    if (!session) {
      throw redirect({
        to: "/login",
        search: { redirect: location.href },
      });
    }

    return { user: session.user };
  },
  component: AppLayout,
});

const DRAWER_ID = "app-drawer";

const navItems = [
  { to: "/app", label: "Inicio", exact: true, adminOnly: false },
  { to: "/app/personas", label: "Personas", adminOnly: false },
  { to: "/app/personas/nuevo", label: "Alta de persona", adminOnly: false },
  { to: "/app/tributos", label: "Tributos", adminOnly: false },
  { to: "/app/usuarios", label: "Usuarios", adminOnly: true },
  { to: "/app/usuarios/nuevo", label: "Alta de usuario", adminOnly: true },
];

function closeDrawer() {
  const el = document.getElementById(DRAWER_ID) as HTMLInputElement | null;
  if (el) el.checked = false;
}

function AppLayout() {
  const context = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <div class="drawer lg:drawer-open min-h-screen bg-base-200">
        <input id={DRAWER_ID} type="checkbox" class="drawer-toggle" />

        <div class="drawer-content flex flex-col">
          <header class="navbar bg-base-100 shadow">
            <div class="flex-none lg:hidden">
              <label for={DRAWER_ID} class="btn btn-square btn-ghost" aria-label="Abrir menú">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  class="inline-block h-6 w-6 stroke-current"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </label>
            </div>
            <div class="flex-1">
              <a href="/app" class="btn btn-ghost text-xl">
                Ceibo
              </a>
            </div>
            <div class="flex-none gap-2">
              <span class="text-sm hidden sm:inline">{context().user.email}</span>
              <button
                type="button"
                class="btn btn-sm btn-outline"
                onClick={() => {
                  void authClient.signOut({
                    fetchOptions: {
                      onSuccess: () => {
                        window.location.href = "/";
                      },
                    },
                  });
                }}
              >
                Cerrar sesión
              </button>
            </div>
          </header>

          <main class="flex-1 p-4 sm:p-8">
            <Outlet />
          </main>
        </div>

        <div class="drawer-side z-40">
          <label for={DRAWER_ID} aria-label="close sidebar" class="drawer-overlay" />
          <ul class="menu menu-md min-h-full w-72 bg-base-100 p-4 gap-1">
            <li class="mb-2 lg:hidden">
              <span class="text-lg font-bold">Menú</span>
            </li>
            <For
              each={navItems.filter((item) => !item.adminOnly || context().user.role === "admin")}
            >
              {(item) => (
                <li>
                  <Link
                    to={item.to}
                    activeOptions={{ exact: item.exact ?? false }}
                    activeProps={{ class: "active" }}
                    class="flex items-center gap-2"
                    onClick={closeDrawer}
                  >
                    {item.label}
                  </Link>
                </li>
              )}
            </For>
          </ul>
        </div>
      </div>
    </QueryClientProvider>
  );
}
