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
            <img src="/ceibo.svg" alt="Ceibo" class="h-60 w-60 mx-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
