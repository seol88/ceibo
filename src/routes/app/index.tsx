import { createFileRoute, redirect } from "@tanstack/solid-router";

import { authClient } from "../../lib/auth-client";
import { getSession } from "../../lib/auth.functions";

export const Route = createFileRoute("/app/")({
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
  component: AppPage,
});

function AppPage() {
  const context = Route.useRouteContext();

  return (
    <div class="min-h-screen bg-base-200 p-8">
      <div class="mx-auto max-w-2xl">
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h1 class="card-title text-2xl">App</h1>
            <p>
              Bienvenido,{" "}
              <span class="font-semibold">{context().user.name || context().user.email}</span>
            </p>
            <div class="card-actions justify-end">
              <button
                type="button"
                class="btn btn-outline"
                onClick={() => {
                  void authClient.signOut({
                    fetchOptions: {
                      onSuccess: () => {
                        window.location.href = "/login";
                      },
                    },
                  });
                }}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
