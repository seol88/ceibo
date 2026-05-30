import { createFileRoute, Link } from "@tanstack/solid-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <div class="hero min-h-screen bg-base-200">
      <div class="hero-content text-center">
        <div>
          <h1 class="text-4xl font-bold">Welcome to TanStack Start</h1>
          <p class="mt-4 text-lg">
            Edit <code>src/routes/index.tsx</code> to get started.
          </p>
          <Link to="/login" class="btn btn-outline mt-6">
            Iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
