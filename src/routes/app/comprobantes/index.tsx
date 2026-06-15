import { createFileRoute, redirect } from "@tanstack/solid-router";

export const Route = createFileRoute("/app/comprobantes/")({
  beforeLoad: () => {
    throw redirect({ to: "/app/comprobantes/nuevo" });
  },
});
