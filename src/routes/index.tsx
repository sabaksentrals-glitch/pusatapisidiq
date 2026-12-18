import { createFileRoute } from "@tanstack/react-router";
import { CenterPage } from "@/components/center-page";
import { homeGate } from "@/lib/affiliate/fns";

export const Route = createFileRoute("/")({
  loader: () => homeGate(),
  component: function Home() {
    const gate = Route.useLoaderData();
    return <CenterPage initial={gate} />;
  },
});

