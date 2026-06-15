import { createFileRoute } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/agua/medidores/")({
  component: MedidoresIndexPage,
});

function MedidoresIndexPage() {
  return (
    <div class="flex h-full min-h-64 items-center justify-center">
      <div class="text-center">
        <p class="text-lg text-base-content/70">
          Seleccioná un medidor de la lista o registrá uno nuevo.
        </p>
      </div>
    </div>
  );
}
