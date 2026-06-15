import { createFileRoute } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/lotes/")({
  component: LotesIndexPage,
});

function LotesIndexPage() {
  return (
    <div class="flex h-full min-h-64 items-center justify-center">
      <div class="text-center">
        <p class="text-lg text-base-content/70">Seleccioná un lote de la lista o creá uno nuevo.</p>
      </div>
    </div>
  );
}
