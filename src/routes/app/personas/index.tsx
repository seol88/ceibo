import { createFileRoute } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/personas/")({
  component: PersonasIndexPage,
});

function PersonasIndexPage() {
  return (
    <div class="flex h-full min-h-64 items-center justify-center">
      <div class="text-center">
        <p class="text-lg text-base-content/70">Buscá una persona en la lista o creá una nueva.</p>
      </div>
    </div>
  );
}
