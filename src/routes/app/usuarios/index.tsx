import { createFileRoute } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/usuarios/")({
  component: UsuariosIndexPage,
});

function UsuariosIndexPage() {
  return (
    <div class="flex h-full min-h-64 items-center justify-center">
      <div class="text-center">
        <p class="text-lg text-base-content/70">
          Seleccioná un usuario de la lista o creá uno nuevo.
        </p>
      </div>
    </div>
  );
}
