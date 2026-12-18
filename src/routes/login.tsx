import { createFileRoute } from "@tanstack/react-router";
import { CenterPage } from "@/components/center-page";
import { homeGate } from "@/lib/affiliate/fns";

export const Route = createFileRoute("/login")({
  loader: () => homeGate(),
  component: function LoginRoute() {
    return <CenterPage initial={Route.useLoaderData()} />;
  },
});

