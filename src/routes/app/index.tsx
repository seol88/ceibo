import { createFileRoute, useNavigate } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/")({
  component: AppPage,
});

function AppPage() {
  const navigate = useNavigate();

  return (
    <div class="mx-auto max-w-2xl">
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h1 class="card-title text-2xl">Inicio</h1>
          <p>Bienvenido a la aplicación.</p>

          <div class="card-actions justify-end">
            <button
              type="button"
              class="btn btn-primary"
              onClick={() => void navigate({ to: "/app/personas/nuevo" })}
            >
              Alta de persona
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
